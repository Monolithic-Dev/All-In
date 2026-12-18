import { randomUUID } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { fetchFixtureEvidenceBundle } from "@/adapters/mcp/fixtureAdapter";
import { getDb } from "@/server/db";
import {
  approval,
  assignment,
  fact,
  factBatch,
  idempotency,
  invite,
  member,
  occasion,
  plan,
  privateInput,
  session,
  simReceipt,
  solveRun,
} from "@/server/db/schema";
import { AppError } from "@/server/http/response";
import {
  computePlanHmac,
  decryptJson,
  encryptJson,
  generateToken,
  sha256,
  verifyPlanHmac,
} from "@/server/security/crypto";
import {
  solveOccasionPlan,
  type EvidenceFactInput,
  type MemberAssignmentResult,
  type MemberConstraintInput,
  type SharedPlanSummary,
} from "@/domains/planning/solver";

export interface PrivateConstraintPayload {
  budgetMaxPaise: number;
  dietaryTags: string[];
  timeWindowStartIso: string;
  timeWindowEndIso: string;
  adultConsentConfirmed: boolean;
}

function buildAad(occasionId: string, memberId: string): string {
  return `${occasionId}:${memberId}`;
}

export async function createOccasion(input: {
  title: string;
  areaLabel: string;
  targetSize: number;
  plannedStartIso: string;
  approvedContext: boolean;
}) {
  if (!input.approvedContext) {
    throw new AppError(
      400,
      "CONSENT_REQUIRED",
      "Approved adult voluntary context is required.",
    );
  }

  const db = getDb();
  const occasionId = randomUUID();
  const hostMemberId = randomUUID();
  const sessionId = randomUUID();
  const { raw: sessionToken, hash: tokenHash } = generateToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const plannedStart = new Date(input.plannedStartIso);

  await db.transaction(async (tx) => {
    await tx.insert(occasion).values({
      id: occasionId,
      title: input.title,
      areaLabel: input.areaLabel,
      targetSize: input.targetSize,
      plannedStart,
      approvedContext: input.approvedContext,
      mode: "FIXTURE",
      state: "COLLECTING",
      rev: 1,
      lockedRoster: false,
      expiresAt,
    });

    await tx.insert(member).values({
      id: hostMemberId,
      occasionId,
      role: "HOST",
      status: "ACTIVE",
    });

    await tx.insert(session).values({
      id: sessionId,
      occasionId,
      memberId: hostMemberId,
      tokenHash,
      expiresAt,
    });
  });

  return {
    occasionId,
    memberId: hostMemberId,
    role: "HOST" as const,
    sessionToken,
    expiresAt: expiresAt.toISOString(),
  };
}

export async function issueInvite(occasionId: string, actorMemberId: string) {
  const db = getDb();
  const [occ] = await db
    .select()
    .from(occasion)
    .where(eq(occasion.id, occasionId))
    .limit(1);

  if (!occ) {
    throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
  }
  if (occ.lockedRoster) {
    throw new AppError(409, "ROSTER_LOCKED", "Roster is already locked.");
  }

  const [host] = await db
    .select()
    .from(member)
    .where(
      and(
        eq(member.occasionId, occasionId),
        eq(member.id, actorMemberId),
        eq(member.role, "HOST"),
        eq(member.status, "ACTIVE"),
      ),
    )
    .limit(1);

  if (!host) {
    throw new AppError(403, "FORBIDDEN", "Only the active host can issue invites.");
  }

  const inviteId = randomUUID();
  const { raw: inviteToken, hash: tokenHash } = generateToken();
  const expiresAt = occ.expiresAt;

  await db.insert(invite).values({
    id: inviteId,
    occasionId,
    tokenHash,
    expiresAt,
  });

  return { inviteId, inviteToken, expiresAt: expiresAt.toISOString() };
}

