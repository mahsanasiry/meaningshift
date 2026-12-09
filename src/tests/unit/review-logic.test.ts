import { describe, expect, it } from "vitest";
import {
  describeHistoryEvent,
  earlierDecisions,
  groupByDifference,
  latestDecisionsByReviewer,
  type DecisionView,
} from "@/features/review/logic";
import type { HistoryEvent } from "@/features/review/schemas";

const make = (
  id: string,
  reviewerId: string,
  createdAt: string,
  differenceId = "d1",
  verdict: DecisionView["verdict"] = "confirmed",
): DecisionView => ({
  id,
  differenceId,
  reviewerId,
  verdict,
  reason: "because",
  createdAt,
  reviewerName: reviewerId.toUpperCase(),
});

describe("latestDecisionsByReviewer", () => {
  it("keeps the newest decision of each reviewer, newest first", () => {
    const latest = latestDecisionsByReviewer([
      make("1", "ann", "2026-11-01T10:00:00Z"),
      make("2", "bob", "2026-11-01T11:00:00Z"),
      make("3", "ann", "2026-11-01T12:00:00Z", "d1", "rejected"),
    ]);
    expect(latest.map((decision) => decision.id)).toEqual(["3", "2"]);
  });

  it("breaks a tie in time by id so the result is stable", () => {
    const latest = latestDecisionsByReviewer([
      make("a", "ann", "2026-11-01T10:00:00Z"),
      make("b", "ann", "2026-11-01T10:00:00Z"),
    ]);
    expect(latest.map((decision) => decision.id)).toEqual(["b"]);
  });

  it("returns nothing when there are no decisions", () => {
    expect(latestDecisionsByReviewer([])).toEqual([]);
  });
});

describe("earlierDecisions", () => {
  it("returns only the decisions that were replaced, newest first", () => {
    const earlier = earlierDecisions([
      make("1", "ann", "2026-11-01T10:00:00Z"),
      make("2", "ann", "2026-11-01T11:00:00Z"),
      make("3", "ann", "2026-11-01T12:00:00Z"),
      make("4", "bob", "2026-11-01T09:00:00Z"),
    ]);
    expect(earlier.map((decision) => decision.id)).toEqual(["2", "1"]);
  });
});

describe("groupByDifference", () => {
  it("groups decisions under the flag they are about", () => {
    const groups = groupByDifference([
      make("1", "ann", "2026-11-01T10:00:00Z", "d1"),
      make("2", "bob", "2026-11-01T11:00:00Z", "d2"),
      make("3", "bob", "2026-11-01T12:00:00Z", "d1"),
    ]);
    expect(groups.get("d1")?.map((decision) => decision.id)).toEqual(["1", "3"]);
    expect(groups.get("d2")?.map((decision) => decision.id)).toEqual(["2"]);
    expect(groups.get("d3")).toBeUndefined();
  });
});

describe("describeHistoryEvent", () => {
  const names = new Map([["ann", "Ann"]]);
  const numbers = new Map([["d1", 3]]);
  const base: HistoryEvent = {
    id: "e",
    occurredAt: "2026-11-01T10:00:00Z",
    actorId: "ann",
    kind: "pair_created",
    subjectId: null,
    outcome: null,
    reason: null,
  };

  it("describes the creation of a pair", () => {
    expect(describeHistoryEvent(base, names, numbers)).toEqual({
      title: "Ann added this pair",
      reason: null,
    });
  });

  it("describes a decision with the flag number and the reason", () => {
    const event: HistoryEvent = {
      ...base,
      kind: "decision_recorded",
      subjectId: "d1",
      outcome: "uncertain",
      reason: "The source is unclear.",
    };
    expect(describeHistoryEvent(event, names, numbers)).toEqual({
      title: "Ann marked as uncertain flag 3",
      reason: "The source is unclear.",
    });
  });

  it("falls back to wording that is still true when something is unknown", () => {
    const event: HistoryEvent = {
      ...base,
      actorId: "someone-else",
      kind: "decision_recorded",
      subjectId: "gone",
      outcome: "mystery",
    };
    expect(describeHistoryEvent(event, names, numbers).title).toBe("Someone reviewed a flag");
  });

  it("describes a change of the overall status", () => {
    const event: HistoryEvent = {
      ...base,
      kind: "status_changed",
      outcome: "meaning_changed",
      reason: "Two flags were confirmed.",
    };
    expect(describeHistoryEvent(event, names, numbers)).toEqual({
      title: "Ann set the overall status to meaning changed",
      reason: "Two flags were confirmed.",
    });
  });
});
