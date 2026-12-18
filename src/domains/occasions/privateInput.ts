/**
 * @file Encrypted private constraint and personal proposal view operations.
 * Usage: Re-exported via `src/domains/occasions/service.ts` for `/api/v1/occasions/:id/me`.
 */
import { and, eq } from "drizzle-orm";
import type { MemberAssignmentResult } from "@/domains/planning/solver";
import { getDb } from "@/server/db";
import {
  approval,
  assignment,
  member,
  occasion,
  privateInput,
} from "@/server/db/schema";
import { AppError } from "@/server/http/response";
import { decryptJson, encryptJson } from "@/server/security/crypto";
import { buildAad, type PrivateConstraintPayload } from "./shared";

/**
 * Loads the authenticated member's decrypted private constraints, assignment, and decision.
 * Enforces member/occasion AAD scoping so participants can never read peers' private data.
 */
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

/**
 * Encrypts and stores a member's private budget, dietary tags, and schedule window.
 * Advances occasion state from COLLECTING to READY_TO_PLAN once all active members confirm.
 */
export async function upsertMyConstraints(
  occasionId: string,
  memberId: string,
  payload: PrivateConstraintPayload,
) {
  if (!payload.adultConsentConfirmed) {
    throw new AppError(400, "CONSENT_REQUIRED", "Adult consent must be confirmed.");
  }

  const db = getDb();
  const blob = encryptJson(payload, buildAad(occasionId, memberId));
  const now = new Date();

  await db.transaction(async (tx) => {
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
