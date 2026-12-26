import { z } from "zod";
import { fetchAllRows } from "@/lib/supabase/paginate";
import { createClient } from "@/lib/supabase/server";
import {
  answeredRowSchema,
  assignmentRowSchema,
  studyRowSchema,
  toAssignment,
  toStudy,
  truthRowSchema,
  type Assignment,
  type Study,
  type Truth,
} from "./schemas";

const STUDY_COLUMNS = "id, workspace_id, name, status, created_at, started_at, closed_at";

export async function listStudies(workspaceId: string): Promise<Study[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("study_sessions")
    .select(STUDY_COLUMNS)
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load the studies: ${error.message}`);
  }
  return z.array(studyRowSchema).parse(data).map(toStudy);
}

export async function getStudy(studyId: string): Promise<Study | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("study_sessions")
    .select(STUDY_COLUMNS)
    .eq("id", studyId)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load the study: ${error.message}`);
  }
  return data === null ? null : toStudy(studyRowSchema.parse(data));
}

// Only the owner can read these; for anyone else the result is empty.
export async function listTruths(studyId: string): Promise<Truth[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("study_ground_truth")
    .select("pair_id, meaning_changed")
    .eq("session_id", studyId);

  if (error) {
    throw new Error(`Could not load the ground truth: ${error.message}`);
  }
  return z
    .array(truthRowSchema)
    .parse(data)
    .map((row) => ({ pairId: row.pair_id, meaningChanged: row.meaning_changed }));
}

// The owner gets every participant's assignments; a participant gets only their own.
export async function listAssignments(studyId: string): Promise<Assignment[]> {
  const supabase = await createClient();
  const rows = await fetchAllRows((from, to) =>
    supabase
      .from("study_assignments")
      .select("id, pair_id, participant_id, condition, position")
      .eq("session_id", studyId)
      .order("id")
      .range(from, to),
  );
  return z.array(assignmentRowSchema).parse(rows).map(toAssignment);
}

export async function listAnsweredIds(studyId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const rows = await fetchAllRows((from, to) =>
    supabase
      .from("study_responses")
      .select("assignment_id, study_assignments!inner(session_id)")
      .eq("study_assignments.session_id", studyId)
      .order("assignment_id")
      .range(from, to),
  );
  return new Set(
    z
      .array(answeredRowSchema)
      .parse(rows)
      .map((row) => row.assignment_id),
  );
}
