/**
 * @file Compatibility handler delegating shared occasion reads to the zero-leak Shared DTO.
 * Usage: Serves legacy `/api/v1/occasions/:id/shared` callers safely using the `{ data, requestId }`
 * OpenAPI envelope without exposing confirmed input counts or approval tallies.
 */
import { getSharedView } from "@/domains/occasions/service";
import { requireActor } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";

/**
 * Returns the authenticated zero-leak Shared DTO wrapped in `{ data, requestId }`.
 * Mirrors `GET /api/v1/occasions/:id` so no endpoint exposes suppressed counts.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    const { id } = await context.params;
    await requireActor(id);
    const shared = await getSharedView(id);
    return okResponse(shared, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
