import type { Bundle } from "../shared/types";
import type { Env } from "./env";

export const BUNDLE_KEY = "page40:bundle";

export async function readBundleText(env: Env): Promise<string | null> {
  return env.PAGE40_KV.get(BUNDLE_KEY, "text");
}

export async function readBundle(env: Env): Promise<Bundle | null> {
  const t = await readBundleText(env);
  if (!t) return null;
  try {
    return JSON.parse(t) as Bundle;
  } catch {
    return null;
  }
}

/** One KV write per build: the whole catalogue under one key. */
export async function writeBundle(env: Env, json: string): Promise<void> {
  await env.PAGE40_KV.put(BUNDLE_KEY, json);
}
