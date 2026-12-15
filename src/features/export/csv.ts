export type CsvCell = string | number | null | undefined;

// Written first so that Excel opens the file as UTF-8 and keeps Persian text readable.
const BYTE_ORDER_MARK = "\uFEFF";

// A cell that starts with one of these is read as a formula by spreadsheet programs, which can
// run commands from text that came from the internet. A leading quote keeps it as plain text.
const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(value: CsvCell): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "number") {
    return String(value);
  }

  const text = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(header: readonly string[], rows: ReadonlyArray<readonly CsvCell[]>): string {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(","));
  return `${BYTE_ORDER_MARK}${lines.join("\r\n")}\r\n`;
}
