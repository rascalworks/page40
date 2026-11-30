import type { Page, Colour } from "../../shared/types";
import { PAGES } from "../../shared/magazine";
import type { CityWeather } from "../inputs";
import { Canvas } from "./canvas";
import { BODY_TOP, C, THEMES, fastext, footer, link, titleBlock } from "./layout";
import { fit, padLeft, padRight } from "../text/format";
import { CITIES } from "../content/cities";
import { MAP, project, ukBitmap } from "./ukmap";

export function weatherText(code: number): string {
  if (code === 0) return "Sunny";
  if (code === 1) return "Mostly sunny";
  if (code === 2) return "Sunny spells";
  if (code === 3) return "Cloudy";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Showers";
  if (code === 85 || code === 86) return "Snow showers";
  if (code >= 95) return "Thunder";
  return "Mixed";
}

function tempColour(t: number): Colour {
  if (t <= 0) return C.cyan;
  if (t <= 10) return C.white;
  if (t <= 20) return C.yellow;
  return C.red;
}

/** Seven-cell version for the outlook table. */
export function weatherShort(code: number): string {
  if (code <= 1) return "Sunny";
  if (code === 2) return "Bright";
  if (code === 3) return "Cloudy";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "Snow";
  if (code >= 80 && code <= 82) return "Showers";
  if (code >= 95) return "Thunder";
  return "Mixed";
}

const t = (n: number) => `${Math.round(n)}`;

const weatherFx = () =>
  fastext(link("Map", PAGES.weatherMap), link("Outlook", PAGES.weatherOutlook), link("News", PAGES.newsUk), link("Index", PAGES.index));

