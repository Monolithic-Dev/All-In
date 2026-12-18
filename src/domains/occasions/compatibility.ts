import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import { invite, member, occasion, session } from "@/server/db/schema";
import { AppError } from "@/server/http/response";

export async function revokeInvite(occasionId: string, actorMemberId: string, inviteId: string) {
  const db = getDb();
  const [host] = await db.select({ id: member.id }).from(member).where(and(eq(member.occasionId, occasionId), eq(member.id, actorMemberId), eq(member.role, "HOST"), eq(member.status, "ACTIVE"))).limit(1);
  if (!host) throw new AppError(403, "FORBIDDEN", "Only the active host can revoke invites.");
  const [updated] = await db.update(invite).set({ revokedAt: new Date() }).where(and(eq(invite.id, inviteId), eq(invite.occasionId, occasionId), isNull(invite.revokedAt), isNull(invite.redeemedAt))).returning({ id: invite.id });
  if (!updated) throw new AppError(404, "INVITE_NOT_FOUND", "Invite not found or already used.");
  return { revoked: true };
}

export async function closeOccasion(occasionId: string, actorMemberId: string, expectedRev: number) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [occ] = await tx.select().from(occasion).where(eq(occasion.id, occasionId)).limit(1);
    if (!occ) throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
    if (occ.rev !== expectedRev) throw new AppError(409, "STALE_REVISION", "Occasion revision mismatch.");
    const [host] = await tx.select({ id: member.id }).from(member).where(and(eq(member.occasionId, occasionId), eq(member.id, actorMemberId), eq(member.role, "HOST"), eq(member.status, "ACTIVE"))).limit(1);
    if (!host) throw new AppError(403, "FORBIDDEN", "Only the active host can close an outing.");
    const nextRev = occ.rev + 1;
    await tx.update(occasion).set({ state: "CLOSED", rev: nextRev, updatedAt: new Date() }).where(eq(occasion.id, occasionId));
    return { closed: true, state: "CLOSED" as const, rev: nextRev };
  });
}

export async function repairOccasion(occasionId: string, actorMemberId: string, expectedRev: number) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [occ] = await tx.select().from(occasion).where(eq(occasion.id, occasionId)).limit(1);
    if (!occ) throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
    if (occ.rev !== expectedRev) throw new AppError(409, "STALE_REVISION", "Occasion revision mismatch.");
    const [host] = await tx.select({ id: member.id }).from(member).where(and(eq(member.occasionId, occasionId), eq(member.id, actorMemberId), eq(member.role, "HOST"), eq(member.status, "ACTIVE"))).limit(1);
    if (!host) throw new AppError(403, "FORBIDDEN", "Only the active host can start repair.");
    if (!["STALE", "UNRESOLVED", "NEEDS_EVIDENCE"].includes(occ.state)) throw new AppError(409, "REPAIR_NOT_REQUIRED", "This occasion does not require repair.");
    const nextRev = occ.rev + 1;
    await tx.update(occasion).set({ state: "READY_TO_PLAN", currentPlanId: null, batchId: null, rev: nextRev, lockedRoster: false, updatedAt: new Date() }).where(eq(occasion.id, occasionId));
    return { repaired: true, state: "READY_TO_PLAN" as const, rev: nextRev };
  });
}

export async function logoutSession(sessionId: string, memberId: string) {
  await getDb().update(session).set({ revokedAt: new Date() }).where(and(eq(session.id, sessionId), eq(session.memberId, memberId), isNull(session.revokedAt)));
  return { loggedOut: true };
}
