import { describe, expect, it } from "vitest";
import { analyzeVersions, toInsertRows } from "@/features/differences/analyze";
import type { DetectedDifference } from "@/features/detection/types";

const PAIR_ID = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";

const base: DetectedDifference = {
  category: "number",
  detectorId: "numbers",
  fingerprint: "number:4%>5%",
  summary: "Possible number difference",
  a: { span: { start: 12, end: 14 }, excerpt: "4%" },
  b: { span: { start: 12, end: 14 }, excerpt: "5%" },
};

describe("analyzeVersions", () => {
  it("runs the detection engine on the stored texts", () => {
    const result = analyzeVersions(
      { body: "Prices rose 4%.", language: "en" },
      { body: "Prices rose 5%.", language: "en" },
    );
    expect(result.map((difference) => difference.category)).toEqual(["number"]);
  });
});

describe("toInsertRows", () => {
  it("maps every field to its database column", () => {
    expect(toInsertRows(PAIR_ID, [base])).toEqual([
      {
        pair_id: PAIR_ID,
        category: "number",
        fingerprint: "number:4%>5%",
        detector_id: "numbers",
        summary: "Possible number difference",
        a_start: 12,
        a_end: 14,
        a_excerpt: "4%",
        b_start: 12,
        b_end: 14,
        b_excerpt: "5%",
      },
    ]);
  });

  it("writes nulls for a side that has no highlight", () => {
    const [row] = toInsertRows(PAIR_ID, [{ ...base, b: null }]);
    expect(row?.b_start).toBeNull();
    expect(row?.b_end).toBeNull();
    expect(row?.b_excerpt).toBeNull();
  });

  it("shortens a summary that is too long for its column", () => {
    const [row] = toInsertRows(PAIR_ID, [{ ...base, summary: "x".repeat(600) }]);
    expect(row?.summary).toHaveLength(500);
    expect(row?.summary.endsWith("\u2026")).toBe(true);
  });

  it("returns nothing for no differences", () => {
    expect(toInsertRows(PAIR_ID, [])).toEqual([]);
  });
});
