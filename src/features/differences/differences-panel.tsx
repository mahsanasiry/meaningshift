import type { ReactNode } from "react";
import { CATEGORY_DESCRIPTIONS, CATEGORY_LABELS } from "@/features/detection/categories";
import { DIFFERENCE_CATEGORIES } from "@/features/detection/types";
import type { NumberedDifference } from "./schemas";

type DifferencesPanelProps = {
  differences: readonly NumberedDifference[];
  // Lets the page place a review box under each flag without this list knowing about reviews.
  renderReview?: (difference: NumberedDifference) => ReactNode;
};

export function DifferencesPanel({ differences, renderReview }: Readonly<DifferencesPanelProps>) {
  if (differences.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-muted">
        No possible differences are recorded for this pair. That does not mean the meaning is the
        same; it only means none of the checks found something to flag.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {DIFFERENCE_CATEGORIES.map((category) => {
        const items = differences.filter((difference) => difference.category === category);
        if (items.length === 0) {
          return null;
        }
        const headingId = `category-${category}`;

        return (
          <section key={category} aria-labelledby={headingId}>
            <h3 id={headingId} className="text-lg font-semibold tracking-tight">
              {CATEGORY_LABELS[category]}{" "}
              <span className="font-normal text-muted">({items.length})</span>
            </h3>
            <p className="mt-1 text-sm text-muted">{CATEGORY_DESCRIPTIONS[category]}</p>
            <ul className="mt-4 flex flex-col gap-3">
              {items.map((difference) => (
                <li
                  key={difference.id}
                  id={`difference-${difference.id}`}
                  className="flex scroll-mt-24 gap-4 rounded-xl border border-border bg-surface p-5 target:border-accent"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-sm font-semibold text-background"
                  >
                    {difference.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-muted">Flag {difference.number}</p>
                    <p dir="auto" className="mt-1 leading-relaxed">
                      {difference.summary}
                    </p>
                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                      <div className="rounded-lg bg-surface-2 px-3 py-2">
                        <dt className="text-xs font-medium text-muted">Version A</dt>
                        <dd dir="auto" className="mt-0.5 font-serif text-base">
                          {difference.a ? difference.a.excerpt : "Not present"}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-surface-2 px-3 py-2">
                        <dt className="text-xs font-medium text-muted">Version B</dt>
                        <dd dir="auto" className="mt-0.5 font-serif text-base">
                          {difference.b ? difference.b.excerpt : "Not present"}
                        </dd>
                      </div>
                    </dl>
                    {renderReview ? renderReview(difference) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
