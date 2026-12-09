import { describe, expect, it } from "vitest";
import { decisionFormSchema, statusFormSchema } from "@/lib/validation/review";

describe("decisionFormSchema", () => {
  it("accepts a verdict with a reason and trims the reason", () => {
    const parsed = decisionFormSchema.parse({
      verdict: "confirmed",
      reason: "  Numbers differ.  ",
    });
    expect(parsed).toEqual({ verdict: "confirmed", reason: "Numbers differ." });
  });

  it("accepts a reason written in Persian", () => {
    expect(
      decisionFormSchema.safeParse({ verdict: "rejected", reason: "عدد یکسان است" }).success,
    ).toBe(true);
  });

  it("requires a verdict", () => {
    expect(decisionFormSchema.safeParse({ reason: "because" }).success).toBe(false);
    expect(decisionFormSchema.safeParse({ verdict: "maybe", reason: "because" }).success).toBe(
      false,
    );
  });

  it("requires a reason that is not blank", () => {
    expect(decisionFormSchema.safeParse({ verdict: "confirmed", reason: "" }).success).toBe(false);
    expect(decisionFormSchema.safeParse({ verdict: "confirmed", reason: "   " }).success).toBe(
      false,
    );
  });

  it("limits the length of the reason", () => {
    const tooLong = "a".repeat(2001);
    expect(decisionFormSchema.safeParse({ verdict: "confirmed", reason: tooLong }).success).toBe(
      false,
    );
  });
});

describe("statusFormSchema", () => {
  it("accepts the four statuses a reviewer can set", () => {
    for (const status of ["in_review", "meaning_changed", "meaning_unchanged", "uncertain"]) {
      expect(statusFormSchema.safeParse({ status, reason: "because" }).success).toBe(true);
    }
  });

  it("does not let anyone set a pair back to unreviewed", () => {
    expect(statusFormSchema.safeParse({ status: "unreviewed", reason: "because" }).success).toBe(
      false,
    );
  });

  it("requires a reason", () => {
    expect(statusFormSchema.safeParse({ status: "in_review", reason: " " }).success).toBe(false);
  });
});
