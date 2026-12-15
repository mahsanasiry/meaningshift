import { buttonClasses } from "@/components/ui/button";

const OPTIONS = [
  {
    format: "json",
    title: "JSON",
    description: "Everything: pairs, versions, flags, decisions and status changes.",
  },
  {
    format: "pairs-csv",
    title: "CSV, one row per pair",
    description: "Both texts, sources and dates, with the number of flags and decisions.",
  },
  {
    format: "decisions-csv",
    title: "CSV, one row per decision",
    description: "Every flag with each reviewer's decision and reason.",
  },
] as const;

export function ExportLinks({ workspaceId }: Readonly<{ workspaceId: string }>) {
  const base = `/workspaces/${workspaceId}/export`;

  return (
    <details className="relative">
      <summary className={`${buttonClasses({ variant: "secondary" })} cursor-pointer list-none`}>
        Export
      </summary>
      <ul className="absolute end-0 z-10 mt-2 w-80 max-w-[90vw] rounded-xl border border-border bg-surface p-2 shadow-lg">
        {OPTIONS.map((option) => (
          <li key={option.format}>
            <a
              href={`${base}?format=${option.format}`}
              download
              className="flex flex-col gap-0.5 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface-2"
            >
              <span className="text-sm font-medium">{option.title}</span>
              <span className="text-sm text-muted">{option.description}</span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
