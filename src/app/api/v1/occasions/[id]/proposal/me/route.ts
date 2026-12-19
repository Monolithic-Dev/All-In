/**
 * @file API handler for reading the actor's own proposal assignment (`GET /proposal/me`).
 * Usage: Returns `{ data: OwnProposal | null, requestId }` scoped strictly to the session member.
 */
import { z } from "zod";
import { getOwnProposalView } from "@/domains/occasions/service";
import { requireActor } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";

const uuidSchema = z.string().uuid();

/**
 * Reads the authenticated participant's decrypted meal/cost proposal breakdown or null.
 * Never exposes peer meals, budgets, or aggregate approval counts.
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
    const actor = await requireActor(parsedId.data, request);
    const ownProposal = await getOwnProposalView(parsedId.data, actor.memberId);
    return okResponse(ownProposal, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
