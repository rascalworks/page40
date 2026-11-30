import { useEffect, useState, type RefObject } from "react";

export interface CellSize {
  /** Cell width in CSS px (integer). */
  w: number;
  /** Cell height in CSS px (integer). */
  h: number;
}

/**
 * Largest whole-pixel teletext cell that fits the element while keeping the 40x24 screen at 4:3.
 * 4:3 over 40x24 cells means each cell is 0.8 as wide as it is tall. Whole-pixel cells avoid
 * hairline seams between coloured cells and mosaic blocks.
 */
export function useCellSize(ref: RefObject<HTMLElement | null>): CellSize {
  const [size, setSize] = useState<CellSize>({ w: 16, h: 20 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      // Leave room for the bezel padding (0.6 cell top/bottom, 1 cell left/right) so the tube curve never clips text.
      const h = Math.max(5, Math.floor(Math.min(r.height / 25.2, r.width / 42 / 0.8)));
      setSize({ w: Math.max(4, Math.round(h * 0.8)), h });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}
