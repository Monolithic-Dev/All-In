/**
 * @file Deterministic planning solve and unanimous plan approval domain operations.
 * Usage: Re-exported via `src/domains/occasions/service.ts` for `/solve` and `/consent` routes.
 */
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import {
  solveOccasionPlan,
  type EvidenceFactInput,
  type MemberConstraintInput,
} from "@/domains/planning/solver";
import { getDb } from "@/server/db";
import {
  approval,
  assignment,
  fact,
  member,
  occasion,
  plan,
  privateInput,
  solveRun,
} from "@/server/db/schema";
import { AppError } from "@/server/http/response";
import {
  computePlanHmac,
  decryptJson,
  encryptJson,
  sha256,
  verifyPlanHmac,
} from "@/server/security/crypto";
import {
  buildAad,
  toSolverConstraintInput,
  type PrivateConstraintPayload,
  type PrivateInputDto,
} from "./shared";

/**
 * Decrypts member constraints, runs the deterministic solver against current batch facts,
 * and persists either a failure state or a new HMAC-sealed active plan with encrypted assignments.
 */
export async function runSolve(occasionId: string) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1);

    if (!occ) {
      throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
    }
    if (!occ.batchId) {
      throw new AppError(
        400,
        "EVIDENCE_REQUIRED",
        "Register synthetic evidence before solving.",
      );
    }

    const snapshotFingerprint = sha256(`${occasionId}:${occ.batchId}:${occ.rev}`);
    const priorRuns = await tx
      .select({ id: solveRun.id, createdAt: solveRun.createdAt, fingerprint: solveRun.fingerprint })
      .from(solveRun)
      .where(eq(solveRun.occasionId, occasionId))
      .orderBy(desc(solveRun.createdAt));
    const latestRun = priorRuns[0];
    if (
      latestRun &&
      latestRun.fingerprint.equals(snapshotFingerprint) &&
      Date.now() - latestRun.createdAt.getTime() < 60_000
    ) {
      throw new AppError(429, "SOLVE_COOLDOWN", "Please wait 60 seconds before running the solver again.");
    }
    if (priorRuns.length >= 3) {
      throw new AppError(429, "SOLVE_QUOTA_EXCEEDED", "This occasion has reached its solver snapshot limit.");
    }

    const activeMembers = await tx
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.occasionId, occasionId), eq(member.status, "ACTIVE")));

    const inputs = await tx
      .select()
      .from(privateInput)
      .where(eq(privateInput.occasionId, occasionId));

    if (inputs.length < activeMembers.length) {
      throw new AppError(
        400,
        "INPUTS_INCOMPLETE",
        "All active members must submit constraints before solving.",
      );
    }

    const memberConstraints: MemberConstraintInput[] = inputs.map((pi) => {
      const dec = decryptJson<PrivateInputDto | PrivateConstraintPayload>(
        {
          encryptedPayload: pi.encryptedPayload,
          iv: pi.iv,
          authTag: pi.authTag,
          keyId: pi.keyId,
        },
        buildAad(occasionId, pi.memberId),
      );
      return toSolverConstraintInput(pi.memberId, dec);
    });

    const factsRows = await tx
      .select()
      .from(fact)
      .where(eq(fact.batchId, occ.batchId));

    const evidenceFacts: EvidenceFactInput[] = factsRows.map((f) => ({
      id: f.id,
      category: f.category,
      evidenceRef: f.evidenceRef,
      payload: f.payloadJson as Record<string, unknown>,
    }));

    const outcome = solveOccasionPlan(memberConstraints, evidenceFacts);
    const now = new Date();
    const nextRev = occ.rev + 1;

    await tx.insert(solveRun).values({
      id: randomUUID(),
      occasionId,
      batchId: occ.batchId,
      snapshotRev: nextRev,
      fingerprint: snapshotFingerprint,
      status: outcome.status === "FEASIBLE" ? "SETTLED" : "FAILED",
      summaryJson:
        outcome.status === "FEASIBLE"
          ? outcome.sharedPlan
          : { reason: outcome.reason, missing: outcome.missingCategories },
      expiresAt: occ.expiresAt,
    });

    if (outcome.status !== "FEASIBLE") {
      await tx
        .update(occasion)
        .set({
          state: outcome.status,
          rev: nextRev,
          updatedAt: now,
        })
        .where(eq(occasion.id, occasionId));

      return { status: outcome.status, rev: nextRev, reason: outcome.reason };
    }

    await tx
      .update(plan)
      .set({ state: "SUPERSEDED" })
      .where(and(eq(plan.occasionId, occasionId), eq(plan.state, "ACTIVE")));

    const planId = randomUUID();
    const internalHmac = computePlanHmac({
      planId,
      occasionId,
      rev: nextRev,
      sharedPlan: outcome.sharedPlan,
    });

    await tx.insert(plan).values({
      id: planId,
      occasionId,
      rev: nextRev,
      batchId: occ.batchId,
      sharedPlanJson: outcome.sharedPlan,
      internalHmac,
      validUntil: occ.expiresAt,
      state: "ACTIVE",
    });

    for (const asg of outcome.assignments) {
      const blob = encryptJson(asg, buildAad(occasionId, asg.memberId));
      await tx.insert(assignment).values({
        occasionId,
        planId,
        memberId: asg.memberId,
        encryptedPayload: blob.encryptedPayload,
        iv: blob.iv,
        authTag: blob.authTag,
        keyId: blob.keyId,
      });
    }

    await tx
      .update(occasion)
      .set({
        state: "PLAN_PROPOSED",
        rev: nextRev,
        currentPlanId: planId,
        lockedRoster: true,
        updatedAt: now,
      })
      .where(eq(occasion.id, occasionId));

    return {
      status: "FEASIBLE" as const,
      planId,
      rev: nextRev,
      sharedPlan: outcome.sharedPlan,
    };
  });
}

