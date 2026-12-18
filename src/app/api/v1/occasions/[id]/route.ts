/**
 * @file API handler for session-scoped occasion reads (`GET`) and host purge (`DELETE`).
 * Usage: Enforces session membership via `requireActor` before returning the zero-leak Shared DTO
 * or deleting an expired/aborted occasion on `/api/v1/occasions/:id`.
 */
import { z } from "zod";
import { getSharedView, purgeOccasion } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  jsonResponse,
  okResponse,
} from "@/server/http/response";

const uuidSchema = z.string().uuid();

/**
 * Validates and extracts a UUID occasion path parameter or throws 400 INVALID_INPUT.
 * Prevents malformed route IDs from triggering downstream PostgreSQL UUID cast errors.
 */
async function parseOccasionId(
  params: Promise<{ id: string }>,
): Promise<string> {
  const { id } = await params;
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    throw new AppError(400, "INVALID_INPUT", "Invalid occasion ID.");
  }
  return parsed.data;
}

/**
 * Reads the zero-leak OpenAPI Shared DTO for an authenticated active member or host.
 * Returns `{ data: Shared, requestId }` with no private counts or approval tallies.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    const id = await parseOccasionId(context.params);
    await requireActor(id);
    const shared = await getSharedView(id);
    return okResponse(shared, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

/**
 * Purges an occasion and all cascaded member/session/private rows on host request.
 * Enforces Same-Origin check and active session membership prior to deletion.
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const id = await parseOccasionId(context.params);
    const actor = await requireActor(id, request);
    const result = await purgeOccasion(id, actor.memberId);
    return jsonResponse(result, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
