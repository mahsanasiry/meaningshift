import { describe, expect, it } from "vitest";
import { formatDateTime } from "@/lib/utils/format-date-time";

describe("formatDateTime", () => {
  it("shows the date and the time in UTC", () => {
    const text = formatDateTime("2026-11-05T10:07:00Z");
    expect(text).toContain("5 Nov 2026");
    expect(text).toContain("10:07");
    expect(text.endsWith(" UTC")).toBe(true);
  });

  it("returns the input when it is not a date", () => {
    expect(formatDateTime("not a date")).toBe("not a date");
  });
});