export async function revokeInvite(occasionId: string, actorMemberId: string, inviteId: string) {
  const db = getDb();
  const [host] = await db.select({ id: member.id }).from(member).where(and(eq(member.occasionId, occasionId), eq(member.id, actorMemberId), eq(member.role, "HOST"), eq(member.status, "ACTIVE"))).limit(1);
  if (!host) throw new AppError(403, "FORBIDDEN", "Only the active host can revoke invites.");
  const [updated] = await db.update(invite).set({ revokedAt: new Date() }).where(and(eq(invite.id, inviteId), eq(invite.occasionId, occasionId), isNull(invite.revokedAt), isNull(invite.redeemedAt))).returning({ id: invite.id });
  if (!updated) throw new AppError(404, "INVITE_NOT_FOUND", "Invite not found or already used.");
  return { revoked: true };
}

export async function redeemInvite(rawToken: string) {
  const db = getDb();
  const tokenHash = sha256(rawToken);
  const now = new Date();

  return db.transaction(async (tx) => {
    const [inv] = await tx
      .select()
      .from(invite)
      .where(
        and(
          eq(invite.tokenHash, tokenHash),
          isNull(invite.revokedAt),
          isNull(invite.redeemedAt),
          gt(invite.expiresAt, now),
        ),
      )
      .limit(1);

    if (!inv) {
      throw new AppError(400, "INVALID_INVITE", "Invite is invalid or expired.");
    }

    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, inv.occasionId))
      .limit(1);

    if (!occ) {
      throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
    }
    if (occ.lockedRoster) {
      throw new AppError(409, "ROSTER_LOCKED", "Roster is locked.");
    }

    const activeMembers = await tx
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.occasionId, occ.id), eq(member.status, "ACTIVE")));

    if (activeMembers.length >= occ.targetSize) {
      throw new AppError(409, "ROSTER_FULL", "Occasion has reached target size.");
    }

    const memberId = randomUUID();
    const sessionId = randomUUID();
    const { raw: sessionToken, hash: sessionHash } = generateToken();

    await tx.insert(member).values({
      id: memberId,
      occasionId: occ.id,
      role: "MEMBER",
      status: "ACTIVE",
    });

    await tx
      .update(invite)
      .set({ redeemedAt: now })
      .where(eq(invite.id, inv.id));

    await tx.insert(session).values({
      id: sessionId,
      occasionId: occ.id,
      memberId,
      tokenHash: sessionHash,
      expiresAt: occ.expiresAt,
    });

    return {
      occasionId: occ.id,
      memberId,
      role: "MEMBER" as const,
      sessionToken,
      expiresAt: occ.expiresAt.toISOString(),
    };
  });
}

export async function getSharedView(occasionId: string) {
  const db = getDb();
  const [occ] = await db
    .select()
    .from(occasion)
    .where(eq(occasion.id, occasionId))
    .limit(1);

  if (!occ) {
    throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
  }

  const activeMembers = await db
    .select({ id: member.id, role: member.role })
    .from(member)
    .where(and(eq(member.occasionId, occasionId), eq(member.status, "ACTIVE")));

  let activePlanSummary: (SharedPlanSummary & { planId: string }) | null = null;
  let receiptSummary: { reference: string; createdAt: string; publicSummary: unknown } | null = null;

  if (occ.currentPlanId) {
    const [p] = await db
      .select()
      .from(plan)
      .where(and(eq(plan.id, occ.currentPlanId), eq(plan.state, "ACTIVE")))
      .limit(1);

    if (p) {
      activePlanSummary = { planId: p.id, ...(p.sharedPlanJson as SharedPlanSummary) };
      const [rec] = await db
        .select()
        .from(simReceipt)
        .where(and(eq(simReceipt.planId, p.id), isNull(simReceipt.supersededAt)))
        .limit(1);

      if (rec) {
        receiptSummary = {
          reference: rec.reference,
          createdAt: rec.createdAt.toISOString(),
          publicSummary: rec.publicSummaryJson,
        };
      }
    }
  }

  return {
    id: occ.id,
    title: occ.title,
    areaLabel: occ.areaLabel,
    targetSize: occ.targetSize,
    plannedStart: occ.plannedStart.toISOString(),
    mode: occ.mode,
    state: occ.state,
    rev: occ.rev,
    lockedRoster: occ.lockedRoster,
    activeMemberCount: activeMembers.length,
    activePlan: activePlanSummary,
    receipt: receiptSummary,
  };
}

