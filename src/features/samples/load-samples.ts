import { createPairWithFlags } from "@/features/pairs/create-pair";
import type { ClaimPairFormValues } from "@/lib/validation/pair";
import { SAMPLE_PAIRS, type SamplePair } from "./sample-pairs";

export type LoadResult = {
  created: number;
  total: number;
  // Set when loading stopped early; the pairs created before it stay.
  error: unknown;
};

export function toFormValues(sample: SamplePair): ClaimPairFormValues {
  return { title: sample.title, a: { ...sample.a }, b: { ...sample.b } };
}

// One pair at a time and in order, so the list reads the same way on every run.
export async function loadSamplePairs(
  workspaceId: string,
  onProgress?: (done: number, total: number) => void,
): Promise<LoadResult> {
  const total = SAMPLE_PAIRS.length;
  let created = 0;

  for (const sample of SAMPLE_PAIRS) {
    try {
      await createPairWithFlags(workspaceId, toFormValues(sample));
    } catch (error) {
      return { created, total, error };
    }
    created += 1;
    onProgress?.(created, total);
  }
  return { created, total, error: null };
}
