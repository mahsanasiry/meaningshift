import type { AbsentFlag } from "./absent-flags";
import type { HighlightMark } from "./highlighted-text";
import type { NumberedDifference } from "./schemas";

export function marksFor(
  side: "a" | "b",
  differences: readonly NumberedDifference[],
): HighlightMark[] {
  return differences.flatMap((difference) => {
    const highlight = difference[side];
    return highlight
      ? [
          {
            id: difference.id,
            number: difference.number,
            category: difference.category,
            start: highlight.start,
            end: highlight.end,
          },
        ]
      : [];
  });
}

export function absentFor(
  side: "a" | "b",
  differences: readonly NumberedDifference[],
): AbsentFlag[] {
  return differences
    .filter((difference) => difference[side] === null)
    .map(({ id, number, category }) => ({ id, number, category }));
}
