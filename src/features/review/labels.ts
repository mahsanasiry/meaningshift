import type { StatusChoice, Verdict } from "@/lib/validation/review";

export const VERDICTS: readonly Verdict[] = ["confirmed", "rejected", "uncertain"];

export const VERDICT_LABELS: Record<Verdict, string> = {
  confirmed: "Confirmed",
  rejected: "Rejected",
  uncertain: "Uncertain",
};

export const VERDICT_DESCRIPTIONS: Record<Verdict, string> = {
  confirmed: "This is a real difference in meaning.",
  rejected: "This is not a difference in meaning.",
  uncertain: "I cannot tell from what I have.",
};

export const VERDICT_PHRASES: Record<Verdict, string> = {
  confirmed: "confirmed",
  rejected: "rejected",
  uncertain: "marked as uncertain",
};

export const STATUS_CHOICES: ReadonlyArray<{ value: StatusChoice; label: string }> = [
  { value: "in_review", label: "In review" },
  { value: "meaning_changed", label: "Meaning changed" },
  { value: "meaning_unchanged", label: "Meaning unchanged" },
  { value: "uncertain", label: "Uncertain" },
];

export const STATUS_PHRASES: Record<StatusChoice, string> = {
  in_review: "in review",
  meaning_changed: "meaning changed",
  meaning_unchanged: "meaning unchanged",
  uncertain: "uncertain",
};
