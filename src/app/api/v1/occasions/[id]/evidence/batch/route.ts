/**
 * @file API handler for creating immutable fixture evidence batches (`POST /evidence/batch`).
 * Usage: Enforces HOST role, Same-Origin, X-CSRF-Token, and OpenAPI BatchRequest validation.
 */
import { z } from "zod";
import { createEvidenceBatch } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const uuidSchema = z.string().uuid();

const batchRequestSchema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
    fixtureRefs: z
      .array(z.string().trim().min(1).max(80))
      .min(1)
      .max(210)
      .refine((refs) => new Set(refs).size === refs.length, {
        message: "fixtureRefs must be unique.",
      }),
  })
  .strict();

/**
 * Persists an immutable synthetic fact batch for the occasion and returns 201 BatchResult.
 * Restricted to the active HOST with valid X-CSRF-Token and matching expectedRev.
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
      throw new AppError(403, "ACCESS_DENIED", "Only the host can register evidence.");
    }
    const body = await parseJsonBody(request, batchRequestSchema);
    const result = await createEvidenceBatch(
      parsedId.data,
      body.expectedRev,
      body.fixtureRefs,
    );
    return okResponse(result, 201, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
