import type { FeedHealth } from "../shared/types";

export interface Story {
  title: string;
  summary: string;
  /** ISO timestamp, if the feed gave one. */
  published?: string;
}

export interface CityWeather {
  name: string;
  /** Map position on P401, in cells. */
  tempNow: number;
  codeNow: number;
  windKph: number;
  days: Array<{ date: string; code: number; max: number; min: number; rainChance: number }>;
}

export interface FxRate {
  code: string;
  rate: number;
}

export interface CryptoQuote {
  name: string;
  gbp: number;
  change24h: number;
}

export interface Markets {
  base: string;
  date?: string;
  fx: FxRate[];
  crypto: CryptoQuote[];
}

/** Everything the page builders need. A `null` source means that feed failed or is not configured. */
export interface Inputs {
  newsUk: Story[] | null;
  newsWorld: Story[] | null;
  tech: Story[] | null;
  science: Story[] | null;
  business: Story[] | null;
  sport: Story[] | null;
  football: Story[] | null;
  f1: Story[] | null;
  entertainment: Story[] | null;
  weather: CityWeather[] | null;
  markets: Markets | null;
  health: FeedHealth[];
}
