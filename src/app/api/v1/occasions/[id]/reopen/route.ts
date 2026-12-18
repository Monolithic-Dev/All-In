import { repairOccasion, getSharedView } from "@/domains/occasions/service";
import { assertCsrf, assertSameOrigin, requireActor } from "@/server/http/auth";
import { errorResponse, getRequestId, okResponse } from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";
import { z } from "zod";

const schema = z.object({ expectedRev: z.number().int().positive() }).strict();

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    if (actor.role !== "HOST") throw new Error("Only the host can reopen an occasion.");
    assertCsrf(request, actor.csrf);
    const body = await parseJsonBody(request, schema);
    await repairOccasion(id, actor.memberId, body.expectedRev);
    return okResponse(await getSharedView(id), 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
