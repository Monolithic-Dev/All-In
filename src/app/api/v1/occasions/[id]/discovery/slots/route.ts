import { z } from "zod";
import { getFixtureRestaurantSlots } from "@/adapters/mcp/fixtureAdapter";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import { AppError, errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const schema = z.object({
  restaurantId: z.string().min(1),
  startIso: z.string().datetime(),
  endIso: z.string().datetime(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    if (actor.role !== "HOST") throw new AppError(403, "FORBIDDEN", "Only the host can check slots.");
    const body = await parseJsonBody(request, schema);
    const slots = getFixtureRestaurantSlots(body.restaurantId, body.startIso, body.endIso);
    if (!slots) throw new AppError(404, "VENUE_NOT_FOUND", "Venue not found.");
    return jsonResponse({ source: "FIXTURE", capacityConfirmed: false, ...slots }, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
