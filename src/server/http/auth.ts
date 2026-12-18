import { cookies } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "../db";
import { member, session } from "../db/schema";
import { AppError } from "./response";
import { sha256 } from "../security/crypto";

export const SESSION_COOKIE_NAME = "allin_session";

export interface ActorContext {
  sessionId: string;
  occasionId: string;
  memberId: string;
  role: "HOST" | "MEMBER";
}

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) {
    return;
  }
  try {
    const originHost = new URL(origin).host;
    if (originHost !== host) {
      throw new AppError(403, "CSRF_ORIGIN_MISMATCH", "Origin mismatch.");
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(403, "CSRF_INVALID_ORIGIN", "Invalid origin header.");
  }
}

export async function requireActor(occasionId: string): Promise<ActorContext> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    throw new AppError(401, "UNAUTHORIZED", "Missing session cookie.");
  }

  const tokenHash = sha256(rawToken);
  const db = getDb();
  const now = new Date();

  const rows = await db
    .select({
      sessionId: session.id,
      occasionId: session.occasionId,
      memberId: session.memberId,
      role: member.role,
      status: member.status,
    })
    .from(session)
    .innerJoin(
      member,
      and(
        eq(member.occasionId, session.occasionId),
        eq(member.id, session.memberId),
      ),
    )
    .where(
      and(
        eq(session.tokenHash, tokenHash),
        eq(session.occasionId, occasionId),
        isNull(session.revokedAt),
        gt(session.expiresAt, now),
      ),
    )
    .limit(1);

  const actor = rows[0];
  if (!actor || actor.status !== "ACTIVE") {
    throw new AppError(401, "UNAUTHORIZED", "Invalid or expired session.");
  }

  return {
    sessionId: actor.sessionId,
    occasionId: actor.occasionId,
    memberId: actor.memberId,
    role: actor.role,
  };
}

export async function requireSessionActor(): Promise<ActorContext> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) throw new AppError(401, "UNAUTHORIZED", "Missing session cookie.");
  const rows = await getDb().select({ sessionId: session.id, occasionId: session.occasionId, memberId: session.memberId, role: member.role, status: member.status }).from(session).innerJoin(member, and(eq(member.occasionId, session.occasionId), eq(member.id, session.memberId))).where(and(eq(session.tokenHash, sha256(rawToken)), isNull(session.revokedAt), gt(session.expiresAt, new Date()))).limit(1);
  const actor = rows[0];
  if (!actor || actor.status !== "ACTIVE") throw new AppError(401, "UNAUTHORIZED", "Invalid or expired session.");
  return { sessionId: actor.sessionId, occasionId: actor.occasionId, memberId: actor.memberId, role: actor.role };
}