export async function getMeView(occasionId: string, memberId: string) {
  const db = getDb();
  const [occ] = await db
    .select()
    .from(occasion)
    .where(eq(occasion.id, occasionId))
    .limit(1);

  if (!occ) {
    throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
  }

  const [pi] = await db
    .select()
    .from(privateInput)
    .where(
      and(
        eq(privateInput.occasionId, occasionId),
        eq(privateInput.memberId, memberId),
      ),
    )
    .limit(1);

  const constraints = pi
    ? decryptJson<PrivateConstraintPayload>(
        {
          encryptedPayload: pi.encryptedPayload,
          iv: pi.iv,
          authTag: pi.authTag,
          keyId: pi.keyId,
        },
        buildAad(occasionId, memberId),
      )
    : null;

  let myAssignment: MemberAssignmentResult | null = null;
  let myDecision: "ACCEPT" | "DECLINE" | null = null;

  if (occ.currentPlanId) {
    const [asg] = await db
      .select()
      .from(assignment)
      .where(
        and(
          eq(assignment.planId, occ.currentPlanId),
          eq(assignment.memberId, memberId),
        ),
      )
      .limit(1);

    if (asg) {
      myAssignment = decryptJson<MemberAssignmentResult>(
        {
          encryptedPayload: asg.encryptedPayload,
          iv: asg.iv,
          authTag: asg.authTag,
          keyId: asg.keyId,
        },
        buildAad(occasionId, memberId),
      );
    }

    const [appr] = await db
      .select()
      .from(approval)
      .where(
        and(
          eq(approval.planId, occ.currentPlanId),
          eq(approval.memberId, memberId),
        ),
      )
      .limit(1);

    myDecision = appr?.decision ?? null;
  }

  return {
    memberId,
    occasionId,
    constraints,
    inputVersion: pi?.inputVersion ?? 0,
    myAssignment,
    myDecision,
  };
}

export async function upsertMyConstraints(
  occasionId: string,
  memberId: string,
  payload: PrivateConstraintPayload,
  expectedRev?: number,
) {
  if (!payload.adultConsentConfirmed) {
    throw new AppError(400, "CONSENT_REQUIRED", "Adult consent must be confirmed.");
  }

  const db = getDb();
  const blob = encryptJson(payload, buildAad(occasionId, memberId));
  const now = new Date();

  await db.transaction(async (tx) => {
    const [occ] = await tx.select().from(occasion).where(eq(occasion.id, occasionId)).limit(1);
    if (!occ) throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
    if (expectedRev !== undefined && occ.rev !== expectedRev) {
      throw new AppError(409, "STALE_REVISION", `Occasion revision mismatch. Expected ${occ.rev}, got ${expectedRev}.`);
    }
    if (occ.lockedRoster) {
      throw new AppError(409, "ROSTER_LOCKED", "Private inputs cannot change after the roster is frozen.");
    }
    const [existing] = await tx
      .select({ inputVersion: privateInput.inputVersion })
      .from(privateInput)
      .where(eq(privateInput.memberId, memberId))
      .limit(1);

    if (existing) {
      await tx
        .update(privateInput)
        .set({
          encryptedPayload: blob.encryptedPayload,
          iv: blob.iv,
          authTag: blob.authTag,
          keyId: blob.keyId,
          inputVersion: existing.inputVersion + 1,
          confirmedAt: now,
        })
        .where(eq(privateInput.memberId, memberId));
    } else {
      await tx.insert(privateInput).values({
        memberId,
        occasionId,
        encryptedPayload: blob.encryptedPayload,
        iv: blob.iv,
        authTag: blob.authTag,
        keyId: blob.keyId,
        inputVersion: 1,
        confirmedAt: now,
      });
    }

    // If all active members have inputs and occasion is COLLECTING, move to READY_TO_PLAN
    const activeMembers = await tx
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.occasionId, occasionId), eq(member.status, "ACTIVE")));

    const inputs = await tx
      .select({ memberId: privateInput.memberId })
      .from(privateInput)
      .where(eq(privateInput.occasionId, occasionId));

    if (activeMembers.length >= 2 && inputs.length >= activeMembers.length) {
      await tx
        .update(occasion)
        .set({ state: "READY_TO_PLAN", updatedAt: now })
        .where(
          and(eq(occasion.id, occasionId), eq(occasion.state, "COLLECTING")),
        );
    }
  });

  return { saved: true };
}

