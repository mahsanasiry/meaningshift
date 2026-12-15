import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/features/export/csv";

describe("csvCell", () => {
  it("leaves plain text alone and writes empty for missing values", () => {
    expect(csvCell("plain")).toBe("plain");
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });

  it("writes numbers as they are, including negative ones", () => {
    expect(csvCell(42)).toBe("42");
    expect(csvCell(-3)).toBe("-3");
  });

  it("quotes text with a comma, a quote or a line break, and doubles inner quotes", () => {
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("two\nlines")).toBe('"two\nlines"');
    expect(csvCell("carriage\rreturn")).toBe('"carriage\rreturn"');
  });

  it("keeps Persian text readable", () => {
    expect(csvCell("نرخ بیکاری ۴ درصد")).toBe("نرخ بیکاری ۴ درصد");
    // The Persian comma is not a separator in this format, so it needs no quotes.
    expect(csvCell("بیکاری، تورم")).toBe("بیکاری، تورم");
  });

  it("stops text from being read as a spreadsheet formula", () => {
    expect(csvCell("=SUM(A1:A9)")).toBe("'=SUM(A1:A9)");
    expect(csvCell("+1 555")).toBe("'+1 555");
    expect(csvCell("-2 degrees")).toBe("'-2 degrees");
    expect(csvCell("@mention")).toBe("'@mention");
    expect(csvCell('=HYPERLINK("http://x","y")')).toBe('"\'=HYPERLINK(""http://x"",""y"")"');
  });

  it("does not touch text that only contains those characters later on", () => {
    expect(csvCell("a=b")).toBe("a=b");
    expect(csvCell("2026-11-05T10:00:00Z")).toBe("2026-11-05T10:00:00Z");
  });
});

describe("toCsv", () => {
  it("writes a header and rows with Windows line endings after a byte order mark", () => {
    const csv = toCsv(
      ["a", "b"],
      [
        ["1", "x,y"],
        [2, null],
      ],
    );
    expect(csv).toBe('\uFEFFa,b\r\n1,"x,y"\r\n2,\r\n');
  });

  it("writes just the header when there are no rows", () => {
    expect(toCsv(["a"], [])).toBe("\uFEFFa\r\n");
  });
});
