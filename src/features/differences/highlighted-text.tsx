import { Fragment } from "react";
import { CATEGORY_LABELS } from "@/features/detection/categories";
import { buildSegments, lastSegmentIndexOf } from "@/features/detection/segments";
import type { DifferenceCategory } from "@/features/pairs/schemas";
import { getTextDirection } from "@/lib/i18n/languages";
import { CATEGORY_MARK_CLASSES } from "./category-style";

export type HighlightMark = {
  id: string;
  number: number;
  category: DifferenceCategory;
  start: number;
  end: number;
};

type HighlightedTextProps = {
  text: string;
  language: string;
  marks: readonly HighlightMark[];
};

export function HighlightedText({ text, language, marks }: Readonly<HighlightedTextProps>) {
  const segments = buildSegments(text, marks);
  const markById = new Map(marks.map((mark) => [mark.id, mark]));

  const badgesAfter = new Map<number, HighlightMark[]>();
  for (const mark of marks) {
    const index = lastSegmentIndexOf(segments, mark.id);
    if (index >= 0) {
      badgesAfter.set(index, [...(badgesAfter.get(index) ?? []), mark]);
    }
  }

  return (
    <p
      lang={language}
      dir={getTextDirection(language)}
      className="whitespace-pre-wrap font-serif text-xl leading-[2.1]"
    >
      {segments.map((segment, index) => {
        const firstId = segment.markIds[0];
        const first = firstId === undefined ? undefined : markById.get(firstId);
        return (
          <Fragment key={segment.start}>
            {first ? (
              <mark
                className={`px-0.5 text-foreground box-decoration-clone ${CATEGORY_MARK_CLASSES[first.category]}`}
              >
                {segment.text}
              </mark>
            ) : (
              segment.text
            )}
            {(badgesAfter.get(index) ?? []).map((mark) => (
              <sup key={mark.id} className="ms-1 align-[0.55em] leading-none">
                <a
                  href={`#difference-${mark.id}`}
                  className="inline-grid size-5 place-items-center rounded-full bg-foreground font-sans text-[0.7rem] font-semibold leading-none text-background no-underline transition-colors hover:bg-accent"
                >
                  {mark.number}
                  <span className="sr-only">
                    {" "}
                    flagged difference {mark.number}, {CATEGORY_LABELS[mark.category]}
                  </span>
                </a>
              </sup>
            ))}
          </Fragment>
        );
      })}
    </p>
  );
}
