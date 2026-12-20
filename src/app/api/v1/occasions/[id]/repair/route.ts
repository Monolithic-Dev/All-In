import { z } from "zod";
import { repairOccasion } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const schema = z.object({ expectedRev: z.number().int().positive() });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    const body = await parseJsonBody(request, schema);
    const data = await repairOccasion(id, actor.memberId, body.expectedRev);
    return jsonResponse({ data, requestId }, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
