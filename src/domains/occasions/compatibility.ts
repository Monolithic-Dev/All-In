/**
 * @file Compatibility lifecycle domain operations for invite revocation, closing, repair, and logout.
 * Usage: Re-exported via `src/domains/occasions/service.ts` for lifecycle API routes.
 */
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import { invite, member, occasion, session } from "@/server/db/schema";
import { AppError } from "@/server/http/response";

/**
 * Revokes an unredeemed invite for an occasion after verifying HOST role and optional expectedRev.
 * Serializes under an occasion row lock so concurrent redemptions cannot race revocation.
 */
export async function revokeInvite(
  occasionId: string,
  actorMemberId: string,
  inviteId: string,
  expectedRev?: number,
) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1)
      .for("update");

    if (!occ) {
      throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    }
    if (expectedRev !== undefined && occ.rev !== expectedRev) {
      throw new AppError(409, "CONFLICT", "Occasion revision mismatch.");
    }

    const [host] = await tx
      .select({ id: member.id })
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
      throw new AppError(403, "ACCESS_DENIED", "Only the active host can revoke invites.");
    }

    const [updated] = await tx
      .update(invite)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(invite.id, inviteId),
          eq(invite.occasionId, occasionId),
          isNull(invite.revokedAt),
          isNull(invite.redeemedAt),
        ),
      )
      .returning({ id: invite.id });

    if (!updated) {
      throw new AppError(404, "NOT_FOUND", "Invite not found or already used.");
    }

    return { revoked: true as const };
  });
}

/**
 * Closes an occasion permanently under an occasion row lock after verifying HOST role and expectedRev.
 * Transitions state to CLOSED and bumps rev monotonically.
 */
export async function closeOccasion(
  occasionId: string,
  actorMemberId: string,
  expectedRev: number,
) {
  const db = getDb();
  const now = new Date();
  return db.transaction(async (tx) => {
    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1)
      .for("update");

    if (!occ) throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    if (occ.expiresAt <= now) throw new AppError(410, "EXPIRED", "Occasion has expired.");
    if (occ.rev !== expectedRev) throw new AppError(409, "CONFLICT", "Occasion revision mismatch.");

    const [host] = await tx
      .select({ id: member.id })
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

    if (!host) throw new AppError(403, "ACCESS_DENIED", "Only the active host can close an outing.");

    const nextRev = occ.rev + 1;
    await tx
      .update(occasion)
      .set({ state: "CLOSED", rev: nextRev, updatedAt: now })
      .where(eq(occasion.id, occasionId));

    await tx
      .update(session)
      .set({ revokedAt: now })
      .where(and(eq(session.occasionId, occasionId), isNull(session.revokedAt)));

    return { closed: true, state: "CLOSED" as const, rev: nextRev };
  });
}

/**
 * Transitions a STALE, UNRESOLVED, or NEEDS_EVIDENCE occasion back to READY_TO_PLAN for repair.
 * Clears currentPlanId and batchId under an occasion row lock while bumping rev.
 */
export async function repairOccasion(
  occasionId: string,
  actorMemberId: string,
  expectedRev: number,
) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1)
      .for("update");

    if (!occ) throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    if (occ.rev !== expectedRev) throw new AppError(409, "CONFLICT", "Occasion revision mismatch.");

    const [host] = await tx
      .select({ id: member.id })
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

    if (!host) throw new AppError(403, "ACCESS_DENIED", "Only the active host can start repair.");
    if (!["STALE", "UNRESOLVED", "NEEDS_EVIDENCE"].includes(occ.state)) {
      throw new AppError(409, "CONFLICT", "This occasion does not require repair.");
    }

    const nextRev = occ.rev + 1;
    await tx
      .update(occasion)
      .set({
        state: "READY_TO_PLAN",
        currentPlanId: null,
        batchId: null,
        rev: nextRev,
        lockedRoster: false,
        updatedAt: new Date(),
      })
      .where(eq(occasion.id, occasionId));

    return { repaired: true, state: "READY_TO_PLAN" as const, rev: nextRev };
  });
}

/**
 * Revokes the caller's active session row in PostgreSQL for logout.
 * Safe and idempotent if the session was already revoked.
 */
export async function logoutSession(sessionId: string, memberId: string) {
  await getDb()
    .update(session)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(session.id, sessionId),
        eq(session.memberId, memberId),
        isNull(session.revokedAt),
      ),
    );
  return { loggedOut: true };
}
