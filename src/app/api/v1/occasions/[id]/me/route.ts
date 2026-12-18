import { z } from "zod";
import { getMeView, upsertMyConstraints, withdrawMember } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const constraintsSchema = z.object({
  budgetMaxPaise: z.number().int().min(100).max(10_000_000),
  dietaryTags: z.array(z.string().trim().min(1).max(32)).max(10),
  timeWindowStartIso: z.string().datetime(),
  timeWindowEndIso: z.string().datetime(),
  adultConsentConfirmed: z.literal(true),
  expectedRev: z.number().int().positive().optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    const me = await getMeView(id, actor.memberId);
    return jsonResponse(me, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    const body = await parseJsonBody(request, constraintsSchema);
    const result = await upsertMyConstraints(id, actor.memberId, body, body.expectedRev);
    return jsonResponse(result, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    return jsonResponse(await withdrawMember(id, actor.memberId), 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
