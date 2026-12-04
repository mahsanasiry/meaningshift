import Link from "next/link";
import { LogoMark } from "@/components/ui/logo";
import { getLanguageLabel, getTextDirection } from "@/lib/i18n/languages";
import { formatDate } from "@/lib/utils/format-date";
import { StatusBadge } from "./status-badge";
import type { PairSummary } from "./schemas";

export function PairList({ pairs }: Readonly<{ pairs: PairSummary[] }>) {
  if (pairs.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border p-8">
        <LogoMark className="size-10" />
        <p className="font-medium">No claim pairs yet</p>
        <p className="max-w-prose text-sm text-muted">
          This workspace has no claim pairs yet. A pair is two versions of one claim, each with its
          source, language and date.
        </p>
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
          <p className="text-sm text-muted">
            {getLanguageLabel(pair.languageA)} and {getLanguageLabel(pair.languageB)} · Added{" "}
            {formatDate(pair.createdAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}
