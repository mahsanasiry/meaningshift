import { z } from "zod";
import { differenceCategorySchema, pairStatusSchema } from "@/features/pairs/schemas";
import { listPairs } from "@/features/pairs/queries";
import { listNames } from "@/features/review/queries";
import { fetchAllRows } from "@/lib/supabase/paginate";
import { createClient } from "@/lib/supabase/server";
import { verdictSchema } from "@/lib/validation/review";
import type { ExportData } from "./types";

const versionRow = z.object({
  pair_id: z.uuid(),
  side: z.enum(["a", "b"]),
  body: z.string(),
  language: z.string(),
  source_name: z.string(),
  source_url: z.string(),
  published_on: z.string(),
});

const differenceRow = z.object({
  id: z.uuid(),
  pair_id: z.uuid(),
  category: differenceCategorySchema,
  summary: z.string(),
  a_start: z.number().int().nullable(),
  a_end: z.number().int().nullable(),
  a_excerpt: z.string().nullable(),
  b_start: z.number().int().nullable(),
  b_end: z.number().int().nullable(),
  b_excerpt: z.string().nullable(),
});

const decisionRow = z.object({
  id: z.uuid(),
  difference_id: z.uuid(),
  pair_id: z.uuid(),
  reviewer_id: z.uuid(),
  verdict: verdictSchema,
  reason: z.string(),
  created_at: z.string(),
});

const statusChangeRow = z.object({
  pair_id: z.uuid(),
  changed_by: z.uuid(),
  status: pairStatusSchema,
  reason: z.string(),
  created_at: z.string(),
});

function highlight(start: number | null, end: number | null, excerpt: string | null) {
  return start !== null && end !== null ? { start, end, excerpt: excerpt ?? "" } : null;
}

// Every table is read through the signed-in person's own access, so the export can only ever
// contain what that person is allowed to see.
export async function loadExportData(workspace: { id: string; name: string }): Promise<ExportData> {
  const supabase = await createClient();
  const inWorkspace = "claim_pairs!inner(workspace_id)";

  const [pairs, versions, differences, decisions, statusChanges] = await Promise.all([
    listPairs(workspace.id),
    fetchAllRows((from, to) =>
      supabase
        .from("claim_versions")
        .select(
          `pair_id, side, body, language, source_name, source_url, published_on, ${inWorkspace}`,
        )
        .eq("claim_pairs.workspace_id", workspace.id)
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("differences")
        .select(
          `id, pair_id, category, summary, a_start, a_end, a_excerpt, b_start, b_end, b_excerpt, ${inWorkspace}`,
        )
        .eq("claim_pairs.workspace_id", workspace.id)
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("decisions")
        .select(
          `id, difference_id, pair_id, reviewer_id, verdict, reason, created_at, ${inWorkspace}`,
        )
        .eq("claim_pairs.workspace_id", workspace.id)
        .order("id")
        .range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("pair_status_changes")
        .select(`id, pair_id, changed_by, status, reason, created_at, ${inWorkspace}`)
        .eq("claim_pairs.workspace_id", workspace.id)
        .order("id")
        .range(from, to),
    ),
  ]);

  const versionRows = z.array(versionRow).parse(versions);
  const differenceRows = z.array(differenceRow).parse(differences);
  const decisionRows = z.array(decisionRow).parse(decisions);
  const statusRows = z.array(statusChangeRow).parse(statusChanges);

  const names = await listNames([
    ...pairs.map((pair) => pair.createdBy),
    ...decisionRows.map((row) => row.reviewer_id),
    ...statusRows.map((row) => row.changed_by),
  ]);

  return {
    workspace,
    pairs,
    versions: versionRows.map((row) => ({
      pairId: row.pair_id,
      side: row.side,
      body: row.body,
      language: row.language,
      sourceName: row.source_name,
      sourceUrl: row.source_url,
      publishedOn: row.published_on,
    })),
    differences: differenceRows.map((row) => ({
      id: row.id,
      pairId: row.pair_id,
      category: row.category,
      summary: row.summary,
      a: highlight(row.a_start, row.a_end, row.a_excerpt),
      b: highlight(row.b_start, row.b_end, row.b_excerpt),
    })),
    decisions: decisionRows.map((row) => ({
      id: row.id,
      differenceId: row.difference_id,
      pairId: row.pair_id,
      reviewerId: row.reviewer_id,
      verdict: row.verdict,
      reason: row.reason,
      createdAt: row.created_at,
    })),
    statusChanges: statusRows.map((row) => ({
      pairId: row.pair_id,
      changedBy: row.changed_by,
      status: row.status,
      reason: row.reason,
      createdAt: row.created_at,
    })),
    names,
  };
}
