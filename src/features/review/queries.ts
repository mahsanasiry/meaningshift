import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  decisionRowSchema,
  historyRowSchema,
  nameRowSchema,
  toDecision,
  toHistoryEvent,
  type Decision,
  type HistoryEvent,
} from "./schemas";

export async function listDecisions(pairId: string): Promise<Decision[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("decisions")
    .select("id, difference_id, reviewer_id, verdict, reason, created_at")
    .eq("pair_id", pairId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load the decisions: ${error.message}`);
  }
  return z.array(decisionRowSchema).parse(data).map(toDecision);
}

export async function listHistory(pairId: string): Promise<HistoryEvent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pair_history")
    .select("event_id, occurred_at, actor_id, kind, subject_id, outcome, reason")
    .eq("pair_id", pairId)
    .order("occurred_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load the review history: ${error.message}`);
  }
  return z.array(historyRowSchema).parse(data).map(toHistoryEvent);
}

export async function listNames(ids: readonly string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) {
    return new Map();
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", unique);
  if (error) {
    throw new Error(`Could not load the reviewer names: ${error.message}`);
  }
  return new Map(
    z
      .array(nameRowSchema)
      .parse(data)
      .map((row) => [row.id, row.display_name]),
  );
}
