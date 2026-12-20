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
  noContentResponse,
} from "@/server/http/response";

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
