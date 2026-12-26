"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { describeDatabaseError } from "@/lib/supabase/errors";
import { planAssignments } from "./assign";

type Reviewer = {
  userId: string;
  displayName: string;
};

type StartStudyPanelProps = {
  studyId: string;
  pairIds: readonly string[];
  reviewers: readonly Reviewer[];
  // Replaceable so that a test can use a fixed seed.
  makeSeed?: () => string;
};

export function StartStudyPanel({
  studyId,
  pairIds,
  reviewers,
  makeSeed = () => crypto.randomUUID(),
}: Readonly<StartStudyPanelProps>) {
  const router = useRouter();
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(reviewers.map((reviewer) => reviewer.userId)),
  );

  const start = useMutation({
    mutationFn: async () => {
      const seed = makeSeed();
      const plan = planAssignments({
        participantIds: reviewers.map((r) => r.userId).filter((id) => selected.has(id)),
        pairIds,
        seed,
      });

      const { error } = await createClient().rpc("start_study", {
        target_session: studyId,
        seed,
        plan: plan.map((item) => ({
          participant_id: item.participantId,
          pair_id: item.pairId,
          condition: item.condition,
          position: item.position,
        })),
      });
      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      router.refresh();
    },
  });

  if (reviewers.length === 0) {
    return (
      <p className="text-muted">
        This workspace has no reviewers yet. Add reviewers on the workspace page first; they are the
        people who take part.
      </p>
    );
  }

  function toggle(userId: string, on: boolean) {
    const next = new Set(selected);
    if (on) {
      next.add(userId);
    } else {
      next.delete(userId);
    }
    setSelected(next);
  }

  return (
    <div className="flex flex-col gap-5">
      {start.isError ? <Alert tone="error">{describeDatabaseError(start.error)}</Alert> : null}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Who takes part</legend>
        {reviewers.map((reviewer) => (
          <label key={reviewer.userId} className="inline-flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={selected.has(reviewer.userId)}
              onChange={(event) => toggle(reviewer.userId, event.target.checked)}
              className="accent-accent"
            />
            <span dir="auto">{reviewer.displayName}</span>
          </label>
        ))}
      </fieldset>
      <p className="max-w-prose text-sm text-muted">
        Each participant sees all {pairIds.length} pairs once, in their own random order. The flags
        are shown for about half of the pairs of each person and hidden for the rest, and every pair
        is shown with flags to about half of the participants. This cannot be changed after the
        study starts.
      </p>
      <div>
        <Button
          loading={start.isPending}
          disabled={selected.size === 0}
          onClick={() => start.mutate()}
        >
          {start.isPending ? "Starting…" : "Start the study"}
        </Button>
      </div>
    </div>
  );
}
