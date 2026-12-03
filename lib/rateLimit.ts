import "server-only";
import { timingSafeEqual } from "node:crypto";
import { logSuspicious } from "./security";

type Window = { max: number; windowMs: number };

type Bucket = { count: number; resetAt: number };

type Verdict = { ok: true } | { ok: false; retryAfterSec: number };

const MAX_TRACKED_CLIENTS = 10_000;

export function createRateLimiter({ max, windowMs }: Window, now: () => number = Date.now) {
  const buckets = new Map<string, Bucket>();

  const dropExpired = (at: number) => {
    for (const [key, bucket] of buckets) if (bucket.resetAt <= at) buckets.delete(key);
  };

  return (client: string, cost = 1): Verdict => {
    const at = now();
    if (buckets.size >= MAX_TRACKED_CLIENTS) dropExpired(at);
    let bucket = buckets.get(client);
    if (!bucket || bucket.resetAt <= at) {
      bucket = { count: 0, resetAt: at + windowMs };
      buckets.set(client, bucket);
    }
    if (bucket.count + cost > max) {
      return { ok: false, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - at) / 1000)) };
    }
    bucket.count += cost;
    return { ok: true };
  };
}

export const PROXY_HEADER = "x-quire-proxy";

function sameSecret(given: string, expected: string) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function clientAddress(req: Request, proxySecret = process.env.QUIRE_PROXY_SECRET) {
  const viaProxy = proxySecret && sameSecret(req.headers.get(PROXY_HEADER) ?? "", proxySecret);
  const proxied = viaProxy ? req.headers.get("cf-connecting-ip") : null;
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return proxied || req.headers.get("x-real-ip") || forwarded || "unknown";
}

const MINUTE = 60_000;

export const ROUTE_LIMITS = {
  fetch: { max: 30, windowMs: MINUTE },
  capture: { max: 6, windowMs: MINUTE },
  write: { max: 20, windowMs: MINUTE },
  mcp: { max: 300, windowMs: MINUTE },
} satisfies Record<string, Window>;

type RouteLimit = keyof typeof ROUTE_LIMITS;

const local = Object.fromEntries(
  Object.entries(ROUTE_LIMITS).map(([name, window]) => [name, createRateLimiter(window)]),
) as Record<RouteLimit, ReturnType<typeof createRateLimiter>>;

export function rateLimited(req: Request, route: RouteLimit, extraHeaders: Record<string, string> = {}, cost = 1) {
  const client = clientAddress(req);
  const verdict = local[route](client, cost);
  if (verdict.ok) return null;
  logSuspicious({ reason: "rate-limited", route, client });
  return Response.json(
    { error: "rate-limited" },
    { status: 429, headers: { "retry-after": String(verdict.retryAfterSec), ...extraHeaders } },
  );
}
