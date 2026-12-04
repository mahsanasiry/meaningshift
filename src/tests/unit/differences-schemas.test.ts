import { describe, expect, it } from "vitest";
import {
  differenceRowSchema,
  numberDifferences,
  sortDifferences,
  toStoredDifference,
  type StoredDifference,
} from "@/features/differences/schemas";

const ID_1 = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";
const ID_2 = "7a1c2e90-4b3d-4f5a-9c8e-1d2b3c4d5e6f";
const ID_3 = "9d8c7b6a-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

const make = (
  id: string,
  category: StoredDifference["category"],
  aStart: number | null,
  bStart: number | null,
): StoredDifference => ({
  id,
  category,
  summary: "s",
  a: aStart === null ? null : { start: aStart, end: aStart + 1, excerpt: "x" },
  b: bStart === null ? null : { start: bStart, end: bStart + 1, excerpt: "y" },
});

describe("toStoredDifference", () => {
  const row = {
    id: ID_1,
    category: "number" as const,
    summary: "Possible number difference",
    a_start: 5,
    a_end: 7,
    a_excerpt: "4%",
    b_start: null,
    b_end: null,
    b_excerpt: null,
  };

  it("keeps a highlight when both offsets exist and drops it otherwise", () => {
    expect(toStoredDifference(row)).toEqual({
      id: ID_1,
      category: "number",
      summary: "Possible number difference",
      a: { start: 5, end: 7, excerpt: "4%" },
      b: null,
    });
  });

  it("accepts a database row and rejects an unknown category", () => {
    expect(differenceRowSchema.safeParse(row).success).toBe(true);
    expect(differenceRowSchema.safeParse({ ...row, category: "mood" }).success).toBe(false);
  });
});

describe("sortDifferences", () => {
  it("follows version A, and version B only for differences found there alone", () => {
    const sorted = sortDifferences([
      make(ID_1, "number", 30, null),
      make(ID_2, "date", null, 10),
      make(ID_3, "condition", 20, 25),
    ]);
    expect(sorted.map((difference) => difference.id)).toEqual([ID_2, ID_3, ID_1]);
  });

  it("puts version A first when a difference exists in both versions", () => {
    const sorted = sortDifferences([make(ID_1, "number", 30, 2), make(ID_2, "date", 10, 40)]);
    expect(sorted.map((difference) => difference.id)).toEqual([ID_2, ID_1]);
  });

  it("breaks ties by category order and then by id", () => {
    const sorted = sortDifferences([
      make(ID_2, "certainty", 5, null),
      make(ID_1, "number", 5, null),
      make(ID_3, "number", 5, null),
    ]);
    expect(sorted.map((difference) => difference.id)).toEqual([ID_1, ID_3, ID_2]);
  });

  it("does not change the list it is given", () => {
    const input = [make(ID_1, "number", 9, null), make(ID_2, "date", 1, null)];
    sortDifferences(input);
    expect(input[0]?.id).toBe(ID_1);
  });
});

describe("numberDifferences", () => {
  it("numbers the flags from one in reading order", () => {
    const numbered = numberDifferences([
      make(ID_1, "number", 30, null),
      make(ID_2, "date", 2, null),
    ]);
    expect(numbered.map((difference) => [difference.id, difference.number])).toEqual([
      [ID_2, 1],
      [ID_1, 2],
    ]);
  });
});
