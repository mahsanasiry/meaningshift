"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { describeDatabaseError } from "@/lib/supabase/errors";
import { studyResponseFormSchema, type StudyResponseFormValues } from "@/lib/validation/study";

const ANSWERS = [
  {
    value: "changed",
    label: "The meaning changed",
    description: "The two versions do not say the same thing.",
  },
  {
    value: "unchanged",
    label: "The meaning did not change",
    description: "The two versions say the same thing.",
  },
  { value: "unsure", label: "I cannot tell", description: "I do not have enough to decide." },
] as const;

const MAX_DURATION_MS = 3_600_000;

type AnswerFormProps = {
  assignmentId: string;
};

// Mount it with the assignment id as its key, so that the timer starts again for every pair.
export function AnswerForm({ assignmentId }: Readonly<AnswerFormProps>) {
  const router = useRouter();
  const shownAt = useRef<number | null>(null);

  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(studyResponseFormSchema) });

  const submit = useMutation({
    mutationFn: async (values: StudyResponseFormValues) => {
      const elapsed = Math.round(performance.now() - (shownAt.current ?? performance.now()));
      const duration = Math.min(Math.max(elapsed, 0), MAX_DURATION_MS);

      const { error } = await createClient()
        .from("study_responses")
        .insert({
          assignment_id: assignmentId,
          answer: values.answer,
          shown_at: new Date(Date.now() - duration).toISOString(),
          duration_ms: duration,
        });
      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      router.refresh();
    },
  });

  return (
    <form
      onSubmit={handleSubmit((values) => submit.mutate(values))}
      noValidate
      className="flex flex-col gap-5"
    >
      {submit.isError ? <Alert tone="error">{describeDatabaseError(submit.error)}</Alert> : null}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-lg font-semibold tracking-tight">
          Did the meaning change between version A and version B?
        </legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {ANSWERS.map((answer) => (
            <label
              key={answer.value}
              className="flex cursor-pointer gap-2.5 rounded-lg border border-border bg-surface p-3 text-sm transition-colors hover:border-muted has-checked:border-accent has-checked:bg-accent-soft"
            >
              <input
                type="radio"
                value={answer.value}
                className="mt-1 accent-accent"
                {...register("answer")}
              />
              <span>
                <span className="block font-medium">{answer.label}</span>
                <span className="block text-muted">{answer.description}</span>
              </span>
            </label>
          ))}
        </div>
        {errors.answer?.message ? (
          <p className="text-sm font-medium text-danger">{errors.answer.message}</p>
        ) : null}
      </fieldset>
      <div>
        <Button type="submit" loading={submit.isPending}>
          {submit.isPending ? "Saving…" : "Submit answer"}
        </Button>
      </div>
    </form>
  );
}
