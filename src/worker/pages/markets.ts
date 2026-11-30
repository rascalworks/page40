import type { Page } from "../../shared/types";
import { PAGES } from "../../shared/magazine";
import type { Markets } from "../inputs";
import { Canvas } from "./canvas";
import { BODY_TOP, C, THEMES, fastext, footer, link, titleBlock } from "./layout";
import { fit, padLeft, padRight } from "../text/format";

const FX_NAMES: Record<string, string> = {
  USD: "US dollar", EUR: "Euro", JPY: "Japanese yen", CHF: "Swiss franc", CAD: "Canadian dollar",
  AUD: "Australian dollar", NZD: "NZ dollar", SEK: "Swedish krona", NOK: "Norwegian krone", INR: "Indian rupee",
};

function num(n: number, dp: number): string {
  return n.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

export function marketsPage(m: Markets): Page {
  const cv = new Canvas();
  titleBlock(cv, THEMES.business, "Markets", m.date ? `Reference rates for ${m.date}` : "Reference rates");
  let y = BODY_TOP;
  cv.text(1, y++, padRight(`£1 ${m.base === "GBP" ? "BUYS" : "IN " + m.base}`, 26) + padLeft("RATE", 12), C.cyan);
  for (const r of m.fx.slice(0, 8)) {
    cv.text(1, y, padRight(`${r.code} ${fit(FX_NAMES[r.code] ?? "", 20)}`, 26), C.white);
    cv.text(27, y, padLeft(num(r.rate, r.rate >= 100 ? 2 : 4), 12), C.yellow);
    y++;
  }
  if (m.crypto.length) {
    y++;
    cv.text(1, y++, padRight("CRYPTO IN £", 20) + padLeft("PRICE", 10) + padLeft("24H", 8), C.cyan);
    for (const q of m.crypto.slice(0, 4)) {
      const ch = `${q.change24h >= 0 ? "+" : ""}${num(q.change24h, 1)}%`;
      cv.text(1, y, padRight(fit(q.name, 19), 20), C.white);
      cv.text(21, y, padLeft(num(q.gbp, q.gbp >= 100 ? 0 : 2), 10), C.yellow);
      cv.text(31, y, padLeft(ch, 8), q.change24h >= 0 ? C.green : C.red);
      y++;
    }
  }
  y++;
  if (y <= 19) cv.text(1, y++, fit("Indicative only. Not for trading.", 38), C.magenta);
  const sources = [m.fx.length ? "Frankfurter" : "", m.crypto.length ? "CoinGecko" : ""].filter(Boolean).join(", ");
  if (sources && y <= 20) cv.text(1, y, fit(`Source: ${sources}`, 38), C.cyan);
  footer(cv, `Business news ${PAGES.business}`, 1, 1);
  return {
    num: PAGES.markets,
    title: "Markets",
    section: "business",
    subpages: [{ rows: cv.toRows() }],
    fastext: fastext(link("Business", PAGES.business), link("Weather", PAGES.weather), link("Sport", PAGES.sport), link("Index", PAGES.index)),
  };
}
