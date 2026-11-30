import type { Env } from "./env";
import { loadConfig } from "./config";
import { collectInputs } from "./feeds/collect";
import type { FetchLike } from "./feeds/http";
import { buildCatalog } from "./pages/catalog";
import { readBundle, writeBundle } from "./store";
import { validateBundle, type Validation } from "./validate";

export interface RefreshResult {
  written: boolean;
  bytes: number;
  validation: Omit<Validation, "overlong"> & { overlong: number };
  failedFeeds: string[];
}

/** Fetch all feeds, build, validate, and write the bundle to KV only if it validates. */
export async function refreshBundle(env: Env, fetcher: FetchLike = fetch): Promise<RefreshResult> {
  const cfg = loadConfig(env);
  const [inputs, previous] = await Promise.all([collectInputs(cfg, fetcher), readBundle(env)]);
  const bundle = buildCatalog(inputs, { builtAt: new Date().toISOString(), source: "live", previous });
  const v = validateBundle(bundle);
  const json = JSON.stringify(bundle);
  if (v.ok) await writeBundle(env, json);
  else console.error("bundle failed validation, KV not updated", v.issues.slice(0, 10), v.overlong.slice(0, 5));
  return {
    written: v.ok,
    bytes: json.length,
    validation: { ...v, overlong: v.overlong.length },
    failedFeeds: inputs.health.filter((h) => !h.ok).map((h) => `${h.label}: ${h.error ?? "failed"}`),
  };
}
