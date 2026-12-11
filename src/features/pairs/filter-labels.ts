import type { PairStatus } from "./schemas";
import type { SortOption } from "./list-params";

// Short wording for the filter controls; the longer labels stay on the pair itself.
export const STATUS_FILTER_LABELS: Record<PairStatus, string> = {
  unreviewed: "Not reviewed",
  in_review: "In review",
  uncertain: "Uncertain",
  meaning_changed: "Meaning changed",
  meaning_unchanged: "Meaning unchanged",
};

export const SORT_LABELS: Record<SortOption, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Title, A to Z",
  status: "Review status",
};
