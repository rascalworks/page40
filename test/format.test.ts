import { describe, expect, it } from "vitest";
import { cellLength, fit, sanitize, wrap } from "../src/worker/text/format";
import { Canvas, OverflowError, sextant } from "../src/worker/pages/canvas";

describe("sanitize", () => {
  it("turns smart punctuation into ASCII and drops emoji", () => {
    expect(sanitize("\u201cHello\u201d \u2014 it\u2019s \u{1F600} fine\u2026")).toBe('"Hello" - it\'s fine...');
  });
  it("strips markup, CDATA and entities, folds accents", () => {
    expect(sanitize("<![CDATA[<p>Caf&eacute; &amp; cr\u00e8me &#163;5</p>]]>")).toBe("Caf&eacute; & creme £5");
    expect(sanitize("Pok\u00e9mon &pound;10")).toBe("Pokemon £10");
  });
});

describe("wrap", () => {
  it("never returns a line over the width", () => {
    const text = "A".repeat(95) + " short words here " + "\u{1F4FA}".repeat(50) + " supercalifragilisticexpialidocious ".repeat(5);
    for (const w of [10, 35, 38, 40]) for (const line of wrap(text, w)) expect(cellLength(line)).toBeLessThanOrEqual(w);
  });
  it("keeps words whole when they fit", () => {
    expect(wrap("the quick brown fox jumps over the lazy dog", 10)).toEqual(["the quick", "brown fox", "jumps over", "the lazy", "dog"]);
  });
  it("fit adds an ellipsis", () => {
    expect(fit("abcdefghijkl", 8)).toBe("abcde...");
  });
});

describe("canvas", () => {
  it("throws instead of overflowing column 40", () => {
    expect(() => new Canvas().text(30, 3, "x".repeat(11))).toThrow(OverflowError);
    expect(() => new Canvas().text(30, 3, "x".repeat(10))).not.toThrow();
  });
  it("maps sextants to Unicode U+1FB00-U+1FB3B plus the block elements", () => {
    expect(sextant(0)).toBe(" ");
    expect(sextant(1).codePointAt(0)).toBe(0x1fb00);
    expect(sextant(62).codePointAt(0)).toBe(0x1fb3b);
    expect(sextant(21)).toBe("\u258C");
    expect(sextant(42)).toBe("\u2590");
    expect(sextant(63)).toBe("\u2588");
    const all = new Set(Array.from({ length: 64 }, (_, v) => sextant(v)));
    expect(all.size).toBe(64);
  });
});