export function weatherPages(cities: CityWeather[]): Page[] {
  const theme = THEMES.weather;
  const pages: Page[] = [];

  // P400 overview
  {
    const cv = new Canvas();
    titleBlock(cv, theme, "UK Weather", "Now and today, from Open-Meteo");
    cv.text(1, BODY_TOP, padRight("CITY", 12) + padRight("NOW", 5) + padRight("HI/LO", 7) + "TODAY", C.cyan);
    let y = BODY_TOP + 1;
    cities.forEach((c, i) => {
      const today = c.days[0];
      cv.text(1, y, padRight(c.name, 12), C.white);
      cv.text(13, y, padLeft(t(c.tempNow), 3) + "C", tempColour(c.tempNow));
      if (today) {
        cv.text(18, y, padRight(`${t(today.max)}/${t(today.min)}`, 7), C.white);
        cv.text(25, y, fit(weatherText(today.code), 15), C.green);
      }
      y++;
      cv.text(3, y, `Forecast ${PAGES.weatherCitiesFrom + i}`, C.cyan);
      y++;
    });
    y++;
    cv.text(1, y++, `Map ${PAGES.weatherMap}   3-day outlook ${PAGES.weatherOutlook}`, C.yellow);
    footer(cv, "Temperatures in degrees C", 1, 1);
    pages.push({ num: PAGES.weather, title: "UK weather", section: "weather", subpages: [{ rows: cv.toRows() }], fastext: weatherFx() });
  }

  // P401 mosaic map
  {
    const cv = new Canvas();
    titleBlock(cv, theme, "UK Weather Map", "Current temperatures, degrees C");
    const bmp = ukBitmap();
    const mapX = 1;
    const mapY = 3;
    // Sea background for the map area.
    for (let y = mapY; y < mapY + Math.ceil(MAP.height / 3); y++) cv.band(y, C.blue, mapX - 1, Math.ceil(MAP.width / 2) + 2);
    cv.mosaic(mapX, mapY, bmp, C.green, C.blue);
    const taken = new Set<string>();
    cities.forEach((c, i) => {
      const meta = CITIES.find((m) => m.name === c.name) ?? CITIES[i];
      const p = project(meta.lon, meta.lat);
      const label = t(c.tempNow);
      let col = mapX + Math.floor(p.x / 2);
      let row = mapY + Math.floor(p.y / 3);
      col = Math.max(mapX, Math.min(col, mapX + Math.ceil(MAP.width / 2) - label.length));
      while ([...label].some((_, k) => taken.has(`${row},${col + k}`)) && row < mapY + 17) row++;
      for (let k = 0; k < label.length; k++) taken.add(`${row},${col + k}`);
      cv.text(col, row, label, C.black, tempColour(c.tempNow) === C.white ? C.white : tempColour(c.tempNow));
    });
    // Legend
    let y = mapY;
    cv.text(20, y++, "CITY        NOW", C.cyan);
    for (const c of cities) {
      cv.text(20, y, padRight(c.name, 12), C.white);
      cv.text(32, y, padLeft(t(c.tempNow), 3), tempColour(c.tempNow));
      y++;
      cv.text(21, y++, fit(weatherText(c.codeNow), 18), C.green);
    }
    footer(cv, `City forecasts ${PAGES.weatherCitiesFrom}-${PAGES.weatherCitiesFrom + cities.length - 1}`, 1, 1);
    pages.push({ num: PAGES.weatherMap, title: "UK weather map", section: "weather", subpages: [{ rows: cv.toRows() }], fastext: weatherFx() });
  }

  // P402-407 city forecasts
  cities.forEach((c, i) => {
    const num = PAGES.weatherCitiesFrom + i;
    const cv = new Canvas();
    titleBlock(cv, theme, `${c.name} Weather`, "Forecast for the next few days");
    let y = BODY_TOP;
    cv.text(1, y, "Now: ", C.cyan).text(6, y, `${t(c.tempNow)}C ${fit(weatherText(c.codeNow), 16)}`, tempColour(c.tempNow));
    y++;
    cv.text(1, y++, `Wind ${t(c.windKph)} km/h`, C.white);
    y++;
    cv.text(1, y++, padRight("DAY", 10) + padRight("HI", 5) + padRight("LO", 5) + padRight("RAIN", 6) + "SKY", C.cyan);
    for (const d of c.days.slice(0, 5)) {
      const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", day: "2-digit" }).format(new Date(d.date + "T12:00:00Z"));
      cv.text(1, y, padRight(day, 10), C.white);
      cv.text(11, y, padRight(t(d.max), 5), tempColour(d.max));
      cv.text(16, y, padRight(t(d.min), 5), tempColour(d.min));
      cv.text(21, y, padRight(`${Math.round(d.rainChance)}%`, 6), C.cyan);
      cv.text(27, y, fit(weatherText(d.code), 13), C.green);
      y += 2;
    }
    const next = i + 1 < cities.length ? num + 1 : PAGES.weather;
    footer(cv, `Next ${next}  Map ${PAGES.weatherMap}`, 1, 1);
    pages.push({
      num,
      title: `${c.name} weather`,
      section: "weather",
      subpages: [{ rows: cv.toRows() }],
      fastext: fastext(link("Next", next), link("Map", PAGES.weatherMap), link("Weather", PAGES.weather), link("Index", PAGES.index)),
    });
  });

  // P408 outlook table
  {
    const cv = new Canvas();
    titleBlock(cv, theme, "3-Day Outlook", "Highest temperatures, degrees C");
    const days = cities[0]?.days.slice(0, 3) ?? [];
    let y = BODY_TOP;
    let header = padRight("CITY", 13);
    for (const d of days) header += padRight(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short" }).format(new Date(d.date + "T12:00:00Z")), 8);
    cv.text(1, y++, header, C.cyan);
    y++;
    for (const c of cities) {
      cv.text(1, y, padRight(c.name, 13), C.white);
      c.days.slice(0, 3).forEach((d, k) => cv.text(14 + k * 8, y, padRight(t(d.max), 8), tempColour(d.max)));
      y++;
      c.days.slice(0, 3).forEach((d, k) => cv.text(14 + k * 8, y, fit(weatherShort(d.code), 7), C.green));
      y++;
    }
    footer(cv, `Overview ${PAGES.weather}  Map ${PAGES.weatherMap}`, 1, 1);
    pages.push({ num: PAGES.weatherOutlook, title: "3-day outlook", section: "weather", subpages: [{ rows: cv.toRows() }], fastext: weatherFx() });
  }
  return pages;
}
