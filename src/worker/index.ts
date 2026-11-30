import { Hono } from "hono";
import type { Env } from "./env";
import { readBundleText } from "./store";
import { refreshBundle } from "./refresh";
import { buildSeedBundle } from "./seed";

const app = new Hono<{ Bindings: Env }>();

const BUNDLE_CACHE = "public, max-age=1800, s-maxage=1800";

function getDefaultCache(): Cache | undefined {
  return typeof caches !== "undefined" ? (caches as unknown as { default: Cache }).default : undefined;
}

function bundleCacheKey(reqUrl: string): Request {
  return new Request(new URL("/api/bundle", reqUrl).toString(), { method: "GET" });
}

app.get("/api/bundle", async (c) => {
  // Workers run in front of the CDN cache, so use the Cache API to honour s-maxage at the edge.
  const cache = getDefaultCache();
  const cacheKey = bundleCacheKey(c.req.url);
  const hit = cache ? await cache.match(cacheKey) : undefined;
  if (hit) return hit;
  const stored = await readBundleText(c.env);
  if (stored) {
    const res = new Response(stored, {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": BUNDLE_CACHE, "x-page40-source": "kv" },
    });
    if (cache) c.executionCtx.waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  }
  // KV empty (first deploy or local dev): serve the seed catalogue, and in production start a real build.
  if (c.env.PAGE40_ENV !== "local") c.executionCtx.waitUntil(refreshBundle(c.env).catch((e) => console.error("refresh failed", e)));
  return c.body(JSON.stringify(buildSeedBundle()), 200, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-page40-source": "seed",
  });
});

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

app.post("/api/refresh", async (c) => {
  const token = c.env.ADMIN_TOKEN;
  if (token) {
    const auth = c.req.header("authorization") ?? "";
    const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!timingSafeEqual(given, token)) return c.json({ error: "unauthorised" }, 401);
  } else if (c.env.PAGE40_ENV !== "local") {
    return c.json({ error: "refresh disabled: set the ADMIN_TOKEN secret, or PAGE40_ENV=local for local dev" }, 403);
  }
  const result = await refreshBundle(c.env);
  if (result.written) {
    const cache = getDefaultCache();
    if (cache) c.executionCtx.waitUntil(cache.delete(bundleCacheKey(c.req.url)));
  }
  return c.json(result, result.written ? 200 : 500);
});

app.get("/api/health", (c) => c.json({ ok: true }));

app.all("/api/*", (c) => c.json({ error: "not found" }, 404));

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      refreshBundle(env).then(
        (r) => console.log("cron refresh", { written: r.written, bytes: r.bytes, failed: r.failedFeeds.length }),
        (e) => console.error("cron refresh failed", e),
      ),
    );
  },
} satisfies ExportedHandler<Env>;
