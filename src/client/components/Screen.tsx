import { memo, type MouseEvent } from "react";
import type { FastextLink, Row, Span } from "../../shared/types";
import { COLS, MAX_PAGE, MIN_PAGE } from "../../shared/types";

interface Cell {
  ch: string;
  f: number;
  b: number;
  page?: number;
}

/** Expand spans into exactly 40 cells; find 3-digit page numbers so they can be clicked. */
function toCells(spans: Span[]): Cell[] {
  const cells: Cell[] = [];
  for (const s of spans) for (const ch of s.t) cells.push({ ch, f: s.f ?? 7, b: s.b ?? 0 });
  cells.length = Math.min(cells.length, COLS);
  while (cells.length < COLS) cells.push({ ch: " ", f: 7, b: 0 });
  for (let i = 0; i <= COLS - 3; i++) {
    const a = cells[i].ch, b = cells[i + 1].ch, c = cells[i + 2].ch;
    if (!/\d/.test(a) || !/\d/.test(b) || !/\d/.test(c)) continue;
    if (i > 0 && /\d/.test(cells[i - 1].ch)) continue;
    if (i + 3 < COLS && /[\d.,:%]/.test(cells[i + 3].ch)) continue; // skip times, prices, 4+ digit numbers
    if (i > 0 && /[.,:£$-]/.test(cells[i - 1].ch)) continue;
    const n = Number(a + b + c);
    if (n >= MIN_PAGE && n <= MAX_PAGE) for (let k = 0; k < 3; k++) cells[i + k].page = n;
  }
  return cells;
}

const RowView = memo(function RowView({ row, index }: { row: Row; index: number }) {
  const cells = toCells(row.s);
  return (
    <div className={row.dh ? "tt-row tt-dh" : "tt-row"} style={{ gridRow: row.dh ? `${index + 1} / span 2` : `${index + 1}` }}>
      {cells.map((c, i) => (
        <span key={i} className={`tt-cell fg${c.f} bg${c.b}${c.page ? " tt-link" : ""}`} data-page={c.page}>
          <span className="tt-glyph">{c.ch}</span>
        </span>
      ))}
    </div>
  );
});

const FASTEXT_COLOURS = [1, 2, 3, 6];

export interface ScreenProps {
  header: Row;
  rows: Row[];
  fastext?: FastextLink[];
  onPage: (page: number) => void;
}

export function Screen({ header, rows, fastext, onPage }: ScreenProps) {
  const click = (e: MouseEvent<HTMLDivElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-page]");
    const n = Number(el?.dataset.page);
    if (n) onPage(n);
  };
  // Content rows 1-22; a double-height row hides the row beneath it.
  const content: Array<{ row: Row; index: number }> = [];
  for (let i = 0; i < 22; i++) {
    const row = rows[i] ?? { s: [] };
    content.push({ row, index: i + 1 });
    if (row.dh) i++;
  }
  return (
    <div className="tt-screen" onClick={click} role="document" aria-label="Teletext page">
      <RowView row={header} index={0} />
      {content.map(({ row, index }) => (
        <RowView key={index} row={row} index={index} />
      ))}
      <div className="tt-row tt-fastext" style={{ gridRow: "24" }}>
        {(fastext ?? []).slice(0, 4).map((f, i) => (
          <button
            key={i}
            type="button"
            className={`tt-fast fg${FASTEXT_COLOURS[i]}`}
            data-page={f.page}
            title={`${["Red", "Green", "Yellow", "Cyan"][i]}: page ${f.page}`}
          >
            {Array.from((" " + f.label.slice(0, 9)).padEnd(10, " ")).map((ch, k) => (
              <span key={k} className="tt-cell">
                <span className="tt-glyph">{ch}</span>
              </span>
            ))}
          </button>
        ))}
      </div>
    </div>
  );
}
