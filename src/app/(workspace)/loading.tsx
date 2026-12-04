import { PageMain } from "@/components/ui/page-main";

export default function Loading() {
  return (
    <PageMain>
      <p role="status" className="sr-only">
        Loading…
      </p>
      <div aria-hidden="true" className="flex animate-pulse flex-col gap-4">
        <div className="h-10 w-2/5 rounded-lg bg-surface-2" />
        <div className="h-4 w-3/5 rounded bg-surface-2" />
        <div className="mt-6 h-40 rounded-xl bg-surface-2" />
      </div>
    </PageMain>
  );
}
