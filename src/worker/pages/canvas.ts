/**
 * A 40x22 cell canvas for building page content (screen rows 1-22).
 * Writes that would run past column 40 throw, so overflow is caught at build time.
 */
import { COLS, CONTENT_ROWS, type Colour, type Row, type Span } from "../../shared/types";
import { cellLength } from "../text/format";

interface Cell {
  ch: string;
  f: Colour;
  b: Colour;
}

export class OverflowError extends Error {}

export class Canvas {
  private cells: Cell[][];
  private dh = new Set<number>();

  constructor() {
    this.cells = Array.from({ length: CONTENT_ROWS }, () =>
      Array.from({ length: COLS }, () => ({ ch: " ", f: 7 as Colour, b: 0 as Colour })),
    );
  }

  /** Write text at column x, row y (0-based content row). Throws if it would pass column 40. */
  text(x: number, y: number, s: string, f: Colour = 7, b?: Colour): this {
    this.checkRow(y);
    const chars = Array.from(s);
    if (x < 0 || x + chars.length > COLS) {
      throw new OverflowError(`text overflows 40 columns at row ${y + 1}, col ${x}: "${s}" (${cellLength(s)} cells)`);
    }
    chars.forEach((ch, i) => {
      const cell = this.cells[y][x + i];
      cell.ch = ch;
      cell.f = f;
      if (b !== undefined) cell.b = b;
    });
    return this;
  }

  /** Paint a background band over columns [x, x+w). */
  band(y: number, b: Colour, x = 0, w = COLS - x): this {
    this.checkRow(y);
    for (let i = x; i < Math.min(COLS, x + w); i++) this.cells[y][i].b = b;
    return this;
  }

  /** Mark row y as double height. Row y+1 is cleared and hidden by the renderer. */
  doubleHeight(y: number): this {
    this.checkRow(y);
    if (y + 1 >= CONTENT_ROWS) throw new OverflowError(`double-height row ${y + 1} has no row below it`);
    this.dh.add(y);
    for (const cell of this.cells[y + 1]) {
      cell.ch = " ";
      cell.f = 7;
      cell.b = 0;
    }
    return this;
  }

  /**
   * Draw a 1-bit bitmap ("#" = on) as teletext sextant mosaics. Each cell is 2 px wide, 3 px tall.
   */
  mosaic(x: number, y: number, bitmap: string[], f: Colour, b?: Colour): this {
    const h = bitmap.length;
    const w = Math.max(...bitmap.map((r) => r.length));
    const cols = Math.ceil(w / 2);
    const rows = Math.ceil(h / 3);
    const px = (r: number, c: number) => (bitmap[r]?.[c] ?? ".") === "#";
    for (let cy = 0; cy < rows; cy++) {
      let line = "";
      for (let cx = 0; cx < cols; cx++) {
        let v = 0;
        for (let sy = 0; sy < 3; sy++)
          for (let sx = 0; sx < 2; sx++) if (px(cy * 3 + sy, cx * 2 + sx)) v |= 1 << (sy * 2 + sx);
        line += sextant(v);
      }
      this.text(x, y + cy, line, f, b);
    }
    return this;
  }

  toRows(): Row[] {
    const rows: Row[] = this.cells.map((cells, y) => {
      const spans: Span[] = [];
      for (const cell of cells) {
        const last = spans[spans.length - 1];
        const f = cell.f === 7 ? undefined : cell.f;
        const b = cell.b === 0 ? undefined : cell.b;
        if (last && last.f === f && last.b === b) last.t += cell.ch;
        else spans.push({ t: cell.ch, ...(f !== undefined ? { f } : {}), ...(b !== undefined ? { b } : {}) });
      }
      // Trim trailing default-style blanks to keep the bundle small; the renderer pads to 40.
      const tail = spans[spans.length - 1];
      if (tail && tail.f === undefined && tail.b === undefined) {
        tail.t = tail.t.replace(/ +$/, "");
        if (!tail.t) spans.pop();
      }
      return this.dh.has(y) ? { s: spans, dh: true } : { s: spans };
    });
    while (rows.length && rows[rows.length - 1].s.length === 0 && !rows[rows.length - 1].dh) rows.pop();
    return rows;
  }

  private checkRow(y: number) {
    if (!Number.isInteger(y) || y < 0 || y >= CONTENT_ROWS) throw new OverflowError(`row ${y + 1} outside content rows 1-22`);
  }
}

/**
 * Map a 6-bit sextant value to its Unicode character.
 * Bits: 1 top-left, 2 top-right, 4 mid-left, 8 mid-right, 16 bottom-left, 32 bottom-right.
 */
export function sextant(v: number): string {
  if (v === 0) return " ";
  if (v === 63) return "\u2588";
  if (v === 21) return "\u258C";
  if (v === 42) return "\u2590";
  const offset = v - 1 - (v > 21 ? 1 : 0) - (v > 42 ? 1 : 0);
  return String.fromCodePoint(0x1fb00 + offset);
}
