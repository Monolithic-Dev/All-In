/**
 * @file Process liveness probe endpoint (/healthz).
 * Usage: Polled by local containers, CI, and operators to verify the Next.js
 * Node server is responsive without exposing environment secrets or DB state.
 */
import { getRequestId, jsonResponse } from "@/server/http/response";

/**
 * Responds 200 OK with minimal service status and no-store/no-referrer headers.
 * Performs zero database or external network calls so liveness stays independent
 * of downstream dependencies.
 */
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
