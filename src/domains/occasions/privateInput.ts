/**
 * @file Encrypted private constraint and personal proposal view operations.
 * Usage: Re-exported via `src/domains/occasions/service.ts` for `/api/v1/occasions/:id/me`.
 */
import { and, eq } from "drizzle-orm";
import type {
  MemberAssignmentResult,
  SharedPlanSummary,
} from "@/domains/planning/solver";
import { getDb } from "@/server/db";
import {
  approval,
  assignment,
  member,
  occasion,
  plan,
  privateInput,
} from "@/server/db/schema";
import { AppError } from "@/server/http/response";
import { decryptJson, encryptJson } from "@/server/security/crypto";
import { parseOffsetInstant } from "@/shared/time";
import { assertOccasionActive } from "./lifecycle";
import {
  buildAad,
  type PrivateConstraintPayload,
  type PrivateInputDto,
  type SaveInputDto,
} from "./shared";

/**
 * Normalizes a decrypted private input blob into the OpenAPI PrivateInput DTO shape.
 * Supports both current PrivateInputDto records and legacy PrivateConstraintPayload rows.
 */
function normalizeStoredPrivateInput(
  stored: PrivateInputDto | PrivateConstraintPayload,
): PrivateInputDto {
  if ("budgetPaise" in stored) {
    return stored;
  }
  return {
    budgetPaise: stored.budgetMaxPaise,
    acceptedMealTypes: stored.dietaryTags.includes("veg")
      ? ["VEGETARIAN"]
      : ["ANY_COMPLETE"],
    restrictions: stored.dietaryTags.includes("veg")
      ? ["VEGETARIAN_ONLY"]
      : [],
    preferredTags: [],
    windowStart: stored.timeWindowStartIso,
    windowEnd: stored.timeWindowEndIso,
    returnBy: null,
    outboundUpperMin: 30,
    returnUpperMin: 30,
    transportUpperPaise: 0,
    permitted: true,
    confirmed: true,
  };
}

/**
 * Loads the authenticated member's OpenAPI Me view with role, csrf, expectedRev, and own input.
 * Enforces member/occasion AAD scoping so participants can never read peers' private data.
 */
export async function getMeView(
  occasionId: string,
  memberId: string,
  csrf = "",
) {
  const db = getDb();
  const [occ] = await db
    .select()
    .from(occasion)
    .where(eq(occasion.id, occasionId))
    .limit(1);

  if (!occ) {
    throw new AppError(404, "NOT_FOUND", "Occasion not found.");
  }
  assertOccasionActive(occ.expiresAt);

  const [m] = await db
    .select({ role: member.role })
    .from(member)
    .where(and(eq(member.occasionId, occasionId), eq(member.id, memberId)))
    .limit(1);

  if (!m) {
    throw new AppError(404, "NOT_FOUND", "Member not found.");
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

  const decrypted = pi
    ? decryptJson<PrivateInputDto | PrivateConstraintPayload>(
        {
          encryptedPayload: pi.encryptedPayload,
          iv: pi.iv,
          authTag: pi.authTag,
          keyId: pi.keyId,
        },
        buildAad(occasionId, memberId, "private_input", pi.inputVersion),
      )
    : null;

  let myAssignment: MemberAssignmentResult | null = null;
  let myDecision: "ACCEPT" | "DECLINE" | null = null;

  if (occ.currentPlanId) {
    const [activePlan] = await db
      .select({ rev: plan.rev })
      .from(plan)
      .where(eq(plan.id, occ.currentPlanId))
      .limit(1);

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

    if (asg && activePlan) {
      myAssignment = decryptJson<MemberAssignmentResult>(
        {
          encryptedPayload: asg.encryptedPayload,
          iv: asg.iv,
          authTag: asg.authTag,
          keyId: asg.keyId,
        },
        buildAad(occasionId, memberId, "assignment", activePlan.rev),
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
    role: m.role,
    csrf,
    expectedRev: occ.rev,
    input: decrypted ? normalizeStoredPrivateInput(decrypted) : null,
    decision: myDecision,
    myAssignment,
  };
}

/**
 * Validates expectedRev and time bounds, then encrypts and saves a member's SaveInput payload.
 * Leaves roster state untouched so host freeze explicitly gates COLLECTING -> READY_TO_PLAN.
 */
export async function upsertMyConstraints(
  occasionId: string,
  memberId: string,
  payload: SaveInputDto,
) {
  if (!payload.confirmed) {
    throw new AppError(400, "INVALID_INPUT", "Input confirmation is required.");
  }

  let winStart: Date;
  let winEnd: Date;
  try {
    winStart = parseOffsetInstant(payload.windowStart);
    winEnd = parseOffsetInstant(payload.windowEnd);
    if (payload.returnBy !== null) {
      parseOffsetInstant(payload.returnBy);
    }
  } catch {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "Time window fields must be ISO-8601 timestamps with explicit offset.",
    );
  }

  if (winStart.getTime() >= winEnd.getTime()) {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "windowStart must be earlier than windowEnd.",
    );
  }

  const inputDto: PrivateInputDto = {
    budgetPaise: payload.budgetPaise,
    acceptedMealTypes: payload.acceptedMealTypes,
    restrictions: payload.restrictions,
    preferredTags: payload.preferredTags,
    windowStart: payload.windowStart,
    windowEnd: payload.windowEnd,
    returnBy: payload.returnBy ?? null,
    outboundUpperMin: payload.outboundUpperMin,
    returnUpperMin: payload.returnUpperMin,
    transportUpperPaise: payload.transportUpperPaise,
    permitted: payload.permitted,
    confirmed: true,
  };

  const db = getDb();
  const now = new Date();

  const rev = await db.transaction(async (tx) => {
    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1)
      .for("update");

    if (!occ) {
      throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    }
    if (occ.expiresAt <= now) {
      throw new AppError(410, "EXPIRED", "Occasion has expired.");
    }
    if (occ.rev !== payload.expectedRev) {
      throw new AppError(409, "CONFLICT", "Occasion revision mismatch.");
    }
    if (occ.lockedRoster) {
      throw new AppError(409, "CONFLICT", "Roster is already locked.");
    }

    const [existing] = await tx
      .select({ inputVersion: privateInput.inputVersion })
      .from(privateInput)
      .where(eq(privateInput.memberId, memberId))
      .limit(1);

    const nextInputVersion = existing ? existing.inputVersion + 1 : 1;
    const blob = encryptJson(
      inputDto,
      buildAad(occasionId, memberId, "private_input", nextInputVersion),
    );

    if (existing) {
      await tx
        .update(privateInput)
        .set({
          encryptedPayload: blob.encryptedPayload,
          iv: blob.iv,
          authTag: blob.authTag,
          keyId: blob.keyId,
          inputVersion: nextInputVersion,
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
        inputVersion: nextInputVersion,
        confirmedAt: now,
      });
    }

    return occ.rev;
  });

  return { rev, input: inputDto };
}

