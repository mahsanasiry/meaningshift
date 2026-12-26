import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CloseStudyButton } from "@/features/study/close-study-button";

const STUDY_ID = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ rpc: mocks.rpc }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

function renderButton() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CloseStudyButton studyId={STUDY_ID} />
    </QueryClientProvider>,
  );
}

describe("CloseStudyButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rpc.mockResolvedValue({ data: null, error: null });
  });

  it("asks for confirmation first and can be cancelled", async () => {
    const user = userEvent.setup();
    renderButton();

    await user.click(screen.getByRole("button", { name: "Close the study" }));
    expect(screen.getByText(/stops all answers for good/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Close the study" })).toBeInTheDocument();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("closes the study once confirmed and refreshes the page", async () => {
    const user = userEvent.setup();
    renderButton();

    await user.click(screen.getByRole("button", { name: "Close the study" }));
    await user.click(screen.getByRole("button", { name: "Yes, close it" }));

    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
    expect(mocks.rpc).toHaveBeenCalledWith("close_study", { target_session: STUDY_ID });
  });

  it("shows a readable message when the database refuses", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "42501", message: "denied" } });
    const user = userEvent.setup();
    renderButton();

    await user.click(screen.getByRole("button", { name: "Close the study" }));
    await user.click(screen.getByRole("button", { name: "Yes, close it" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You do not have permission to do that.",
    );
  });
});
