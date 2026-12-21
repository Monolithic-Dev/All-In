import { callSwiggyReadTool } from "@/adapters/mcp/swiggyClient";
import { extractSwiggyRestaurants } from "@/adapters/mcp/swiggyNormalize";
import { resolveAreaCoordinates } from "@/server/geo/resolveCoordinates";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { getSwiggyAccessToken } from "@/server/auth/swiggy";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";
import { getEnv } from "@/server/env";
import { requireUser } from "@/server/http/userAuth";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    enforceRateLimit(requestRateLimitKey(request, "mcp-search"), 30, 60_000);
    const url = new URL(request.url);
    const query = url.searchParams.get("query")?.trim() || "restaurant";
    const area = url.searchParams.get("area")?.trim() || "Indiranagar";
    const resolved = await resolveAreaCoordinates(area);
    const coordinates = { latitude: resolved.latitude, longitude: resolved.longitude };
    const env = getEnv();
    const user = env.APP_MODE === "FIXTURE" ? undefined : await requireUser();
    const accessToken = user ? (await getSwiggyAccessToken(user.id)) ?? undefined : undefined;
    const result = await callSwiggyReadTool("search_restaurants_dineout", {
      query,
      ...coordinates,
      limit: 10,
    }, accessToken);
    if (!result) {
      const reason =
        env.APP_MODE === "FIXTURE"
          ? "FIXTURE_MODE"
          : !accessToken
            ? "NOT_CONNECTED"
            : "EMPTY_RESULT";
      return jsonResponse(
        {
          source: env.APP_MODE === "FIXTURE" ? "FIXTURE" : "UNAVAILABLE",
          reason,
          areaResolved: resolved.label,
          areaProvider: resolved.provider,
          areaFallback: resolved.provider === "fallback",
          restaurants: [],
        },
        200,
        requestId,
      );
    }
    const normalizedRestaurants = extractSwiggyRestaurants(result);
    return jsonResponse(
      {
        source: "SWIGGY_MCP",
        areaResolved: resolved.label,
        areaProvider: resolved.provider,
        areaFallback: resolved.provider === "fallback",
        restaurants: normalizedRestaurants,
        result,
      },
      200,
      requestId,
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
