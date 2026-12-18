import { z } from "zod";
import { submitConsent } from "@/domains/occasions/service";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import { AppError, errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const schema = z.object({ expectedRev: z.number().int().positive(), decision: z.enum(["ACCEPT", "DECLINE"]) });

export async function POST(request: Request, context: { params: Promise<{ id: string; planId: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id, planId } = await context.params;
    const actor = await requireActor(id, request);
    const body = await parseJsonBody(request, schema);
    const me = await getPlanId(id);
    if (me !== planId) throw new AppError(404, "PLAN_NOT_FOUND", "Plan not found.");
    return jsonResponse(await submitConsent(id, actor.memberId, body.expectedRev, body.decision), 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

async function getPlanId(occasionId: string) {
  const { getSharedView } = await import("@/domains/occasions/service");
  const shared = await getSharedView(occasionId);
  return shared.activePlan?.planId ?? null;
}
