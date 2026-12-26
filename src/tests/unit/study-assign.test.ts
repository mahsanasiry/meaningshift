import { describe, expect, it } from "vitest";
import { planAssignments, type PlannedAssignment } from "@/features/study/assign";

const people = (count: number) => Array.from({ length: count }, (_, i) => `person-${i + 1}`);
const pairs = (count: number) => Array.from({ length: count }, (_, i) => `pair-${i + 1}`);

function plan(participants: number, pairCount: number, seed = "seed") {
  return planAssignments({ participantIds: people(participants), pairIds: pairs(pairCount), seed });
}

function countBy(items: readonly PlannedAssignment[], key: (item: PlannedAssignment) => string) {
  const counts = new Map<string, { flags: number; none: number }>();
  for (const item of items) {
    const entry = counts.get(key(item)) ?? { flags: 0, none: 0 };
    if (item.condition === "flags") {
      entry.flags += 1;
    } else {
      entry.none += 1;
    }
    counts.set(key(item), entry);
  }
  return [...counts.values()];
}

describe("planAssignments", () => {
  it("gives every participant every pair exactly once", () => {
    const result = plan(4, 6);

    expect(result).toHaveLength(24);
    for (const person of people(4)) {
      const theirs = result.filter((item) => item.participantId === person);
      expect(theirs.map((item) => item.pairId).sort()).toEqual(pairs(6).sort());
    }
  });

  it("numbers each participant's pairs from one with no gaps", () => {
    const result = plan(3, 5);

    for (const person of people(3)) {
      const positions = result
        .filter((item) => item.participantId === person)
        .map((item) => item.position)
        .sort((a, b) => a - b);
      expect(positions).toEqual([1, 2, 3, 4, 5]);
    }
  });

  it("shows flags for half of each person's pairs, within one when the number is odd", () => {
    for (const [participants, pairCount] of [
      [4, 6],
      [3, 5],
      [1, 3],
      [5, 4],
      [2, 7],
    ] as const) {
      for (const entry of countBy(plan(participants, pairCount), (item) => item.participantId)) {
        expect(Math.abs(entry.flags - entry.none)).toBeLessThan(2);
      }
    }
  });

  it("shows each pair with flags to half of the participants, within one", () => {
    for (const [participants, pairCount] of [
      [4, 6],
      [3, 5],
      [5, 4],
      [1, 3],
      [7, 2],
    ] as const) {
      for (const entry of countBy(plan(participants, pairCount), (item) => item.pairId)) {
        expect(Math.abs(entry.flags - entry.none)).toBeLessThan(2);
      }
    }
  });

  it("gives the same plan for the same seed and a different one for another seed", () => {
    expect(plan(4, 6, "alpha")).toEqual(plan(4, 6, "alpha"));
    expect(plan(4, 6, "alpha")).not.toEqual(plan(4, 6, "beta"));
  });

  it("does not tie a condition to the first place in the sequence", () => {
    const firstConditions = new Set<string>();
    for (let seed = 0; seed < 40; seed += 1) {
      for (const item of plan(2, 6, `seed-${seed}`)) {
        if (item.position === 1) {
          firstConditions.add(item.condition);
        }
      }
    }
    expect(firstConditions.size).toBe(2);
  });

  it("does not always give the extra flagged pair to the same side", () => {
    const flagCounts = new Set<number>();
    for (let seed = 0; seed < 40; seed += 1) {
      const flags = plan(1, 3, `seed-${seed}`).filter((item) => item.condition === "flags").length;
      flagCounts.add(flags);
    }
    expect([...flagCounts].sort()).toEqual([1, 2]);
  });

  it("refuses a plan that cannot work", () => {
    expect(() => planAssignments({ participantIds: [], pairIds: pairs(4), seed: "s" })).toThrow();
    expect(() =>
      planAssignments({ participantIds: people(2), pairIds: pairs(1), seed: "s" }),
    ).toThrow();
    expect(() =>
      planAssignments({ participantIds: ["a", "a"], pairIds: pairs(4), seed: "s" }),
    ).toThrow();
    expect(() =>
      planAssignments({ participantIds: people(2), pairIds: ["x", "x"], seed: "s" }),
    ).toThrow();
  });
});
