import type { Bundle, Page, SectionId } from "../../shared/types";
import { PAGES, SECTIONS } from "../../shared/magazine";
import type { Inputs, Story } from "../inputs";
import { Canvas } from "./canvas";
import { C, THEMES, fastext, footer, link, listPage, messagePage, storyPage, type ListItem } from "./layout";
import { glyphBitmap } from "./masthead";
import { weatherPages } from "./weather";
import { marketsPage } from "./markets";
import { aboutPage } from "./about";
import { ON_THE_BOX, PAGE40_TIPS } from "../content/curated";
import { centre, fit, wrap } from "../text/format";

export interface BuildOptions {
  builtAt: string;
  source: "live" | "seed";
  /** Last good bundle. Pages for a failed section are carried over from here. */
  previous?: Bundle | null;
}

const indexFx = () =>
  fastext(link("News", PAGES.newsUk), link("Sport", PAGES.sport), link("Weather", PAGES.weather), link("Business", PAGES.business));

/** Remove duplicate stories (same title) across feeds, keeping the first. */
function dedupe(lists: Array<Story[] | null>): Array<Story[] | null> {
  const seen = new Set<string>();
  return lists.map((list) =>
    list
      ? list.filter((s) => {
          const k = s.title.toLowerCase();
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        })
      : null,
  );
}

/** Build a headline index plus one story page per item, numbered from `from` to `to`. */
function storySet(opts: {
  section: SectionId;
  indexNum: number;
  title: string;
  subtitle: string;
  credit: string;
  stories: Story[];
  from: number;
  to: number;
  indexFx: Page["fastext"];
  nextSection: { label: string; page: number };
}): Page[] {
  const take = opts.stories.slice(0, opts.to - opts.from + 1);
  const pages: Page[] = [];
  const items: ListItem[] = take.map((s, i) => ({ page: opts.from + i, text: s.title }));
  pages.push(
    listPage({
      num: opts.indexNum,
      section: opts.section,
      title: opts.title,
      subtitle: opts.subtitle,
      items,
      footerText: `${opts.nextSection.label} ${opts.nextSection.page}  Index ${PAGES.index}`,
      fastext: opts.indexFx,
    }),
  );
  take.forEach((story, i) => {
    const num = opts.from + i;
    const next = i + 1 < take.length ? num + 1 : opts.indexNum;
    pages.push(
      storyPage({
        num,
        section: opts.section,
        sectionTitle: opts.title,
        story,
        credit: opts.credit,
        footerText: i + 1 < take.length ? `Next ${next}  Headlines ${opts.indexNum}` : `Headlines ${opts.indexNum}`,
        fastext: fastext(link("Next", next), link("Stories", opts.indexNum), link(opts.nextSection.label, opts.nextSection.page), link("Index", PAGES.index)),
      }),
    );
  });
  return pages;
}

