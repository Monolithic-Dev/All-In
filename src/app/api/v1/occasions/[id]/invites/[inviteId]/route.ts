import { revokeInvite } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";

export async function DELETE(request: Request, context: { params: Promise<{ id: string; inviteId: string }> }) {
  const requestId = getRequestId(request);
  try { assertSameOrigin(request); const { id, inviteId } = await context.params; const actor = await requireActor(id, request); return jsonResponse(await revokeInvite(id, actor.memberId, inviteId), 200, requestId); } catch (error) { return errorResponse(error, requestId); }
}
