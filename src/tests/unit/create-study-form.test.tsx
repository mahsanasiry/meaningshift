import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PairSummary } from "@/features/pairs/schemas";
import { CreateStudyForm } from "@/features/study/create-study-form";

const WORKSPACE_ID = "w1";
const STUDY_ID = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";
const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";
const P3 = "33333333-3333-4333-8333-333333333333";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ rpc: mocks.rpc }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));

function pair(id: string, title: string, overrides: Partial<PairSummary> = {}): PairSummary {
  return {
    id,
    workspaceId: WORKSPACE_ID,
    title,
    createdBy: "owner",
    createdAt: "2026-11-01T10:00:00Z",
    status: "unreviewed",
    languageA: "en",
    languageB: "fa",
    sourceNameA: "A",
    sourceNameB: "B",
    excerptA: "x",
    excerptB: "y",
    categories: [],
    reviewerIds: [],
    ...overrides,
  };
}

const pairs = [
  pair(P1, "Pair one"),
  pair(P2, "Pair two"),
  pair(P3, "Pair three", { status: "in_review", reviewerIds: ["someone"] }),
];

function renderForm() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CreateStudyForm workspaceId={WORKSPACE_ID} pairs={pairs} />
    </QueryClientProvider>,
  );
}

describe("CreateStudyForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rpc.mockResolvedValue({ data: STUDY_ID, error: null });
  });

  it("lists every pair with a choice, and warns about a pair that was already reviewed", () => {
    renderForm();

    expect(screen.getByLabelText("Meaning in Pair one")).toHaveValue("");
    expect(screen.getByLabelText("Meaning in Pair two")).toBeInTheDocument();
    expect(screen.getByLabelText("Meaning in Pair three")).toBeInTheDocument();
    expect(screen.getAllByText("Already reviewed: participants can see this")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("0 of 3 pairs in the study");
  });

  it("asks for a name and for at least two pairs before creating anything", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.selectOptions(screen.getByLabelText("Meaning in Pair one"), "changed");
    await user.click(screen.getByRole("button", { name: "Create study" }));

    expect(await screen.findByText("Name the study")).toBeInTheDocument();
    expect(screen.getByText(/Choose at least 2 pairs/)).toBeInTheDocument();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("counts the pairs that are in the study", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.selectOptions(screen.getByLabelText("Meaning in Pair one"), "changed");
    await user.selectOptions(screen.getByLabelText("Meaning in Pair two"), "unchanged");

    expect(screen.getByRole("status")).toHaveTextContent("2 of 3 pairs in the study");
  });

  it("creates the study with the chosen pairs and the right answers, then opens it", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Study name"), "  Pilot  ");
    await user.selectOptions(screen.getByLabelText("Meaning in Pair one"), "changed");
    await user.selectOptions(screen.getByLabelText("Meaning in Pair two"), "unchanged");
    await user.click(screen.getByRole("button", { name: "Create study" }));

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(`/workspaces/${WORKSPACE_ID}/studies/${STUDY_ID}`),
    );
    expect(mocks.rpc).toHaveBeenCalledWith("create_study", {
      target_workspace: WORKSPACE_ID,
      study_name: "Pilot",
      truths: [
        { pair_id: P1, meaning_changed: true },
        { pair_id: P2, meaning_changed: false },
      ],
    });
  });

  it("shows a readable message when the database refuses", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "42501", message: "denied" } });
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Study name"), "Pilot");
    await user.selectOptions(screen.getByLabelText("Meaning in Pair one"), "changed");
    await user.selectOptions(screen.getByLabelText("Meaning in Pair two"), "unchanged");
    await user.click(screen.getByRole("button", { name: "Create study" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You do not have permission to do that.",
    );
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
