import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPairWithFlags } from "@/features/pairs/create-pair";

const PAIR_ID = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";
const WORKSPACE_ID = "7a1c2e90-4b3d-4f5a-9c8e-1d2b3c4d5e6f";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  insert: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ rpc: mocks.rpc, from: () => ({ insert: mocks.insert }) }),
}));

const values = {
  title: "Budget",
  a: {
    body: "Prices rose 4% in March.",
    language: "en" as const,
    sourceName: "Example Daily",
    sourceUrl: "https://example.org/a",
    publishedOn: "2026-10-01",
  },
  b: {
    body: "Prices rose 5% in March.",
    language: "en" as const,
    sourceName: "Sample Gazette",
    sourceUrl: "https://example.org/b",
    publishedOn: "2026-10-02",
  },
};

describe("createPairWithFlags", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rpc.mockResolvedValue({ data: PAIR_ID, error: null });
    mocks.insert.mockResolvedValue({ error: null });
  });

  it("saves both versions in one call and records the flags", async () => {
    const result = await createPairWithFlags(WORKSPACE_ID, values);

    expect(result).toEqual({ pairId: PAIR_ID, analysisSaved: true });
    expect(mocks.rpc).toHaveBeenCalledWith(
      "create_claim_pair",
      expect.objectContaining({ target_workspace: WORKSPACE_ID, a_body: values.a.body }),
    );
    const rows = mocks.insert.mock.calls[0]?.[0] as Array<{ pair_id: string; category: string }>;
    expect(rows.every((row) => row.pair_id === PAIR_ID)).toBe(true);
    expect(rows.map((row) => row.category)).toContain("number");
  });

  it("still returns the pair when its flags could not be saved", async () => {
    mocks.insert.mockResolvedValue({ error: { code: "42501" } });

    expect(await createPairWithFlags(WORKSPACE_ID, values)).toEqual({
      pairId: PAIR_ID,
      analysisSaved: false,
    });
  });

  it("fails, without recording flags, when the pair itself is refused", async () => {
    const failure = { code: "42501" };
    mocks.rpc.mockResolvedValue({ data: null, error: failure });

    await expect(createPairWithFlags(WORKSPACE_ID, values)).rejects.toBe(failure);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