function indexPage(inputs: Inputs, opts: BuildOptions): Page {
  const cv = new Canvas();
  // Mosaic masthead: "PAGE" in yellow, "40" in cyan on a blue band, rows 1-3.
  for (let y = 0; y < 3; y++) cv.band(y, C.blue);
  const word = "PAGE40";
  const x0 = Math.floor((40 - word.length * 4) / 2);
  [...word].forEach((ch, i) => cv.mosaic(x0 + i * 4, 0, glyphBitmap(ch), i < 4 ? C.yellow : C.cyan, C.blue));
  cv.text(0, 3, centre("THE FORTY-COLUMN NEWS SERVICE", 40), C.cyan);

  let y = 5;
  const uk = inputs.newsUk ?? [];
  const world = inputs.newsWorld ?? [];
  const tops: ListItem[] = [];
  for (let i = 0; i < 2; i++) {
    if (uk[i]) tops.push({ page: PAGES.newsStoriesFrom + i, text: uk[i].title });
    if (world[i]) tops.push({ page: PAGES.newsStoriesFrom + 9 + i, text: world[i].title });
  }
  if (!tops.length) tops.push({ page: PAGES.newsUk, text: "Headlines are being updated. See the news index." });
  for (const item of tops.slice(0, 4)) {
    cv.text(0, y, String(item.page), C.yellow);
    cv.text(4, y, fit(item.text, 36), C.white);
    y++;
  }
  y++;
  cv.band(y, C.blue).text(1, y, "DIRECTORY", C.yellow, C.blue);
  y++;
  const dir: Array<[string, number]> = [
    ["UK news", PAGES.newsUk], ["World news", PAGES.newsWorld], ["Tech", PAGES.tech], ["Science", PAGES.science],
    ["Business", PAGES.business], ["Markets", PAGES.markets], ["Sport", PAGES.sport], ["Football", PAGES.football],
    ["Formula 1", PAGES.f1], ["Weather", PAGES.weather], ["Weather map", PAGES.weatherMap], ["Entertainment", PAGES.entertainment],
    ["Highlights", PAGES.highlights], ["On the box", PAGES.onTheBox], ["3-day outlook", PAGES.weatherOutlook], ["About/status", PAGES.about],
  ];
  for (let i = 0; i < dir.length; i += 2) {
    for (let k = 0; k < 2; k++) {
      const entry = dir[i + k];
      if (!entry) continue;
      const x = k * 20;
      cv.text(x + 1, y, fit(entry[0], 14), C.white).text(x + 16, y, String(entry[1]), C.cyan);
    }
    y++;
  }
  footer(cv, opts.source === "seed" ? "DEMO DATA - live feeds not loaded yet" : "Type a page number or use fastext", 1, 1, opts.source === "seed" ? C.magenta : C.green);
  return { num: PAGES.index, title: "Index", section: "index", subpages: [{ rows: cv.toRows() }], fastext: indexFx() };
}

function curatedPages(ent: Story[]): Page[] {
  const theme = THEMES.entertainment;
  const fx = fastext(link("Ents", PAGES.entertainment), link("Picks", PAGES.highlights), link("TV guide", PAGES.onTheBox), link("Index", PAGES.index));
  // P519 highlights: top entertainment stories with an editorial frame.
  const hl = new Canvas();
  {
    const cv = hl;
    cv.band(0, theme.band).text(1, 0, "PAGE40 HIGHLIGHTS", theme.title, theme.band).doubleHeight(0);
    cv.text(1, 2, "Pick of today's arts stories", theme.accent);
    let y = 4;
    ent.slice(0, 4).forEach((s, i) => {
      cv.text(1, y, `${i + 1}.`, C.yellow);
      for (const line of wrap(s.title, 34).slice(0, 2)) cv.text(4, y++, line, C.white);
      cv.text(4, y++, `Full story ${PAGES.entStoriesFrom + i}`, C.cyan);
      y++;
    });
    if (!ent.length) cv.text(1, y, "No highlights right now.", C.white);
    footer(cv, `On the box ${PAGES.onTheBox}`, 1, 1);
  }
  const otb = new Canvas();
  {
    const cv = otb;
    cv.band(0, theme.band).text(1, 0, "ON THE BOX", theme.title, theme.band).doubleHeight(0);
    cv.text(1, 2, "A guide to the week, not a listing", theme.accent);
    let y = 4;
    for (const item of ON_THE_BOX) {
      cv.text(1, y++, fit(item.heading, 38), C.yellow);
      const lines = wrap(item.text, 38).slice(0, 3);
      if (y + lines.length > 20) break;
      for (const line of lines) cv.text(1, y++, line, C.white);
      y++;
    }
    footer(cv, `Highlights ${PAGES.highlights}  Ents ${PAGES.entertainment}`, 1, 1);
  }
  return [
    { num: PAGES.highlights, title: "Highlights", section: "entertainment", subpages: [{ rows: hl.toRows() }], fastext: fx },
    { num: PAGES.onTheBox, title: "On the box", section: "entertainment", subpages: [{ rows: otb.toRows() }], fastext: fx },
  ];
}

