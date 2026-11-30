import { describe, expect, it } from "vitest";
import worker from "../src/worker/index";
import type { Env } from "../src/worker/env";

function memoryKv(): KVNamespace {
  const m = new Map<string, string>();
  return {
    get: async (k: string) => m.get(k) ?? null,
    put: async (k: string, v: string) => void m.set(k, v),
  } as unknown as KVNamespace;
}

const ctx = { waitUntil: () => {}, passThroughOnException: () => {}, props: {} } as unknown as ExecutionContext;
const base = "http://localhost";

describe("worker routes", () => {
  it("serves the seed bundle when KV is empty", async () => {
    const env = { PAGE40_KV: memoryKv(), PAGE40_ENV: "local" } as Env;
    const res = await worker.fetch(new Request(`${base}/api/bundle`), env, ctx);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-page40-source")).toBe("seed");
    const b = (await res.json()) as { pages: Record<string, unknown> };
    expect(b.pages["100"]).toBeDefined();
  });

  it("serves the KV bundle with edge cache headers", async () => {
    const kv = memoryKv();
    await kv.put("page40:bundle", JSON.stringify({ meta: {}, pages: { "100": {} } }));
    const res = await worker.fetch(new Request(`${base}/api/bundle`), { PAGE40_KV: kv } as Env, ctx);
    expect(res.headers.get("cache-control")).toBe("public, max-age=1800, s-maxage=1800");
    expect(res.headers.get("x-page40-source")).toBe("kv");
  });

  it("denies refresh in production when ADMIN_TOKEN is unset", async () => {
    const res = await worker.fetch(new Request(`${base}/api/refresh`, { method: "POST" }), { PAGE40_KV: memoryKv(), PAGE40_ENV: "production" } as Env, ctx);
    expect(res.status).toBe(403);
  });

  it("rejects a wrong admin token", async () => {
    const env = { PAGE40_KV: memoryKv(), ADMIN_TOKEN: "right-token" } as Env;
    const res = await worker.fetch(new Request(`${base}/api/refresh`, { method: "POST", headers: { authorization: "Bearer wrong" } }), env, ctx);
    expect(res.status).toBe(401);
  });

  it("refresh with no feeds configured still writes a valid bundle of fallback pages", async () => {
    const kv = memoryKv();
    const env = { PAGE40_KV: kv, ADMIN_TOKEN: "t0k" } as Env;
    const res = await worker.fetch(new Request(`${base}/api/refresh`, { method: "POST", headers: { authorization: "Bearer t0k" } }), env, ctx);
    const body = (await res.json()) as { written: boolean; failedFeeds: string[] };
    expect(body.written).toBe(true);
    expect(body.failedFeeds.join(" ")).toContain("not configured: FEED_NEWS_UK");
    expect(await kv.get("page40:bundle")).toBeTruthy();
  });
});
