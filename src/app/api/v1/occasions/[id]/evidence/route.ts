import { registerLocalMcpEvidence } from "@/domains/occasions/service";
import { assertCsrf, assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  okResponse,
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
    if (actor.role !== "HOST") throw new AppError(403, "FORBIDDEN", "Only the host can register evidence.");
    assertCsrf(request, actor.csrf);
    const result = await registerLocalMcpEvidence(id);
    return okResponse(result, 201, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
