"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextAreaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import { createPairWithFlags } from "./create-pair";
import { LANGUAGE_OPTIONS } from "@/lib/i18n/languages";
import { describeDatabaseError } from "@/lib/supabase/errors";
import { claimPairFormSchema, type ClaimPairFormValues } from "@/lib/validation/pair";

type Side = "a" | "b";

const EMPTY_VERSION = { body: "", sourceName: "", sourceUrl: "", publishedOn: "" };

export function CreatePairForm({ workspaceId }: Readonly<{ workspaceId: string }>) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(claimPairFormSchema),
    defaultValues: {
      title: "",
      a: { ...EMPTY_VERSION, language: "en" as const },
      b: { ...EMPTY_VERSION, language: "fa" as const },
    },
  });

  const createPair = useMutation({
    mutationFn: (values: ClaimPairFormValues) => createPairWithFlags(workspaceId, values),
    onSuccess: ({ pairId, analysisSaved }) => {
      const suffix = analysisSaved ? "" : "?analysis=failed";
      router.push(`/workspaces/${workspaceId}/pairs/${pairId}${suffix}`);
      router.refresh();
    },
  });

  function renderVersion(side: Side, legend: string) {
    const fieldErrors = errors[side];
    return (
      <fieldset className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-6">
        <legend className="sr-only">{legend}</legend>
        <div aria-hidden="true" className="flex items-center gap-3">
          <span className="grid size-8 place-items-center rounded-full bg-foreground text-sm font-semibold text-background">
            {side.toUpperCase()}
          </span>
          <span className="text-lg font-semibold tracking-tight">{legend}</span>
        </div>
        <TextAreaField
          label={`${legend} text`}
          dir="auto"
          error={fieldErrors?.body?.message}
          {...register(`${side}.body`)}
        />
        <SelectField
          label={`${legend} language`}
          options={LANGUAGE_OPTIONS}
          error={fieldErrors?.language?.message}
          {...register(`${side}.language`)}
        />
        <TextField
          label={`${legend} source name`}
          dir="auto"
          error={fieldErrors?.sourceName?.message}
          {...register(`${side}.sourceName`)}
        />
        <TextField
          label={`${legend} source address`}
          type="url"
          dir="ltr"
          hint="A full web address, for example https://example.org/article"
          error={fieldErrors?.sourceUrl?.message}
          {...register(`${side}.sourceUrl`)}
        />
        <TextField
          label={`${legend} date`}
          type="date"
          dir="ltr"
          hint="The day this version was published."
          error={fieldErrors?.publishedOn?.message}
          {...register(`${side}.publishedOn`)}
        />
      </fieldset>
    );
  }

  return (
    <form
      onSubmit={handleSubmit((values) => createPair.mutate(values))}
      noValidate
      className="flex flex-col gap-6"
    >
      {createPair.isError ? (
        <Alert tone="error">{describeDatabaseError(createPair.error)}</Alert>
      ) : null}
      <TextField
        label="Title"
        dir="auto"
        hint="Optional. A short label to find this pair later."
        error={errors.title?.message}
        {...register("title")}
      />
      <div className="grid gap-6 md:grid-cols-2">
        {renderVersion("a", "Version A")}
        {renderVersion("b", "Version B")}
      </div>
      <div>
        <Button type="submit" loading={createPair.isPending}>
          {createPair.isPending ? "Saving…" : "Save claim pair"}
        </Button>
      </div>
    </form>
  );
}
