import { CATEGORY_LABELS } from "@/features/detection/categories";
import type { DifferenceCategory } from "@/features/pairs/schemas";

export type AbsentFlag = {
  id: string;
  number: number;
  category: DifferenceCategory;
};

// A flag can describe something that exists in one version only. Its number is shown under the
// other version too, so every number can be found in both texts.
export function AbsentFlags({ flags }: Readonly<{ flags: readonly AbsentFlag[] }>) {
  if (flags.length === 0) {
    return null;
  }

  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
      <span>Not found in this version:</span>
      {flags.map((flag) => (
        <a
          key={flag.id}
          href={`#difference-${flag.id}`}
          className="inline-grid size-6 place-items-center rounded-full border border-dashed border-foreground/60 text-xs font-semibold text-foreground transition-colors hover:bg-surface-2"
        >
          {flag.number}
          <span className="sr-only">
            {" "}
            flagged difference {flag.number}, {CATEGORY_LABELS[flag.category]}, not found in this
            version
          </span>
        </a>
      ))}
    </p>
  );
}
