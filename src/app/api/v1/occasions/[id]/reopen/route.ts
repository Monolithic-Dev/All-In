/**
 * @file API handler for reopening an occasion back to COLLECTING (`POST /occasions/:id/reopen`).
 * Usage: Enforces Same-Origin, HOST RBAC, X-CSRF-Token, and expectedRev, superseding plans.
 */
import { z } from "zod";
import { reopenOccasion } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor, requireHost } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const uuidSchema = z.string().uuid();

const schema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
  })
  .strict();

/**
 * Reopens a frozen or post-plan occasion to COLLECTING and returns `{ data: Shared, requestId }`.
 * Rejects non-HOST callers with 403 ACCESS_DENIED.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id: rawId } = await context.params;
    const parsedId = uuidSchema.safeParse(rawId);
    if (!parsedId.success) {
      throw new AppError(400, "INVALID_INPUT", "Invalid occasion ID.");
    }
    const actor = await requireActor(parsedId.data, request);
    requireHost(actor);
    const body = await parseJsonBody(request, schema);
    const shared = await reopenOccasion(
      parsedId.data,
      actor.memberId,
      body.expectedRev,
    );
    return okResponse(shared, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
