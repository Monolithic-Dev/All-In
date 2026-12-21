import { z } from "zod";
import { searchFixtureRestaurants } from "@/adapters/mcp/fixtureAdapter";
import { callSwiggyReadTool } from "@/adapters/mcp/swiggyClient";
import { extractSwiggyRestaurants } from "@/adapters/mcp/swiggyNormalize";
import { getSwiggyAccessToken } from "@/server/auth/swiggy";
import { getEnv } from "@/server/env";
import { resolveAreaCoordinates } from "@/server/geo/resolveCoordinates";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import { AppError, errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { requireUser } from "@/server/http/userAuth";
import { parseJsonBody } from "@/server/http/validation";

const schema = z.object({
  query: z.string().trim().max(80).default(""),
  area: z.string().trim().max(120).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    if (actor.role !== "HOST") throw new AppError(403, "FORBIDDEN", "Only the host can discover venues.");
    const body = await parseJsonBody(request, schema);

    const env = getEnv();
    const targetArea = body.area?.trim() || "Indiranagar Bengaluru";
    if (env.APP_MODE !== "FIXTURE" && process.env.ALLOW_PROVIDER_READ === "true") {
      const user = await requireUser().catch(() => null);
      const accessToken = user ? await getSwiggyAccessToken(user.id) : null;
      if (accessToken) {
        const resolved = await resolveAreaCoordinates(targetArea);
        const result = await callSwiggyReadTool(
          "search_restaurants_dineout",
          {
            area: resolved.label,
            query: body.query || "restaurant",
            latitude: resolved.latitude,
            longitude: resolved.longitude,
          },
          accessToken,
        );
        if (result) {
          const restaurants = extractSwiggyRestaurants(result);
          return jsonResponse({ source: "SWIGGY_MCP", capacityConfirmed: false, restaurants }, 200, requestId);
        }
      }
    }

    return jsonResponse({ source: "FIXTURE", capacityConfirmed: false, restaurants: searchFixtureRestaurants(targetArea, body.query) }, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
