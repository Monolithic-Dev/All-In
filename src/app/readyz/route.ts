import { checkDbHealth } from "@/server/db";
import { getRequestId, jsonResponse } from "@/server/http/response";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const dbOk = await checkDbHealth();

  if (!dbOk) {
    return jsonResponse(
      {
        status: "not_ready",
        checks: { database: "down" },
      },
      503,
      requestId,
    );
  }

  return jsonResponse(
    {
      status: "ready",
      checks: { database: "up" },
    },
    200,
    requestId,
  );
}
