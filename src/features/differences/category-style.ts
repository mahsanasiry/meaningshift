import type { DifferenceCategory } from "@/features/pairs/schemas";

// Every category has its own tint and its own line, so the marks can be told apart without
// colour. Lines are borders rather than text underlines: they stay straight under Persian
// script and are not cut by letters that descend below the baseline.
export const CATEGORY_MARK_CLASSES: Record<DifferenceCategory, string> = {
  number: "bg-mark-number border-b-2 border-solid border-foreground/70",
  date: "bg-mark-date border-b-2 border-dashed border-foreground/70",
  condition: "bg-mark-condition border-b-2 border-dotted border-foreground/70",
  certainty: "bg-mark-certainty border-b-[3px] border-double border-foreground/70",
  attribution: "bg-mark-attribution border-y-2 border-solid border-foreground/70",
  stylistic: "bg-mark-stylistic ring-1 ring-inset ring-foreground/30",
};
