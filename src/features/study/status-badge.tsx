import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { Study } from "./schemas";

const TONES: Record<Study["status"], BadgeTone> = {
  draft: "neutral",
  open: "accent",
  closed: "success",
};

const LABELS: Record<Study["status"], string> = {
  draft: "Not started",
  open: "Open",
  closed: "Closed",
};

export function StudyStatusBadge({ status }: Readonly<{ status: Study["status"] }>) {
  return <Badge tone={TONES[status]}>{LABELS[status]}</Badge>;
}
