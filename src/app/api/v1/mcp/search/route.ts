import { callSwiggyReadTool } from "@/adapters/mcp/swiggyClient";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { getSwiggyAccessToken } from "@/server/auth/swiggy";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";
import { getEnv } from "@/server/env";
import { requireUser } from "@/server/http/userAuth";

const AREAS: Record<string, { latitude: number; longitude: number }> = {
  indiranagar: { latitude: 12.9784, longitude: 77.6408 },
  koramangala: { latitude: 12.9352, longitude: 77.6245 },
  bengaluru: { latitude: 12.9716, longitude: 77.5946 },
  bangalore: { latitude: 12.9716, longitude: 77.5946 },
};

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    enforceRateLimit(requestRateLimitKey(request, "mcp-search"), 30, 60_000);
    const url = new URL(request.url);
    const query = url.searchParams.get("query")?.trim() || "restaurant";
    const area = url.searchParams.get("area")?.trim() || "Indiranagar";
    const areaKey = area.toLowerCase();
    const matchedCoordinates = AREAS[areaKey];
    const coordinates = matchedCoordinates ?? AREAS.bengaluru;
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
          source: "FIXTURE",
          reason,
          areaResolved: matchedCoordinates ? area : "Bengaluru",
          areaFallback: !matchedCoordinates,
          restaurants: [],
        },
        200,
        requestId,
      );
    }
    return jsonResponse(
      {
        source: "SWIGGY_MCP",
        areaResolved: matchedCoordinates ? area : "Bengaluru",
        areaFallback: !matchedCoordinates,
        result,
      },
      200,
      requestId,
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
