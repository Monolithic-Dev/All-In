import { z } from "zod";
import { submitConsent } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const consentSchema = z.object({
  rev: z.number().int().positive(),
  decision: z.enum(["ACCEPT", "DECLINE"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    const body = await parseJsonBody(request, consentSchema);
    const result = await submitConsent(
      id,
      actor.memberId,
      body.rev,
      body.decision,
    );
    return jsonResponse(result, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
