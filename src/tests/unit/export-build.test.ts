import { describe, expect, it } from "vitest";
import { buildExport, exportFilename, toDecisionsCsv, toPairsCsv } from "@/features/export/build";
import type { ExportData } from "@/features/export/types";
import type { PairSummary } from "@/features/pairs/schemas";

const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";
const D1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const D2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ANN = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const BOB = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

function summary(id: string, title: string, createdAt: string): PairSummary {
  return {
    id,
    workspaceId: "w",
    title,
    createdBy: ANN,
    createdAt,
    status: "in_review",
    languageA: "en",
    languageB: "fa",
    sourceNameA: "Example Daily",
    sourceNameB: "نمونه امروز",
    excerptA: "x",
    excerptB: "y",
    categories: [],
    reviewerIds: [],
  };
}

const version = (pairId: string, side: "a" | "b", body: string, language: string) => ({
  pairId,
  side,
  body,
  language,
  sourceName: side === "a" ? "Example Daily" : "نمونه امروز",
  sourceUrl: `https://example.org/${side}`,
  publishedOn: "2026-10-01",
});

const data: ExportData = {
  workspace: { id: "w", name: "Sample workspace" },
  // Deliberately out of order: the export sorts oldest first.
  pairs: [
    summary(P2, "Second pair", "2026-11-02T10:00:00Z"),
    summary(P1, "First, with a comma", "2026-11-01T10:00:00Z"),
  ],
  versions: [
    version(P1, "a", "Prices rose 4% in March.", "en"),
    version(P1, "b", "قیمت‌ها در مارس ۵ درصد افزایش یافت.", "fa"),
    version(P2, "a", "Same.", "en"),
    version(P2, "b", "Same.", "en"),
  ],
  differences: [
    {
      id: D2,
      pairId: P1,
      category: "date",
      summary: "date",
      a: { start: 18, end: 23, excerpt: "March" },
      b: null,
    },
    {
      id: D1,
      pairId: P1,
      category: "number",
      summary: "number",
      a: { start: 12, end: 14, excerpt: "4%" },
      b: { start: 15, end: 22, excerpt: "۵ درصد" },
    },
  ],
  decisions: [
    {
      id: "e3",
      differenceId: D1,
      pairId: P1,
      reviewerId: ANN,
      verdict: "uncertain",
      reason: "Second thoughts.",
      createdAt: "2026-11-03T10:00:00Z",
    },
    {
      id: "e1",
      differenceId: D1,
      pairId: P1,
      reviewerId: ANN,
      verdict: "confirmed",
      reason: "The figure differs.",
      createdAt: "2026-11-01T12:00:00Z",
    },
    {
      id: "e2",
      differenceId: D1,
      pairId: P1,
      reviewerId: BOB,
      verdict: "rejected",
      reason: "Rounded.",
      createdAt: "2026-11-02T12:00:00Z",
    },
  ],
  statusChanges: [
    {
      pairId: P1,
      changedBy: BOB,
      status: "meaning_changed",
      reason: "Number differs.",
      createdAt: "2026-11-04T10:00:00Z",
    },
  ],
  names: new Map([
    [ANN, "Ann"],
    [BOB, "Bob"],
  ]),
};

const document = buildExport(data, new Date("2026-12-01T08:30:00Z"));