/**
 * Returns the authenticated participant's decrypted OwnProposal DTO or null if none is active.
 * Exposes only the actor's own meal/cost breakdown against their own private budget.
 */
export async function getOwnProposalView(occasionId: string, memberId: string) {
  const db = getDb();
  const [occ] = await db
    .select()
    .from(occasion)
    .where(eq(occasion.id, occasionId))
    .limit(1);

  if (!occ) {
    throw new AppError(404, "NOT_FOUND", "Occasion not found.");
  }
  assertOccasionActive(occ.expiresAt);
  if (!occ.currentPlanId) {
    return null;
  }

  const [activePlan] = await db
    .select()
    .from(plan)
    .where(and(eq(plan.id, occ.currentPlanId), eq(plan.state, "ACTIVE")))
    .limit(1);

  if (!activePlan) {
    return null;
  }

  const [asg] = await db
    .select()
    .from(assignment)
    .where(
      and(
        eq(assignment.planId, activePlan.id),
        eq(assignment.memberId, memberId),
      ),
    )
    .limit(1);

  if (!asg) {
    return null;
  }

  const ownAsg = decryptJson<MemberAssignmentResult>(
    {
      encryptedPayload: asg.encryptedPayload,
      iv: asg.iv,
      authTag: asg.authTag,
      keyId: asg.keyId,
    },
    buildAad(occasionId, memberId, "assignment", activePlan.rev),
  );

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

  const decryptedInput = pi
    ? normalizeStoredPrivateInput(
        decryptJson<PrivateInputDto | PrivateConstraintPayload>(
          {
            encryptedPayload: pi.encryptedPayload,
            iv: pi.iv,
            authTag: pi.authTag,
            keyId: pi.keyId,
          },
          buildAad(occasionId, memberId, "private_input", pi.inputVersion),
        ),
      )
    : null;

  const [appr] = await db
    .select({ decision: approval.decision })
    .from(approval)
    .where(
      and(
        eq(approval.planId, activePlan.id),
        eq(approval.memberId, memberId),
      ),
    )
    .limit(1);

  const sharedPlan = activePlan.sharedPlanJson as SharedPlanSummary;

  return {
    planId: activePlan.id,
    rev: activePlan.rev,
    mode: "FIXTURE" as const,
    venueLabel: ownAsg.venueName,
    startAt: sharedPlan.slotStartIso,
    validUntil: activePlan.validUntil.toISOString(),
    ownMealLabel: ownAsg.mealName,
    mealUpperPaise: ownAsg.totalCostPaise,
    taxUpperPaise: 0,
    feeUpperPaise: 0,
    travelUpperPaise: 0,
    bookingUpperPaise: 0,
    totalUpperPaise: ownAsg.totalCostPaise,
    budgetPaise: decryptedInput?.budgetPaise ?? ownAsg.totalCostPaise,
    currency: "INR" as const,
    departureAt: sharedPlan.slotStartIso,
    returnUpperAt: sharedPlan.slotEndIso,
    evidenceStatus: "SYNTHETIC_COMPLETE" as const,
    evidenceLabels: ownAsg.evidenceRefs,
    decision: appr?.decision ?? null,
  };
}
