import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoadSamplesButton } from "@/features/samples/load-samples-button";
import { SAMPLE_PAIRS } from "@/features/samples/sample-pairs";

const mocks = vi.hoisted(() => ({
  loadSamplePairs: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/features/samples/load-samples", () => ({
  loadSamplePairs: mocks.loadSamplePairs,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

function renderButton() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LoadSamplesButton workspaceId="workspace-1" />
    </QueryClientProvider>,
  );
}

describe("LoadSamplesButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("explains what it adds", () => {
    renderButton();

    expect(
      screen.getByText(new RegExp(`Adds ${SAMPLE_PAIRS.length} made-up pairs`)),
    ).toBeInTheDocument();
  });

  it("loads the samples into the workspace, confirms and refreshes the page", async () => {
    mocks.loadSamplePairs.mockResolvedValue({
      created: SAMPLE_PAIRS.length,
      total: SAMPLE_PAIRS.length,
      error: null,
    });
    const user = userEvent.setup();
    renderButton();

    await user.click(screen.getByRole("button", { name: "Add sample pairs" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      `Added ${SAMPLE_PAIRS.length} sample pairs.`,
    );
    expect(mocks.loadSamplePairs.mock.calls[0]?.[0]).toBe("workspace-1");
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
  });

  it("says how far it got when loading stops early", async () => {
    mocks.loadSamplePairs.mockResolvedValue({
      created: 4,
      total: SAMPLE_PAIRS.length,
      error: { code: "42501" },
    });
    const user = userEvent.setup();
    renderButton();

    await user.click(screen.getByRole("button", { name: "Add sample pairs" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      `Added 4 of ${SAMPLE_PAIRS.length} sample pairs, then stopped.`,
    );
    expect(alert).toHaveTextContent("You do not have permission to do that.");
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
  });
});
