/**
 * 40-column text helpers. Everything that ends up on a page goes through `sanitize`
 * and then `wrap`/`fit`, so no line can exceed the teletext width.
 */
import { COLS } from "../../shared/types";

/** Characters the bundled Bedstead font renders and that read well on a teletext page. */
const EXTRA_ALLOWED = new Set(["£", "°", "€", "½", "¼", "¾", "÷", "×", "←", "→", "↑", "↓"]);

const REPLACEMENTS: Array<[RegExp, string]> = [
  [/[\u2018\u2019\u201A\u201B\u2032\u00B4`]/g, "'"],
  [/[\u201C\u201D\u201E\u201F\u2033\u00AB\u00BB]/g, '"'],
  [/[\u2010-\u2015\u2212]/g, "-"],
  [/\u2026/g, "..."],
  [/[\u00A0\u2000-\u200A\u202F\u205F\u3000\t\r\n]/g, " "],
  [/[\u200B-\u200D\u2060\uFEFF]/g, ""],
  [/\u2022|\u00B7/g, "*"],
  [/\u00AE/g, "(R)"],
  [/\u00A9/g, "(C)"],
  [/\u2122/g, "TM"],
  [/\u00DF/g, "ss"],
  [/[\u00C6]/g, "AE"],
  [/[\u00E6]/g, "ae"],
  [/[\u00D8]/g, "O"],
  [/[\u00F8]/g, "o"],
];

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", pound: "£", euro: "€",
  deg: "°", hellip: "...", ndash: "-", mdash: "-", lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"',
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, body: string) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? m;
  });
}

/** Strip markup and reduce text to printable ASCII plus a few teletext-safe symbols. */
export function sanitize(input: unknown): string {
  let s = typeof input === "string" ? input : input == null ? "" : String(input);
  s = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>/g, " ");
  s = decodeEntities(s);
  for (const [re, rep] of REPLACEMENTS) s = s.replace(re, rep);
  // Fold accents: e-acute -> e, etc.
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  let out = "";
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    if ((cp >= 0x20 && cp <= 0x7e) || EXTRA_ALLOWED.has(ch)) out += ch;
    // anything else (emoji, CJK, control chars, variation selectors) is dropped
  }
  return out.replace(/ {2,}/g, " ").trim();
}

/** Length in screen cells (code points), not UTF-16 units. */
export function cellLength(s: string): number {
  let n = 0;
  for (const _ of s) n++;
  return n;
}

export function sliceCells(s: string, start: number, end?: number): string {
  return Array.from(s).slice(start, end).join("");
}

/**
 * Word-wrap to `width` cells. Words longer than the width are hard-split.
 * Input should already be sanitized; this function sanitizes again defensively.
 */
export function wrap(text: string, width: number = COLS): string[] {
  if (width < 1) throw new Error("wrap width must be >= 1");
  const words = sanitize(text).split(" ").filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (let word of words) {
    while (cellLength(word) > width) {
      if (line) {
        lines.push(line);
        line = "";
      }
      lines.push(sliceCells(word, 0, width));
      word = sliceCells(word, width);
    }
    if (!word) continue;
    if (!line) line = word;
    else if (cellLength(line) + 1 + cellLength(word) <= width) line += " " + word;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Truncate to `width` cells, adding "..." when cut (if room). */
export function fit(text: string, width: number): string {
  const s = sanitize(text);
  if (cellLength(s) <= width) return s;
  if (width <= 3) return sliceCells(s, 0, width);
  return sliceCells(s, 0, width - 3).trimEnd() + "...";
}

export function padRight(s: string, width: number): string {
  const n = cellLength(s);
  return n >= width ? sliceCells(s, 0, width) : s + " ".repeat(width - n);
}

export function padLeft(s: string, width: number): string {
  const n = cellLength(s);
  return n >= width ? sliceCells(s, 0, width) : " ".repeat(width - n) + s;
}

export function centre(s: string, width: number): string {
  const n = cellLength(s);
  if (n >= width) return sliceCells(s, 0, width);
  const left = Math.floor((width - n) / 2);
  return " ".repeat(left) + s + " ".repeat(width - n - left);
}
