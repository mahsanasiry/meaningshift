import { describe, expect, it } from "vitest";
import { buildSegments, lastSegmentIndexOf } from "@/features/detection/segments";

describe("buildSegments", () => {
  it("returns one plain segment when nothing is marked", () => {
    expect(buildSegments("Prices rose.", [])).toEqual([
      { start: 0, text: "Prices rose.", markIds: [] },
    ]);
  });

  it("splits the text around a mark", () => {
    const segments = buildSegments("Prices rose 4% today.", [{ id: "a", start: 12, end: 14 }]);
    expect(segments).toEqual([
      { start: 0, text: "Prices rose ", markIds: [] },
      { start: 12, text: "4%", markIds: ["a"] },
      { start: 14, text: " today.", markIds: [] },
    ]);
  });

  it("covers the whole text exactly once, in order", () => {
    const text = "abcdefghij";
    const segments = buildSegments(text, [
      { id: "a", start: 1, end: 5 },
      { id: "b", start: 3, end: 8 },
    ]);
    expect(segments.map((segment) => segment.text).join("")).toBe(text);
  });

  it("lists every mark that covers an overlapping stretch", () => {
    const segments = buildSegments("abcdef", [
      { id: "a", start: 0, end: 4 },
      { id: "b", start: 2, end: 6 },
    ]);
    expect(segments).toEqual([
      { start: 0, text: "ab", markIds: ["a"] },
      { start: 2, text: "cd", markIds: ["a", "b"] },
      { start: 4, text: "ef", markIds: ["b"] },
    ]);
  });

  it("merges neighbours that carry the same marks", () => {
    const segments = buildSegments("abcd", [
      { id: "a", start: 0, end: 2 },
      { id: "a", start: 2, end: 4 },
    ]);
    expect(segments).toEqual([{ start: 0, text: "abcd", markIds: ["a"] }]);
  });

  it("clamps marks that run past the text and ignores empty or invalid ones", () => {
    const segments = buildSegments("abc", [
      { id: "long", start: 1, end: 99 },
      { id: "empty", start: 2, end: 2 },
      { id: "backwards", start: 3, end: 1 },
    ]);
    expect(segments).toEqual([
      { start: 0, text: "a", markIds: [] },
      { start: 1, text: "bc", markIds: ["long"] },
    ]);
  });

  it("keeps Persian text and joiners intact", () => {
    const text = "نرخ بیکاری\u200c ۴۰ درصد";
    const start = text.indexOf("۴۰");
    const segments = buildSegments(text, [{ id: "a", start, end: text.length }]);
    expect(segments.map((segment) => segment.text).join("")).toBe(text);
    expect(segments[1]?.text).toBe("۴۰ درصد");
  });
});

describe("lastSegmentIndexOf", () => {
  const segments = buildSegments("abcdef", [
    { id: "a", start: 0, end: 4 },
    { id: "b", start: 2, end: 6 },
  ]);

  it("finds the final segment a mark covers", () => {
    expect(lastSegmentIndexOf(segments, "a")).toBe(1);
    expect(lastSegmentIndexOf(segments, "b")).toBe(2);
  });

  it("returns -1 for an unknown mark", () => {
    expect(lastSegmentIndexOf(segments, "missing")).toBe(-1);
  });
});
