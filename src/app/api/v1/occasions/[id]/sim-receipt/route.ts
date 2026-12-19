/**
 * @file API handler for idempotent simulated receipt issuance (`POST /sim-receipt`).
 * Usage: Enforces HOST role, Same-Origin, X-CSRF-Token, UUID Idempotency-Key, and SimRequest.
 */
import { z } from "zod";
import { issueSimulatedReceipt } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const uuidSchema = z.string().uuid();

const simRequestSchema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
    planId: z.string().uuid(),
  })
  .strict();

/**
 * Issues a simulated SIM- receipt when unanimous consent is READY_SIM, or replays idempotently.
 * Returns 201 on fresh issuance and 200 on idempotent replay inside `{ data, requestId }`.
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
      throw new AppError(403, "ACCESS_DENIED", "Only the host can issue a simulated receipt.");
    }
    const rawKey = request.headers.get("idempotency-key")?.trim();
    const parsedKey = uuidSchema.safeParse(rawKey);
    if (!parsedKey.success) {
      throw new AppError(
        400,
        "INVALID_INPUT",
        "Idempotency-Key header must be a valid UUID.",
      );
    }
    const body = await parseJsonBody(request, simRequestSchema);
    const result = await issueSimulatedReceipt(
      parsedId.data,
      actor.memberId,
      parsedKey.data,
      body.expectedRev,
      body.planId,
    );
    return okResponse(
      {
        receiptId: result.receiptId,
        reference: result.reference,
        mode: result.mode,
        simulated: result.simulated,
        superseded: result.superseded,
        venueLabel: result.venueLabel,
        startAt: result.startAt,
        createdAt: result.createdAt,
      },
      result.idempotentReplay ? 200 : 201,
      requestId,
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
