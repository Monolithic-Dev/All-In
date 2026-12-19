/**
 * @file API handler for deterministic candidate solving (`POST /api/v1/occasions/:id/solve`).
 * Usage: Enforces HOST role, Same-Origin, X-CSRF-Token, expectedRev, and batchId, returning
 * up to 3 opaque candidate handles without auto-proposing a plan.
 */
import { z } from "zod";
import { solveCandidates } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const uuidSchema = z.string().uuid();

const solveRequestSchema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
    batchId: z.string().uuid(),
  })
  .strict();

/**
 * Runs the deterministic solver for a frozen batch and returns up to 3 Candidate handles.
 * Never auto-creates a plan or exposes private member constraints.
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
      throw new AppError(403, "ACCESS_DENIED", "Only the host can run the solver.");
    }
    const body = await parseJsonBody(request, solveRequestSchema);
    const result = await solveCandidates(
      parsedId.data,
      body.expectedRev,
      body.batchId,
    );
    return okResponse(result, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
