import { cn } from "@/lib/utils/cn";

// Two sheets that have slipped out of register; the stretch they still share is the marked part.
export function LogoMark({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={className ?? "size-7"}>
      <rect
        x="2.5"
        y="8.5"
        width="15"
        height="17"
        rx="2.5"
        className="fill-surface stroke-foreground"
        strokeWidth="1.8"
      />
      <rect x="10.5" y="2.5" width="15" height="17" rx="2.5" className="fill-accent" />
      <rect x="10.5" y="8.5" width="7" height="11" className="fill-mark-date" />
    </svg>
  );
}

export function Logo({ className }: Readonly<{ className?: string }>) {
  return (
    <span
      className={cn("inline-flex items-center gap-2.5 font-semibold tracking-tight", className)}
    >
      <LogoMark />
      <span className="text-lg">MeaningShift</span>
    </span>
  );
}
