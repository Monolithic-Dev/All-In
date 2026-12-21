import { callSwiggyReadTool } from "@/adapters/mcp/swiggyClient";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { cookies } from "next/headers";
import { SWIGGY_ACCESS_COOKIE } from "@/server/auth/swiggy";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";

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
    const coordinates = AREAS[area.toLowerCase()] ?? AREAS.bengaluru;
    const accessToken = (await cookies()).get(SWIGGY_ACCESS_COOKIE)?.value;
    const result = await callSwiggyReadTool("search_restaurants_dineout", {
      query,
      ...coordinates,
      limit: 10,
    }, accessToken);
    if (!result) return jsonResponse({ source: "FIXTURE", restaurants: [] }, 200, requestId);
    return jsonResponse({ source: "SWIGGY_MCP", result }, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
