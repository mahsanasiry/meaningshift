import { describe, expect, it } from "vitest";
import { newStudyFormSchema, studyResponseFormSchema } from "@/lib/validation/study";

describe("newStudyFormSchema", () => {
  const truths = { p1: "changed", p2: "unchanged", p3: "" };

  it("accepts a name and at least two pairs with an answer each", () => {
    expect(newStudyFormSchema.safeParse({ name: "Pilot", truths }).success).toBe(true);
  });

  it("trims the name", () => {
    expect(newStudyFormSchema.parse({ name: "  Pilot  ", truths }).name).toBe("Pilot");
  });

  it("needs a name", () => {
    expect(newStudyFormSchema.safeParse({ name: "   ", truths }).success).toBe(false);
  });

  it("needs at least two pairs, and a blank answer means the pair is left out", () => {
    expect(
      newStudyFormSchema.safeParse({ name: "Pilot", truths: { p1: "changed", p2: "" } }).success,
    ).toBe(false);
    expect(newStudyFormSchema.safeParse({ name: "Pilot", truths: {} }).success).toBe(false);
  });

  it("refuses an answer that is not one of the choices", () => {
    expect(
      newStudyFormSchema.safeParse({ name: "Pilot", truths: { p1: "changed", p2: "maybe" } })
        .success,
    ).toBe(false);
  });
});

describe("studyResponseFormSchema", () => {
  it("accepts the three answers", () => {
    for (const answer of ["changed", "unchanged", "unsure"]) {
      expect(studyResponseFormSchema.safeParse({ answer }).success).toBe(true);
    }
  });

  it("needs an answer", () => {
    expect(studyResponseFormSchema.safeParse({}).success).toBe(false);
    expect(studyResponseFormSchema.safeParse({ answer: "yes" }).success).toBe(false);
  });
});

describe("newStudyFormSchema: several problems at once", () => {
  it("reports a missing name and too few pairs in the same pass", () => {
    const result = newStudyFormSchema.safeParse({ name: "", truths: { p1: "changed", p2: "" } });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toContain("name");
      expect(paths).toContain("truths");
    }
  });
});
