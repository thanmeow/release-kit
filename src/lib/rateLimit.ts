// Simple in-memory sliding-window rate limiter.
// Best-effort only: memory is per server instance, so on Vercel each
// serverless instance has its own counter. Good enough to stop casual abuse.

const WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/**
 * Records a request for `key` (e.g. "generate:1.2.3.4") and returns how many
 * seconds to wait if it is over `max` requests per minute, or 0 if allowed.
 */
export function checkRateLimit(key: string, max = 10, now = Date.now()): number {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= max) {
    hits.set(key, recent);
    return Math.ceil((WINDOW_MS - (now - recent[0])) / 1000);
  }
  recent.push(now);
  hits.set(key, recent);

  // Occasionally clean up stale keys so the map doesn't grow forever.
  if (hits.size > 5000) {
    for (const [k, times] of hits) {
      if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
    }
  }
  return 0;
}
