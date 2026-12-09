import { statusChoiceSchema, verdictSchema } from "@/lib/validation/review";
import { STATUS_PHRASES, VERDICT_PHRASES } from "./labels";
import type { Decision, HistoryEvent } from "./schemas";

export type DecisionView = Decision & { reviewerName: string };

function newestFirst<T extends { createdAt: string; id: string }>(items: readonly T[]): T[] {
  return [...items].sort((first, second) => {
    const byTime = second.createdAt.localeCompare(first.createdAt);
    return byTime !== 0 ? byTime : second.id.localeCompare(first.id);
  });
}

// Each reviewer's latest decision is the one that counts; earlier ones stay visible as history.
export function latestDecisionsByReviewer(decisions: readonly DecisionView[]): DecisionView[] {
  const seen = new Set<string>();
  const latest: DecisionView[] = [];
  for (const decision of newestFirst(decisions)) {
    if (!seen.has(decision.reviewerId)) {
      seen.add(decision.reviewerId);
      latest.push(decision);
    }
  }
  return latest;
}

export function earlierDecisions(decisions: readonly DecisionView[]): DecisionView[] {
  const latestIds = new Set(latestDecisionsByReviewer(decisions).map((decision) => decision.id));
  return newestFirst(decisions.filter((decision) => !latestIds.has(decision.id)));
}

export function groupByDifference(decisions: readonly DecisionView[]): Map<string, DecisionView[]> {
  const groups = new Map<string, DecisionView[]>();
  for (const decision of decisions) {
    groups.set(decision.differenceId, [...(groups.get(decision.differenceId) ?? []), decision]);
  }
  return groups;
}

export function describeHistoryEvent(
  event: HistoryEvent,
  names: ReadonlyMap<string, string>,
  flagNumbers: ReadonlyMap<string, number>,
): { title: string; reason: string | null } {
  const who = names.get(event.actorId) ?? "Someone";

  if (event.kind === "pair_created") {
    return { title: `${who} added this pair`, reason: null };
  }

  if (event.kind === "decision_recorded") {
    const verdict = verdictSchema.safeParse(event.outcome);
    const flagNumber = event.subjectId === null ? undefined : flagNumbers.get(event.subjectId);
    const flag = flagNumber === undefined ? "a flag" : `flag ${flagNumber}`;
    const action = verdict.success ? VERDICT_PHRASES[verdict.data] : "reviewed";
    return { title: `${who} ${action} ${flag}`, reason: event.reason };
  }

  const status = statusChoiceSchema.safeParse(event.outcome);
  const phrase = status.success ? STATUS_PHRASES[status.data] : "a new value";
  return { title: `${who} set the overall status to ${phrase}`, reason: event.reason };
}
