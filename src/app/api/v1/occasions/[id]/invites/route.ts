import { issueInvite } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor, requireHost } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    requireHost(actor);
    const result = await issueInvite(id, actor.memberId);
    return jsonResponse(result, 201, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