/**
 * Records a participant's ACCEPT or DECLINE decision for the current active plan revision.
 * Verifies plan HMAC and revision freshness before transitioning to READY_SIM or UNRESOLVED.
 */
export async function submitConsent(
  occasionId: string,
  memberId: string,
  rev: number,
  decision: "ACCEPT" | "DECLINE",
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1);

    if (!occ || !occ.currentPlanId) {
      throw new AppError(404, "PLAN_NOT_FOUND", "No active plan to approve.");
    }
    if (occ.rev !== rev) {
      throw new AppError(
        409,
        "STALE_REVISION",
        `Plan revision mismatch. Expected ${occ.rev}, got ${rev}.`,
      );
    }

    const [activePlan] = await tx
      .select()
      .from(plan)
      .where(and(eq(plan.id, occ.currentPlanId), eq(plan.state, "ACTIVE")))
      .limit(1);

    if (!activePlan) {
      throw new AppError(404, "PLAN_NOT_FOUND", "Active plan not found.");
    }

    const validHmac = verifyPlanHmac(
      {
        planId: activePlan.id,
        occasionId,
        rev: activePlan.rev,
        sharedPlan: activePlan.sharedPlanJson,
      },
      activePlan.internalHmac,
    );
    if (!validHmac) {
      throw new AppError(500, "PLAN_INTEGRITY_ERROR", "Plan HMAC verification failed.");
    }

    await tx
      .insert(approval)
      .values({
        occasionId,
        planId: activePlan.id,
        memberId,
        rev,
        decision,
      })
      .onConflictDoUpdate({
        target: [approval.planId, approval.memberId],
        set: { decision, rev, decidedAt: new Date() },
      });

    const activeMembers = await tx
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.occasionId, occasionId), eq(member.status, "ACTIVE")));

    const approvals = await tx
      .select()
      .from(approval)
      .where(eq(approval.planId, activePlan.id));

    const allAccepted =
      approvals.length === activeMembers.length &&
      approvals.every((a) => a.decision === "ACCEPT" && a.rev === occ.rev);

    const nextState =
      decision === "DECLINE"
        ? "UNRESOLVED"
        : allAccepted
          ? "READY_SIM"
          : "PLAN_PROPOSED";

    await tx
      .update(occasion)
      .set({ state: nextState, updatedAt: new Date() })
      .where(eq(occasion.id, occasionId));

    return { decision, state: nextState, allAccepted };
  });
}
