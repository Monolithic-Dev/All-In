/**
 * @file Invite issuance, redemption, and participant withdrawal domain operations.
 * Usage: Re-exported via `src/domains/occasions/service.ts` for invite and membership endpoints.
 */
import { randomUUID } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  approval,
  assignment,
  invite,
  member,
  occasion,
  plan,
  privateInput,
  session,
  simReceipt,
} from "@/server/db/schema";
import { AppError } from "@/server/http/response";
import { deriveCsrfToken, generateToken, sha256 } from "@/server/security/crypto";

export interface RedeemInviteInput {
  token: string;
  adultConsent: boolean;
}

/**
 * Issues a single-use invite token scoped to an unlocked occasion for the active HOST.
 * Stores only the SHA-256 hash in Postgres and returns the raw token once to the host.
 */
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

/**
 * Redeems a single-use invite token with explicit adult consent, minting a MEMBER session.
 * Rejects expired, revoked, already redeemed, locked, or full-roster occasions atomically.
 */
export async function redeemInvite(input: RedeemInviteInput) {
  if (!input.adultConsent) {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "Adult consent is required to redeem an invite.",
    );
  }

  const db = getDb();
  const tokenHash = sha256(input.token);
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
      .limit(1)
      .for("update");

    if (!inv) {
      throw new AppError(400, "INVALID_INPUT", "Invite is invalid or expired.");
    }

    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, inv.occasionId))
      .limit(1)
      .for("update");

    if (!occ) {
      throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    }
    if (occ.expiresAt <= now) {
      throw new AppError(410, "EXPIRED", "Occasion has expired.");
    }
    if (occ.lockedRoster) {
      throw new AppError(409, "CONFLICT", "Roster is locked.");
    }

    const activeMembers = await tx
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.occasionId, occ.id), eq(member.status, "ACTIVE")));

    if (activeMembers.length >= occ.targetSize) {
      throw new AppError(409, "CONFLICT", "Occasion has reached target size.");
    }

    const memberId = randomUUID();
    const sessionId = randomUUID();
    const { raw: sessionToken, hash: sessionHash } = generateToken();
    const csrf = deriveCsrfToken(sessionToken);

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
      rev: occ.rev,
      csrf,
      role: "MEMBER" as const,
      sessionToken,
      expiresAt: occ.expiresAt.toISOString(),
    };
  });
}

/**
 * Withdraws a non-host participant, revoking their sessions and erasing their private input.
 * Marks the occasion STALE so any previously proposed plan must be re-solved.
 */
export async function withdrawMember(
  occasionId: string,
  memberId: string,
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

    const [m] = await tx
      .select()
      .from(member)
      .where(and(eq(member.occasionId, occasionId), eq(member.id, memberId)))
      .limit(1);

    if (!m) {
      throw new AppError(404, "NOT_FOUND", "Member not found.");
    }
    if (m.role === "HOST") {
      throw new AppError(
        409,
        "CONFLICT",
        "Host cannot withdraw; close or purge the occasion instead.",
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
      .delete(assignment)
      .where(eq(assignment.memberId, memberId));

    await tx
      .delete(approval)
      .where(eq(approval.memberId, memberId));

    await tx
      .update(plan)
      .set({ state: "SUPERSEDED" })
      .where(and(eq(plan.occasionId, occasionId), eq(plan.state, "ACTIVE")));

    await tx
      .update(simReceipt)
      .set({ supersededAt: now })
      .where(and(eq(simReceipt.occasionId, occasionId), isNull(simReceipt.supersededAt)));

    await tx
      .update(occasion)
      .set({
        state: "STALE",
        currentPlanId: null,
        rev: occ.rev + 1,
        updatedAt: now,
      })
      .where(eq(occasion.id, occasionId));

    return { withdrawn: true };
  });
}
