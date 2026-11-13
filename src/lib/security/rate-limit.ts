import "server-only";

/**
 * In-memory fixed-window rate limiter. Good enough for a single Node.js
 * instance (dev, demo, small deployments); it resets on redeploy and does not
 * coordinate across instances. For multi-instance production deployments,
 * swap this for a shared store (e.g. Upstash Redis) behind the same
 * `checkRateLimit` signature.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export class RateLimitError extends Error {
  status = 429;
  constructor(message = "Too many requests, please try again shortly") {
    super(message);
  }
}

export function checkRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (bucket.count >= limit) {
    throw new RateLimitError();
  }

  bucket.count += 1;
}
