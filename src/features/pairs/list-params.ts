import { normalizeForMatching } from "@/features/detection/text";
import { DIFFERENCE_CATEGORIES } from "@/features/detection/types";
import { SUPPORTED_LANGUAGE_CODES } from "@/lib/i18n/languages";
import type { DifferenceCategory, PairStatus, PairSummary } from "./schemas";

export const PAGE_SIZE = 12;

export const SORT_OPTIONS = ["newest", "oldest", "title", "status"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

// The order in which pairs move through review; also the order of the status sort.
export const PAIR_STATUSES: readonly PairStatus[] = [
  "unreviewed",
  "in_review",
  "uncertain",
  "meaning_changed",
  "meaning_unchanged",
];

export type PairListParams = {
  q: string;
  statuses: PairStatus[];
  categories: DifferenceCategory[];
  // Empty means any language.
  language: string;
  // Only pairs the current person has not decided on yet.
  pending: boolean;
  sort: SortOption;
  page: number;
};

export const DEFAULT_PARAMS: PairListParams = {
  q: "",
  statuses: [],
  categories: [],
  language: "",
  pending: false,
  sort: "newest",
  page: 1,
};

type RawParams = Record<string, string | string[] | undefined>;

const MAX_QUERY_LENGTH = 200;
const MAX_PAGE = 10_000;

function valuesOf(raw: RawParams, key: string): string[] {
  const value = raw[key];
  const list = Array.isArray(value) ? value : value === undefined ? [] : [value];
  return list
    .flatMap((item) => item.split(","))
    .map((item) => item.trim())
    .filter(Boolean);
}

function firstOf(raw: RawParams, key: string): string {
  const value = raw[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

// Lenient on purpose: anything that is not understood falls back to its default, so a stale or
// hand-edited address still opens a page.
export function parseListParams(raw: RawParams): PairListParams {
  const statusValues = valuesOf(raw, "status");
  const categoryValues = valuesOf(raw, "category");
  const language = firstOf(raw, "lang");
  const sort = firstOf(raw, "sort");
  const page = Number.parseInt(firstOf(raw, "page"), 10);

  return {
    q: firstOf(raw, "q").trim().slice(0, MAX_QUERY_LENGTH),
    statuses: PAIR_STATUSES.filter((status) => statusValues.includes(status)),
    categories: DIFFERENCE_CATEGORIES.filter((category) => categoryValues.includes(category)),
    language: (SUPPORTED_LANGUAGE_CODES as readonly string[]).includes(language) ? language : "",
    pending: ["1", "true"].includes(firstOf(raw, "pending")),
    sort: (SORT_OPTIONS as readonly string[]).includes(sort) ? (sort as SortOption) : "newest",
    page: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
  };
}

// Only values that differ from the defaults are written, which keeps addresses short.
export function toSearchParams(params: PairListParams): URLSearchParams {
  const search = new URLSearchParams();
  if (params.q) {
    search.set("q", params.q);
  }
  for (const status of params.statuses) {
    search.append("status", status);
  }
  for (const category of params.categories) {
    search.append("category", category);
  }
  if (params.language) {
    search.set("lang", params.language);
  }
  if (params.pending) {
    search.set("pending", "1");
  }
  if (params.sort !== DEFAULT_PARAMS.sort) {
    search.set("sort", params.sort);
  }
  if (params.page > 1) {
    search.set("page", String(params.page));
  }
  return search;
}

export function buildHref(pathname: string, params: PairListParams): string {
  const query = toSearchParams(params).toString();
  return query ? `${pathname}?${query}` : pathname;
}

// Changing what is shown starts again from the first page; only moving between pages keeps it.
export function withParams(
  params: PairListParams,
  changes: Partial<PairListParams>,
): PairListParams {
  const changesFilter = Object.keys(changes).some((key) => key !== "page");
  return { ...params, ...changes, page: changes.page ?? (changesFilter ? 1 : params.page) };
}

export function hasActiveFilters(params: PairListParams): boolean {
  return (
    params.q !== "" ||
    params.statuses.length > 0 ||
    params.categories.length > 0 ||
    params.language !== "" ||
    params.pending
  );
}

function normalizeForSearch(text: string): string {
  return normalizeForMatching(text).normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
}

function matchesQuery(pair: PairSummary, terms: readonly string[]): boolean {
  if (terms.length === 0) {
    return true;
  }
  const haystack = normalizeForSearch(
    [pair.title, pair.sourceNameA, pair.sourceNameB, pair.excerptA, pair.excerptB].join(" "),
  );
  return terms.every((term) => haystack.includes(term));
}

function byNewest(first: PairSummary, second: PairSummary): number {
  const byTime = second.createdAt.localeCompare(first.createdAt);
  return byTime !== 0 ? byTime : second.id.localeCompare(first.id);
}

function compare(sort: SortOption): (first: PairSummary, second: PairSummary) => number {
  switch (sort) {
    case "oldest":
      return (first, second) => byNewest(second, first);
    case "title":
      return (first, second) => {
        // Pairs without a title go last, however the others are ordered.
        if (!first.title && second.title) {
          return 1;
        }
        if (first.title && !second.title) {
          return -1;
        }
        const byTitle = first.title.localeCompare(second.title, undefined, {
          numeric: true,
          sensitivity: "base",
        });
        return byTitle !== 0 ? byTitle : byNewest(first, second);
      };
    case "status":
      return (first, second) => {
        const byStatus = PAIR_STATUSES.indexOf(first.status) - PAIR_STATUSES.indexOf(second.status);
        return byStatus !== 0 ? byStatus : byNewest(first, second);
      };
    default:
      return byNewest;
  }
}

export type PairQueryResult = {
  items: PairSummary[];
  total: number;
  page: number;
  pageCount: number;
  from: number;
  to: number;
};

export function applyPairQuery(
  pairs: readonly PairSummary[],
  params: PairListParams,
  currentUserId: string,
): PairQueryResult {
  const terms = normalizeForSearch(params.q).split(/\s+/).filter(Boolean);

  const matching = pairs
    .filter((pair) => matchesQuery(pair, terms))
    .filter((pair) => params.statuses.length === 0 || params.statuses.includes(pair.status))
    .filter(
      (pair) =>
        params.categories.length === 0 ||
        pair.categories.some((category) => params.categories.includes(category)),
    )
    .filter(
      (pair) =>
        params.language === "" ||
        pair.languageA === params.language ||
        pair.languageB === params.language,
    )
    .filter((pair) => !params.pending || !pair.reviewerIds.includes(currentUserId))
    .sort(compare(params.sort));

  const total = matching.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(params.page, 1), pageCount);
  const start = (page - 1) * PAGE_SIZE;
  const items = matching.slice(start, start + PAGE_SIZE);

  return {
    items,
    total,
    page,
    pageCount,
    from: total === 0 ? 0 : start + 1,
    to: start + items.length,
  };
}

export function describeResult(result: PairQueryResult, filtered: boolean): string {
  if (result.total === 0) {
    return filtered ? "No claim pairs match these filters." : "No claim pairs yet.";
  }
  const noun = result.total === 1 ? "pair" : "pairs";
  return `Showing ${result.from} to ${result.to} of ${result.total} ${noun}.`;
}
