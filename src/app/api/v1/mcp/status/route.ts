import {
  FIXTURE_MCP_CAPABILITIES,
  fetchFixtureEvidenceBundle,
  searchFixtureRestaurants,
} from "@/adapters/mcp/fixtureAdapter";
import { probeSwiggyMcp } from "@/adapters/mcp/swiggyClient";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { getSwiggyAccessToken } from "@/server/auth/swiggy";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";
import { getEnv } from "@/server/env";
import { requireUser } from "@/server/http/userAuth";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    enforceRateLimit(requestRateLimitKey(request, "mcp-status"), 30, 60_000);
  } catch (error) {
    return errorResponse(error, requestId);
  }
  const url = new URL(request.url);
  const area = url.searchParams.get("area") ?? "Indiranagar";
  const env = getEnv();
  const slotStart = new Date(Date.now() + 3600_000).toISOString();
  const slotEnd = new Date(Date.now() + 7200_000).toISOString();
  const facts = env.APP_MODE === "FIXTURE"
    ? fetchFixtureEvidenceBundle(area, slotStart, slotEnd)
    : [];
  const user = env.APP_MODE === "FIXTURE" ? undefined : await requireUser().catch(() => undefined);
  const accessToken = user ? (await getSwiggyAccessToken(user.id)) ?? undefined : undefined;
  const live = await probeSwiggyMcp(accessToken).catch((error: unknown) => ({
    configured: Boolean(accessToken),
    error: error instanceof Error ? error.message : "Swiggy MCP unavailable",
  }));

  const capabilities = {
    ...FIXTURE_MCP_CAPABILITIES,
    mode: env.APP_MODE,
  };

  return jsonResponse(
    {
      status: live.configured && !("error" in live) ? "connected" : env.APP_MODE === "FIXTURE" ? "fixture" : "disconnected",
      live,
      capabilities,
      requiresAuth: env.APP_MODE !== "FIXTURE" && !user,
      sampleFacts: facts,
      ...(env.APP_MODE === "FIXTURE"
        ? { sampleRestaurants: searchFixtureRestaurants(area) }
        : {}),
    },
    200,
    requestId,
  );
}
