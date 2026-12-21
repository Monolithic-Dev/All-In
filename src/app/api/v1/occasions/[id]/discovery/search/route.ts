import { z } from "zod";
import { searchFixtureRestaurants } from "@/adapters/mcp/fixtureAdapter";
import { callSwiggyReadTool } from "@/adapters/mcp/swiggyClient";
import { getSwiggyAccessToken } from "@/server/auth/swiggy";
import { getEnv } from "@/server/env";
import { assertSameOrigin, requireActor } from "@/server/http/auth";
import { AppError, errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { requireUser } from "@/server/http/userAuth";
import { parseJsonBody } from "@/server/http/validation";

const schema = z.object({ query: z.string().trim().max(80).default("") });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    if (actor.role !== "HOST") throw new AppError(403, "FORBIDDEN", "Only the host can discover venues.");
    const body = await parseJsonBody(request, schema);

    const env = getEnv();
    if (env.APP_MODE !== "FIXTURE" && process.env.ALLOW_PROVIDER_READ === "true") {
      const user = await requireUser().catch(() => null);
      const accessToken = user ? await getSwiggyAccessToken(user.id) : null;
      if (accessToken) {
        const result = await callSwiggyReadTool(
          "search_restaurants_dineout",
          {
            area: "Indiranagar Bengaluru",
            query: body.query || "restaurant",
            latitude: 12.9784,
            longitude: 77.6408,
          },
          accessToken,
        );
        if (result) {
          return jsonResponse({ source: "SWIGGY_MCP", capacityConfirmed: false, restaurants: result }, 200, requestId);
        }
      }
    }

    return jsonResponse({ source: "FIXTURE", capacityConfirmed: false, restaurants: searchFixtureRestaurants("Indiranagar Bengaluru", body.query) }, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
