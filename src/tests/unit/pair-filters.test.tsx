import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PARAMS, type PairListParams } from "@/features/pairs/list-params";
import { PairFilters } from "@/features/pairs/pair-filters";

const PATH = "/workspaces/w1/pairs";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => "/workspaces/w1/pairs",
}));

function renderFilters(
  overrides: Partial<PairListParams> = {},
  summary = "Showing 1 to 12 of 30 pairs.",
) {
  return render(
    <PairFilters params={{ ...DEFAULT_PARAMS, ...overrides }} resultSummary={summary} />,
  );
}

describe("PairFilters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the search, filters and sort that are in the address", () => {
    renderFilters({
      q: "tax",
      statuses: ["in_review"],
      categories: ["number"],
      language: "fa",
      pending: true,
      sort: "title",
    });

    expect(screen.getByLabelText("Search")).toHaveValue("tax");
    expect(screen.getByRole("checkbox", { name: "In review" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Uncertain" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Numbers" })).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "Only pairs I have not reviewed yet" }),
    ).toBeChecked();
    expect(screen.getByLabelText("Language")).toHaveValue("fa");
    expect(screen.getByLabelText("Sort by")).toHaveValue("title");
  });

  it("announces how many pairs are shown", () => {
    renderFilters();

    expect(screen.getByRole("status")).toHaveTextContent("Showing 1 to 12 of 30 pairs.");
  });

  it("searches when the form is submitted and goes back to the first page", async () => {
    const user = userEvent.setup();
    renderFilters({ page: 3 });

    await user.type(screen.getByLabelText("Search"), "  budget  {Enter}");

    expect(mocks.push).toHaveBeenCalledWith(`${PATH}?q=budget`);
  });

  it("adds a status to the address when it is ticked", async () => {
    const user = userEvent.setup();
    renderFilters({ page: 2 });

    await user.click(screen.getByRole("checkbox", { name: "In review" }));

    expect(mocks.push).toHaveBeenCalledWith(`${PATH}?status=in_review`);
  });

  it("removes a status from the address when it is unticked", async () => {
    const user = userEvent.setup();
    renderFilters({ statuses: ["in_review"] });

    await user.click(screen.getByRole("checkbox", { name: "In review" }));

    expect(mocks.push).toHaveBeenCalledWith(PATH);
  });

  it("keeps the statuses in a fixed order whatever order they were ticked in", async () => {
    const user = userEvent.setup();
    renderFilters({ statuses: ["uncertain"] });

    await user.click(screen.getByRole("checkbox", { name: "Not reviewed" }));

    expect(mocks.push).toHaveBeenCalledWith(`${PATH}?status=unreviewed&status=uncertain`);
  });

  it("filters by kind of difference, language and sort", async () => {
    const user = userEvent.setup();
    renderFilters();

    await user.click(screen.getByRole("checkbox", { name: "Dates and times" }));
    expect(mocks.push).toHaveBeenLastCalledWith(`${PATH}?category=date`);

    await user.selectOptions(screen.getByLabelText("Language"), "en");
    expect(mocks.push).toHaveBeenLastCalledWith(`${PATH}?lang=en`);

    await user.selectOptions(screen.getByLabelText("Sort by"), "oldest");
    expect(mocks.push).toHaveBeenLastCalledWith(`${PATH}?sort=oldest`);
  });

  it("offers to clear the filters only when some are active, and keeps the sort", async () => {
    const user = userEvent.setup();
    const { unmount } = renderFilters();
    expect(screen.queryByRole("button", { name: "Clear all filters" })).toBeNull();
    unmount();

    renderFilters({ q: "x", statuses: ["uncertain"], sort: "title" });
    await user.click(screen.getByRole("button", { name: "Clear all filters" }));

    expect(mocks.push).toHaveBeenCalledWith(`${PATH}?sort=title`);
  });
});
