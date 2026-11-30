import { describe, expect, it } from "vitest";
import { buildSeedBundle, seedInputs } from "../src/worker/seed";
import { buildCatalog } from "../src/worker/pages/catalog";
import { validateBundle } from "../src/worker/validate";
import { parseRss } from "../src/worker/feeds/rss";
import { parseFx } from "../src/worker/feeds/markets";

describe("seed catalogue", () => {
  const b = buildSeedBundle();
  const v = validateBundle(b);
  it("validates: no row over 40 cells, fastext targets exist", () => {
    expect(v.issues).toEqual([]);
    expect(v.overlong).toEqual([]);
    expect(v.longest).toBeLessThanOrEqual(40);
  });
  it("covers the magazine map", () => {
    for (const n of [100, 101, 102, 103, 120, 150, 156, 200, 201, 220, 300, 301, 302, 330, 400, 401, 402, 407, 408, 500, 519, 520, 888]) {
      expect(b.pages[String(n)], `P${n}`).toBeDefined();
    }
  });
  it("says PAGE40 and never CEEFAX on screen", () => {
    const text = JSON.stringify(b).toUpperCase();
    expect(text).not.toContain("CEEFAX");
  });
});

describe("fallbacks", () => {
  it("one dead feed only affects its own section", () => {
    const inputs = { ...seedInputs(), weather: null, sport: null, football: null, f1: null };
    const b = buildCatalog(inputs, { builtAt: "2026-01-01T00:00:00Z", source: "live" });
    expect(validateBundle(b).ok).toBe(true);
    expect(b.pages["101"]).toBeDefined();
    expect(b.pages["400"].title).toBe("UK Weather");
    expect(b.pages["401"]).toBeUndefined();
    expect(JSON.stringify(b.pages["300"])).toContain("temporarily unavailable");
  });
  it("carries over the previous bundle's pages for a failed section", () => {
    const previous = buildSeedBundle();
    const inputs = { ...seedInputs(), weather: null };
    const b = buildCatalog(inputs, { builtAt: "2026-01-01T00:00:00Z", source: "live", previous });
    expect(b.pages["401"]?.stale).toBe(true);
  });
});

describe("parsers", () => {
  it("parses RSS with CDATA and entities", () => {
    const xml = `<?xml version="1.0"?><rss><channel><title>x</title>
      <item><title><![CDATA[Minister\u2019s \u201cbig\u201d plan]]></title><description><![CDATA[It&#39;s here \u{1F389}]]></description><pubDate>Sun, 29 Nov 2026 13:23:00 GMT</pubDate></item>
      <item><title>Second</title><description>Two</description></item></channel></rss>`;
    const s = parseRss(xml);
    expect(s).toHaveLength(2);
    expect(s[0].title).toBe('Minister\'s "big" plan');
    expect(s[0].summary).toBe("It's here");
    expect(s[0].published).toBe("2026-11-29T13:23:00.000Z");
  });
  it("parses FX JSON", () => {
    expect(parseFx({ base: "GBP", date: "2026-11-27", rates: { USD: 1.31 } }).fx).toEqual([{ code: "USD", rate: 1.31 }]);
    expect(() => parseFx({})).toThrow();
  });
});
