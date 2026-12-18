import { logoutSession } from "@/domains/occasions/service";
import { assertSameOrigin, requireSessionActor, SESSION_COOKIE_NAME } from "@/server/http/auth";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";

export async function DELETE(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const actor = await requireSessionActor(request);
    const result = await logoutSession(actor.sessionId, actor.memberId);
    const response = jsonResponse(result, 200, requestId);
    response.cookies.delete(SESSION_COOKIE_NAME);
    response.cookies.delete("allin_csrf");
    return response;
  } catch (error) { return errorResponse(error, requestId); }
}
