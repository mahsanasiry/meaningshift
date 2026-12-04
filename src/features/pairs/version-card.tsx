import { AbsentFlags, type AbsentFlag } from "@/features/differences/absent-flags";
import { HighlightedText, type HighlightMark } from "@/features/differences/highlighted-text";
import { getLanguageLabel } from "@/lib/i18n/languages";
import { formatDate } from "@/lib/utils/format-date";
import type { ClaimVersion } from "./schemas";

type VersionCardProps = {
  heading: string;
  side: "A" | "B";
  version: ClaimVersion;
  marks?: readonly HighlightMark[];
  absent?: readonly AbsentFlag[];
};

export function VersionCard({
  heading,
  side,
  version,
  marks = [],
  absent = [],
}: Readonly<VersionCardProps>) {
  return (
    <article className="flex flex-col gap-6 p-6 sm:p-8">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-full bg-foreground text-sm font-semibold text-background"
        >
          {side}
        </span>
        <h3 className="text-lg font-semibold tracking-tight">{heading}</h3>
      </div>
      <HighlightedText text={version.body} language={version.language} marks={marks} />
      <AbsentFlags flags={absent} />
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 border-t border-border pt-5 text-sm">
        <dt className="text-muted">Language</dt>
        <dd>{getLanguageLabel(version.language)}</dd>
        <dt className="text-muted">Source</dt>
        <dd dir="auto">{version.sourceName}</dd>
        <dt className="text-muted">Published</dt>
        <dd>{formatDate(version.publishedOn)}</dd>
        <dt className="text-muted">Address</dt>
        <dd className="break-all" dir="ltr">
          <a
            href={version.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-4"
          >
            {version.sourceUrl}
          </a>
        </dd>
      </dl>
    </article>
  );
}
