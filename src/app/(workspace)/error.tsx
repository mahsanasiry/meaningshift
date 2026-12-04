"use client";

import { Button } from "@/components/ui/button";
import { PageMain } from "@/components/ui/page-main";

export default function WorkspaceAreaError({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return (
    <PageMain>
      <div className="flex max-w-xl flex-col items-start gap-4 rounded-xl border border-danger/40 bg-danger-surface p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-danger">Something went wrong</h1>
        <p className="text-danger">This page could not be loaded. Try again in a moment.</p>
        {error.digest ? <p className="text-sm text-danger/80">Reference: {error.digest}</p> : null}
        <Button onClick={reset}>Try again</Button>
      </div>
    </PageMain>
  );
}
