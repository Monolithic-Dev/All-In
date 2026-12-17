import { getRequestId, jsonResponse } from "@/server/http/response";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  return jsonResponse(
    {
      status: "ok",
      service: "allin",
      timestamp: new Date().toISOString(),
    },
    200,
    requestId,
  );
}
