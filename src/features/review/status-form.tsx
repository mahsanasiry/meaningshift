"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextAreaField } from "@/components/ui/textarea-field";
import { createClient } from "@/lib/supabase/client";
import { describeDatabaseError } from "@/lib/supabase/errors";
import { statusFormSchema, type StatusFormValues } from "@/lib/validation/review";
import { STATUS_CHOICES } from "./labels";

type StatusFormProps = {
  pairId: string;
  currentStatus: string;
};

export function StatusForm({ pairId, currentStatus }: Readonly<StatusFormProps>) {
  const router = useRouter();
  const initialStatus =
    STATUS_CHOICES.find((choice) => choice.value === currentStatus)?.value ?? "in_review";

  const {
    register,
    handleSubmit,
    reset: resetForm,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(statusFormSchema),
    defaultValues: { status: initialStatus, reason: "" },
  });

  const updateStatus = useMutation({
    mutationFn: async (values: StatusFormValues) => {
      const { error } = await createClient()
        .from("pair_status_changes")
        .insert({ pair_id: pairId, status: values.status, reason: values.reason });
      if (error) {
        throw error;
      }
      return values.status;
    },
    onSuccess: (status) => {
      resetForm({ status, reason: "" });
      router.refresh();
    },
  });

  return (
    <form
      onSubmit={handleSubmit((values) => updateStatus.mutate(values))}
      noValidate
      className="flex flex-col gap-4"
    >
      {updateStatus.isError ? (
        <Alert tone="error">{describeDatabaseError(updateStatus.error)}</Alert>
      ) : null}
      <SelectField
        label="New status"
        options={STATUS_CHOICES}
        error={errors.status?.message}
        {...register("status")}
      />
      <TextAreaField
        label="Reason for the status"
        dir="auto"
        hint="Required. It is kept in the review history."
        error={errors.reason?.message}
        {...register("reason")}
      />
      <div>
        <Button type="submit" loading={updateStatus.isPending}>
          {updateStatus.isPending ? "Saving…" : "Update status"}
        </Button>
      </div>
    </form>
  );
}
