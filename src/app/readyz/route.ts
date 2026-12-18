/**
 * @file Database readiness probe endpoint (/readyz).
 * Usage: Polled by Docker Compose, CI, and operators to verify PostgreSQL is
 * reachable within a bounded timeout without leaking connection strings on failure.
 */
import { checkDbHealth } from "@/server/db";
import { getRequestId, jsonResponse } from "@/server/http/response";

const READINESS_TIMEOUT_MS = 2000;

/**
 * Runs a timeout-bounded DB connectivity check and maps any error or timeout to 503.
 * Clears the timer cleanly when checkDbHealth settles and never echoes raw
 * database errors or credentials in the JSON response.
 */
async function isDatabaseReady(): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<boolean>((resolve) => {
      timer = setTimeout(() => resolve(false), READINESS_TIMEOUT_MS);
    });
    return await Promise.race([checkDbHealth(), timeoutPromise]);
  } catch {
    return false;
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

/**
 * Responds 200 ready when PostgreSQL responds within 2s, or 503 not_ready otherwise.
 * Attaches standard no-store, Referrer-Policy, and X-Request-Id headers on both
 * ready and degraded responses.
 */
export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const dbOk = await isDatabaseReady();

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
