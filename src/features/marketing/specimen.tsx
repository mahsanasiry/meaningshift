import { CATEGORY_LABELS } from "@/features/detection/categories";
import { detectDifferences } from "@/features/detection/engine";
import type { DetectedDifference } from "@/features/detection/types";
import { AbsentFlags } from "@/features/differences/absent-flags";
import { HighlightedText } from "@/features/differences/highlighted-text";
import { absentFor, marksFor } from "@/features/differences/marks";
import { numberDifferences, type StoredDifference } from "@/features/differences/schemas";
import { getLanguageLabel } from "@/lib/i18n/languages";

const VERSION_A = {
  text: "The ministry said unemployment may fall by 4% in March.",
  language: "en",
};

const VERSION_B = {
  text: "وزارت اعلام کرد که نرخ بیکاری در ماه مارس ۵ درصد کاهش خواهد یافت.",
  language: "fa",
};

function toStored(difference: DetectedDifference, index: number): StoredDifference {
  return {
    id: `specimen-${index}`,
    category: difference.category,
    summary: difference.summary,
    a: difference.a
      ? {
          start: difference.a.span.start,
          end: difference.a.span.end,
          excerpt: difference.a.excerpt,
        }
      : null,
    b: difference.b
      ? {
          start: difference.b.span.start,
          end: difference.b.span.end,
          excerpt: difference.b.excerpt,
        }
      : null,
  };
}

// The example is analysed by the same engine the app uses, so it can never drift from it.
export function Specimen() {
  const differences = numberDifferences(
    detectDifferences({ a: VERSION_A, b: VERSION_B }).map(toStored),
  );

  const sides = [
    {
      letter: "A",
      version: VERSION_A,
      marks: marksFor("a", differences),
      absent: absentFor("a", differences),
    },
    {
      letter: "B",
      version: VERSION_B,
      marks: marksFor("b", differences),
      absent: absentFor("b", differences),
    },
  ];

  return (
    <figure className="specimen min-w-0">
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="grid sm:grid-cols-2 sm:divide-x sm:divide-border">
          {sides.map((side) => (
            <div key={side.letter} className="min-w-0">
              <div className="flex items-center gap-2.5 border-b border-border bg-surface-2/60 px-6 py-3 text-sm">
                <span
                  aria-hidden="true"
                  className="grid size-6 place-items-center rounded-full bg-foreground text-xs font-semibold text-background"
                >
                  {side.letter}
                </span>
                <span className="font-medium">Version {side.letter}</span>
                <span className="text-muted">{getLanguageLabel(side.version.language)}</span>
              </div>
              <div className="flex flex-col gap-4 p-6">
                <HighlightedText
                  text={side.version.text}
                  language={side.version.language}
                  marks={side.marks}
                />
                <AbsentFlags flags={side.absent} />
              </div>
            </div>
          ))}
        </div>
        <ul className="divide-y divide-border border-t border-border">
          {differences.map((difference) => (
            <li
              key={difference.id}
              id={`difference-${difference.id}`}
              className="flex gap-3 px-6 py-4 text-sm"
            >
              <span
                aria-hidden="true"
                className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-xs font-semibold text-background"
              >
                {difference.number}
              </span>
              <div className="min-w-0">
                <p className="font-medium">{CATEGORY_LABELS[difference.category]}</p>
                <p dir="auto" className="mt-0.5 leading-relaxed text-muted">
                  {difference.summary}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-4 text-sm text-muted">
        A made-up example, read by the same engine that analyses your pairs.
      </figcaption>
    </figure>
  );
}