/** Pages of `section` from the previous bundle, flagged stale; or a single "unavailable" page. */
function fallback(section: SectionId, firstPage: number, title: string, reason: string, previous?: Bundle | null): Page[] {
  const range = SECTIONS.find((s) => s.id === section)!;
  const carried = previous
    ? Object.values(previous.pages).filter((p) => p.num >= range.from && p.num <= range.to).map((p) => ({ ...p, stale: true }))
    : [];
  if (carried.length) return carried;
  return [
    messagePage(firstPage, section, title, [`${range.label} is temporarily unavailable.`, reason, PAGE40_TIPS[0]], indexFx()),
  ];
}

type SectionBuilder = () => Page[];

export function buildCatalog(inputs: Inputs, opts: BuildOptions): Bundle {
  const [uk, world, tech, science, business, sport, football, f1, ent] = dedupe([
    inputs.newsUk, inputs.newsWorld, inputs.tech, inputs.science, inputs.business,
    inputs.sport, inputs.football, inputs.f1, inputs.entertainment,
  ]);

  const sections: Array<{ id: SectionId; first: number; title: string; ok: boolean; build: SectionBuilder }> = [
    { id: "index", first: PAGES.index, title: "Index", ok: true, build: () => [indexPage({ ...inputs, newsUk: uk, newsWorld: world }, opts)] },
    {
      id: "news", first: PAGES.newsUk, title: "UK News", ok: !!(uk || world),
      build: () => [
        ...storySet({
          section: "news", indexNum: PAGES.newsUk, title: "UK News", subtitle: "Latest UK headlines", credit: "Source: BBC News",
          stories: uk ?? [], from: PAGES.newsStoriesFrom, to: PAGES.newsStoriesFrom + 8,
          indexFx: fastext(link("World", PAGES.newsWorld), link("Sport", PAGES.sport), link("Weather", PAGES.weather), link("Index", PAGES.index)),
          nextSection: { label: "World", page: PAGES.newsWorld },
        }),
        ...storySet({
          section: "news", indexNum: PAGES.newsWorld, title: "World News", subtitle: "Latest world headlines", credit: "Source: BBC News",
          stories: world ?? [], from: PAGES.newsStoriesFrom + 9, to: PAGES.newsStoriesTo,
          indexFx: fastext(link("UK", PAGES.newsUk), link("Tech", PAGES.tech), link("Business", PAGES.business), link("Index", PAGES.index)),
          nextSection: { label: "Tech", page: PAGES.tech },
        }),
      ],
    },
    {
      id: "tech", first: PAGES.tech, title: "Technology", ok: !!(tech || science),
      build: () => [
        ...storySet({
          section: "tech", indexNum: PAGES.tech, title: "Technology", subtitle: "Tech headlines", credit: "Source: BBC News",
          stories: tech ?? [], from: PAGES.techStoriesFrom, to: PAGES.techStoriesTo,
          indexFx: fastext(link("Science", PAGES.science), link("News", PAGES.newsUk), link("Business", PAGES.business), link("Index", PAGES.index)),
          nextSection: { label: "Science", page: PAGES.science },
        }),
        ...storySet({
          section: "tech", indexNum: PAGES.science, title: "Science", subtitle: "Science & environment", credit: "Source: BBC News",
          stories: science ?? [], from: PAGES.scienceStoriesFrom, to: PAGES.scienceStoriesTo,
          indexFx: fastext(link("Tech", PAGES.tech), link("News", PAGES.newsUk), link("Weather", PAGES.weather), link("Index", PAGES.index)),
          nextSection: { label: "Business", page: PAGES.business },
        }),
      ],
    },
    {
      id: "business", first: PAGES.business, title: "Business", ok: !!(business || inputs.markets),
      build: () => [
        ...storySet({
          section: "business", indexNum: PAGES.business, title: "Business", subtitle: `Headlines  Markets ${PAGES.markets}`, credit: "Source: BBC News",
          stories: business ?? [], from: PAGES.businessStoriesFrom, to: PAGES.businessStoriesTo,
          indexFx: fastext(link("Markets", PAGES.markets), link("News", PAGES.newsUk), link("Sport", PAGES.sport), link("Index", PAGES.index)),
          nextSection: { label: "Markets", page: PAGES.markets },
        }),
        inputs.markets
          ? marketsPage(inputs.markets)
          : messagePage(PAGES.markets, "business", "Markets", ["Market data is temporarily unavailable."], indexFx()),
      ],
    },
    {
      id: "sport", first: PAGES.sport, title: "Sport", ok: !!(sport || football || f1),
      build: () => [
        ...storySet({
          section: "sport", indexNum: PAGES.sport, title: "Sport", subtitle: `Football ${PAGES.football}  F1 ${PAGES.f1}`, credit: "Source: BBC Sport",
          stories: sport ?? [], from: PAGES.sportStoriesFrom, to: PAGES.sportStoriesTo,
          indexFx: fastext(link("Football", PAGES.football), link("F1", PAGES.f1), link("News", PAGES.newsUk), link("Index", PAGES.index)),
          nextSection: { label: "Football", page: PAGES.football },
        }),
        ...storySet({
          section: "sport", indexNum: PAGES.football, title: "Football", subtitle: "Football headlines", credit: "Source: BBC Sport",
          stories: football ?? [], from: PAGES.footballStoriesFrom, to: PAGES.footballStoriesTo,
          indexFx: fastext(link("Sport", PAGES.sport), link("F1", PAGES.f1), link("News", PAGES.newsUk), link("Index", PAGES.index)),
          nextSection: { label: "F1", page: PAGES.f1 },
        }),
        ...storySet({
          section: "sport", indexNum: PAGES.f1, title: "Formula 1", subtitle: "F1 headlines", credit: "Source: BBC Sport",
          stories: f1 ?? [], from: PAGES.f1StoriesFrom, to: PAGES.f1StoriesTo,
          indexFx: fastext(link("Sport", PAGES.sport), link("Football", PAGES.football), link("Weather", PAGES.weather), link("Index", PAGES.index)),
          nextSection: { label: "Weather", page: PAGES.weather },
        }),
      ],
    },
    { id: "weather", first: PAGES.weather, title: "UK Weather", ok: !!inputs.weather?.length, build: () => weatherPages(inputs.weather ?? []) },
    {
      id: "entertainment", first: PAGES.entertainment, title: "Entertainment", ok: !!ent,
      build: () => [
        ...storySet({
          section: "entertainment", indexNum: PAGES.entertainment, title: "Entertainment", subtitle: `Highlights ${PAGES.highlights}  TV ${PAGES.onTheBox}`, credit: "Source: BBC News",
          stories: ent ?? [], from: PAGES.entStoriesFrom, to: PAGES.entStoriesTo,
          indexFx: fastext(link("Picks", PAGES.highlights), link("TV guide", PAGES.onTheBox), link("News", PAGES.newsUk), link("Index", PAGES.index)),
          nextSection: { label: "Picks", page: PAGES.highlights },
        }),
        ...curatedPages(ent ?? []),
      ],
    },
  ];

  const pages: Record<string, Page> = {};
  for (const s of sections) {
    let built: Page[];
    if (!s.ok) {
      built = fallback(s.id, s.first, s.title, "Its feed did not respond at the last update.", opts.previous);
    } else {
      try {
        built = s.build();
      } catch (err) {
        built = fallback(s.id, s.first, s.title, `Build error: ${err instanceof Error ? err.message : String(err)}`, opts.previous);
      }
    }
    for (const p of built) pages[String(p.num)] = p;
  }
  const metaBase = { version: 1 as const, builtAt: opts.builtAt, source: opts.source, health: inputs.health };
  const about = aboutPage(metaBase, Object.keys(pages).length + 1);
  pages[String(about.num)] = about;
  return { meta: { ...metaBase, pageCount: Object.keys(pages).length }, pages };
}
