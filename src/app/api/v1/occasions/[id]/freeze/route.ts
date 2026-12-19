/**
 * @file API handler for host-only occasion roster freeze (`POST /api/v1/occasions/:id/freeze`).
 * Usage: Enforces Same-Origin, session auth, X-CSRF-Token, HOST role, expectedRev, full roster,
 * and confirmed inputs before transitioning occasion state to READY_TO_PLAN.
 */
import { z } from "zod";
import { freezeRoster } from "@/domains/occasions/service";
import {
  assertCsrf,
  assertSameOrigin,
  requireActor,
  requireHost,
} from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const uuidSchema = z.string().uuid();

const revisionSchema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
  })
  .strict();

/**
 * Freezes the occasion roster when all targetSize members have joined and confirmed inputs.
 * Returns `{ data: Shared, requestId }` or a generic conflict error without leaking counts.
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
    const id = parsedId.data;
    const actor = await requireActor(id, request);
    requireHost(actor);
    assertCsrf(request, actor.csrf);
    const body = await parseJsonBody(request, revisionSchema);
    const shared = await freezeRoster(id, actor.memberId, body.expectedRev);
    return okResponse(shared, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
