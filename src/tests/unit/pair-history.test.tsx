import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PairHistory } from "@/features/review/pair-history";
import type { HistoryEvent } from "@/features/review/schemas";

const names = new Map([
  ["ann", "Ann"],
  ["bob", "Bob"],
]);
const flagNumbers = new Map([["d1", 2]]);

const events: HistoryEvent[] = [
  {
    id: "e3",
    occurredAt: "2026-11-05T12:00:00Z",
    actorId: "bob",
    kind: "status_changed",
    subjectId: null,
    outcome: "meaning_changed",
    reason: "One flag was confirmed.",
  },
  {
    id: "e2",
    occurredAt: "2026-11-05T11:00:00Z",
    actorId: "ann",
    kind: "decision_recorded",
    subjectId: "d1",
    outcome: "confirmed",
    reason: "The year differs.",
  },
  {
    id: "e1",
    occurredAt: "2026-11-05T10:00:00Z",
    actorId: "ann",
    kind: "pair_created",
    subjectId: null,
    outcome: null,
    reason: null,
  },
];

describe("PairHistory", () => {
  it("says when nothing has happened yet", () => {
    render(<PairHistory events={[]} names={names} flagNumbers={flagNumbers} />);

    expect(screen.getByText("Nothing has happened to this pair yet.")).toBeInTheDocument();
  });

  it("lists who did what, when and why, in the order given", () => {
    render(<PairHistory events={events} names={names} flagNumbers={flagNumbers} />);

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Bob set the overall status to meaning changed");
    expect(items[0]).toHaveTextContent("One flag was confirmed.");
    expect(items[1]).toHaveTextContent("Ann confirmed flag 2");
    expect(items[1]).toHaveTextContent("The year differs.");
    expect(items[2]).toHaveTextContent("Ann added this pair");
    expect(items[2]).toHaveTextContent("UTC");
  });
});
