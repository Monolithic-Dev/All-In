/**
 * @file In-memory sliding-window rate limiter with HTTP 429 Retry-After support.
 * Usage: Import `enforceRateLimit` in /api/v1 endpoints to throttle abusive callers
 * and emit standardized 429 RATE_LIMITED responses with Retry-After headers.
 */
import { AppError } from "../http/response";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function requestRateLimitKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = forwarded || request.headers.get("cf-connecting-ip")?.trim() || "unknown";
  return `${scope}:${address}`;
}

/**
 * Enforces a per-key request quota over a fixed window in milliseconds.
 * Throws HTTP 429 RATE_LIMITED with an integer retryAfterSeconds value when exceeded.
 */
export function enforceRateLimit(
  key: string,
  maxRequests = 60,
  windowMs = 60_000,
): void {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (existing.count >= maxRequests) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000),
    );
    throw new AppError(
      429,
      "RATE_LIMITED",
      "Too many requests. Please slow down.",
      { retryAfterSeconds },
    );
  }
  existing.count += 1;
}
