import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DecisionBox } from "@/features/review/decision-box";
import type { DecisionView } from "@/features/review/logic";

const PAIR_ID = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";
const DIFFERENCE_ID = "7a1c2e90-4b3d-4f5a-9c8e-1d2b3c4d5e6f";
const ME = "me";

const mocks = vi.hoisted(() => ({
  insert: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ from: () => ({ insert: mocks.insert }) }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

const decision = (
  id: string,
  reviewerId: string,
  reviewerName: string,
  createdAt: string,
  verdict: DecisionView["verdict"],
  reason: string,
): DecisionView => ({
  id,
  differenceId: DIFFERENCE_ID,
  reviewerId,
  reviewerName,
  verdict,
  reason,
  createdAt,
});

function renderBox(decisions: DecisionView[] = []) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <DecisionBox
        pairId={PAIR_ID}
        differenceId={DIFFERENCE_ID}
        currentUserId={ME}
        decisions={decisions}
      />
    </QueryClientProvider>,
  );
}

describe("DecisionBox", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.insert.mockResolvedValue({ error: null });
  });

  it("says when no one has reviewed the flag yet", () => {
    renderBox();

    expect(screen.getByText("No one has reviewed this flag yet.")).toBeInTheDocument();
    expect(screen.queryByText(/Earlier decisions/)).toBeNull();
  });

  it("shows each reviewer's latest decision and keeps older ones in the history", () => {
    renderBox([
      decision("1", ME, "Mahsa", "2026-11-01T10:00:00Z", "confirmed", "First impression."),
      decision("2", ME, "Mahsa", "2026-11-01T12:00:00Z", "rejected", "Checked the source."),
      decision("3", "bob", "Bob", "2026-11-01T11:00:00Z", "uncertain", "Cannot tell."),
    ]);

    expect(screen.getByText("Checked the source.")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
    // The same reviewer appears twice: once with the latest decision, once among the earlier ones.
    expect(screen.getAllByText("Mahsa (you)")).toHaveLength(2);

    const summary = screen.getByText("Earlier decisions (1)");
    const details = summary.closest("details");
    expect(details).not.toBeNull();
    expect(within(details as HTMLElement).getByText("First impression.")).toBeInTheDocument();
    expect(within(details as HTMLElement).queryByText("Checked the source.")).toBeNull();
  });

  it("asks for a decision and a reason before saving", async () => {
    const user = userEvent.setup();
    renderBox();

    await user.click(screen.getByRole("button", { name: "Save decision" }));

    expect(await screen.findByText("Choose a decision")).toBeInTheDocument();
    expect(screen.getByText("Write the reason for your decision")).toBeInTheDocument();
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("saves the decision with its trimmed reason and refreshes the page", async () => {
    const user = userEvent.setup();
    renderBox();

    await user.click(screen.getByRole("radio", { name: /Rejected/ }));
    await user.type(screen.getByLabelText("Reason"), "  Both say 4%.  ");
    await user.click(screen.getByRole("button", { name: "Save decision" }));

    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
    expect(mocks.insert).toHaveBeenCalledWith({
      difference_id: DIFFERENCE_ID,
      pair_id: PAIR_ID,
      verdict: "rejected",
      reason: "Both say 4%.",
    });
  });

  it("shows a readable message when the database refuses the decision", async () => {
    mocks.insert.mockResolvedValue({ error: { code: "42501", message: "denied" } });
    const user = userEvent.setup();
    renderBox();

    await user.click(screen.getByRole("radio", { name: /Confirmed/ }));
    await user.type(screen.getByLabelText("Reason"), "The number changed.");
    await user.click(screen.getByRole("button", { name: "Save decision" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You do not have permission to do that.",
    );
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
