/**
 * Mock inputs so the app renders a full catalogue with no network and no KV.
 * All headlines and text here are invented placeholders, not real news.
 */
import type { Bundle } from "../shared/types";
import type { CityWeather, Inputs, Story } from "./inputs";
import { buildCatalog } from "./pages/catalog";
import { CITIES } from "./content/cities";
import { RSS_FEEDS } from "./config";

const SEED_TIME = "2026-01-01T09:00:00.000Z";

function stories(topic: string, n: number): Story[] {
  const verbs = ["unveils plan for", "reports record year for", "debates future of", "opens", "reviews", "celebrates",
    "warns over delays to", "backs funding for", "launches trial of", "pauses work on", "expands", "names winner of"];
  const things = ["regional rail links", "community libraries", "coastal defences", "a new science park", "high street renewal",
    "school sports fields", "a youth music prize", "electric bus routes", "rural broadband", "a winter food festival",
    "the canal restoration", "a city tree survey"];
  return Array.from({ length: n }, (_, i) => ({
    title: `${topic} ${verbs[i % verbs.length]} ${things[(i * 5) % things.length]}${i >= verbs.length ? " again" : ""}`,
    summary:
      `This is demonstration text for PAGE40. It stands in for the summary of story ${i + 1} in the ${topic.toLowerCase()} feed ` +
      `so the layout, word-wrapping and subpage logic can be tried without live data. ` +
      (i % 3 === 0
        ? "Longer stories flow on to further subpages, which rotate every twelve seconds unless you press pause. " +
          "The text is wrapped to forty columns, with smart quotes like \u201cthese\u201d and dashes \u2014 like this \u2014 cleaned up first. " +
          "Emoji such as \u{1F4FA} are dropped because teletext could never show them."
        : ""),
    published: new Date(Date.parse(SEED_TIME) - i * 37 * 60_000).toISOString(),
  }));
}

function seedWeather(): CityWeather[] {
  const base = [9, 7, 8, 5, 6, 8];
  const codes = [3, 61, 80, 2, 51, 1];
  return CITIES.map((c, i) => ({
    name: c.name,
    tempNow: base[i],
    codeNow: codes[i],
    windKph: 12 + i * 3,
    days: Array.from({ length: 5 }, (_, d) => ({
      date: new Date(Date.parse(SEED_TIME) + d * 86_400_000).toISOString().slice(0, 10),
      code: codes[(i + d) % codes.length],
      max: base[i] + 2 + (d % 3),
      min: base[i] - 4 + (d % 2),
      rainChance: (i * 17 + d * 23) % 100,
    })),
  }));
}

export function seedInputs(): Inputs {
  return {
    newsUk: stories("Council", 12),
    newsWorld: stories("Summit", 12),
    tech: stories("Startup", 8),
    science: stories("Lab", 6),
    business: stories("Firm", 20),
    sport: stories("Club", 12),
    football: stories("United", 12),
    f1: stories("Team", 10),
    entertainment: stories("Festival", 14),
    weather: seedWeather(),
    markets: {
      base: "GBP",
      date: SEED_TIME.slice(0, 10),
      fx: [
        { code: "USD", rate: 1.2701 }, { code: "EUR", rate: 1.1702 }, { code: "JPY", rate: 190.12 },
        { code: "CHF", rate: 1.1093 }, { code: "CAD", rate: 1.7408 }, { code: "AUD", rate: 1.9311 },
      ],
      crypto: [
        { name: "Bitcoin", gbp: 50000, change24h: 1.2 },
        { name: "Ethereum", gbp: 2500, change24h: -0.8 },
      ],
    },
    health: [
      ...RSS_FEEDS.map((f) => ({ id: f.key, label: f.label, ok: true, items: 10 })),
      { id: "weather", label: "Weather (Open-Meteo)", ok: true, items: 6 },
      { id: "fx", label: "Currency rates", ok: true, items: 6 },
      { id: "crypto", label: "Crypto prices", ok: true, items: 2 },
    ],
  };
}

export function buildSeedBundle(): Bundle {
  return buildCatalog(seedInputs(), { builtAt: SEED_TIME, source: "seed" });
}
