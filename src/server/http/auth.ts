/**
 * @file Session cookie authentication, Same-Origin verification, and CSRF token validation.
 * Usage: Import `requireActor`, `assertSameOrigin`, and `assertCsrf` in /api/v1 route handlers
 * to enforce occasion-scoped membership and double-submit HMAC CSRF protection.
 */
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "../db";
import { member, session } from "../db/schema";
import { AppError } from "./response";
import { deriveCsrfToken, sha256 } from "../security/crypto";

export const SESSION_COOKIE_NAME = "allin_session";

export interface ActorContext {
  sessionId: string;
  occasionId: string;
  memberId: string;
  role: "HOST" | "MEMBER";
  csrf: string;
}

/**
 * Verifies that any browser-supplied Origin header matches the request Host header.
 * Blocks cross-origin state-changing requests before body parsing or DB work.
 */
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

/**
 * Verifies the X-CSRF-Token header in constant time against the actor's session CSRF token.
 * Rejects missing or mismatched tokens with HTTP 403 ACCESS_DENIED.
 */
export function assertCsrf(request: Request, expectedCsrf: string): void {
  const provided = request.headers.get("x-csrf-token")?.trim();
  if (!provided) {
    throw new AppError(403, "ACCESS_DENIED", "Missing CSRF token.");
  }
  const actualBuf = Buffer.from(provided, "utf8");
  const expectedBuf = Buffer.from(expectedCsrf, "utf8");
  if (
    actualBuf.length !== expectedBuf.length ||
    !timingSafeEqual(actualBuf, expectedBuf)
  ) {
    throw new AppError(403, "ACCESS_DENIED", "Invalid CSRF token.");
  }
}

/**
 * Resolves and validates the active occasion session cookie and active member record.
 * Returns the actor's occasion/member identity, role, and derived session CSRF token.
 */
export async function requireActor(occasionId: string, request?: Request): Promise<ActorContext> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    throw new AppError(401, "UNAUTHORIZED", "Missing session cookie.");
  }
  if (request && request.method !== "GET") assertCsrf(request, deriveCsrfToken(rawToken));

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
    csrf: deriveCsrfToken(rawToken),
  };
}

export async function requireSessionActor(request?: Request): Promise<ActorContext> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) throw new AppError(401, "UNAUTHORIZED", "Missing session cookie.");
  if (request && request.method !== "GET") assertCsrf(request, deriveCsrfToken(rawToken));
  const rows = await getDb().select({ sessionId: session.id, occasionId: session.occasionId, memberId: session.memberId, role: member.role, status: member.status }).from(session).innerJoin(member, and(eq(member.occasionId, session.occasionId), eq(member.id, session.memberId))).where(and(eq(session.tokenHash, sha256(rawToken)), isNull(session.revokedAt), gt(session.expiresAt, new Date()))).limit(1);
  const actor = rows[0];
  if (!actor || actor.status !== "ACTIVE") throw new AppError(401, "UNAUTHORIZED", "Invalid or expired session.");
  return { sessionId: actor.sessionId, occasionId: actor.occasionId, memberId: actor.memberId, role: actor.role, csrf: deriveCsrfToken(rawToken) };
}
