import { z } from "zod";
import { verdictSchema } from "@/lib/validation/review";

export const decisionRowSchema = z.object({
  id: z.uuid(),
  difference_id: z.uuid(),
  reviewer_id: z.uuid(),
  verdict: verdictSchema,
  reason: z.string(),
  created_at: z.string(),
});

export const historyRowSchema = z.object({
  event_id: z.uuid(),
  occurred_at: z.string(),
  actor_id: z.uuid(),
  kind: z.enum(["pair_created", "decision_recorded", "status_changed"]),
  subject_id: z.uuid().nullable(),
  outcome: z.string().nullable(),
  reason: z.string().nullable(),
});

export const nameRowSchema = z.object({
  id: z.uuid(),
  display_name: z.string(),
});

type DecisionRow = z.infer<typeof decisionRowSchema>;
type HistoryRow = z.infer<typeof historyRowSchema>;

export type Decision = {
  id: string;
  differenceId: string;
  reviewerId: string;
  verdict: DecisionRow["verdict"];
  reason: string;
  createdAt: string;
};

export type HistoryEvent = {
  id: string;
  occurredAt: string;
  actorId: string;
  kind: HistoryRow["kind"];
  subjectId: string | null;
  outcome: string | null;
  reason: string | null;
};

export function toDecision(row: DecisionRow): Decision {
  return {
    id: row.id,
    differenceId: row.difference_id,
    reviewerId: row.reviewer_id,
    verdict: row.verdict,
    reason: row.reason,
    createdAt: row.created_at,
  };
}

export function toHistoryEvent(row: HistoryRow): HistoryEvent {
  return {
    id: row.event_id,
    occurredAt: row.occurred_at,
    actorId: row.actor_id,
    kind: row.kind,
    subjectId: row.subject_id,
    outcome: row.outcome,
    reason: row.reason,
  };
}
