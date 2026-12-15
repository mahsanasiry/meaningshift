type Page<T> = {
  data: T[] | null;
  error: { message: string } | null;
};

const DEFAULT_PAGE_SIZE = 1000;
const MAX_PAGES = 200;

// The database API returns at most 1000 rows per request, silently. Reading page by page keeps a
// long list from being cut off without anyone noticing.
export async function fetchAllRows<T = unknown>(
  fetchPage: (from: number, to: number) => PromiseLike<Page<T>>,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<T[]> {
  const rows: T[] = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const from = page * pageSize;
    const { data, error } = await fetchPage(from, from + pageSize - 1);
    if (error) {
      throw new Error(error.message);
    }

    const received = data ?? [];
    rows.push(...received);
    if (received.length < pageSize) {
      return rows;
    }
  }

  throw new Error("There are too many rows to read at once.");
}
