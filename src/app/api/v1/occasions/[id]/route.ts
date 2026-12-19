/**
 * @file API handler for session-scoped occasion reads (`GET`), edits (`PATCH`), and purge (`DELETE`).
 * Usage: Enforces session membership, HOST RBAC on writes, and D09 frozen-edit resets.
 */
import { z } from "zod";
import {
  getSharedView,
  patchOccasion,
  purgeOccasion,
} from "@/domains/occasions/service";
import { assertSameOrigin, requireActor, requireHost } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  jsonResponse,
  okResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";
import { parseOffsetInstant } from "@/shared/time";

const uuidSchema = z.string().uuid();

const offsetIsoSchema = z.string().refine((value) => {
  try {
    parseOffsetInstant(value);
    return true;
  } catch {
    return false;
  }
}, "Must be an ISO-8601 timestamp with explicit timezone offset.");

const patchOccasionSchema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
    title: z.string().trim().min(1).max(80).optional(),
    areaLabel: z.string().trim().min(1).max(80).optional(),
    targetSize: z.number().int().min(2).max(12).optional(),
    startAt: offsetIsoSchema.optional(),
    originalLabel: z.string().trim().min(1).max(80).nullable().optional(),
    originalStart: offsetIsoSchema.nullable().optional(),
    approvedContext: z.literal(true).optional(),
  })
  .strict();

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
 * Applies host metadata updates and resets frozen/proposed plans back to COLLECTING (D09).
 * Returns `{ data: Shared, requestId }` with bumped rev.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const id = await parseOccasionId(context.params);
    const actor = await requireActor(id, request);
    requireHost(actor);
    const body = await parseJsonBody(request, patchOccasionSchema);
    const shared = await patchOccasion(id, actor.memberId, body);
    return okResponse(shared, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

/**
 * Purges an occasion and all cascaded member/session/private rows on host request.
 * Enforces Same-Origin check and active host membership prior to deletion.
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
    requireHost(actor);
    const result = await purgeOccasion(id, actor.memberId);
    return jsonResponse(result, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
