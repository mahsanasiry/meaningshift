import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StatusForm } from "@/features/review/status-form";

const PAIR_ID = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";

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

function renderForm(currentStatus: string) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <StatusForm pairId={PAIR_ID} currentStatus={currentStatus} />
    </QueryClientProvider>,
  );
}

describe("StatusForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.insert.mockResolvedValue({ error: null });
  });

  it("starts at the current status, or at in review for an unreviewed pair", () => {
    const { unmount } = renderForm("meaning_changed");
    expect(screen.getByLabelText("New status")).toHaveValue("meaning_changed");
    unmount();

    renderForm("unreviewed");
    expect(screen.getByLabelText("New status")).toHaveValue("in_review");
  });

  it("asks for a reason before saving", async () => {
    const user = userEvent.setup();
    renderForm("unreviewed");

    await user.click(screen.getByRole("button", { name: "Update status" }));

    expect(await screen.findByText("Write the reason for your decision")).toBeInTheDocument();
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("saves the chosen status with its reason and refreshes the page", async () => {
    const user = userEvent.setup();
    renderForm("unreviewed");

    await user.selectOptions(screen.getByLabelText("New status"), "meaning_unchanged");
    await user.type(screen.getByLabelText("Reason for the status"), "All flags were rejected.");
    await user.click(screen.getByRole("button", { name: "Update status" }));

    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
    expect(mocks.insert).toHaveBeenCalledWith({
      pair_id: PAIR_ID,
      status: "meaning_unchanged",
      reason: "All flags were rejected.",
    });
  });

  it("shows a readable message when the database refuses the change", async () => {
    mocks.insert.mockResolvedValue({ error: { code: "42501", message: "denied" } });
    const user = userEvent.setup();
    renderForm("unreviewed");

    await user.type(screen.getByLabelText("Reason for the status"), "Looks fine.");
    await user.click(screen.getByRole("button", { name: "Update status" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You do not have permission to do that.",
    );
  });
});