export async function freezeOccasion(
  occasionId: string,
  actorMemberId: string,
  expectedRev: number,
) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [occ] = await tx.select().from(occasion).where(eq(occasion.id, occasionId)).limit(1);
    if (!occ) throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
    if (occ.rev !== expectedRev) {
      throw new AppError(409, "STALE_REVISION", `Occasion revision mismatch. Expected ${occ.rev}, got ${expectedRev}.`);
    }
    const [host] = await tx.select({ id: member.id }).from(member).where(and(eq(member.id, actorMemberId), eq(member.occasionId, occasionId), eq(member.role, "HOST"), eq(member.status, "ACTIVE"))).limit(1);
    if (!host) throw new AppError(403, "FORBIDDEN", "Only the active host can freeze the roster.");
    const activeMembers = await tx.select({ id: member.id }).from(member).where(and(eq(member.occasionId, occasionId), eq(member.status, "ACTIVE")));
    if (activeMembers.length !== occ.targetSize) throw new AppError(409, "ROSTER_INCOMPLETE", "The roster must reach its target size before freezing.");
    const inputs = await tx.select({ memberId: privateInput.memberId }).from(privateInput).where(eq(privateInput.occasionId, occasionId));
    if (inputs.length !== activeMembers.length) throw new AppError(409, "INPUTS_INCOMPLETE", "Every active member must confirm private inputs before freezing.");
    const nextRev = occ.rev + 1;
    await tx.update(occasion).set({ lockedRoster: true, state: "READY_TO_PLAN", rev: nextRev, updatedAt: new Date() }).where(eq(occasion.id, occasionId));
    return { frozen: true, state: "READY_TO_PLAN" as const, rev: nextRev };
  });
}

export async function registerFixtureEvidence(
  occasionId: string,
  factsInput: Array<{
    category: "MENU" | "CHARGE" | "ROUTE" | "SLOT" | "CAPACITY" | "DIET";
    evidenceRef: string;
    payload: Record<string, unknown>;
  }>,
) {
  const db = getDb();
  const [occ] = await db
    .select()
    .from(occasion)
    .where(eq(occasion.id, occasionId))
    .limit(1);

  if (!occ) {
    throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
  }

  const batchId = randomUUID();
  const now = new Date();
  const expiresAt = occ.expiresAt;
  const batchHash = sha256(JSON.stringify(factsInput));

  await db.transaction(async (tx) => {
    await tx.insert(factBatch).values({
      id: batchId,
      occasionId,
      revCreated: occ.rev,
      mode: "FIXTURE",
      sourceSet: ["synthetic_fixture_v1"],
      expiresAt,
      batchHash,
    });

    for (const f of factsInput) {
      await tx.insert(fact).values({
        id: randomUUID(),
        batchId,
        category: f.category,
        evidenceRef: f.evidenceRef,
        payloadJson: f.payload,
        provenance: "FIXTURE",
        observedAt: now,
        expiresAt,
        contested: false,
      });
    }

    await tx
      .update(occasion)
      .set({ batchId, updatedAt: now })
      .where(eq(occasion.id, occasionId));
  });

  return { batchId, factCount: factsInput.length };
}

export async function registerLocalMcpEvidence(occasionId: string) {
  const db = getDb();
  const [occ] = await db
    .select({ areaLabel: occasion.areaLabel })
    .from(occasion)
    .where(eq(occasion.id, occasionId))
    .limit(1);
  if (!occ) throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");

  const start = new Date(Date.now() + 3600_000).toISOString();
  const end = new Date(Date.now() + 7200_000).toISOString();
  const facts = fetchFixtureEvidenceBundle(occ.areaLabel, start, end);
  return registerFixtureEvidence(occasionId, facts);
}

