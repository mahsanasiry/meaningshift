import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AbsentFlags } from "@/features/differences/absent-flags";
import { absentFor } from "@/features/differences/marks";
import type { NumberedDifference } from "@/features/differences/schemas";

const ID_1 = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";
const ID_2 = "7a1c2e90-4b3d-4f5a-9c8e-1d2b3c4d5e6f";

const differences: NumberedDifference[] = [
  {
    id: ID_1,
    number: 1,
    category: "certainty",
    summary: "s",
    a: { start: 0, end: 3, excerpt: "may" },
    b: null,
  },
  {
    id: ID_2,
    number: 2,
    category: "number",
    summary: "s",
    a: { start: 5, end: 7, excerpt: "4%" },
    b: { start: 5, end: 9, excerpt: "5 %" },
  },
];

describe("absentFor", () => {
  it("lists the flags that have no highlight on the given side", () => {
    expect(absentFor("b", differences).map((flag) => flag.number)).toEqual([1]);
    expect(absentFor("a", differences)).toEqual([]);
  });
});

describe("AbsentFlags", () => {
  it("renders nothing when every flag is found in the version", () => {
    const { container } = render(<AbsentFlags flags={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("links each number to its flag and says it is not found here", () => {
    render(<AbsentFlags flags={absentFor("b", differences)} />);

    expect(screen.getByText("Not found in this version:")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /flagged difference 1, Certainty and strength/ });
    expect(link).toHaveAttribute("href", `#difference-${ID_1}`);
  });
});
