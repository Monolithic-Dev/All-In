/**
 * @file API handler for explicit proposal creation (`POST /api/v1/occasions/:id/proposals`).
 * Usage: Enforces HOST role, Same-Origin, X-CSRF-Token, expectedRev, and candidateId to
 * create an HMAC-signed plan and per-member encrypted assignments.
 */
import { z } from "zod";
import { proposeCandidate } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const uuidSchema = z.string().uuid();

const proposeSchema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
    candidateId: z.string().uuid(),
  })
  .strict();

/**
 * Promotes a solved candidate handle into an active HMAC-sealed plan proposal.
 * Returns 201 `{ data: { planId, rev, validUntil, state }, requestId }`.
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
    if (actor.role !== "HOST") {
      throw new AppError(403, "ACCESS_DENIED", "Only the host can create a proposal.");
    }
    const body = await parseJsonBody(request, proposeSchema);
    const result = await proposeCandidate(
      parsedId.data,
      actor.memberId,
      body.expectedRev,
      body.candidateId,
    );
    return okResponse(result, 201, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
