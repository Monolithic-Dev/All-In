import { z } from "zod";
import { getFixtureRestaurantDetails } from "@/adapters/mcp/fixtureAdapter";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import { AppError, errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const schema = z.object({ restaurantId: z.string().min(1) });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    if (actor.role !== "HOST") throw new AppError(403, "FORBIDDEN", "Only the host can inspect venues.");
    const body = await parseJsonBody(request, schema);
    const restaurant = getFixtureRestaurantDetails(body.restaurantId);
    if (!restaurant) throw new AppError(404, "VENUE_NOT_FOUND", "Venue not found.");
    return jsonResponse({ source: "FIXTURE", capacityConfirmed: false, restaurant }, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
