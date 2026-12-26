import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AnswerForm } from "@/features/study/answer-form";

const ASSIGNMENT_ID = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";

const mocks = vi.hoisted(() => ({
  insert: vi.fn(),
  from: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: (table: string) => {
      mocks.from(table);
      return { insert: mocks.insert };
    },
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

function renderForm() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AnswerForm assignmentId={ASSIGNMENT_ID} />
    </QueryClientProvider>,
  );
}

describe("AnswerForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.insert.mockResolvedValue({ error: null });
  });

  it("asks the question and offers three answers", () => {
    renderForm();

    expect(
      screen.getByText("Did the meaning change between version A and version B?"),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /The meaning changed/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /The meaning did not change/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /I cannot tell/ })).toBeInTheDocument();
  });

  it("needs an answer before it saves", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: "Submit answer" }));

    expect(await screen.findByText("Choose an answer")).toBeInTheDocument();
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("saves the answer with how long the pair was on screen, then refreshes the page", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /The meaning changed/ }));
    await user.click(screen.getByRole("button", { name: "Submit answer" }));

    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
    expect(mocks.from).toHaveBeenCalledWith("study_responses");
    const row = mocks.insert.mock.calls[0]?.[0] as {
      assignment_id: string;
      answer: string;
      shown_at: string;
      duration_ms: number;
    };
    expect(row.assignment_id).toBe(ASSIGNMENT_ID);
    expect(row.answer).toBe("changed");
    expect(Number.isInteger(row.duration_ms)).toBe(true);
    expect(row.duration_ms).toBeGreaterThanOrEqual(0);
    expect(row.duration_ms).toBeLessThanOrEqual(3_600_000);
    expect(Number.isNaN(Date.parse(row.shown_at))).toBe(false);
  });

  it("shows a readable message when the database refuses the answer", async () => {
    mocks.insert.mockResolvedValue({ error: { code: "23505", message: "duplicate" } });
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /I cannot tell/ }));
    await user.click(screen.getByRole("button", { name: "Submit answer" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("That already exists.");
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
