/**
 * The only place that reads feed endpoints. Missing values are reported per feed
 * ("not configured: FEED_X") and that section falls back; nothing defaults to a real URL.
 */
import type { Env } from "./env";

export type RssKey = "newsUk" | "newsWorld" | "tech" | "science" | "business" | "sport" | "football" | "f1" | "entertainment";

export const RSS_FEEDS: Array<{ key: RssKey; env: keyof Env; label: string }> = [
  { key: "newsUk", env: "FEED_NEWS_UK", label: "News: UK" },
  { key: "newsWorld", env: "FEED_NEWS_WORLD", label: "News: World" },
  { key: "tech", env: "FEED_TECH", label: "Technology" },
  { key: "science", env: "FEED_SCIENCE", label: "Science" },
  { key: "business", env: "FEED_BUSINESS", label: "Business" },
  { key: "sport", env: "FEED_SPORT", label: "Sport" },
  { key: "football", env: "FEED_FOOTBALL", label: "Football" },
  { key: "f1", env: "FEED_F1", label: "Formula 1" },
  { key: "entertainment", env: "FEED_ENTERTAINMENT", label: "Entertainment" },
];

export interface Config {
  rss: Record<RssKey, string | undefined>;
  openMeteo?: string;
  fx?: string;
  crypto?: string;
  timeoutMs: number;
}

function url(v: unknown): string | undefined {
  if (typeof v !== "string" || !v.trim()) return undefined;
  const s = v.trim();
  if (!/^https?:\/\//i.test(s)) throw new Error(`config value is not an http(s) URL: ${s.slice(0, 40)}`);
  return s;
}

export function loadConfig(env: Env): Config {
  const rss = {} as Record<RssKey, string | undefined>;
  for (const f of RSS_FEEDS) rss[f.key] = url(env[f.env]);
  const timeout = Number(env.FEED_TIMEOUT_MS ?? "8000");
  return {
    rss,
    openMeteo: url(env.OPEN_METEO_URL),
    fx: url(env.FX_URL),
    crypto: url(env.CRYPTO_URL),
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : 8000,
  };
}
