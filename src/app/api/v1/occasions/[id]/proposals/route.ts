import { z } from "zod";
import { runSolve } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import { AppError, errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const schema = z.object({ expectedRev: z.number().int().positive().optional() });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    if (actor.role !== "HOST") throw new AppError(403, "FORBIDDEN", "Only the host can create a proposal.");
    const body = await parseJsonBody(request, schema);
    if (body.expectedRev !== undefined) {
      const shared = await (await import("@/domains/occasions/service")).getSharedView(id);
      if (shared.rev !== body.expectedRev) throw new AppError(409, "STALE_REVISION", "Occasion revision mismatch.");
    }
    return jsonResponse(await runSolve(id), 201, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
