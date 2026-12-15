import { DIFFERENCE_CATEGORIES } from "@/features/detection/types";
import { numberDifferences, type StoredDifference } from "@/features/differences/schemas";
import { toCsv } from "./csv";
import type {
  ExportData,
  ExportDecision,
  ExportDecisionRow,
  ExportDocument,
  ExportPair,
  ExportVersion,
  ExportVersionRow,
} from "./types";

const UNKNOWN_USER = "Unknown user";

function byTimeThenId<T extends { createdAt: string; id: string }>(first: T, second: T): number {
  const byTime = first.createdAt.localeCompare(second.createdAt);
  return byTime !== 0 ? byTime : first.id.localeCompare(second.id);
}

function toExportVersion(row: ExportVersionRow | undefined): ExportVersion {
  return {
    language: row?.language ?? "",
    sourceName: row?.sourceName ?? "",
    sourceUrl: row?.sourceUrl ?? "",
    publishedOn: row?.publishedOn ?? "",
    text: row?.body ?? "",
  };
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const id = key(item);
    groups.set(id, [...(groups.get(id) ?? []), item]);
  }
  return groups;
}

function decisionsOf(
  rows: readonly ExportDecisionRow[],
  names: ReadonlyMap<string, string>,
): ExportDecision[] {
  const ordered = [...rows].sort((first, second) =>
    byTimeThenId(
      { createdAt: first.createdAt, id: first.id },
      { createdAt: second.createdAt, id: second.id },
    ),
  );
  // The last decision of each reviewer is the one that counts.
  const newestOfReviewer = new Map(ordered.map((row) => [row.reviewerId, row.id]));

  return ordered.map((row) => ({
    reviewer: names.get(row.reviewerId) ?? UNKNOWN_USER,
    verdict: row.verdict,
    reason: row.reason,
    decidedAt: row.createdAt,
    current: newestOfReviewer.get(row.reviewerId) === row.id,
  }));
}

export function buildExport(data: ExportData, exportedAt: Date): ExportDocument {
  const versions = groupBy(data.versions, (row) => row.pairId);
  const differences = groupBy(data.differences, (row) => row.pairId);
  const decisions = groupBy(data.decisions, (row) => row.differenceId);
  const statusChanges = groupBy(data.statusChanges, (row) => row.pairId);

  const pairs: ExportPair[] = [...data.pairs].sort(byTimeThenId).map((pair) => {
    const pairVersions = versions.get(pair.id) ?? [];
    const stored: StoredDifference[] = (differences.get(pair.id) ?? []).map((row) => ({
      id: row.id,
      category: row.category,
      summary: row.summary,
      a: row.a,
      b: row.b,
    }));

    return {
      id: pair.id,
      title: pair.title,
      status: pair.status,
      createdAt: pair.createdAt,
      createdBy: data.names.get(pair.createdBy) ?? UNKNOWN_USER,
      versions: {
        a: toExportVersion(pairVersions.find((row) => row.side === "a")),
        b: toExportVersion(pairVersions.find((row) => row.side === "b")),
      },
      differences: numberDifferences(stored).map((difference) => ({
        id: difference.id,
        number: difference.number,
        category: difference.category,
        summary: difference.summary,
        versionA: difference.a,
        versionB: difference.b,
        decisions: decisionsOf(decisions.get(difference.id) ?? [], data.names),
      })),
      statusChanges: [...(statusChanges.get(pair.id) ?? [])]
        .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
        .map((change) => ({
          changedBy: data.names.get(change.changedBy) ?? UNKNOWN_USER,
          status: change.status,
          reason: change.reason,
          changedAt: change.createdAt,
        })),
    };
  });

  return {
    exportedAt: exportedAt.toISOString(),
    workspace: data.workspace,
    pairs,
  };
}

export function toPairsCsv(document: ExportDocument): string {
  const header = [
    "pair_id",
    "title",
    "status",
    "created_at",
    "language_a",
    "source_name_a",
    "source_url_a",
    "published_on_a",
    "text_a",
    "language_b",
    "source_name_b",
    "source_url_b",
    "published_on_b",
    "text_b",
    "flag_count",
    "flag_categories",
    "decision_count",
    "reviewers",
  ];

  const rows = document.pairs.map((pair) => {
    const categories = DIFFERENCE_CATEGORIES.filter((category) =>
      pair.differences.some((difference) => difference.category === category),
    );
    const decisions = pair.differences.flatMap((difference) => difference.decisions);
    const reviewers = [...new Set(decisions.map((decision) => decision.reviewer))].sort();
    const { a, b } = pair.versions;

    return [
      pair.id,
      pair.title,
      pair.status,
      pair.createdAt,
      a.language,
      a.sourceName,
      a.sourceUrl,
      a.publishedOn,
      a.text,
      b.language,
      b.sourceName,
      b.sourceUrl,
      b.publishedOn,
      b.text,
      pair.differences.length,
      categories.join("; "),
      decisions.length,
      reviewers.join("; "),
    ];
  });

  return toCsv(header, rows);
}

// One row per decision. A flag nobody has decided on still gets one row, with the decision
// columns empty, so that unreviewed flags are visible in the sheet.
export function toDecisionsCsv(document: ExportDocument): string {
  const header = [
    "pair_id",
    "pair_title",
    "pair_status",
    "flag_number",
    "flag_id",
    "category",
    "flag_summary",
    "excerpt_a",
    "excerpt_b",
    "reviewer",
    "verdict",
    "reason",
    "decided_at",
    "current",
  ];

  const rows = document.pairs.flatMap((pair) =>
    pair.differences.flatMap((difference) => {
      const context = [
        pair.id,
        pair.title,
        pair.status,
        difference.number,
        difference.id,
        difference.category,
        difference.summary,
        difference.versionA?.excerpt ?? "",
        difference.versionB?.excerpt ?? "",
      ];
      if (difference.decisions.length === 0) {
        return [[...context, "", "", "", "", ""]];
      }
      return difference.decisions.map((decision) => [
        ...context,
        decision.reviewer,
        decision.verdict,
        decision.reason,
        decision.decidedAt,
        decision.current ? "yes" : "no",
      ]);
    }),
  );

  return toCsv(header, rows);
}

export type ExportKind = "export" | "pairs" | "decisions";

function slugify(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return slug || "workspace";
}

// ASCII only, so the name is safe in a download header whatever language the workspace uses.
export function exportFilename(workspaceName: string, kind: ExportKind, date: Date): string {
  const extension = kind === "export" ? "json" : "csv";
  const day = date.toISOString().slice(0, 10);
  return `meaningshift-${slugify(workspaceName)}-${kind}-${day}.${extension}`;
}
