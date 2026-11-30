import type { CryptoQuote, FxRate, Markets } from "../inputs";
import { getJson, type FetchLike } from "./http";

/** Frankfurter-style FX JSON: { base, date, rates: { USD: 1.31, ... } }. */
export function parseFx(data: unknown): { base: string; date?: string; fx: FxRate[] } {
  const d = data as { base?: string; date?: string; rates?: Record<string, number> };
  if (!d || typeof d.rates !== "object" || !d.rates) throw new Error("FX response has no rates");
  const fx = Object.entries(d.rates)
    .filter(([, v]) => typeof v === "number" && Number.isFinite(v))
    .map(([code, rate]) => ({ code: code.toUpperCase().slice(0, 3), rate }));
  if (!fx.length) throw new Error("FX response has no usable rates");
  return { base: (d.base ?? "GBP").toUpperCase().slice(0, 3), date: d.date, fx };
}

/** CoinGecko simple/price JSON: { bitcoin: { gbp, gbp_24h_change } }. */
export function parseCrypto(data: unknown): CryptoQuote[] {
  const d = data as Record<string, { gbp?: number; gbp_24h_change?: number }>;
  if (!d || typeof d !== "object") throw new Error("crypto response is not an object");
  return Object.entries(d)
    .filter(([, v]) => typeof v?.gbp === "number")
    .map(([id, v]) => ({ name: id.charAt(0).toUpperCase() + id.slice(1), gbp: v.gbp!, change24h: v.gbp_24h_change ?? 0 }));
}

export async function fetchFx(fetcher: FetchLike, url: string, timeoutMs: number) {
  return parseFx(await getJson(fetcher, url, timeoutMs));
}

export async function fetchCrypto(fetcher: FetchLike, url: string, timeoutMs: number) {
  return parseCrypto(await getJson(fetcher, url, timeoutMs));
}

export function combineMarkets(fx: ReturnType<typeof parseFx> | null, crypto: CryptoQuote[] | null): Markets | null {
  if (!fx && !crypto?.length) return null;
  return { base: fx?.base ?? "GBP", date: fx?.date, fx: fx?.fx ?? [], crypto: crypto ?? [] };
}
