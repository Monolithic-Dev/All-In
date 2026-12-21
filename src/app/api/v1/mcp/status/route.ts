import {
  FIXTURE_MCP_CAPABILITIES,
  fetchFixtureEvidenceBundle,
} from "@/adapters/mcp/fixtureAdapter";
import { probeSwiggyMcp } from "@/adapters/mcp/swiggyClient";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { cookies } from "next/headers";
import { SWIGGY_ACCESS_COOKIE } from "@/server/auth/swiggy";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    enforceRateLimit(requestRateLimitKey(request, "mcp-status"), 30, 60_000);
  } catch (error) {
    return errorResponse(error, requestId);
  }
  const url = new URL(request.url);
  const area = url.searchParams.get("area") ?? "Indiranagar";
  const slotStart = new Date(Date.now() + 3600_000).toISOString();
  const slotEnd = new Date(Date.now() + 7200_000).toISOString();
  const facts = fetchFixtureEvidenceBundle(area, slotStart, slotEnd);
  const accessToken = (await cookies()).get(SWIGGY_ACCESS_COOKIE)?.value;
  const live = await probeSwiggyMcp(accessToken).catch((error: unknown) => ({
      configured: Boolean(accessToken),
    error: error instanceof Error ? error.message : "Swiggy MCP unavailable",
  }));

  return jsonResponse(
    {
      status: live.configured && !("error" in live) ? "connected" : "fixture",
      live,
      capabilities: FIXTURE_MCP_CAPABILITIES,
      sampleFacts: facts,
    },
    200,
    requestId,
  );
}
