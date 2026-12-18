import { getMeView } from "@/domains/occasions/service";
import { requireActor } from "@/server/http/auth";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    const me = await getMeView(id, actor.memberId);
    return jsonResponse({ memberId: me.memberId, myAssignment: me.myAssignment, myDecision: me.decision }, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
