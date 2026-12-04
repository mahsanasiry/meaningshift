export type Mark = {
  readonly id: string;
  readonly start: number;
  readonly end: number;
};

export type Segment = {
  readonly start: number;
  readonly text: string;
  readonly markIds: readonly string[];
};

// Splits a text at every mark boundary so that overlapping marks can be drawn without
// nesting elements. Each segment lists the marks that cover it, in the order given.
export function buildSegments(text: string, marks: readonly Mark[]): Segment[] {
  const valid = marks.filter(
    (mark) => Number.isInteger(mark.start) && Number.isInteger(mark.end) && mark.start < mark.end,
  );
  const clamp = (value: number) => Math.min(Math.max(value, 0), text.length);

  const boundaries = new Set<number>([0, text.length]);
  for (const mark of valid) {
    boundaries.add(clamp(mark.start));
    boundaries.add(clamp(mark.end));
  }
  const points = [...boundaries].sort((first, second) => first - second);

  const segments: Segment[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index] ?? 0;
    const end = points[index + 1] ?? start;
    if (end <= start) {
      continue;
    }
    const markIds = valid
      .filter((mark) => clamp(mark.start) <= start && clamp(mark.end) >= end)
      .map((mark) => mark.id);
    const previous = segments[segments.length - 1];
    if (previous && previous.markIds.join("\u0000") === markIds.join("\u0000")) {
      segments[segments.length - 1] = {
        start: previous.start,
        text: previous.text + text.slice(start, end),
        markIds,
      };
    } else {
      segments.push({ start, text: text.slice(start, end), markIds });
    }
  }
  return segments;
}

export function lastSegmentIndexOf(segments: readonly Segment[], markId: string): number {
  for (let index = segments.length - 1; index >= 0; index -= 1) {
    if (segments[index]?.markIds.includes(markId)) {
      return index;
    }
  }
  return -1;
}
