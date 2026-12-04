import { z } from "zod";
import { DIFFERENCE_CATEGORIES } from "@/features/detection/types";
import { differenceCategorySchema, type DifferenceCategory } from "@/features/pairs/schemas";

export const differenceRowSchema = z.object({
  id: z.uuid(),
  category: differenceCategorySchema,
  summary: z.string(),
  a_start: z.number().int().nullable(),
  a_end: z.number().int().nullable(),
  a_excerpt: z.string().nullable(),
  b_start: z.number().int().nullable(),
  b_end: z.number().int().nullable(),
  b_excerpt: z.string().nullable(),
});

type DifferenceRow = z.infer<typeof differenceRowSchema>;

export type StoredHighlight = {
  start: number;
  end: number;
  excerpt: string;
};

export type StoredDifference = {
  id: string;
  category: DifferenceCategory;
  summary: string;
  a: StoredHighlight | null;
  b: StoredHighlight | null;
};

function highlightOf(
  start: number | null,
  end: number | null,
  excerpt: string | null,
): StoredHighlight | null {
  return start !== null && end !== null ? { start, end, excerpt: excerpt ?? "" } : null;
}

export function toStoredDifference(row: DifferenceRow): StoredDifference {
  return {
    id: row.id,
    category: row.category,
    summary: row.summary,
    a: highlightOf(row.a_start, row.a_end, row.a_excerpt),
    b: highlightOf(row.b_start, row.b_end, row.b_excerpt),
  };
}

function position(difference: StoredDifference): number {
  return difference.a?.start ?? difference.b?.start ?? Infinity;
}

// Reading order follows version A (version B for differences found only there), with the
// category order as a tie-breaker, so numbering never depends on the order of the rows.
export function sortDifferences(differences: readonly StoredDifference[]): StoredDifference[] {
  return [...differences].sort((first, second) => {
    const byPosition = position(first) - position(second);
    if (byPosition !== 0) {
      return byPosition;
    }
    const byCategory =
      DIFFERENCE_CATEGORIES.indexOf(first.category) -
      DIFFERENCE_CATEGORIES.indexOf(second.category);
    return byCategory !== 0 ? byCategory : first.id.localeCompare(second.id);
  });
}

export type NumberedDifference = StoredDifference & { number: number };

export function numberDifferences(differences: readonly StoredDifference[]): NumberedDifference[] {
  return sortDifferences(differences).map((difference, index) => ({
    ...difference,
    number: index + 1,
  }));
}
