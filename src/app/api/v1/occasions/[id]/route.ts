import { purgeOccasion } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    const result = await purgeOccasion(id, actor.memberId);
    return jsonResponse(result, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
