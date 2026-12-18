import { issueSimulatedReceipt } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import { AppError, errorResponse, getRequestId, jsonResponse } from "@/server/http/response";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    const key = request.headers.get("idempotency-key")?.trim();
    if (!key || key.length < 8) throw new AppError(400, "IDEMPOTENCY_KEY_REQUIRED", "Idempotency-Key header (min 8 chars) is required.");
    return jsonResponse(await issueSimulatedReceipt(id, actor.memberId, key), 201, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
