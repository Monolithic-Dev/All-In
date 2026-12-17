import {
  FIXTURE_MCP_CAPABILITIES,
  fetchFixtureEvidenceBundle,
} from "@/adapters/mcp/fixtureAdapter";
import { getRequestId, jsonResponse } from "@/server/http/response";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const url = new URL(request.url);
  const area = url.searchParams.get("area") ?? "Indiranagar";
  const slotStart = new Date(Date.now() + 3600_000).toISOString();
  const slotEnd = new Date(Date.now() + 7200_000).toISOString();
  const facts = fetchFixtureEvidenceBundle(area, slotStart, slotEnd);

  return jsonResponse(
    {
      status: "connected",
      capabilities: FIXTURE_MCP_CAPABILITIES,
      sampleFacts: facts,
    },
    200,
    requestId,
  );
}
