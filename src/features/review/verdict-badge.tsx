import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { Verdict } from "@/lib/validation/review";
import { VERDICT_LABELS } from "./labels";

const VERDICT_TONES: Record<Verdict, BadgeTone> = {
  confirmed: "warning",
  rejected: "neutral",
  uncertain: "accent",
};

export function VerdictBadge({ verdict }: Readonly<{ verdict: Verdict }>) {
  return <Badge tone={VERDICT_TONES[verdict]}>{VERDICT_LABELS[verdict]}</Badge>;
}
