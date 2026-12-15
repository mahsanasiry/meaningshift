import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ExportLinks } from "@/features/export/export-links";

describe("ExportLinks", () => {
  it("offers the three downloads for the workspace", () => {
    render(<ExportLinks workspaceId="w1" />);

    expect(screen.getByText("Export")).toBeInTheDocument();
    const links = screen.getAllByRole("link", { hidden: true });
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/workspaces/w1/export?format=json",
      "/workspaces/w1/export?format=pairs-csv",
      "/workspaces/w1/export?format=decisions-csv",
    ]);
  });

  it("marks the links as downloads and describes each one", () => {
    render(<ExportLinks workspaceId="w1" />);

    for (const link of screen.getAllByRole("link", { hidden: true })) {
      expect(link).toHaveAttribute("download");
    }
    expect(screen.getByText("CSV, one row per decision")).toBeInTheDocument();
  });
});
