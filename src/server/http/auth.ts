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
import { getEnv } from "../env";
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
 * Extracts the session cookie token from the request Cookie header or Next.js cookies().
 * Safely returns undefined outside Next.js request scopes during unit test execution.
 */
async function readSessionCookie(request?: Request): Promise<string | undefined> {
  const cookieHeader = request?.headers.get("cookie");
  if (cookieHeader) {
    for (const part of cookieHeader.split(";")) {
      const [name, ...rest] = part.trim().split("=");
      if (name === SESSION_COOKIE_NAME) {
        return rest.join("=").trim() || undefined;
      }
    }
  }
  try {
    const cookieStore = await cookies();
    return cookieStore.get(SESSION_COOKIE_NAME)?.value;
  } catch {
    return undefined;
  }
}

/**
 * Verifies that every state-changing request carries an Origin header matching Host or APP_ORIGIN.
 * Denies missing, malformed, or cross-origin requests with HTTP 403 before DB or body work.
 */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) {
    throw new AppError(403, "ACCESS_DENIED", "Origin header is required.");
  }

  let receivedOrigin: string;
  try {
    receivedOrigin = new URL(origin).origin;
  } catch {
    throw new AppError(403, "ACCESS_DENIED", "Invalid origin header.");
  }

  let requestOrigin: string | undefined;
  try {
    requestOrigin = new URL(request.url).origin;
  } catch {
    requestOrigin = undefined;
  }

  const requestHost = request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  let hostOrigin: string | undefined;
  if (requestHost) {
    const protocol = forwardedProto === "http" || forwardedProto === "https"
      ? `${forwardedProto}:`
      : requestOrigin
        ? new URL(requestOrigin).protocol
        : undefined;
    if (protocol) hostOrigin = `${protocol}//${requestHost}`;
  }

  const configuredOrigin = new URL(getEnv().APP_ORIGIN).origin;
  if (
    receivedOrigin !== configuredOrigin &&
    receivedOrigin !== requestOrigin &&
    receivedOrigin !== hostOrigin
  ) {
    throw new AppError(403, "ACCESS_DENIED", "Origin mismatch.");
  }
}

/**
 * Blocks bootstrapping or redeeming into a new occasion while an active session exists.
 * Prevents silently overwriting or stranding an existing active occasion cookie (T49).
 */
export async function assertNoActiveSession(request?: Request): Promise<void> {
  const rawToken = await readSessionCookie(request);
  if (!rawToken) {
    return;
  }

  const tokenHash = sha256(rawToken);
  const db = getDb();
  const now = new Date();

  const rows = await db
    .select({ id: session.id })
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
        isNull(session.revokedAt),
        gt(session.expiresAt, now),
        eq(member.status, "ACTIVE"),
      ),
    )
    .limit(1);

  if (rows.length > 0) {
    throw new AppError(
      409,
      "CONFLICT",
      "An active session already exists. Leave or close it before starting another.",
    );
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
 * Verifies that the authenticated actor holds the HOST role or throws 403 ACCESS_DENIED.
 * Used on host-only routes before executing domain mutations.
 */
export function requireHost(actor: ActorContext): void {
  if (actor.role !== "HOST") {
    throw new AppError(
      403,
      "ACCESS_DENIED",
      "Only the host can perform this action.",
    );
  }
}

/**
 * Ensures an authenticated session belongs to the requested occasion or throws 404 NOT_FOUND.
 * Prevents cross-occasion probing from leaking existence via 401/403 status differences.
 */
export function assertActorInOccasion(
  actorOccasionId: string,
  requestedOccasionId: string,
): void {
  if (actorOccasionId !== requestedOccasionId) {
    throw new AppError(404, "NOT_FOUND", "Occasion not found.");
  }
}

/**
 * Resolves and validates the active occasion session cookie and active member record.
 * Returns 401 when unauthenticated/revoked and 404 when scoped to a different occasion.
 */
export async function requireActor(occasionId: string, request?: Request): Promise<ActorContext> {
  const rawToken = await readSessionCookie(request);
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
        isNull(session.revokedAt),
        gt(session.expiresAt, now),
      ),
    )
    .limit(1);

  const actor = rows[0];
  if (!actor || actor.status !== "ACTIVE") {
    throw new AppError(401, "UNAUTHORIZED", "Invalid or expired session.");
  }

  assertActorInOccasion(actor.occasionId, occasionId);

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
