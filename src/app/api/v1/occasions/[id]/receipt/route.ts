/**
 * @file API handler for simulated receipt read-back and compatibility issuance (`/receipt`).
 * Usage: Returns `{ data: Receipt | null, requestId }` on GET so page refreshes stay safe.
 */
import { z } from "zod";
import {
  getSimulatedReceipt,
  issueSimulatedReceipt,
} from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";

const uuidSchema = z.string().uuid();

/**
 * Compatibility POST handler delegating to issueSimulatedReceipt with Idempotency-Key check.
 * Wrapped in the standard `{ data, requestId }` envelope.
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
    const idempotencyKey = request.headers.get("idempotency-key")?.trim();
    if (!idempotencyKey || idempotencyKey.length < 8) {
      throw new AppError(
        400,
        "INVALID_INPUT",
        "Idempotency-Key header (min 8 chars) is required.",
      );
    }
    const result = await issueSimulatedReceipt(
      parsedId.data,
      actor.memberId,
      idempotencyKey,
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
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

/**
 * Reads the active simulated receipt for an authenticated participant or returns null.
 * Returns HTTP 200 `{ data: Receipt | null, requestId }` so refreshes never fail with 404.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    const { id: rawId } = await context.params;
    const parsedId = uuidSchema.safeParse(rawId);
    if (!parsedId.success) {
      throw new AppError(400, "INVALID_INPUT", "Invalid occasion ID.");
    }
    await requireActor(parsedId.data, request);
    const receipt = await getSimulatedReceipt(parsedId.data);
    if (!receipt) {
      return okResponse(null, 200, requestId);
    }
    return okResponse(
      {
        receiptId: receipt.receiptId,
        reference: receipt.reference,
        mode: receipt.mode,
        simulated: receipt.simulated,
        superseded: receipt.superseded,
        venueLabel: receipt.venueLabel,
        startAt: receipt.startAt,
        createdAt: receipt.createdAt,
      },
      200,
      requestId,
    );
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
