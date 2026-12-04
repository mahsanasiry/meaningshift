import type { ReactNode } from "react";

type AlertTone = "error" | "success";

const TONE_CLASSES: Record<AlertTone, string> = {
  error: "border-danger/40 bg-danger-surface text-danger",
  success: "border-success/40 bg-success-surface text-success",
};

const TONE_LABELS: Record<AlertTone, string> = {
  error: "Error.",
  success: "Done.",
};

export function Alert({ tone, children }: Readonly<{ tone: AlertTone; children: ReactNode }>) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border px-4 py-3 text-sm leading-relaxed ${TONE_CLASSES[tone]}`}
    >
      <strong className="font-semibold">{TONE_LABELS[tone]}</strong> {children}
    </div>
  );
}
