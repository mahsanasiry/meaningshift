import { describe, expect, it } from "vitest";
import { fetchAllRows } from "@/lib/supabase/paginate";

function source(total: number) {
  const calls: Array<[number, number]> = [];
  const fetchPage = async (from: number, to: number) => {
    calls.push([from, to]);
    const rows = Array.from(
      { length: Math.max(0, Math.min(to + 1, total) - from) },
      (_, i) => from + i,
    );
    return { data: rows, error: null };
  };
  return { fetchPage, calls };
}

describe("fetchAllRows", () => {
  it("returns everything when it fits in one page", async () => {
    const { fetchPage, calls } = source(3);
    expect(await fetchAllRows(fetchPage, 10)).toEqual([0, 1, 2]);
    expect(calls).toEqual([[0, 9]]);
  });

  it("keeps reading pages until one comes back short", async () => {
    const { fetchPage, calls } = source(25);
    const rows = await fetchAllRows(fetchPage, 10);
    expect(rows).toHaveLength(25);
    expect(rows[24]).toBe(24);
    expect(calls).toEqual([
      [0, 9],
      [10, 19],
      [20, 29],
    ]);
  });

  it("asks for one more page when the last one is exactly full", async () => {
    const { fetchPage, calls } = source(20);
    expect(await fetchAllRows(fetchPage, 10)).toHaveLength(20);
    expect(calls).toHaveLength(3);
  });

  it("returns nothing for an empty table", async () => {
    const { fetchPage } = source(0);
    expect(await fetchAllRows(fetchPage, 10)).toEqual([]);
  });

  it("treats a missing page as empty", async () => {
    expect(await fetchAllRows(async () => ({ data: null, error: null }), 10)).toEqual([]);
  });

  it("stops with the database's message when a page fails", async () => {
    const failing = async () => ({ data: null, error: { message: "permission denied" } });
    await expect(fetchAllRows(failing, 10)).rejects.toThrow("permission denied");
  });
});
