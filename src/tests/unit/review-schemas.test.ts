import { describe, expect, it } from "vitest";
import {
  decisionRowSchema,
  historyRowSchema,
  toDecision,
  toHistoryEvent,
} from "@/features/review/schemas";

const ID_1 = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";
const ID_2 = "7a1c2e90-4b3d-4f5a-9c8e-1d2b3c4d5e6f";
const ID_3 = "9d8c7b6a-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

describe("decision rows", () => {
  const row = {
    id: ID_1,
    difference_id: ID_2,
    reviewer_id: ID_3,
    verdict: "rejected" as const,
    reason: "Same figure.",
    created_at: "2026-11-01T10:00:00Z",
  };

  it("maps database columns to the domain shape", () => {
    expect(toDecision(row)).toEqual({
      id: ID_1,
      differenceId: ID_2,
      reviewerId: ID_3,
      verdict: "rejected",
      reason: "Same figure.",
      createdAt: "2026-11-01T10:00:00Z",
    });
  });

  it("refuses an unknown verdict", () => {
    expect(decisionRowSchema.safeParse(row).success).toBe(true);
    expect(decisionRowSchema.safeParse({ ...row, verdict: "maybe" }).success).toBe(false);
  });
});

describe("history rows", () => {
  const row = {
    event_id: ID_1,
    occurred_at: "2026-11-01T10:00:00Z",
    actor_id: ID_3,
    kind: "decision_recorded" as const,
    subject_id: ID_2,
    outcome: "confirmed",
    reason: "Different year.",
  };

  it("maps database columns to the domain shape", () => {
    expect(toHistoryEvent(row)).toEqual({
      id: ID_1,
      occurredAt: "2026-11-01T10:00:00Z",
      actorId: ID_3,
      kind: "decision_recorded",
      subjectId: ID_2,
      outcome: "confirmed",
      reason: "Different year.",
    });
  });

  it("refuses an unknown kind of event", () => {
    expect(historyRowSchema.safeParse({ ...row, kind: "deleted" }).success).toBe(false);
  });
});
