import { AppError } from "../http/response";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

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
    throw new AppError(
      429,
      "RATE_LIMIT_EXCEEDED",
      "Too many requests. Please slow down.",
    );
  }
  existing.count += 1;
}
