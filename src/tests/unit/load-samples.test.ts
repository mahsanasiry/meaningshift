import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadSamplePairs } from "@/features/samples/load-samples";
import { SAMPLE_PAIRS } from "@/features/samples/sample-pairs";

const mocks = vi.hoisted(() => ({
  createPairWithFlags: vi.fn(),
}));

vi.mock("@/features/pairs/create-pair", () => ({
  createPairWithFlags: mocks.createPairWithFlags,
}));

describe("loadSamplePairs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createPairWithFlags.mockResolvedValue({ pairId: "p", analysisSaved: true });
  });

  it("creates every sample pair, in order, in the given workspace", async () => {
    const result = await loadSamplePairs("workspace-1");

    expect(result).toEqual({
      created: SAMPLE_PAIRS.length,
      total: SAMPLE_PAIRS.length,
      error: null,
    });
    expect(mocks.createPairWithFlags).toHaveBeenCalledTimes(SAMPLE_PAIRS.length);
    const titles = mocks.createPairWithFlags.mock.calls.map(
      (call) => (call[1] as { title: string }).title,
    );
    expect(titles).toEqual(SAMPLE_PAIRS.map((sample) => sample.title));
    expect(mocks.createPairWithFlags.mock.calls[0]?.[0]).toBe("workspace-1");
  });

  it("reports progress after each pair", async () => {
    const progress: Array<[number, number]> = [];

    await loadSamplePairs("workspace-1", (done, total) => progress.push([done, total]));

    expect(progress).toHaveLength(SAMPLE_PAIRS.length);
    expect(progress[0]).toEqual([1, SAMPLE_PAIRS.length]);
    expect(progress.at(-1)).toEqual([SAMPLE_PAIRS.length, SAMPLE_PAIRS.length]);
  });

  it("stops at the first failure and says how many pairs were created before it", async () => {
    const failure = { code: "42501" };
    mocks.createPairWithFlags
      .mockResolvedValueOnce({ pairId: "p1", analysisSaved: true })
      .mockResolvedValueOnce({ pairId: "p2", analysisSaved: true })
      .mockRejectedValueOnce(failure);

    const result = await loadSamplePairs("workspace-1");

    expect(result).toEqual({ created: 2, total: SAMPLE_PAIRS.length, error: failure });
    expect(mocks.createPairWithFlags).toHaveBeenCalledTimes(3);
  });
});
