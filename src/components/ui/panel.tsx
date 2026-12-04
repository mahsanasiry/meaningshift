import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type PanelProps = {
  title?: string;
  headingId?: string;
  children: ReactNode;
  className?: string;
};

// A plain bordered sheet; hierarchy comes from spacing and type, not from stacked shadows.
export function Panel({ title, headingId, children, className }: Readonly<PanelProps>) {
  return (
    <section
      aria-labelledby={title && headingId ? headingId : undefined}
      className={cn("rounded-xl border border-border bg-surface p-6", className)}
    >
      {title ? (
        <h2 id={headingId} className="mb-5 text-lg font-semibold tracking-tight">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}
