import { describe, expect, it } from "vitest";
import {
  PAGE_SIZE,
  applyPairQuery,
  buildHref,
  describeResult,
  hasActiveFilters,
  parseListParams,
  toSearchParams,
  withParams,
  DEFAULT_PARAMS,
  type PairListParams,
} from "@/features/pairs/list-params";
import type { PairSummary } from "@/features/pairs/schemas";

const ME = "me";

let counter = 0;
function pair(overrides: Partial<PairSummary> = {}): PairSummary {
  counter += 1;
  const id = `id-${String(counter).padStart(3, "0")}`;
  return {
    id,
    workspaceId: "w1",
    title: `Pair ${counter}`,
    createdBy: ME,
    createdAt: `2026-11-${String(10 + (counter % 18)).padStart(2, "0")}T10:00:00Z`,
    status: "unreviewed",
    languageA: "en",
    languageB: "fa",
    sourceNameA: "Example Daily",
    sourceNameB: "نمونه",
    excerptA: "Unemployment fell by 4% in March.",
    excerptB: "بیکاری در مارس ۴ درصد کاهش یافت.",
    categories: [],
    reviewerIds: [],
    ...overrides,
  };
}

const params = (overrides: Partial<PairListParams> = {}): PairListParams => ({
  ...DEFAULT_PARAMS,
  ...overrides,
});

describe("parseListParams", () => {
  it("returns the defaults for an empty address", () => {
    expect(parseListParams({})).toEqual(DEFAULT_PARAMS);
  });

  it("reads every parameter", () => {
    expect(
      parseListParams({
        q: "  unemployment ",
        status: ["in_review", "uncertain"],
        category: "number",
        lang: "fa",
        pending: "1",
        sort: "title",
        page: "3",
      }),
    ).toEqual({
      q: "unemployment",
      statuses: ["in_review", "uncertain"],
      categories: ["number"],
      language: "fa",
      pending: true,
      sort: "title",
      page: 3,
    });
  });

  it("accepts comma-separated lists as well as repeated parameters", () => {
    const parsed = parseListParams({ status: "in_review,uncertain", category: ["date,number"] });
    expect(parsed.statuses).toEqual(["in_review", "uncertain"]);
    expect(parsed.categories).toEqual(["number", "date"]);
  });

  it("falls back to defaults for anything it does not understand", () => {
    const parsed = parseListParams({
      status: ["bogus", "in_review"],
      category: "bogus",
      lang: "fr",
      sort: "random",
      page: "abc",
      pending: "maybe",
    });
    expect(parsed).toEqual({ ...DEFAULT_PARAMS, statuses: ["in_review"] });
  });

  it("rejects pages below one and caps absurd ones", () => {
    expect(parseListParams({ page: "0" }).page).toBe(1);
    expect(parseListParams({ page: "-4" }).page).toBe(1);
    expect(parseListParams({ page: "99999999" }).page).toBe(10000);
  });

  it("limits the length of the search text", () => {
    expect(parseListParams({ q: "x".repeat(500) }).q).toHaveLength(200);
  });
});

describe("toSearchParams and buildHref", () => {
  it("writes nothing for the defaults", () => {
    expect(toSearchParams(DEFAULT_PARAMS).toString()).toBe("");
    expect(buildHref("/pairs", DEFAULT_PARAMS)).toBe("/pairs");
  });

  it("writes only what differs from the defaults", () => {
    const href = buildHref(
      "/pairs",
      params({ q: "tax", statuses: ["in_review"], language: "fa", sort: "oldest", page: 2 }),
    );
    expect(href).toBe("/pairs?q=tax&status=in_review&lang=fa&sort=oldest&page=2");
  });

  it("round-trips through parseListParams", () => {
    const original = params({
      q: "بیکاری ۴۰",
      statuses: ["unreviewed", "meaning_changed"],
      categories: ["number", "certainty"],
      language: "en",
      pending: true,
      sort: "status",
      page: 4,
    });
    const search = Object.fromEntries(
      [...new Set(toSearchParams(original).keys())].map((key) => [
        key,
        toSearchParams(original).getAll(key),
      ]),
    );
    expect(parseListParams(search)).toEqual(original);
  });
});

