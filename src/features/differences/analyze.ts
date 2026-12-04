import { detectDifferences } from "@/features/detection/engine";
import type { DetectedDifference } from "@/features/detection/types";

export type VersionText = {
  readonly body: string;
  readonly language: string;
};

const SUMMARY_LIMIT = 500;

export function analyzeVersions(a: VersionText, b: VersionText): DetectedDifference[] {
  return detectDifferences({
    a: { text: a.body, language: a.language },
    b: { text: b.body, language: b.language },
  });
}

export type DifferenceInsertRow = {
  pair_id: string;
  category: string;
  fingerprint: string;
  detector_id: string;
  summary: string;
  a_start: number | null;
  a_end: number | null;
  a_excerpt: string | null;
  b_start: number | null;
  b_end: number | null;
  b_excerpt: string | null;
};

// The summary column is limited to 500 characters; a long reworded passage can exceed that.
function fitSummary(summary: string): string {
  return summary.length <= SUMMARY_LIMIT ? summary : `${summary.slice(0, SUMMARY_LIMIT - 1)}\u2026`;
}

export function toInsertRows(
  pairId: string,
  detected: readonly DetectedDifference[],
): DifferenceInsertRow[] {
  return detected.map((difference) => ({
    pair_id: pairId,
    category: difference.category,
    fingerprint: difference.fingerprint,
    detector_id: difference.detectorId,
    summary: fitSummary(difference.summary),
    a_start: difference.a?.span.start ?? null,
    a_end: difference.a?.span.end ?? null,
    a_excerpt: difference.a?.excerpt ?? null,
    b_start: difference.b?.span.start ?? null,
    b_end: difference.b?.span.end ?? null,
    b_excerpt: difference.b?.excerpt ?? null,
  }));
}
