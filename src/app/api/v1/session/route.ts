/**
 * @file API handler for session logout (`DELETE /api/v1/session`).
 * Usage: Revokes the active DB session, clears the HttpOnly session cookie, and returns 204.
 */
import { logoutSession } from "@/domains/occasions/service";
import {
  assertCsrf,
  assertSameOrigin,
  requireSessionActor,
  SESSION_COOKIE_NAME,
} from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
  noContentResponse,
} from "@/server/http/response";

/**
 * Returns minimal metadata for the caller's active occasion session cookie,
 * or `{ active: false }` when none exists. Exposes zero private inputs.
 */
export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    const actor = await requireSessionActor(request).catch(() => null);
    if (!actor) {
      return jsonResponse({ active: false }, 200, requestId);
    }
    return jsonResponse(
      {
        active: true,
        occasionId: actor.occasionId,
        memberId: actor.memberId,
        role: actor.role,
        csrf: actor.csrf,
      },
      200,
      requestId,
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

/**
 * Logs out the active occasion session by revoking its DB row and deleting the cookie.
 * Returns HTTP 204 No Content matching OpenAPI 3.1.
 */
export async function DELETE(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const actor = await requireSessionActor(request);
    assertCsrf(request, actor.csrf);
    await logoutSession(actor.sessionId, actor.memberId);
    const response = noContentResponse(requestId);
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
