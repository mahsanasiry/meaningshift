import type { Assignment } from "./schemas";

export type ParticipantProgress = {
  participantId: string;
  total: number;
  answered: number;
};

export function progressByParticipant(
  assignments: readonly Assignment[],
  answeredIds: ReadonlySet<string>,
): ParticipantProgress[] {
  const progress = new Map<string, ParticipantProgress>();
  for (const assignment of assignments) {
    const entry = progress.get(assignment.participantId) ?? {
      participantId: assignment.participantId,
      total: 0,
      answered: 0,
    };
    entry.total += 1;
    entry.answered += answeredIds.has(assignment.id) ? 1 : 0;
    progress.set(assignment.participantId, entry);
  }
  return [...progress.values()];
}

// The next pair in the participant's own order that has not been answered yet.
export function nextAssignment(
  assignments: readonly Assignment[],
  answeredIds: ReadonlySet<string>,
  participantId: string,
): Assignment | null {
  const remaining = assignments
    .filter((assignment) => assignment.participantId === participantId)
    .filter((assignment) => !answeredIds.has(assignment.id))
    .sort((first, second) => first.position - second.position);
  return remaining[0] ?? null;
}
