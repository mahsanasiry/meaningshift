import { CATEGORY_LABELS } from "@/features/detection/categories";
import type { DifferenceCategory } from "@/features/pairs/schemas";
import { CATEGORY_MARK_CLASSES } from "./category-style";

export function CategoryLegend({
  categories,
}: Readonly<{ categories: readonly DifferenceCategory[] }>) {
  if (categories.length === 0) {
    return null;
  }

  return (
    <ul aria-label="Legend of difference categories" className="flex flex-wrap gap-2">
      {categories.map((category) => (
        <li
          key={category}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1 ps-1.5 pe-3 text-sm"
        >
          <span
            aria-hidden="true"
            className={`px-1.5 text-foreground ${CATEGORY_MARK_CLASSES[category]}`}
          >
            Abc
          </span>
          {CATEGORY_LABELS[category]}
        </li>
      ))}
    </ul>
  );
}
