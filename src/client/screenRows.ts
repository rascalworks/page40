import type { Colour, Row, Span } from "../shared/types";

/** Row 0: "P100  PAGE40 1  100      29 Nov 15:04:05" (exactly 40 cells). */
export function headerRow(buffer: string, counter: string, clock: string, hunting: boolean): Row {
  const spans: Span[] = [
    { t: ` P${buffer.padEnd(3, "-")}`, f: 7 },
    { t: "  " },
    { t: "PAGE40 1", f: 3 },
    { t: "  " },
    { t: counter.padStart(3, " ").slice(-3), f: hunting ? 2 : 7 },
  ];
  const used = spans.reduce((n, s) => n + s.t.length, 0);
  spans.push({ t: " ".repeat(Math.max(0, 40 - used - clock.length)) }, { t: clock.slice(0, 15), f: 3 });
  return { s: spans };
}

function line(t: string, f: Colour = 7, b?: Colour): Row {
  return { s: [{ t: t.slice(0, 40), f, ...(b !== undefined ? { b } : {}) }] };
}

/** Shown when a hunt lands on a page that is not in the catalogue. */
export function notFoundRows(page: number): Row[] {
  return [
    { s: [{ t: " PAGE NOT IN SERVICE".padEnd(40), f: 3, b: 1 }], dh: true },
    { s: [] },
    { s: [] },
    line(` P${page} is not being broadcast.`),
    { s: [] },
    line(" Try one of these:", 6),
    { s: [] },
    line("   100  Main index", 7),
    line("   101  UK news", 7),
    line("   300  Sport", 7),
    line("   400  Weather", 7),
    line("   888  Status and keys", 7),
  ];
}

export function loadingRows(message: string): Row[] {
  return [{ s: [] }, { s: [] }, { s: [] }, line(` ${message}`, 6)];
}
