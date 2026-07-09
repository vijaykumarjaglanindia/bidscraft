import type { NextFunction, Request, Response } from "express";

// A small, dependency-free fixed-window rate limiter. Good enough to blunt
// password brute-force, signup spam, and token-cost abuse on a single instance.
// (For a multi-instance deployment, back this with Redis — the interface here is
// intentionally the same shape you'd swap in.)
//
// Each key gets a rolling count within a fixed window; when the count exceeds
// `max` the request is rejected with 429 and a Retry-After header. Stale buckets
// are swept lazily so memory stays bounded without a background timer.

interface Bucket {
  count: number;
  resetAt: number; // epoch ms when the window rolls over
}

export interface RateLimitOptions {
  // Window length in milliseconds.
  windowMs: number;
  // Max requests allowed per key per window.
  max: number;
  // Derive the bucket key from the request. Defaults to client IP.
  keyOf?: (req: Request) => string;
  // Label included in logs/headers so multiple limiters don't collide.
  name?: string;
}

// Best-effort client IP: honours the first X-Forwarded-For hop (set by the proxy
// in front of the app) and falls back to the socket address.
function clientIp(req: Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length) return fwd.split(",")[0].trim();
  if (Array.isArray(fwd) && fwd.length) return fwd[0];
  return req.ip || req.socket?.remoteAddress || "unknown";
}

export function rateLimit(opts: RateLimitOptions) {
  const { windowMs, max, name = "rl" } = opts;
  const keyOf = opts.keyOf ?? clientIp;
  const buckets = new Map<string, Bucket>();

  return function rateLimiter(req: Request, res: Response, next: NextFunction) {
    const now = Date.now();
    const key = `${name}:${keyOf(req)}`;

    // Lazy sweep: whenever the map grows large, drop expired buckets so a burst
    // of unique keys can't leak memory indefinitely.
    if (buckets.size > 5000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    }

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count++;

    const remaining = Math.max(0, max - bucket.count);
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (bucket.count > max) {
      const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfter));
      res.status(429).json({
        error: "Too many requests. Please slow down and try again shortly.",
        retryAfterSeconds: retryAfter,
      });
      return;
    }
    next();
  };
}
