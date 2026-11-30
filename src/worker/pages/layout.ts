import type { Colour, FastextLink, Page, SectionId, Subpage } from "../../shared/types";
import { CONTENT_ROWS } from "../../shared/types";
import { Canvas } from "./canvas";
import { centre, fit, padLeft, wrap } from "../text/format";
import type { Story } from "../inputs";

export const C = { black: 0, red: 1, green: 2, yellow: 3, blue: 4, magenta: 5, cyan: 6, white: 7 } as const satisfies Record<string, Colour>;

export interface Theme {
  band: Colour;
  title: Colour;
  accent: Colour;
}

export const THEMES: Record<SectionId, Theme> = {
  index: { band: C.blue, title: C.yellow, accent: C.cyan },
  news: { band: C.red, title: C.white, accent: C.yellow },
  tech: { band: C.magenta, title: C.white, accent: C.cyan },
  business: { band: C.blue, title: C.white, accent: C.green },
  sport: { band: C.green, title: C.black, accent: C.yellow },
  weather: { band: C.blue, title: C.yellow, accent: C.cyan },
  entertainment: { band: C.magenta, title: C.yellow, accent: C.white },
  about: { band: C.cyan, title: C.black, accent: C.yellow },
};

/** First content row available below the double-height title and subtitle. */
export const BODY_TOP = 3;
/** Last content row index used for body text; row 21 (screen row 22) is the footer. */
export const BODY_BOTTOM = CONTENT_ROWS - 2;
export const BODY_ROWS = BODY_BOTTOM - BODY_TOP + 1;

/** Little mosaic flourish drawn at the right of every title band. */
const FLOURISH = ["##..##..##..", ".##..##..##.", "..##..##..##"];

export function titleBlock(cv: Canvas, theme: Theme, title: string, subtitle?: string): void {
  cv.band(0, theme.band).text(1, 0, fit(title.toUpperCase(), 30), theme.title, theme.band).doubleHeight(0);
  // One cell row of mosaic, stretched to two by the double-height attribute.
  cv.mosaic(33, 0, FLOURISH, theme.title, theme.band);
  if (subtitle) cv.text(1, 2, fit(subtitle, 38), theme.accent);
}

export function footer(cv: Canvas, left: string, sub: number, total: number, colour: Colour = C.cyan): void {
  const right = total > 1 ? `${sub}/${total}` : "";
  const leftW = 40 - 1 - (right ? right.length + 1 : 0);
  // Footer text is built internally (page numbers and labels), so keep its double spaces.
  const l = Array.from(left);
  cv.text(1, CONTENT_ROWS - 1, l.length > leftW - 1 ? fit(left, leftW - 1) : left, colour);
  if (right) cv.text(40 - right.length, CONTENT_ROWS - 1, right, C.white);
}

export function fastext(r: FastextLink, g: FastextLink, y: FastextLink, c: FastextLink): Page["fastext"] {
  return [r, g, y, c];
}

export function link(label: string, page: number): FastextLink {
  return { label: fit(label, 9), page };
}

/** A list item: 3-digit page number then a wrapped headline. */
export interface ListItem {
  page?: number;
  text: string;
}

/**
 * Lay out a headline list over as many subpages as needed.
 * Each item uses at most `maxLines` lines and is followed by a spacer row when it fits.
 */
export function listPage(opts: {
  num: number;
  section: SectionId;
  title: string;
  subtitle: string;
  items: ListItem[];
  footerText: string;
  fastext: Page["fastext"];
  maxLines?: number;
  emptyText?: string;
}): Page {
  const theme = THEMES[opts.section];
  const maxLines = opts.maxLines ?? 2;
  type Block = Array<{ num?: string; text: string }>;
  const blocks: Block[] = opts.items.map((it) =>
    wrap(it.text, 35)
      .slice(0, maxLines)
      .map((line, i) => ({ num: i === 0 && it.page ? String(it.page) : undefined, text: line })),
  );
  const pages: Block[][] = [];
  let cur: Block[] = [];
  let used = 0;
  for (const b of blocks) {
    const need = b.length + (cur.length ? 1 : 0);
    if (used + need > BODY_ROWS && cur.length) {
      pages.push(cur);
      cur = [];
      used = 0;
    }
    used += b.length + (cur.length ? 1 : 0);
    cur.push(b);
  }
  if (cur.length) pages.push(cur);
  if (!pages.length) pages.push([]);

  const subpages: Subpage[] = pages.map((blocksOnPage, i) => {
    const cv = new Canvas();
    titleBlock(cv, theme, opts.title, opts.subtitle);
    let y = BODY_TOP;
    if (!blocksOnPage.length) {
      for (const line of wrap(opts.emptyText ?? "No items right now. Please try later.", 38)) cv.text(1, y++, line, C.white);
    }
    blocksOnPage.forEach((b, bi) => {
      if (bi > 0) y++;
      for (const line of b) {
        if (line.num) cv.text(0, y, padLeft(line.num, 3), theme.accent);
        cv.text(4, y, line.text, C.white);
        y++;
      }
    });
    footer(cv, opts.footerText, i + 1, pages.length);
    return { rows: cv.toRows() };
  });
  return { num: opts.num, title: opts.title, section: opts.section, subpages, fastext: opts.fastext };
}

export function formatTime(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d).replace(/,/g, "");
}

/** A full-page story, split into subpages if the text is long. */
export function storyPage(opts: {
  num: number;
  section: SectionId;
  sectionTitle: string;
  story: Story;
  credit: string;
  footerText: string;
  fastext: Page["fastext"];
}): Page {
  const theme = THEMES[opts.section];
  const head = wrap(opts.story.title, 38).slice(0, 4);
  const body = wrap(opts.story.summary || "No summary was supplied with this story.", 38);
  const when = formatTime(opts.story.published);
  const firstAvail = BODY_ROWS - head.length - 1;
  const chunks: string[][] = [];
  let rest = body;
  chunks.push(rest.slice(0, firstAvail));
  rest = rest.slice(firstAvail);
  while (rest.length) {
    chunks.push(rest.slice(0, BODY_ROWS - 2));
    rest = rest.slice(BODY_ROWS - 2);
  }
  const subpages: Subpage[] = chunks.map((chunk, i) => {
    const cv = new Canvas();
    titleBlock(cv, theme, opts.sectionTitle, when ? `${opts.credit}  ${when}` : opts.credit);
    let y = BODY_TOP;
    if (i === 0) {
      for (const line of head) cv.text(1, y++, line, theme.accent);
      y++;
    } else {
      cv.text(1, y++, fit(head[0] + " (cont.)", 38), theme.accent);
      y++;
    }
    for (const line of chunk) cv.text(1, y++, line, C.white);
    footer(cv, opts.footerText, i + 1, chunks.length);
    return { rows: cv.toRows() };
  });
  return { num: opts.num, title: fit(opts.story.title, 40), section: opts.section, subpages, fastext: opts.fastext };
}

/** A single-subpage text page for errors and fallbacks. */
export function messagePage(num: number, section: SectionId, title: string, lines: string[], fx: Page["fastext"]): Page {
  const theme = THEMES[section];
  const cv = new Canvas();
  titleBlock(cv, theme, title, "Service information");
  let y = BODY_TOP + 2;
  for (const para of lines) {
    for (const line of wrap(para, 38)) {
      if (y > BODY_BOTTOM) break;
      cv.text(1, y++, line, C.white);
    }
    y++;
  }
  cv.text(0, CONTENT_ROWS - 1, centre("PAGE40", 40), C.cyan);
  return { num, title, section, subpages: [{ rows: cv.toRows() }], fastext: fx };
}
