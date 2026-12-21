import { z } from "zod";
import { getFixtureRestaurantDetails } from "@/adapters/mcp/fixtureAdapter";
import { callSwiggyReadTool } from "@/adapters/mcp/swiggyClient";
import { normalizeSwiggyRestaurant } from "@/adapters/mcp/swiggyNormalize";
import { getSwiggyAccessToken } from "@/server/auth/swiggy";
import { getEnv } from "@/server/env";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import { AppError, errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { requireUser } from "@/server/http/userAuth";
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

    const env = getEnv();
    if (env.APP_MODE !== "FIXTURE" && process.env.ALLOW_PROVIDER_READ === "true") {
      const user = await requireUser().catch(() => null);
      const accessToken = user ? await getSwiggyAccessToken(user.id) : null;
      if (accessToken) {
        const result = await callSwiggyReadTool(
          "get_restaurant_details",
          { restaurantId: body.restaurantId },
          accessToken,
        );
        if (result) {
          const root = result as Record<string, unknown>;
          const candidate =
            (root.structuredContent as Record<string, unknown> | undefined)?.data ??
            root.structuredContent ??
            result;
          const normalized = normalizeSwiggyRestaurant(candidate) ?? candidate;
          return jsonResponse({ source: "SWIGGY_MCP", capacityConfirmed: false, restaurant: normalized }, 200, requestId);
        }
      }
    }

    if (env.APP_MODE === "FIXTURE") {
      const restaurant = getFixtureRestaurantDetails(body.restaurantId);
      if (!restaurant) throw new AppError(404, "VENUE_NOT_FOUND", "Venue not found.");
      return jsonResponse({ source: "FIXTURE", capacityConfirmed: false, restaurant }, 200, requestId);
    }
    throw new AppError(503, "MCP_UNAVAILABLE", "Live Swiggy Dineout discovery is unavailable.");
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
