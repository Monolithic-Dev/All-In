/**
 * @file API handler for recording a member's version-bound proposal decision.
 * Usage: Enforces Same-Origin, auth, X-CSRF-Token, expectedRev, and ACCEPT/DECLINE decision.
 */
import { z } from "zod";
import { submitConsent } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const uuidSchema = z.string().uuid();

const decisionSchema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
    decision: z.enum(["ACCEPT", "DECLINE"]),
  })
  .strict();

/**
 * Submits ACCEPT or DECLINE for a specific planId and returns `{ data: DecisionResult, requestId }`.
 * Transitions the occasion to READY_SIM only on unanimous active-member acceptance.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; planId: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id: rawId, planId: rawPlanId } = await context.params;
    const parsedId = uuidSchema.safeParse(rawId);
    const parsedPlanId = uuidSchema.safeParse(rawPlanId);
    if (!parsedId.success || !parsedPlanId.success) {
      throw new AppError(400, "INVALID_INPUT", "Invalid occasion or plan ID.");
    }
    const actor = await requireActor(parsedId.data, request);
    const body = await parseJsonBody(request, decisionSchema);
    const result = await submitConsent(
      parsedId.data,
      actor.memberId,
      body.expectedRev,
      body.decision,
      parsedPlanId.data,
    );
    return okResponse(
      {
        state: result.state,
        rev: result.rev,
        decision: result.decision,
      },
      200,
      requestId,
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
