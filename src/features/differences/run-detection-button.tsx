"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describeDatabaseError } from "@/lib/supabase/errors";
import { analyzeVersions, type VersionText } from "./analyze";
import { saveDifferences } from "./persist";

type RunDetectionButtonProps = {
  pairId: string;
  versionA: VersionText;
  versionB: VersionText;
};

export function RunDetectionButton({
  pairId,
  versionA,
  versionB,
}: Readonly<RunDetectionButtonProps>) {
  const router = useRouter();

  const run = useMutation({
    mutationFn: async () => {
      const detected = analyzeVersions(versionA, versionB);
      await saveDifferences(pairId, detected, { replace: true });
      return detected.length;
    },
    onSuccess: () => {
      router.refresh();
    },
  });

  const count = run.data ?? 0;

  return (
    <div className="flex flex-col gap-3">
      {run.isError ? <Alert tone="error">{describeDatabaseError(run.error)}</Alert> : null}
      {run.isSuccess ? (
        <Alert tone="success">
          Detection finished: {count} possible {count === 1 ? "difference" : "differences"}{" "}
          recorded.
        </Alert>
      ) : null}
      <div>
        <Button variant="secondary" loading={run.isPending} onClick={() => run.mutate()}>
          {run.isPending ? "Running detection…" : "Run detection again"}
        </Button>
      </div>
    </div>
  );
}
