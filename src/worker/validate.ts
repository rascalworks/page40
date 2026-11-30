import { COLS, CONTENT_ROWS, MAX_PAGE, MIN_PAGE, type Bundle } from "../shared/types";
import { cellLength } from "./text/format";

export interface LineIssue {
  page: number;
  subpage: number;
  row: number;
  length: number;
  text: string;
}

export interface Validation {
  ok: boolean;
  pages: number;
  subpages: number;
  rows: number;
  longest: number;
  issues: string[];
  overlong: LineIssue[];
}

/** Check every generated row of every subpage: max 40 cells, max 22 rows, valid page numbers, fastext targets. */
export function validateBundle(b: Bundle): Validation {
  const issues: string[] = [];
  const overlong: LineIssue[] = [];
  let subpages = 0;
  let rows = 0;
  let longest = 0;
  for (const [key, p] of Object.entries(b.pages)) {
    if (String(p.num) !== key) issues.push(`page key ${key} != num ${p.num}`);
    if (p.num < MIN_PAGE || p.num > MAX_PAGE) issues.push(`page ${p.num} out of range`);
    if (!p.subpages.length) issues.push(`page ${p.num} has no subpages`);
    if (p.fastext.length !== 4) issues.push(`page ${p.num} fastext needs 4 links`);
    for (const f of p.fastext) {
      if (cellLength(f.label) > 9) issues.push(`page ${p.num} fastext label too long: ${f.label}`);
      if (!b.pages[String(f.page)]) issues.push(`page ${p.num} fastext -> missing page ${f.page}`);
    }
    p.subpages.forEach((sp, si) => {
      subpages++;
      if (sp.rows.length > CONTENT_ROWS) issues.push(`page ${p.num}/${si + 1} has ${sp.rows.length} rows`);
      sp.rows.forEach((r, ri) => {
        rows++;
        const text = r.s.map((s) => s.t).join("");
        const len = cellLength(text);
        longest = Math.max(longest, len);
        if (len > COLS) overlong.push({ page: p.num, subpage: si + 1, row: ri + 1, length: len, text });
        if (r.dh) {
          const below = sp.rows[ri + 1];
          if (ri + 1 >= CONTENT_ROWS) issues.push(`page ${p.num}/${si + 1} double-height on last row`);
          if (below && below.s.some((s) => s.t.trim() || s.b)) issues.push(`page ${p.num}/${si + 1} row under double-height row ${ri + 1} is not blank`);
        }
        for (const s of r.s) {
          for (const ch of s.t) {
            const cp = ch.codePointAt(0)!;
            if (cp < 0x20 || (cp >= 0x7f && cp < 0xa0)) issues.push(`page ${p.num} control character U+${cp.toString(16)}`);
          }
        }
      });
    });
  }
  if (!b.pages["100"]) issues.push("missing P100");
  if (!b.pages["888"]) issues.push("missing P888");
  return { ok: !issues.length && !overlong.length, pages: Object.keys(b.pages).length, subpages, rows, longest, issues, overlong };
}
