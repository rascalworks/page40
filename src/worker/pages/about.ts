import type { BundleMeta, Page, Subpage } from "../../shared/types";
import { PAGES } from "../../shared/magazine";
import { Canvas } from "./canvas";
import { BODY_TOP, C, THEMES, fastext, footer, formatTime, link, titleBlock } from "./layout";
import { fit, padRight, wrap } from "../text/format";

export function aboutPage(meta: Omit<BundleMeta, "pageCount">, pageCount: number): Page {
  const theme = THEMES.about;
  const subs: Subpage[] = [];

  // 1/3: the 888 joke and build status
  {
    const cv = new Canvas();
    titleBlock(cv, theme, "888 Engine Room", "Subtitles are off. Status is on.");
    let y = BODY_TOP;
    for (const line of wrap("There are no subtitles on a web page, so P888 shows how PAGE40 is running instead.", 38)) cv.text(1, y++, line, C.white);
    y++;
    cv.text(1, y, "Last build ", C.cyan).text(12, y++, fit(formatTime(meta.builtAt) || meta.builtAt, 27), C.yellow);
    cv.text(1, y, "Data       ", C.cyan).text(12, y++, meta.source === "seed" ? "DEMO SEED DATA" : "LIVE FEEDS", meta.source === "seed" ? C.magenta : C.green);
    cv.text(1, y, "Pages      ", C.cyan).text(12, y++, String(pageCount), C.white);
    const ok = meta.health.filter((h) => h.ok).length;
    cv.text(1, y, "Feeds OK   ", C.cyan).text(12, y++, `${ok} of ${meta.health.length}`, ok === meta.health.length ? C.green : C.yellow);
    y++;
    for (const line of wrap("Pages rebuild every 15 minutes. One feed failing never stops the others.", 38)) cv.text(1, y++, line, C.white);
    subs.push({ rows: cv.toRows() });
  }

  // 2/3: feed health
  {
    const cv = new Canvas();
    titleBlock(cv, theme, "888 Feed Health", "Result of the last build");
    let y = BODY_TOP;
    cv.text(1, y++, padRight("FEED", 22) + padRight("STATE", 7) + "ITEMS", C.cyan);
    for (const h of meta.health.slice(0, 16)) {
      cv.text(1, y, padRight(fit(h.label, 21), 22), C.white);
      cv.text(23, y, padRight(h.ok ? "OK" : "FAIL", 7), h.ok ? C.green : C.red);
      cv.text(30, y, fit(String(h.items), 9), C.yellow);
      y++;
    }
    const failed = meta.health.find((h) => !h.ok && h.error);
    if (failed && y <= 19) cv.text(1, ++y, fit(`${failed.label}: ${failed.error}`, 38), C.magenta);
    subs.push({ rows: cv.toRows() });
  }

  // 3/3: keyboard shortcuts
  {
    const cv = new Canvas();
    titleBlock(cv, theme, "888 Keys", "Keyboard and remote");
    const keys: Array<[string, string]> = [
      ["0-9", "Type a 3-digit page, 100-899"],
      ["R G Y C", "Fastext red, green, yellow, cyan"],
      ["< >", "Previous / next subpage"],
      ["P / Space", "Pause or resume rotation"],
      ["Backspace", "Clear the page being typed"],
      ["I", "Go to the index, P100"],
      ["K", "Open the remote keypad"],
      ["S", "Settings"],
      ["Click", "Any page number on screen"],
    ];
    let y = BODY_TOP;
    for (const [k, v] of keys) {
      cv.text(1, y, padRight(k, 11), C.yellow).text(12, y, fit(v, 27), C.white);
      y += 2;
    }
    subs.push({ rows: cv.toRows() });
  }

  // Footers are added once the subpage count is known, so the n/m counter is right.
  const withFooters = subs.map((s, i) => addFooter(s, `Index ${PAGES.index}`, i + 1, subs.length));
  return {
    num: PAGES.about,
    title: "About PAGE40",
    section: "about",
    subpages: withFooters,
    fastext: fastext(link("Index", PAGES.index), link("News", PAGES.newsUk), link("Weather", PAGES.weather), link("Sport", PAGES.sport)),
  };
}

function addFooter(sub: Subpage, text: string, n: number, total: number): Subpage {
  const cv = new Canvas();
  footer(cv, text, n, total);
  const foot = cv.toRows()[21];
  const rows = sub.rows.slice();
  while (rows.length < 21) rows.push({ s: [] });
  rows[21] = foot;
  return { rows };
}
