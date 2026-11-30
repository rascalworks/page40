import type { SectionId } from "./types";

/** Magazine map: page ranges owned by each section. Used for fallbacks and the P100 directory. */
export interface SectionRange {
  id: SectionId;
  label: string;
  from: number;
  to: number;
}

export const SECTIONS: SectionRange[] = [
  { id: "index", label: "Main index", from: 100, to: 100 },
  { id: "news", label: "UK & World news", from: 101, to: 120 },
  { id: "tech", label: "Tech & science", from: 150, to: 160 },
  { id: "business", label: "Business & markets", from: 200, to: 220 },
  { id: "sport", label: "Sport", from: 300, to: 330 },
  { id: "weather", label: "UK weather", from: 400, to: 415 },
  { id: "entertainment", label: "Entertainment & TV", from: 500, to: 520 },
  { id: "about", label: "About & status", from: 888, to: 888 },
];

export function sectionFor(page: number): SectionRange | undefined {
  return SECTIONS.find((s) => page >= s.from && page <= s.to);
}

export const PAGES = {
  index: 100,
  newsUk: 101,
  newsWorld: 102,
  newsStoriesFrom: 103,
  newsStoriesTo: 120,
  tech: 150,
  techStoriesFrom: 151,
  techStoriesTo: 155,
  science: 156,
  scienceStoriesFrom: 157,
  scienceStoriesTo: 160,
  business: 200,
  markets: 201,
  businessStoriesFrom: 202,
  businessStoriesTo: 220,
  sport: 300,
  football: 301,
  f1: 302,
  sportStoriesFrom: 303,
  sportStoriesTo: 312,
  footballStoriesFrom: 313,
  footballStoriesTo: 322,
  f1StoriesFrom: 323,
  f1StoriesTo: 330,
  weather: 400,
  weatherMap: 401,
  weatherCitiesFrom: 402,
  weatherOutlook: 408,
  entertainment: 500,
  entStoriesFrom: 501,
  entStoriesTo: 512,
  highlights: 519,
  onTheBox: 520,
  about: 888,
} as const;
