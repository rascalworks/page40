/**
 * Bundle format shared by the Worker (producer) and the client (renderer).
 * One JSON document holds the whole catalogue, so page flips never hit the network.
 */

/** Teletext Level 1 palette index: 0 black, 1 red, 2 green, 3 yellow, 4 blue, 5 magenta, 6 cyan, 7 white. */
export type Colour = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const COLOUR_NAMES = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"] as const;

/** A run of characters sharing one style. Omitted fg = white (7), omitted bg = black (0). */
export interface Span {
  t: string;
  f?: Colour;
  b?: Colour;
}

/** One screen row. `dh` = double height: the row also covers the row below, which must be blank. */
export interface Row {
  s: Span[];
  dh?: boolean;
}

export interface FastextLink {
  label: string;
  page: number;
}

export interface Subpage {
  /** Content rows 1-22 (index 0 = screen row 1). Missing rows render blank. */
  rows: Row[];
}

export interface Page {
  num: number;
  title: string;
  section: SectionId;
  subpages: Subpage[];
  /** Red, Green, Yellow, Cyan. */
  fastext: [FastextLink, FastextLink, FastextLink, FastextLink];
  /** True when this page was carried over from the previous bundle because its feed failed. */
  stale?: boolean;
}

export type SectionId = "index" | "news" | "tech" | "business" | "sport" | "weather" | "entertainment" | "about";

export interface FeedHealth {
  id: string;
  label: string;
  ok: boolean;
  items: number;
  error?: string;
  ms?: number;
}

export interface BundleMeta {
  version: 1;
  builtAt: string;
  source: "live" | "seed";
  health: FeedHealth[];
  pageCount: number;
}

export interface Bundle {
  meta: BundleMeta;
  pages: Record<string, Page>;
}

export const COLS = 40;
export const ROWS = 24;
export const CONTENT_ROWS = 22;
export const MIN_PAGE = 100;
export const MAX_PAGE = 899;
