import { getSharedView } from "@/domains/occasions/service";
import { requireActor } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    const { id } = await context.params;
    await requireActor(id);
    const shared = await getSharedView(id);
    return jsonResponse(shared, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