describe("buildExport", () => {
  it("stamps the export and names the workspace", () => {
    expect(document.exportedAt).toBe("2026-12-01T08:30:00.000Z");
    expect(document.workspace).toEqual({ id: "w", name: "Sample workspace" });
  });

  it("lists pairs oldest first with both versions", () => {
    expect(document.pairs.map((pair) => pair.title)).toEqual([
      "First, with a comma",
      "Second pair",
    ]);
    const [first] = document.pairs;
    expect(first?.createdBy).toBe("Ann");
    expect(first?.versions.a.text).toBe("Prices rose 4% in March.");
    expect(first?.versions.b).toMatchObject({ language: "fa", sourceName: "نمونه امروز" });
  });

  it("numbers the flags in reading order of version A", () => {
    const flags = document.pairs[0]?.differences ?? [];
    expect(flags.map((flag) => [flag.number, flag.category])).toEqual([
      [1, "number"],
      [2, "date"],
    ]);
    expect(flags[1]?.versionB).toBeNull();
  });

  it("attaches each decision with the reviewer's name, oldest first", () => {
    const decisions = document.pairs[0]?.differences[0]?.decisions ?? [];
    expect(decisions.map((decision) => [decision.reviewer, decision.verdict])).toEqual([
      ["Ann", "confirmed"],
      ["Bob", "rejected"],
      ["Ann", "uncertain"],
    ]);
  });

  it("marks only each reviewer's newest decision as current", () => {
    const decisions = document.pairs[0]?.differences[0]?.decisions ?? [];
    expect(decisions.map((decision) => decision.current)).toEqual([false, true, true]);
  });

  it("records the status changes", () => {
    expect(document.pairs[0]?.statusChanges).toEqual([
      {
        changedBy: "Bob",
        status: "meaning_changed",
        reason: "Number differs.",
        changedAt: "2026-11-04T10:00:00Z",
      },
    ]);
  });

  it("says Unknown user when a name cannot be found", () => {
    const anonymous = buildExport({ ...data, names: new Map() }, new Date());
    expect(anonymous.pairs[0]?.createdBy).toBe("Unknown user");
  });

  it("keeps a pair that has no flags", () => {
    expect(document.pairs[1]?.differences).toEqual([]);
  });
});

describe("toPairsCsv", () => {
  const lines = toPairsCsv(document).split("\r\n");

  it("has a header and one row per pair", () => {
    expect(lines[0]).toContain("pair_id,title,status,created_at");
    expect(lines.filter(Boolean)).toHaveLength(3);
  });

  it("quotes a title that contains a comma and keeps Persian text", () => {
    expect(lines[1]).toContain('"First, with a comma"');
    expect(lines[1]).toContain("قیمت‌ها در مارس ۵ درصد افزایش یافت.");
  });

  it("counts flags and decisions and lists categories and reviewers", () => {
    expect(lines[1]).toContain(",2,number; date,3,Ann; Bob");
    expect(lines[2]).toContain(",0,,0,");
  });
});

describe("toDecisionsCsv", () => {
  const lines = toDecisionsCsv(document).split("\r\n").filter(Boolean);

  it("has one row per decision and one for each flag that has none", () => {
    // 3 decisions on flag 1, 1 empty row for flag 2, plus the header.
    expect(lines).toHaveLength(5);
  });

  it("repeats the flag and pair on every row, with the excerpts", () => {
    expect(lines[1]).toContain('"First, with a comma",in_review,1,');
    expect(lines[1]).toContain("4%,۵ درصد,Ann,confirmed,The figure differs.");
  });

  it("marks which decisions are current", () => {
    expect(lines[1]?.endsWith(",no")).toBe(true);
    expect(lines[2]?.endsWith(",yes")).toBe(true);
    expect(lines[3]?.endsWith(",yes")).toBe(true);
  });

  it("leaves the decision columns empty for a flag nobody has decided on", () => {
    expect(lines[4]).toContain(",2,");
    expect(lines[4]?.endsWith(",March,,,,,,")).toBe(true);
  });
});

describe("exportFilename", () => {
  const day = new Date("2026-12-01T08:30:00Z");

  it("uses the kind, the day and an ASCII form of the workspace name", () => {
    expect(exportFilename("Sample workspace", "export", day)).toBe(
      "meaningshift-sample-workspace-export-2026-12-01.json",
    );
    expect(exportFilename("Café & Co.", "pairs", day)).toBe(
      "meaningshift-cafe-co-pairs-2026-12-01.csv",
    );
    expect(exportFilename("x", "decisions", day)).toBe("meaningshift-x-decisions-2026-12-01.csv");
  });

  it("falls back to a plain word when the name has no Latin letters", () => {
    expect(exportFilename("فضای کار", "pairs", day)).toBe(
      "meaningshift-workspace-pairs-2026-12-01.csv",
    );
  });
});
