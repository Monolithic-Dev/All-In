import { z } from "zod";
import { registerFixtureEvidence } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const evidenceSchema = z.object({
  facts: z
    .array(
      z.object({
        category: z.enum([
          "MENU",
          "CHARGE",
          "ROUTE",
          "SLOT",
          "CAPACITY",
          "DIET",
        ]),
        evidenceRef: z.string().trim().min(2).max(160),
        payload: z.record(z.unknown()),
      }),
    )
    .min(1)
    .max(50),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    await requireActor(id);
    const body = await parseJsonBody(request, evidenceSchema);
    const result = await registerFixtureEvidence(id, body.facts);
    return jsonResponse(result, 201, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
