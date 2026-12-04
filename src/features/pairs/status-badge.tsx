import { Badge, type BadgeTone } from "@/components/ui/badge";
import { PAIR_STATUS_LABELS } from "./labels";
import type { PairStatus } from "./schemas";

const STATUS_TONES: Record<PairStatus, BadgeTone> = {
  unreviewed: "neutral",
  in_review: "accent",
  meaning_changed: "warning",
  meaning_unchanged: "success",
  uncertain: "danger",
};

export function StatusBadge({ status }: Readonly<{ status: PairStatus }>) {
  return <Badge tone={STATUS_TONES[status]}>{PAIR_STATUS_LABELS[status]}</Badge>;
}
