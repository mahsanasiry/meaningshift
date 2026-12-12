import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/ui/logo";
import { CATEGORY_LABELS } from "@/features/detection/categories";
import { getLanguageLabel, getTextDirection } from "@/lib/i18n/languages";
import { formatDate } from "@/lib/utils/format-date";
import { StatusBadge } from "./status-badge";
import type { PairSummary } from "./schemas";

type PairListProps = {
  pairs: PairSummary[];
  // True when the list is empty because of the search or filters, not because there are no pairs.
  filtered?: boolean;
  clearHref?: string;
  // Shown under the message when the workspace has no pairs at all.
  emptyAction?: ReactNode;
};

export function PairList({
  pairs,
  filtered = false,
  clearHref,
  emptyAction,
}: Readonly<PairListProps>) {
  if (pairs.length === 0 && filtered) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border p-8">
        <p className="font-medium">No claim pairs match</p>
        <p className="max-w-prose text-sm text-muted">
          Nothing matches the current search and filters. Try fewer filters or a different word.
        </p>
        {clearHref ? (
          <Link
            href={clearHref}
            className="text-sm font-medium text-accent underline underline-offset-4"
          >
            Clear search and filters
          </Link>
        ) : null}
      </div>
    );
  }

  if (pairs.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border p-8">
        <LogoMark className="size-10" />
        <p className="font-medium">No claim pairs yet</p>
        <p className="max-w-prose text-sm text-muted">
          This workspace has no claim pairs yet. A pair is two versions of one claim, each with its
          source, language and date.
        </p>
        {emptyAction}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
      {pairs.map((pair) => (
        <li
          key={pair.id}
          className="relative flex flex-col gap-3 px-6 py-5 transition-colors hover:bg-surface-2/60"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/workspaces/${pair.workspaceId}/pairs/${pair.id}`}
              dir="auto"
              className="text-lg font-semibold tracking-tight after:absolute after:inset-0"
            >
              {pair.title || "Untitled pair"}
            </Link>
            <StatusBadge status={pair.status} />
          </div>
          <p
            lang={pair.languageA}
            dir={getTextDirection(pair.languageA)}
            className="line-clamp-2 font-serif text-base text-muted"
          >
            {pair.excerptA}
          </p>
          {pair.categories.length > 0 ? (
            <ul aria-label="Kinds of difference flagged" className="flex flex-wrap gap-1.5">
              {pair.categories.map((category) => (
                <li
                  key={category}
                  className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted"
                >
                  {CATEGORY_LABELS[category]}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-sm text-muted">
            {getLanguageLabel(pair.languageA)} and {getLanguageLabel(pair.languageB)} · Added{" "}
            {formatDate(pair.createdAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}
