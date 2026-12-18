import { logoutSession } from "@/domains/occasions/service";
import { assertCsrf, assertSameOrigin, requireSessionActor, SESSION_COOKIE_NAME } from "@/server/http/auth";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";

export async function DELETE(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const actor = await requireSessionActor();
    assertCsrf(request, actor.csrf);
    const result = await logoutSession(actor.sessionId, actor.memberId);
    const response = jsonResponse(result, 200, requestId);
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (error) { return errorResponse(error, requestId); }
}
