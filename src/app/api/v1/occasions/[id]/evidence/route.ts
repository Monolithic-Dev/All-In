import { registerLocalMcpEvidence } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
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
    await requireActor(id, request);
    const result = await registerLocalMcpEvidence(id);
    return jsonResponse(result, 201, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