export async function runSolve(occasionId: string, expectedRev?: number) {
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
    if (expectedRev !== undefined && occ.rev !== expectedRev) {
      throw new AppError(409, "STALE_REVISION", `Occasion revision mismatch. Expected ${occ.rev}, got ${expectedRev}.`);
    }
    if (!occ.batchId) {
      throw new AppError(
        400,
        "EVIDENCE_REQUIRED",
        "Register synthetic evidence before solving.",
      );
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
      const dec = decryptJson<PrivateConstraintPayload>(
        {
          encryptedPayload: pi.encryptedPayload,
          iv: pi.iv,
          authTag: pi.authTag,
          keyId: pi.keyId,
        },
        buildAad(occasionId, pi.memberId),
      );
      return {
        memberId: pi.memberId,
        ...dec,
      };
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
      fingerprint: sha256(`${occasionId}:${nextRev}:${randomUUID()}`),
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

    // Supersede any existing active plan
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

export async function repairOccasion(
  occasionId: string,
  actorMemberId: string,
  expectedRev: number,
) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [occ] = await tx.select().from(occasion).where(eq(occasion.id, occasionId)).limit(1);
    if (!occ) throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
    if (occ.rev !== expectedRev) throw new AppError(409, "STALE_REVISION", `Occasion revision mismatch. Expected ${occ.rev}, got ${expectedRev}.`);
    const [host] = await tx.select({ id: member.id }).from(member).where(and(eq(member.id, actorMemberId), eq(member.occasionId, occasionId), eq(member.role, "HOST"), eq(member.status, "ACTIVE"))).limit(1);
    if (!host) throw new AppError(403, "FORBIDDEN", "Only the active host can start repair.");
    if (occ.state !== "STALE" && occ.state !== "UNRESOLVED" && occ.state !== "NEEDS_EVIDENCE") {
      throw new AppError(409, "REPAIR_NOT_REQUIRED", "This occasion does not require repair.");
    }
    const nextRev = occ.rev + 1;
    await tx.update(occasion).set({ state: "READY_TO_PLAN", currentPlanId: null, batchId: null, rev: nextRev, lockedRoster: false, updatedAt: new Date() }).where(eq(occasion.id, occasionId));
    return { repaired: true, state: "READY_TO_PLAN" as const, rev: nextRev };
  });
}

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

export async function issueSimulatedReceipt(
  occasionId: string,
  actorMemberId: string,
  idempotencyKey: string,
) {
  const db = getDb();
  const keyHash = sha256(idempotencyKey);
  const requestDigest = sha256(`${occasionId}:SIM_RECEIPT`);

  return db.transaction(async (tx) => {
    const [existingIdem] = await tx
      .select()
      .from(idempotency)
      .where(
        and(
          eq(idempotency.actorMemberId, actorMemberId),
          eq(idempotency.action, "SIM_RECEIPT"),
          eq(idempotency.keyHash, keyHash),
        ),
      )
      .limit(1);

    if (existingIdem?.resultingReceiptId) {
      const [rec] = await tx
        .select()
        .from(simReceipt)
        .where(eq(simReceipt.id, existingIdem.resultingReceiptId))
        .limit(1);
      if (rec) {
        return {
          receiptId: rec.id,
          reference: rec.reference,
          createdAt: rec.createdAt.toISOString(),
          publicSummary: rec.publicSummaryJson,
          idempotentReplay: true,
        };
      }
    }

    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1);

    if (!occ || !occ.currentPlanId) {
      throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion or plan not found.");
    }
    if (occ.state !== "READY_SIM") {
      throw new AppError(
        409,
        "CONSENT_NOT_UNANIMOUS",
        "Unanimous acceptance is required before issuing a simulated receipt.",
      );
    }

    const [activePlan] = await tx
      .select()
      .from(plan)
      .where(eq(plan.id, occ.currentPlanId))
      .limit(1);

    if (!activePlan) {
      throw new AppError(404, "PLAN_NOT_FOUND", "Active plan not found.");
    }

    const receiptId = randomUUID();
    const reference = `SIM-${receiptId.slice(0, 8).toUpperCase()}`;

    await tx.insert(simReceipt).values({
      id: receiptId,
      occasionId,
      planId: activePlan.id,
      rev: occ.rev,
      reference,
      publicSummaryJson: activePlan.sharedPlanJson,
    });

    await tx.insert(idempotency).values({
      occasionId,
      actorMemberId,
      keyHash,
      action: "SIM_RECEIPT",
      requestDigest,
      resultingReceiptId: receiptId,
      expiresAt: occ.expiresAt,
    });

    await tx
      .update(occasion)
      .set({ state: "SIMULATED", updatedAt: new Date() })
      .where(eq(occasion.id, occasionId));

    return {
      receiptId,
      reference,
      createdAt: new Date().toISOString(),
      publicSummary: activePlan.sharedPlanJson,
      idempotentReplay: false,
    };
  });
}