describe("withParams", () => {
  it("goes back to the first page when a filter changes", () => {
    expect(withParams(params({ page: 3 }), { sort: "title" }).page).toBe(1);
    expect(withParams(params({ page: 3 }), { q: "x" }).page).toBe(1);
  });

  it("keeps the page when only the page changes", () => {
    expect(withParams(params({ page: 3 }), { page: 4 }).page).toBe(4);
  });
});

describe("hasActiveFilters", () => {
  it("ignores sorting and paging", () => {
    expect(hasActiveFilters(params({ sort: "title", page: 2 }))).toBe(false);
  });

  it("notices each kind of filter", () => {
    expect(hasActiveFilters(params({ q: "a" }))).toBe(true);
    expect(hasActiveFilters(params({ statuses: ["uncertain"] }))).toBe(true);
    expect(hasActiveFilters(params({ categories: ["date"] }))).toBe(true);
    expect(hasActiveFilters(params({ language: "en" }))).toBe(true);
    expect(hasActiveFilters(params({ pending: true }))).toBe(true);
  });
});

describe("applyPairQuery: searching", () => {
  const pairs = [
    pair({ title: "Unemployment figures", sourceNameA: "Example Daily" }),
    pair({ title: "Vaccination rates", sourceNameA: "Health Wire", excerptA: "Café visits rose." }),
    pair({
      title: "",
      excerptA: "The council approved the budget.",
      excerptB: "شورا بودجه را تصویب کرد.",
    }),
  ];
  const titles = (q: string) =>
    applyPairQuery(pairs, params({ q }), ME).items.map((item) => item.title);

  it("matches the title regardless of case", () => {
    expect(titles("UNEMPLOYMENT")).toEqual(["Unemployment figures"]);
  });

  it("matches source names and excerpts", () => {
    expect(titles("health wire")).toEqual(["Vaccination rates"]);
    expect(titles("council")).toEqual([""]);
  });

  it("ignores accents", () => {
    expect(titles("cafe")).toEqual(["Vaccination rates"]);
  });

  it("treats Persian and Latin digits alike", () => {
    expect(applyPairQuery(pairs, params({ q: "۴" }), ME).total).toBe(2);
  });

  it("treats Arabic and Persian letter variants alike", () => {
    // Arabic yeh and kaf in the query still find the Persian spelling in the text.
    expect(titles("بيكاري").sort()).toEqual(["Unemployment figures", "Vaccination rates"]);
  });

  it("needs every word to be present", () => {
    expect(titles("unemployment daily")).toEqual(["Unemployment figures"]);
    expect(titles("unemployment health")).toEqual([]);
  });
});

describe("applyPairQuery: filtering", () => {
  const pairs = [
    pair({ status: "unreviewed", categories: ["number"], languageA: "en", languageB: "fa" }),
    pair({
      status: "in_review",
      categories: ["date", "certainty"],
      languageA: "en",
      languageB: "en",
      reviewerIds: [ME],
    }),
    pair({
      status: "uncertain",
      categories: [],
      languageA: "fa",
      languageB: "fa",
      reviewerIds: ["other"],
    }),
  ];
  const ids = (p: PairListParams) => applyPairQuery(pairs, p, ME).items.map((item) => item.status);

  it("filters by one or more statuses", () => {
    expect(ids(params({ statuses: ["in_review"] }))).toEqual(["in_review"]);
    expect(ids(params({ statuses: ["unreviewed", "uncertain"] })).sort()).toEqual([
      "uncertain",
      "unreviewed",
    ]);
  });

  it("filters by the kinds of difference a pair contains", () => {
    expect(ids(params({ categories: ["certainty"] }))).toEqual(["in_review"]);
    expect(ids(params({ categories: ["number", "date"] })).sort()).toEqual([
      "in_review",
      "unreviewed",
    ]);
  });

  it("filters by language on either side", () => {
    expect(ids(params({ language: "fa" })).sort()).toEqual(["uncertain", "unreviewed"]);
    expect(ids(params({ language: "en" })).sort()).toEqual(["in_review", "unreviewed"]);
  });

  it("can show only the pairs the person has not decided on", () => {
    expect(ids(params({ pending: true })).sort()).toEqual(["uncertain", "unreviewed"]);
  });

  it("combines filters", () => {
    expect(ids(params({ language: "fa", statuses: ["uncertain"], pending: true }))).toEqual([
      "uncertain",
    ]);
  });
});

