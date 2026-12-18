import { getSimulatedReceipt, issueSimulatedReceipt } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  AppError,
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
    const idempotencyKey = request.headers.get("idempotency-key")?.trim();
    if (!idempotencyKey || idempotencyKey.length < 8) {
      throw new AppError(
        400,
        "IDEMPOTENCY_KEY_REQUIRED",
        "Idempotency-Key header (min 8 chars) is required.",
      );
    }
    const result = await issueSimulatedReceipt(
      id,
      actor.memberId,
      idempotencyKey,
    );
    return jsonResponse(result, 201, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    const { id } = await context.params;
    await requireActor(id);
    return jsonResponse(await getSimulatedReceipt(id), 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
