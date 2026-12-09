import { z } from "zod";

export const verdictSchema = z.enum(["confirmed", "rejected", "uncertain"], {
  error: "Choose a decision",
});

export const statusChoiceSchema = z.enum(
  ["in_review", "meaning_changed", "meaning_unchanged", "uncertain"],
  { error: "Choose a status" },
);

const reasonSchema = z
  .string()
  .trim()
  .min(1, { error: "Write the reason for your decision" })
  .max(2000, { error: "Use 2000 characters or fewer" });

export const decisionFormSchema = z.object({
  verdict: verdictSchema,
  reason: reasonSchema,
});

export const statusFormSchema = z.object({
  status: statusChoiceSchema,
  reason: reasonSchema,
});

export type Verdict = z.infer<typeof verdictSchema>;
export type StatusChoice = z.infer<typeof statusChoiceSchema>;
export type DecisionFormValues = z.infer<typeof decisionFormSchema>;
export type StatusFormValues = z.infer<typeof statusFormSchema>;
