import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StartStudyPanel } from "@/features/study/start-study-panel";

const STUDY_ID = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";
const PAIR_IDS = ["pair-1", "pair-2", "pair-3", "pair-4"];
const REVIEWERS = [
  { userId: "ann", displayName: "Ann" },
  { userId: "bob", displayName: "Bob" },
];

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

type PlanRow = { participant_id: string; pair_id: string; condition: string; position: number };

function renderPanel(reviewers = REVIEWERS) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <StartStudyPanel
        studyId={STUDY_ID}
        pairIds={PAIR_IDS}
        reviewers={reviewers}
        makeSeed={() => "seed-1"}
      />
    </QueryClientProvider>,
  );
}

describe("StartStudyPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rpc.mockResolvedValue({ data: null, error: null });
  });

  it("says what to do when the workspace has no reviewers", () => {
    renderPanel([]);

    expect(screen.getByText(/no reviewers yet/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Start the study" })).toBeNull();
  });

  it("selects every reviewer to begin with and explains the plan", () => {
    renderPanel();

    expect(screen.getByRole("checkbox", { name: "Ann" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Bob" })).toBeChecked();
    expect(screen.getByText(/all 4 pairs once/)).toBeInTheDocument();
  });

  it("cannot start without a participant", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("checkbox", { name: "Ann" }));
    await user.click(screen.getByRole("checkbox", { name: "Bob" }));

    expect(screen.getByRole("button", { name: "Start the study" })).toBeDisabled();
  });

  it("sends a balanced plan for the chosen participants and refreshes the page", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: "Start the study" }));

    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
    const [name, args] = mocks.rpc.mock.calls[0] as [
      string,
      { target_session: string; seed: string; plan: PlanRow[] },
    ];
    expect(name).toBe("start_study");
    expect(args.target_session).toBe(STUDY_ID);
    expect(args.seed).toBe("seed-1");
    expect(args.plan).toHaveLength(8);
    for (const person of ["ann", "bob"]) {
      const rows = args.plan.filter((row) => row.participant_id === person);
      expect(rows.map((row) => row.pair_id).sort()).toEqual(PAIR_IDS);
      expect(rows.filter((row) => row.condition === "flags")).toHaveLength(2);
      expect(rows.map((row) => row.position).sort()).toEqual([1, 2, 3, 4]);
    }
  });

  it("leaves out a reviewer who was unticked", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("checkbox", { name: "Bob" }));
    await user.click(screen.getByRole("button", { name: "Start the study" }));

    await waitFor(() => expect(mocks.rpc).toHaveBeenCalled());
    const args = mocks.rpc.mock.calls[0]?.[1] as { plan: PlanRow[] };
    expect(args.plan).toHaveLength(4);
    expect(args.plan.every((row) => row.participant_id === "ann")).toBe(true);
  });

  it("shows a readable message when the database refuses", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "55000", message: "started" } });
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: "Start the study" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("current state");
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