describe("applyPairQuery: sorting", () => {
  const pairs = [
    pair({ title: "Pair 10", status: "meaning_unchanged", createdAt: "2026-11-01T10:00:00Z" }),
    pair({ title: "Pair 2", status: "unreviewed", createdAt: "2026-11-03T10:00:00Z" }),
    pair({ title: "", status: "in_review", createdAt: "2026-11-02T10:00:00Z" }),
    pair({ title: "apple", status: "uncertain", createdAt: "2026-11-04T10:00:00Z" }),
  ];
  const titles = (sort: PairListParams["sort"]) =>
    applyPairQuery(pairs, params({ sort }), ME).items.map((item) => item.title);

  it("puts the newest first, or the oldest first", () => {
    expect(titles("newest")).toEqual(["apple", "Pair 2", "", "Pair 10"]);
    expect(titles("oldest")).toEqual(["Pair 10", "", "Pair 2", "apple"]);
  });

  it("sorts titles naturally and puts untitled pairs last", () => {
    expect(titles("title")).toEqual(["apple", "Pair 2", "Pair 10", ""]);
  });

  it("sorts by how far a pair is through review", () => {
    expect(titles("status")).toEqual(["Pair 2", "", "apple", "Pair 10"]);
  });
});

describe("applyPairQuery: pages", () => {
  const many = Array.from({ length: PAGE_SIZE * 2 + 5 }, () => pair());

  it("splits the results into pages", () => {
    const first = applyPairQuery(many, params(), ME);
    expect(first.total).toBe(PAGE_SIZE * 2 + 5);
    expect(first.pageCount).toBe(3);
    expect(first.items).toHaveLength(PAGE_SIZE);
    expect([first.from, first.to]).toEqual([1, PAGE_SIZE]);

    const last = applyPairQuery(many, params({ page: 3 }), ME);
    expect(last.items).toHaveLength(5);
    expect([last.from, last.to]).toEqual([PAGE_SIZE * 2 + 1, PAGE_SIZE * 2 + 5]);
  });

  it("clamps a page that is out of range", () => {
    expect(applyPairQuery(many, params({ page: 99 }), ME).page).toBe(3);
  });

  it("reports an empty result without pages", () => {
    const result = applyPairQuery([], params(), ME);
    expect(result).toEqual({ items: [], total: 0, page: 1, pageCount: 1, from: 0, to: 0 });
  });
});

describe("describeResult", () => {
  it("describes the range, in the singular when there is one pair", () => {
    expect(
      describeResult({ items: [], total: 30, page: 2, pageCount: 3, from: 13, to: 24 }, false),
    ).toBe("Showing 13 to 24 of 30 pairs.");
    expect(
      describeResult({ items: [], total: 1, page: 1, pageCount: 1, from: 1, to: 1 }, true),
    ).toBe("Showing 1 to 1 of 1 pair.");
  });

  it("says why nothing is shown", () => {
    const empty = { items: [], total: 0, page: 1, pageCount: 1, from: 0, to: 0 };
    expect(describeResult(empty, true)).toBe("No claim pairs match these filters.");
    expect(describeResult(empty, false)).toBe("No claim pairs yet.");
  });
});
