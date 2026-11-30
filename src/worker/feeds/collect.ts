import type { FeedHealth } from "../../shared/types";
import type { Inputs, Story } from "../inputs";
import { RSS_FEEDS, type Config, type RssKey } from "../config";
import { getText, type FetchLike } from "./http";
import { parseRss } from "./rss";
import { fetchWeather } from "./weather";
import { combineMarkets, fetchCrypto, fetchFx } from "./markets";

async function track<T>(
  health: FeedHealth[],
  id: string,
  label: string,
  url: string | undefined,
  envName: string,
  run: (url: string) => Promise<T>,
  count: (v: T) => number,
): Promise<T | null> {
  if (!url) {
    health.push({ id, label, ok: false, items: 0, error: `not configured: ${envName}` });
    return null;
  }
  const t0 = Date.now();
  try {
    const v = await run(url);
    const n = count(v);
    health.push({ id, label, ok: n > 0, items: n, ms: Date.now() - t0, ...(n > 0 ? {} : { error: "no items" }) });
    return n > 0 ? v : null;
  } catch (err) {
    const msg = err instanceof Error ? (err.name === "TimeoutError" ? "timed out" : err.message) : String(err);
    health.push({ id, label, ok: false, items: 0, ms: Date.now() - t0, error: msg.slice(0, 60) });
    return null;
  }
}

/** Fetch every source in parallel. Each failure is isolated and recorded in `health`. */
export async function collectInputs(cfg: Config, fetcher: FetchLike = fetch): Promise<Inputs> {
  const health: FeedHealth[] = [];
  const rssEntries = await Promise.all(
    RSS_FEEDS.map(async (f) => {
      const stories = await track<Story[]>(
        health, f.key, f.label, cfg.rss[f.key], f.env,
        async (u) => parseRss(await getText(fetcher, u, cfg.timeoutMs, "application/rss+xml, application/xml, text/xml")),
        (v) => v.length,
      );
      return [f.key, stories] as const;
    }),
  );
  const rss = Object.fromEntries(rssEntries) as Record<RssKey, Story[] | null>;
  const [weather, fx, crypto] = await Promise.all([
    track(health, "weather", "Weather (Open-Meteo)", cfg.openMeteo, "OPEN_METEO_URL", (u) => fetchWeather(fetcher, u, cfg.timeoutMs), (v) => v.length),
    track(health, "fx", "Currency rates", cfg.fx, "FX_URL", (u) => fetchFx(fetcher, u, cfg.timeoutMs), (v) => v.fx.length),
    track(health, "crypto", "Crypto prices", cfg.crypto, "CRYPTO_URL", (u) => fetchCrypto(fetcher, u, cfg.timeoutMs), (v) => v.length),
  ]);
  const order = [...RSS_FEEDS.map((f) => f.key as string), "weather", "fx", "crypto"];
  health.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return { ...rss, weather, markets: combineMarkets(fx, crypto), health };
}
