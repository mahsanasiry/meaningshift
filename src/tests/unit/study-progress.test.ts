import { describe, expect, it } from "vitest";
import { nextAssignment, progressByParticipant } from "@/features/study/progress";
import type { Assignment } from "@/features/study/schemas";

const make = (id: string, participantId: string, position: number): Assignment => ({
  id,
  pairId: `pair-${position}`,
  participantId,
  condition: "flags",
  position,
});

const assignments = [
  make("a1", "ann", 1),
  make("a2", "ann", 2),
  make("a3", "ann", 3),
  make("b1", "bob", 1),
  make("b2", "bob", 2),
];

describe("progressByParticipant", () => {
  it("counts each participant's pairs and answers", () => {
    const progress = progressByParticipant(assignments, new Set(["a1", "a2", "b1"]));

    expect(progress).toEqual([
      { participantId: "ann", total: 3, answered: 2 },
      { participantId: "bob", total: 2, answered: 1 },
    ]);
  });

  it("returns nothing when there are no assignments", () => {
    expect(progressByParticipant([], new Set())).toEqual([]);
  });
});

describe("nextAssignment", () => {
  it("is the first unanswered pair in the participant's own order", () => {
    expect(nextAssignment(assignments, new Set(), "ann")?.id).toBe("a1");
    expect(nextAssignment(assignments, new Set(["a1"]), "ann")?.id).toBe("a2");
  });

  it("skips answered pairs even when they come later in the list", () => {
    expect(nextAssignment([...assignments].reverse(), new Set(["a1", "a2"]), "ann")?.id).toBe("a3");
  });

  it("ignores other people's pairs", () => {
    expect(nextAssignment(assignments, new Set(["b1"]), "bob")?.id).toBe("b2");
  });

  it("is null when everything is answered or the person has no pairs", () => {
    expect(nextAssignment(assignments, new Set(["b1", "b2"]), "bob")).toBeNull();
    expect(nextAssignment(assignments, new Set(), "nobody")).toBeNull();
  });
});
