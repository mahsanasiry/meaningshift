import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HighlightedText } from "@/features/differences/highlighted-text";

describe("HighlightedText", () => {
  it("shows plain text when nothing is flagged", () => {
    const { container } = render(<HighlightedText text="Prices rose." language="en" marks={[]} />);

    expect(screen.getByText("Prices rose.")).toBeInTheDocument();
    expect(container.querySelectorAll("mark")).toHaveLength(0);
    expect(container.querySelectorAll("a")).toHaveLength(0);
  });

  it("marks a flagged passage and links it to its entry in the list", () => {
    const { container } = render(
      <HighlightedText
        text="Prices rose 4% today."
        language="en"
        marks={[{ id: "d1", number: 1, category: "number", start: 12, end: 14 }]}
      />,
    );

    const marks = container.querySelectorAll("mark");
    expect(marks).toHaveLength(1);
    expect(marks[0]?.textContent).toBe("4%");

    const link = screen.getByRole("link", { name: /flagged difference 1, Numbers/ });
    expect(link).toHaveAttribute("href", "#difference-d1");
  });

  it("does not rely on colour: each category has its own line style", () => {
    const { container } = render(
      <HighlightedText
        text="abcdef"
        language="en"
        marks={[
          { id: "n", number: 1, category: "number", start: 0, end: 2 },
          { id: "d", number: 2, category: "date", start: 2, end: 4 },
          { id: "c", number: 3, category: "condition", start: 4, end: 6 },
        ]}
      />,
    );

    const [first, second, third] = [...container.querySelectorAll("mark")];
    expect(first?.className).toContain("border-solid");
    expect(second?.className).toContain("border-dashed");
    expect(third?.className).toContain("border-dotted");
  });

  it("keeps the whole text and gives every overlapping flag its own link", () => {
    const { container } = render(
      <HighlightedText
        text="abcdef"
        language="en"
        marks={[
          { id: "a", number: 1, category: "number", start: 0, end: 4 },
          { id: "b", number: 2, category: "certainty", start: 2, end: 6 },
        ]}
      />,
    );

    expect(container.querySelectorAll("a")).toHaveLength(2);
    const text = [...container.querySelectorAll("mark")].map((mark) => mark.textContent).join("");
    expect(text).toBe("abcdef");
  });

  it("sets the language and direction of the paragraph", () => {
    const { container } = render(
      <HighlightedText text="نرخ بیکاری ۴۰ درصد بود" language="fa" marks={[]} />,
    );

    const paragraph = container.querySelector("p");
    expect(paragraph).toHaveAttribute("lang", "fa");
    expect(paragraph).toHaveAttribute("dir", "rtl");
  });
});
