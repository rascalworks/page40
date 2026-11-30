import { XMLParser } from "fast-xml-parser";
import type { Story } from "../inputs";
import { sanitize } from "../text/format";

const parser = new XMLParser({
  ignoreAttributes: true,
  processEntities: true,
  htmlEntities: true,
  trimValues: true,
  cdataPropName: false,
  isArray: (name) => name === "item" || name === "entry",
});

function text(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (typeof v === "object" && "#text" in (v as Record<string, unknown>)) return String((v as Record<string, unknown>)["#text"]);
  return "";
}

/** Parse RSS 2.0 (and Atom as a courtesy) into sanitized stories. Throws on unreadable XML. */
export function parseRss(xml: string, limit = 30): Story[] {
  const doc = parser.parse(xml) as Record<string, any>;
  const items: any[] = doc?.rss?.channel?.item ?? doc?.feed?.entry ?? [];
  if (!Array.isArray(items)) throw new Error("no items in feed");
  const out: Story[] = [];
  for (const it of items) {
    const title = sanitize(text(it.title));
    if (!title) continue;
    const summary = sanitize(text(it.description ?? it.summary ?? it.content));
    const raw = text(it.pubDate ?? it.updated ?? it.published);
    const d = raw ? new Date(raw) : null;
    out.push({ title, summary, ...(d && !Number.isNaN(d.getTime()) ? { published: d.toISOString() } : {}) });
    if (out.length >= limit) break;
  }
  return out;
}
