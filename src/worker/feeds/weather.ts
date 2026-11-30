import type { CityWeather } from "../inputs";
import { CITIES } from "../content/cities";
import { getJson, type FetchLike } from "./http";

interface OmLocation {
  current?: { temperature_2m?: number; weather_code?: number; wind_speed_10m?: number };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: Array<number | null>;
  };
}

/** One Open-Meteo request for all cities. `baseUrl` is the forecast endpoint from config. */
export async function fetchWeather(fetcher: FetchLike, baseUrl: string, timeoutMs: number): Promise<CityWeather[]> {
  const q = new URLSearchParams({
    latitude: CITIES.map((c) => c.lat.toFixed(4)).join(","),
    longitude: CITIES.map((c) => c.lon.toFixed(4)).join(","),
    current: "temperature_2m,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "Europe/London",
    forecast_days: "5",
    wind_speed_unit: "kmh",
  });
  const sep = baseUrl.includes("?") ? "&" : "?";
  const data = await getJson<OmLocation | OmLocation[]>(fetcher, `${baseUrl}${sep}${q}`, timeoutMs);
  return parseWeather(data);
}

export function parseWeather(data: OmLocation | OmLocation[]): CityWeather[] {
  const list = Array.isArray(data) ? data : [data];
  if (list.length !== CITIES.length) throw new Error(`expected ${CITIES.length} locations, got ${list.length}`);
  return list.map((loc, i) => {
    const d = loc.daily ?? {};
    const days = (d.time ?? []).map((date, k) => ({
      date,
      code: d.weather_code?.[k] ?? -1,
      max: d.temperature_2m_max?.[k] ?? NaN,
      min: d.temperature_2m_min?.[k] ?? NaN,
      rainChance: d.precipitation_probability_max?.[k] ?? 0,
    }));
    const now = loc.current;
    if (!now || typeof now.temperature_2m !== "number") throw new Error(`no current weather for ${CITIES[i].name}`);
    return {
      name: CITIES[i].name,
      tempNow: now.temperature_2m,
      codeNow: now.weather_code ?? -1,
      windKph: now.wind_speed_10m ?? 0,
      days: days.filter((x) => Number.isFinite(x.max) && Number.isFinite(x.min)),
    };
  });
}
