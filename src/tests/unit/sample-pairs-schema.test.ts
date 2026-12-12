import { describe, expect, it } from "vitest";
import { toFormValues } from "@/features/samples/load-samples";
import { SAMPLE_PAIRS } from "@/features/samples/sample-pairs";
import { claimPairFormSchema } from "@/lib/validation/pair";

describe("sample pairs and the pair form", () => {
  it("every sample passes the same validation as a pair typed into the form", () => {
    for (const sample of SAMPLE_PAIRS) {
      const result = claimPairFormSchema.safeParse(toFormValues(sample));
      expect([sample.title, result.success]).toEqual([sample.title, true]);
    }
  });
});
