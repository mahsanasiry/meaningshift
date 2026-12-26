import { z } from "zod";

export const studyStatusSchema = z.enum(["draft", "open", "closed"]);
export const studyConditionSchema = z.enum(["flags", "no_flags"]);

export const studyRowSchema = z.object({
  id: z.uuid(),
  workspace_id: z.uuid(),
  name: z.string(),
  status: studyStatusSchema,
  created_at: z.string(),
  started_at: z.string().nullable(),
  closed_at: z.string().nullable(),
});

export const truthRowSchema = z.object({
  pair_id: z.uuid(),
  meaning_changed: z.boolean(),
});

export const assignmentRowSchema = z.object({
  id: z.uuid(),
  pair_id: z.uuid(),
  participant_id: z.uuid(),
  condition: studyConditionSchema,
  position: z.number().int(),
});

export const answeredRowSchema = z.object({
  assignment_id: z.uuid(),
});

type StudyRow = z.infer<typeof studyRowSchema>;
type AssignmentRow = z.infer<typeof assignmentRowSchema>;

export type Study = {
  id: string;
  workspaceId: string;
  name: string;
  status: StudyRow["status"];
  createdAt: string;
  startedAt: string | null;
  closedAt: string | null;
};

export type Truth = {
  pairId: string;
  meaningChanged: boolean;
};

export type Assignment = {
  id: string;
  pairId: string;
  participantId: string;
  condition: AssignmentRow["condition"];
  position: number;
};

export function toStudy(row: StudyRow): Study {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    name: row.name,
    status: row.status,
    createdAt: row.created_at,
    startedAt: row.started_at,
    closedAt: row.closed_at,
  };
}

export function toAssignment(row: AssignmentRow): Assignment {
  return {
    id: row.id,
    pairId: row.pair_id,
    participantId: row.participant_id,
    condition: row.condition,
    position: row.position,
  };
}
