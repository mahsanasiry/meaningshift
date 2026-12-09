"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/textarea-field";
import { createClient } from "@/lib/supabase/client";
import { describeDatabaseError } from "@/lib/supabase/errors";
import { formatDateTime } from "@/lib/utils/format-date-time";
import { decisionFormSchema, type DecisionFormValues } from "@/lib/validation/review";
import { VERDICT_DESCRIPTIONS, VERDICT_LABELS, VERDICTS } from "./labels";
import { earlierDecisions, latestDecisionsByReviewer, type DecisionView } from "./logic";
import { VerdictBadge } from "./verdict-badge";

type DecisionBoxProps = {
  pairId: string;
  differenceId: string;
  currentUserId: string;
  // Every decision recorded for this difference, in any order.
  decisions: readonly DecisionView[];
};

function DecisionItem({
  decision,
  currentUserId,
}: Readonly<{ decision: DecisionView; currentUserId: string }>) {
  return (
    <li className="flex flex-col gap-1.5 rounded-lg bg-surface-2 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span dir="auto" className="font-medium">
          {decision.reviewerName}
          {decision.reviewerId === currentUserId ? " (you)" : ""}
        </span>
        <VerdictBadge verdict={decision.verdict} />
        <span className="text-muted">{formatDateTime(decision.createdAt)}</span>
      </div>
      <p dir="auto" className="whitespace-pre-wrap text-sm leading-relaxed">
        {decision.reason}
      </p>
    </li>
  );
}

export function DecisionBox({
  pairId,
  differenceId,
  currentUserId,
  decisions,
}: Readonly<DecisionBoxProps>) {
  const router = useRouter();
  const current = latestDecisionsByReviewer(decisions);
  const earlier = earlierDecisions(decisions);

  const {
    register,
    handleSubmit,
    reset: resetForm,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(decisionFormSchema),
    defaultValues: { reason: "" },
  });

  const saveDecision = useMutation({
    mutationFn: async (values: DecisionFormValues) => {
      const { error } = await createClient().from("decisions").insert({
        difference_id: differenceId,
        pair_id: pairId,
        verdict: values.verdict,
        reason: values.reason,
      });
      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      resetForm();
      router.refresh();
    },
  });

  return (
    <div className="mt-5 flex flex-col gap-4 border-t border-border pt-5">
      <h4 className="text-sm font-semibold">Review</h4>

      {current.length === 0 ? (
        <p className="text-sm text-muted">No one has reviewed this flag yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {current.map((decision) => (
            <DecisionItem key={decision.id} decision={decision} currentUserId={currentUserId} />
          ))}
        </ul>
      )}

      {earlier.length > 0 ? (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-accent">
            Earlier decisions ({earlier.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-2">
            {earlier.map((decision) => (
              <DecisionItem key={decision.id} decision={decision} currentUserId={currentUserId} />
            ))}
          </ul>
        </details>
      ) : null}

      <form
        onSubmit={handleSubmit((values) => saveDecision.mutate(values))}
        noValidate
        className="flex flex-col gap-4"
      >
        {saveDecision.isError ? (
          <Alert tone="error">{describeDatabaseError(saveDecision.error)}</Alert>
        ) : null}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Your decision</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {VERDICTS.map((verdict) => (
              <label
                key={verdict}
                className="flex cursor-pointer gap-2.5 rounded-lg border border-border bg-surface p-3 text-sm transition-colors hover:border-muted has-checked:border-accent has-checked:bg-accent-soft"
              >
                <input
                  type="radio"
                  value={verdict}
                  className="mt-1 accent-accent"
                  {...register("verdict")}
                />
                <span>
                  <span className="block font-medium">{VERDICT_LABELS[verdict]}</span>
                  <span className="block text-muted">{VERDICT_DESCRIPTIONS[verdict]}</span>
                </span>
              </label>
            ))}
          </div>
          {errors.verdict?.message ? (
            <p className="text-sm font-medium text-danger">{errors.verdict.message}</p>
          ) : null}
        </fieldset>
        <TextAreaField
          label="Reason"
          dir="auto"
          hint="Required. Say what you compared and why you decided this way."
          error={errors.reason?.message}
          {...register("reason")}
        />
        <div>
          <Button type="submit" loading={saveDecision.isPending}>
            {saveDecision.isPending ? "Saving…" : "Save decision"}
          </Button>
        </div>
      </form>
    </div>
  );
}
