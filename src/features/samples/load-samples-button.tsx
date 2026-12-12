"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describeDatabaseError } from "@/lib/supabase/errors";
import { loadSamplePairs } from "./load-samples";
import { SAMPLE_PAIRS } from "./sample-pairs";

export function LoadSamplesButton({ workspaceId }: Readonly<{ workspaceId: string }>) {
  const router = useRouter();
  const [done, setDone] = useState(0);

  const load = useMutation({
    mutationFn: () => {
      setDone(0);
      return loadSamplePairs(workspaceId, (count) => setDone(count));
    },
    onSettled: () => {
      router.refresh();
    },
  });

  const result = load.data;

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-prose text-sm text-muted">
        Adds {SAMPLE_PAIRS.length} made-up pairs in English and Persian: faithful translations, each
        kind of difference, and pairs that only differ in wording. Use a workspace meant for trying
        things out.
      </p>
      {result && result.error === null ? (
        <Alert tone="success">Added {result.created} sample pairs.</Alert>
      ) : null}
      {result && result.error !== null ? (
        <Alert tone="error">
          Added {result.created} of {result.total} sample pairs, then stopped.{" "}
          {describeDatabaseError(result.error)}
        </Alert>
      ) : null}
      {load.isError ? <Alert tone="error">{describeDatabaseError(load.error)}</Alert> : null}
      <div>
        <Button loading={load.isPending} onClick={() => load.mutate()}>
          {load.isPending ? `Adding ${done} of ${SAMPLE_PAIRS.length}…` : "Add sample pairs"}
        </Button>
      </div>
    </div>
  );
}
