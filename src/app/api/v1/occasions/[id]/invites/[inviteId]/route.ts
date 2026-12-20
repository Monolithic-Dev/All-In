/**
 * @file API handler for revoking an unredeemed invite (`DELETE /occasions/:id/invites/:inviteId`).
 * Usage: Enforces Same-Origin, HOST role, X-CSRF-Token, and Revision { expectedRev }.
 */
import { z } from "zod";
import { revokeInvite } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor, requireHost } from "@/server/http/auth";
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
 * Revokes a pending invite token under HOST authorization and expectedRev verification.
 * Returns `{ data: { revoked: true }, requestId }`.
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; inviteId: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id: rawId, inviteId: rawInviteId } = await context.params;
    const parsedId = uuidSchema.safeParse(rawId);
    const parsedInviteId = uuidSchema.safeParse(rawInviteId);
    if (!parsedId.success || !parsedInviteId.success) {
      throw new AppError(400, "INVALID_INPUT", "Invalid occasion or invite ID.");
    }
    const actor = await requireActor(parsedId.data, request);
    requireHost(actor);
    const body = await parseJsonBody(request, revisionSchema);
    const result = await revokeInvite(
      parsedId.data,
      actor.memberId,
      parsedInviteId.data,
      body.expectedRev,
    );
    return okResponse(result, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
