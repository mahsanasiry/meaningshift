import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DifferencesPanel } from "@/features/differences/differences-panel";
import type { NumberedDifference } from "@/features/differences/schemas";

const ID_1 = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";
const ID_2 = "7a1c2e90-4b3d-4f5a-9c8e-1d2b3c4d5e6f";
const ID_3 = "9d8c7b6a-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

const differences: NumberedDifference[] = [
  {
    id: ID_1,
    number: 1,
    category: "number",
    summary: "Possible number difference: 4% in version A, 5% in version B.",
    a: { start: 0, end: 2, excerpt: "4%" },
    b: { start: 0, end: 2, excerpt: "5%" },
  },
  {
    id: ID_2,
    number: 2,
    category: "condition",
    summary: "Possible condition difference: version A has the condition if it rains.",
    a: { start: 10, end: 12, excerpt: "if" },
    b: null,
  },
  {
    id: ID_3,
    number: 3,
    category: "number",
    summary: "Possible number difference: 7 appears only in version B.",
    a: null,
    b: { start: 20, end: 21, excerpt: "7" },
  },
];

describe("DifferencesPanel", () => {
  it("explains that no flags do not prove the meaning is the same", () => {
    render(<DifferencesPanel differences={[]} />);

    expect(screen.getByText(/No possible differences are recorded/)).toBeInTheDocument();
    expect(screen.getByText(/does not mean the meaning is the same/)).toBeInTheDocument();
  });

  it("groups the flags by category and counts them", () => {
    render(<DifferencesPanel differences={differences} />);

    expect(screen.getByRole("heading", { name: "Numbers (2)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Conditions (1)" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Dates/ })).toBeNull();
  });

  it("gives each flag an anchor that the highlights link to", () => {
    const { container } = render(<DifferencesPanel differences={differences} />);

    expect(container.querySelector(`#difference-${ID_2}`)).not.toBeNull();
    expect(screen.getByText("Flag 3")).toBeInTheDocument();
  });

  it("shows the excerpt from each version and says when one is missing", () => {
    render(<DifferencesPanel differences={differences} />);

    expect(screen.getByText("4%")).toBeInTheDocument();
    expect(screen.getByText("5%")).toBeInTheDocument();
    expect(screen.getAllByText("Not present")).toHaveLength(2);
  });
});
