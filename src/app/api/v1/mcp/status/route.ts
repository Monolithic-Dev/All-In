import {
  FIXTURE_MCP_CAPABILITIES,
  fetchFixtureEvidenceBundle,
} from "@/adapters/mcp/fixtureAdapter";
import { probeSwiggyMcp } from "@/adapters/mcp/swiggyClient";
import { getRequestId, jsonResponse } from "@/server/http/response";
import { cookies } from "next/headers";
import { SWIGGY_ACCESS_COOKIE } from "@/server/auth/swiggy";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const url = new URL(request.url);
  const area = url.searchParams.get("area") ?? "Indiranagar";
  const slotStart = new Date(Date.now() + 3600_000).toISOString();
  const slotEnd = new Date(Date.now() + 7200_000).toISOString();
  const facts = fetchFixtureEvidenceBundle(area, slotStart, slotEnd);
  const accessToken = (await cookies()).get(SWIGGY_ACCESS_COOKIE)?.value;
  const live = await probeSwiggyMcp(accessToken).catch((error: unknown) => ({
    configured: true as const,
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
