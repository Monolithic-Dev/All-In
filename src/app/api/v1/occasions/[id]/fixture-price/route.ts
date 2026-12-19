import { changeFixturePrice } from "@/../scripts/change-fixture-price";
import { assertCsrf, assertSameOrigin, requireActor } from "@/server/http/auth";
import { AppError, errorResponse, getRequestId, okResponse } from "@/server/http/response";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    if (process.env.APP_MODE !== "FIXTURE") {
      throw new AppError(404, "NOT_FOUND", "Fixture controls are disabled outside fixture mode.");
    }
    const { id } = await context.params;
    const actor = await requireActor(id, request);
    if (actor.role !== "HOST") throw new AppError(403, "FORBIDDEN", "Only the host can change fixture evidence.");
    assertCsrf(request, actor.csrf);
    const body = (await request.json()) as { venueId?: unknown; mealPaise?: unknown };
    const venueId = typeof body.venueId === "string" && body.venueId.length > 0 ? body.venueId : "a";
    const mealPaise = typeof body.mealPaise === "number" ? body.mealPaise : 29_900;
    if (!Number.isInteger(mealPaise) || mealPaise < 0) throw new AppError(400, "INVALID_REQUEST", "mealPaise must be a non-negative integer.");
    return okResponse(await changeFixturePrice(id, venueId, mealPaise), 201, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
