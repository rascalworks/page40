/** Worker bindings and variables. Values come from wrangler.jsonc (gitignored) / .dev.vars, never from code. */
export interface Env {
  PAGE40_KV: KVNamespace;
  ASSETS?: Fetcher;
  /** Optional secret. When set, POST /api/refresh needs `Authorization: Bearer <ADMIN_TOKEN>`. */
  ADMIN_TOKEN?: string;
  /** "local" allows unauthenticated refresh when ADMIN_TOKEN is unset. Anything else denies it. */
  PAGE40_ENV?: string;
  FEED_NEWS_UK?: string;
  FEED_NEWS_WORLD?: string;
  FEED_TECH?: string;
  FEED_SCIENCE?: string;
  FEED_BUSINESS?: string;
  FEED_SPORT?: string;
  FEED_FOOTBALL?: string;
  FEED_F1?: string;
  FEED_ENTERTAINMENT?: string;
  OPEN_METEO_URL?: string;
  FX_URL?: string;
  CRYPTO_URL?: string;
  /** Feed request timeout in ms (default 8000). */
  FEED_TIMEOUT_MS?: string;
}
