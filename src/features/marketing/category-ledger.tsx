import { CATEGORY_DESCRIPTIONS, CATEGORY_LABELS } from "@/features/detection/categories";
import { DIFFERENCE_CATEGORIES, type DifferenceCategory } from "@/features/detection/types";
import { CATEGORY_MARK_CLASSES } from "@/features/differences/category-style";

const SAMPLES: Record<DifferenceCategory, string> = {
  number: "4%",
  date: "in March",
  condition: "if",
  certainty: "may",
  attribution: "the ministry said",
  stylistic: "announced",
};

export function CategoryLedger() {
  return (
    <dl className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {DIFFERENCE_CATEGORIES.map((category) => (
        <div key={category} className="flex flex-col gap-3 border-t border-border pt-5">
          <dt className="flex items-center gap-3">
            <span
              className={`px-1.5 font-serif text-lg text-foreground ${CATEGORY_MARK_CLASSES[category]}`}
            >
              {SAMPLES[category]}
            </span>
            <span className="text-sm font-semibold">{CATEGORY_LABELS[category]}</span>
          </dt>
          <dd className="text-sm leading-relaxed text-muted">{CATEGORY_DESCRIPTIONS[category]}</dd>
        </div>
      ))}
    </dl>
  );
}