export async function getSimulatedReceipt(occasionId: string) {
  const db = getDb();
  const [receipt] = await db
    .select()
    .from(simReceipt)
    .where(and(eq(simReceipt.occasionId, occasionId), isNull(simReceipt.supersededAt)))
    .limit(1);
  if (!receipt) throw new AppError(404, "RECEIPT_NOT_FOUND", "No simulated receipt exists yet.");
  return {
    receiptId: receipt.id,
    reference: receipt.reference,
    createdAt: receipt.createdAt.toISOString(),
    publicSummary: receipt.publicSummaryJson,
    simulated: true as const,
    reservationMade: false as const,
  };
}

export async function withdrawMember(occasionId: string, memberId: string) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [m] = await tx
      .select()
      .from(member)
      .where(and(eq(member.occasionId, occasionId), eq(member.id, memberId)))
      .limit(1);

    if (!m) {
      throw new AppError(404, "MEMBER_NOT_FOUND", "Member not found.");
    }
    if (m.role === "HOST") {
      throw new AppError(
        409,
        "HOST_CANNOT_WITHDRAW",
        "Host cannot withdraw; purge the occasion instead.",
      );
    }

    const now = new Date();
    await tx
      .update(member)
      .set({ status: "WITHDRAWN" })
      .where(eq(member.id, memberId));

    await tx
      .update(session)
      .set({ revokedAt: now })
      .where(eq(session.memberId, memberId));

    await tx
      .delete(privateInput)
      .where(eq(privateInput.memberId, memberId));

    await tx
      .update(occasion)
      .set({ state: "STALE", updatedAt: now })
      .where(eq(occasion.id, occasionId));

    return { withdrawn: true };
  });
}

export async function closeOccasion(occasionId: string, actorMemberId: string, expectedRev: number) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [occ] = await tx.select().from(occasion).where(eq(occasion.id, occasionId)).limit(1);
    if (!occ) throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
    if (occ.rev !== expectedRev) throw new AppError(409, "STALE_REVISION", `Occasion revision mismatch. Expected ${occ.rev}, got ${expectedRev}.`);
    const [host] = await tx.select({ id: member.id }).from(member).where(and(eq(member.occasionId, occasionId), eq(member.id, actorMemberId), eq(member.role, "HOST"), eq(member.status, "ACTIVE"))).limit(1);
    if (!host) throw new AppError(403, "FORBIDDEN", "Only the active host can close an outing.");
    await tx.update(occasion).set({ state: "CLOSED", rev: occ.rev + 1, updatedAt: new Date() }).where(eq(occasion.id, occasionId));
    return { closed: true, state: "CLOSED" as const, rev: occ.rev + 1 };
  });
}

export async function logoutSession(sessionId: string, memberId: string) {
  const db = getDb();
  await db.update(session).set({ revokedAt: new Date() }).where(and(eq(session.id, sessionId), eq(session.memberId, memberId), isNull(session.revokedAt)));
  return { loggedOut: true };
}

export async function purgeOccasion(occasionId: string, actorMemberId: string) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [host] = await tx
      .select()
      .from(member)
      .where(
        and(
          eq(member.occasionId, occasionId),
          eq(member.id, actorMemberId),
          eq(member.role, "HOST"),
          eq(member.status, "ACTIVE"),
        ),
      )
      .limit(1);

    if (!host) {
      throw new AppError(403, "FORBIDDEN", "Only the active host can purge.");
    }

    await tx
      .update(occasion)
      .set({ batchId: null, currentPlanId: null })
      .where(eq(occasion.id, occasionId));

    await tx.delete(occasion).where(eq(occasion.id, occasionId));
    return { purged: true };
  });
}
