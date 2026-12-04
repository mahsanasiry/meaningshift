import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RunDetectionButton } from "@/features/differences/run-detection-button";

const PAIR_ID = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";

const mocks = vi.hoisted(() => ({
  deleteEq: vi.fn(),
  insert: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({
      delete: () => ({ eq: mocks.deleteEq }),
      insert: mocks.insert,
    }),
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

function renderButton(bodyA: string, bodyB: string) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <RunDetectionButton
        pairId={PAIR_ID}
        versionA={{ body: bodyA, language: "en" }}
        versionB={{ body: bodyB, language: "en" }}
      />
    </QueryClientProvider>,
  );
}

describe("RunDetectionButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.deleteEq.mockResolvedValue({ error: null });
    mocks.insert.mockResolvedValue({ error: null });
  });

  it("replaces the old flags with a fresh result and refreshes the page", async () => {
    const user = userEvent.setup();
    renderButton("Prices rose 4%.", "Prices rose 5%.");

    await user.click(screen.getByRole("button", { name: "Run detection again" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Detection finished: 1 possible difference recorded.",
    );
    expect(mocks.deleteEq).toHaveBeenCalledWith("pair_id", PAIR_ID);
    const rows = mocks.insert.mock.calls[0]?.[0] as Array<{ pair_id: string; category: string }>;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ pair_id: PAIR_ID, category: "number" });
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
  });

  it("clears the flags without inserting anything when the texts agree", async () => {
    const user = userEvent.setup();
    renderButton("Prices rose.", "Prices rose.");

    await user.click(screen.getByRole("button", { name: "Run detection again" }));

    expect(await screen.findByRole("status")).toHaveTextContent("0 possible differences recorded.");
    expect(mocks.deleteEq).toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("shows a readable message and keeps the old flags when the delete is refused", async () => {
    mocks.deleteEq.mockResolvedValue({ error: { code: "42501", message: "denied" } });
    const user = userEvent.setup();
    renderButton("Prices rose 4%.", "Prices rose 5%.");

    await user.click(screen.getByRole("button", { name: "Run detection again" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You do not have permission to do that.",
    );
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
