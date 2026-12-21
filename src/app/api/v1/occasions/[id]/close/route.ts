/**
 * @file API handler for host-only occasion closing (`POST /occasions/:id/close`).
 * Usage: Enforces Same-Origin, HOST RBAC, X-CSRF-Token, and expectedRev, returning 204 No Content.
 */
import { z } from "zod";
import { closeOccasion } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor, requireHost, SESSION_COOKIE_NAME } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  noContentResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const uuidSchema = z.string().uuid();

const schema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
  })
  .strict();

/**
 * Closes the occasion permanently after verifying HOST role and expectedRev.
 * Returns HTTP 204 No Content with no-store and no-referrer headers.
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
    await closeOccasion(parsedId.data, actor.memberId, body.expectedRev);
    const response = noContentResponse(requestId);
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
