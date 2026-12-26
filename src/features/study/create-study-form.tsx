"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import type { PairSummary } from "@/features/pairs/schemas";
import { createClient } from "@/lib/supabase/client";
import { describeDatabaseError } from "@/lib/supabase/errors";
import { getLanguageLabel } from "@/lib/i18n/languages";
import {
  MIN_STUDY_PAIRS,
  createdStudyIdSchema,
  newStudyFormSchema,
  type NewStudyFormValues,
} from "@/lib/validation/study";

type CreateStudyFormProps = {
  workspaceId: string;
  pairs: readonly PairSummary[];
};

const CHOICES = [
  { value: "", label: "Not in the study" },
  { value: "changed", label: "Meaning changed" },
  { value: "unchanged", label: "Meaning unchanged" },
] as const;

// The error of a field that holds many inputs can sit in one of two places, and TypeScript
// cannot tell them apart from the error of a pair, so both are looked at.
function messageOf(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }
  if ("message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "root" in error ? messageOf(error.root) : undefined;
}

export function CreateStudyForm({ workspaceId, pairs }: Readonly<CreateStudyFormProps>) {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(newStudyFormSchema),
    defaultValues: {
      name: "",
      truths: Object.fromEntries(pairs.map((pair): [string, ""] => [pair.id, ""])),
    },
  });

  const truths = useWatch({ control, name: "truths" });
  const included = Object.values(truths ?? {}).filter((choice) => choice !== "").length;

  const createStudy = useMutation({
    mutationFn: async (values: NewStudyFormValues) => {
      const chosen = Object.entries(values.truths)
        .filter(([, choice]) => choice !== "")
        .map(([pairId, choice]) => ({ pair_id: pairId, meaning_changed: choice === "changed" }));

      const { data, error } = await createClient().rpc("create_study", {
        target_workspace: workspaceId,
        study_name: values.name,
        truths: chosen,
      });
      if (error) {
        throw error;
      }
      return createdStudyIdSchema.parse(data);
    },
    onSuccess: (studyId) => {
      router.push(`/workspaces/${workspaceId}/studies/${studyId}`);
      router.refresh();
    },
  });

  return (
    <form
      onSubmit={handleSubmit((values) => createStudy.mutate(values))}
      noValidate
      className="flex flex-col gap-8"
    >
      {createStudy.isError ? (
        <Alert tone="error">{describeDatabaseError(createStudy.error)}</Alert>
      ) : null}

      <div className="max-w-xl">
        <TextField
          label="Study name"
          dir="auto"
          error={errors.name?.message}
          {...register("name")}
        />
      </div>

      <fieldset className="flex flex-col gap-4">
        <legend className="text-lg font-semibold tracking-tight">Pairs and the right answer</legend>
        <p className="max-w-prose text-sm text-muted">
          For each pair in the study, say whether the meaning really changed between the two
          versions. Only you can see this. Participants are asked the same question and their
          answers are compared with yours.
        </p>
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {pairs.map((pair) => {
            const reviewed = pair.reviewerIds.length > 0 || pair.status !== "unreviewed";
            return (
              <li
                key={pair.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span dir="auto" className="font-medium">
                    {pair.title || "Untitled pair"}
                  </span>
                  <span className="text-sm text-muted">
                    {getLanguageLabel(pair.languageA)} and {getLanguageLabel(pair.languageB)}
                  </span>
                  {reviewed ? (
                    <span>
                      <Badge tone="warning">Already reviewed: participants can see this</Badge>
                    </span>
                  ) : null}
                </div>
                <div className="w-full sm:w-56">
                  <select
                    aria-label={`Meaning in ${pair.title || "Untitled pair"}`}
                    className="h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-base"
                    {...register(`truths.${pair.id}`)}
                  >
                    {CHOICES.map((choice) => (
                      <option key={choice.value} value={choice.value}>
                        {choice.label}
                      </option>
                    ))}
                  </select>
                </div>
              </li>
            );
          })}
        </ul>
        {messageOf(errors.truths) ? (
          <p className="text-sm font-medium text-danger">{messageOf(errors.truths)}</p>
        ) : null}
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={createStudy.isPending}>
          {createStudy.isPending ? "Creating…" : "Create study"}
        </Button>
        <p role="status" className="text-sm text-muted">
          {included} of {pairs.length} pairs in the study. At least {MIN_STUDY_PAIRS} are needed.
        </p>
      </div>
    </form>
  );
}
