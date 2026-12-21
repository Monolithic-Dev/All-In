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
    let fallbackReason: string = "FIXTURE_MODE";
    let fallbackDetail: string | undefined;
    if (env.APP_MODE !== "FIXTURE" && process.env.ALLOW_PROVIDER_READ === "true") {
      const user = await requireUser().catch(() => null);
      if (!user) {
        fallbackReason = "NOT_SIGNED_IN";
      } else {
        const accessToken = await getSwiggyAccessToken(user.id).catch(() => null);
        if (!accessToken) {
          fallbackReason = "NOT_CONNECTED";
        } else {
          const resolved = await resolveAreaCoordinates(targetArea);
          try {
            const result = await callSwiggyReadTool(
              "search_restaurants_dineout",
              {
                query: body.query || "restaurant",
                latitude: resolved.latitude,
                longitude: resolved.longitude,
                limit: 10,
              },
              accessToken,
            );
            if (result) {
              const restaurants = extractSwiggyRestaurants(result);
              if (restaurants.length > 0) {
                return jsonResponse(
                  {
                    source: "SWIGGY_MCP",
                    areaResolved: resolved.label,
                    capacityConfirmed: false,
                    restaurants,
                  },
                  200,
                  requestId,
                );
              }
              fallbackReason = "EMPTY_RESULT";
            } else {
              fallbackReason = "EMPTY_RESULT";
            }
          } catch (err) {
            fallbackReason = "MCP_ERROR";
            fallbackDetail =
              err instanceof Error ? err.message.slice(0, 160) : "Unknown MCP error";
          }
        }
      }
    }

    let fixtureRestaurants = searchFixtureRestaurants(targetArea, body.query);
    if (fixtureRestaurants.length === 0 && !body.query) {
      fixtureRestaurants = searchFixtureRestaurants("", "");
    }

    return jsonResponse(
      {
        source: "FIXTURE",
        reason: fallbackReason,
        ...(fallbackDetail ? { detail: fallbackDetail } : {}),
        capacityConfirmed: false,
        restaurants: fixtureRestaurants,
      },
      200,
      requestId,
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
