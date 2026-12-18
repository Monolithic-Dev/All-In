import { cookies } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "../db";
import { member, session } from "../db/schema";
import { AppError } from "./response";
import { sha256 } from "../security/crypto";
import { computeCsrfToken } from "../security/crypto";
import { getEnv } from "../env";

export const SESSION_COOKIE_NAME = "allin_session";

export interface ActorContext {
  sessionId: string;
  occasionId: string;
  memberId: string;
  role: "HOST" | "MEMBER";
}

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) throw new AppError(403, "CSRF_ORIGIN_REQUIRED", "Origin header is required.");
  try {
    if (new URL(origin).origin !== getEnv().APP_ORIGIN) {
      throw new AppError(403, "CSRF_ORIGIN_MISMATCH", "Origin mismatch.");
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(403, "CSRF_INVALID_ORIGIN", "Invalid origin header.");
  }
}

export function assertCsrfToken(request: Request, sessionToken: string): void {
  const supplied = request.headers.get("x-csrf-token")?.trim();
  const expected = computeCsrfToken(sessionToken);
  if (!supplied || supplied.length !== expected.length || supplied !== expected) {
    throw new AppError(403, "CSRF_TOKEN_INVALID", "Invalid CSRF token.");
  }
}

export async function requireActor(occasionId: string, request?: Request): Promise<ActorContext> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    throw new AppError(401, "UNAUTHORIZED", "Missing session cookie.");
  }
  if (request && request.method !== "GET") assertCsrfToken(request, rawToken);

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

export async function requireSessionActor(request?: Request): Promise<ActorContext> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) throw new AppError(401, "UNAUTHORIZED", "Missing session cookie.");
  if (request && request.method !== "GET") assertCsrfToken(request, rawToken);
  const rows = await getDb().select({ sessionId: session.id, occasionId: session.occasionId, memberId: session.memberId, role: member.role, status: member.status }).from(session).innerJoin(member, and(eq(member.occasionId, session.occasionId), eq(member.id, session.memberId))).where(and(eq(session.tokenHash, sha256(rawToken)), isNull(session.revokedAt), gt(session.expiresAt, new Date()))).limit(1);
  const actor = rows[0];
  if (!actor || actor.status !== "ACTIVE") throw new AppError(401, "UNAUTHORIZED", "Invalid or expired session.");
  return { sessionId: actor.sessionId, occasionId: actor.occasionId, memberId: actor.memberId, role: actor.role };
}
