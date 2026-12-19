import { z } from "zod";
import { searchFixtureRestaurants } from "@/adapters/mcp/fixtureAdapter";
import { requireActor } from "@/server/http/auth";
import { AppError, errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const schema = z.object({ query: z.string().trim().max(80).default("") });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    const { id } = await context.params;
    const actor = await requireActor(id);
    if (actor.role !== "HOST") throw new AppError(403, "FORBIDDEN", "Only the host can discover venues.");
    const body = await parseJsonBody(request, schema);
    return jsonResponse({ source: "FIXTURE", capacityConfirmed: false, restaurants: searchFixtureRestaurants("Indiranagar Bengaluru", body.query) }, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
