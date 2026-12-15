import type { DifferenceCategory, PairStatus, PairSummary } from "@/features/pairs/schemas";
import type { Verdict } from "@/lib/validation/review";

export type ExportVersionRow = {
  pairId: string;
  side: "a" | "b";
  body: string;
  language: string;
  sourceName: string;
  sourceUrl: string;
  publishedOn: string;
};

export type ExportDifferenceRow = {
  id: string;
  pairId: string;
  category: DifferenceCategory;
  summary: string;
  a: { start: number; end: number; excerpt: string } | null;
  b: { start: number; end: number; excerpt: string } | null;
};

export type ExportDecisionRow = {
  id: string;
  differenceId: string;
  pairId: string;
  reviewerId: string;
  verdict: Verdict;
  reason: string;
  createdAt: string;
};

export type ExportStatusChangeRow = {
  pairId: string;
  changedBy: string;
  status: PairStatus;
  reason: string;
  createdAt: string;
};

// Everything the export needs, as read from the database.
export type ExportData = {
  workspace: { id: string; name: string };
  pairs: PairSummary[];
  versions: ExportVersionRow[];
  differences: ExportDifferenceRow[];
  decisions: ExportDecisionRow[];
  statusChanges: ExportStatusChangeRow[];
  names: ReadonlyMap<string, string>;
};

export type ExportVersion = {
  language: string;
  sourceName: string;
  sourceUrl: string;
  publishedOn: string;
  text: string;
};

export type ExportDecision = {
  reviewer: string;
  verdict: Verdict;
  reason: string;
  decidedAt: string;
  // True for a reviewer's newest decision on the flag; the others were later replaced.
  current: boolean;
};

export type ExportDifference = {
  id: string;
  number: number;
  category: DifferenceCategory;
  summary: string;
  versionA: { start: number; end: number; excerpt: string } | null;
  versionB: { start: number; end: number; excerpt: string } | null;
  decisions: ExportDecision[];
};

export type ExportStatusChange = {
  changedBy: string;
  status: PairStatus;
  reason: string;
  changedAt: string;
};

export type ExportPair = {
  id: string;
  title: string;
  status: PairStatus;
  createdAt: string;
  createdBy: string;
  versions: { a: ExportVersion; b: ExportVersion };
  differences: ExportDifference[];
  statusChanges: ExportStatusChange[];
};

export type ExportDocument = {
  exportedAt: string;
  workspace: { id: string; name: string };
  pairs: ExportPair[];
};
