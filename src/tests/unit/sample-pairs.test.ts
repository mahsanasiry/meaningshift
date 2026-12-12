import { describe, expect, it } from "vitest";
import { detectDifferences } from "@/features/detection/engine";
import { DIFFERENCE_CATEGORIES } from "@/features/detection/types";
import { SAMPLE_PAIRS } from "@/features/samples/sample-pairs";
import { languageScriptMismatch } from "@/lib/i18n/script";

function flaggedCategories(sample: (typeof SAMPLE_PAIRS)[number]): string[] {
  const found = new Set(
    detectDifferences({
      a: { text: sample.a.body, language: sample.a.language },
      b: { text: sample.b.body, language: sample.b.language },
    }).map((difference) => difference.category),
  );
  return DIFFERENCE_CATEGORIES.filter((category) => found.has(category));
}

describe("sample pairs", () => {
  it("has between 20 and 30 pairs with distinct titles", () => {
    expect(SAMPLE_PAIRS.length).toBeGreaterThan(19);
    expect(SAMPLE_PAIRS.length).toBeLessThan(31);
    expect(new Set(SAMPLE_PAIRS.map((sample) => sample.title)).size).toBe(SAMPLE_PAIRS.length);
  });

  it("is flagged by the detection engine exactly as each sample says", () => {
    for (const sample of SAMPLE_PAIRS) {
      const expected = DIFFERENCE_CATEGORIES.filter((category) =>
        sample.expected.includes(category),
      );
      expect([sample.title, flaggedCategories(sample)]).toEqual([sample.title, expected]);
    }
  });

  it("covers every kind of difference at least once", () => {
    for (const category of DIFFERENCE_CATEGORIES) {
      expect(SAMPLE_PAIRS.some((sample) => sample.expected.includes(category))).toBe(true);
    }
  });

  it("includes faithful translations and pairs that differ only in wording", () => {
    expect(SAMPLE_PAIRS.filter((sample) => sample.expected.length === 0).length).toBeGreaterThan(2);
    const wordingOnly = SAMPLE_PAIRS.filter(
      (sample) => sample.expected.length === 1 && sample.expected[0] === "stylistic",
    );
    expect(wordingOnly.length).toBeGreaterThan(2);
  });

  it("mixes English and Persian, across languages and within one", () => {
    const languages = new Set(
      SAMPLE_PAIRS.map((sample) => `${sample.a.language}-${sample.b.language}`),
    );
    expect(languages.has("en-fa")).toBe(true);
    expect(languages.has("en-en")).toBe(true);
    expect(languages.has("fa-fa")).toBe(true);
  });

  it("writes every text in the script of its language", () => {
    for (const sample of SAMPLE_PAIRS) {
      expect(languageScriptMismatch(sample.a.body, sample.a.language)).toBeNull();
      expect(languageScriptMismatch(sample.b.body, sample.b.language)).toBeNull();
    }
  });

  it("is plainly made up: example addresses, valid dates", () => {
    for (const sample of SAMPLE_PAIRS) {
      for (const version of [sample.a, sample.b]) {
        expect(version.sourceUrl.startsWith("https://example.org/")).toBe(true);
        expect(/^\d{4}-\d{2}-\d{2}$/.test(version.publishedOn)).toBe(true);
        expect(Number.isNaN(Date.parse(version.publishedOn))).toBe(false);
      }
    }
  });
});
