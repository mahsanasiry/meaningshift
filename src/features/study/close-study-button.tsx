"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { describeDatabaseError } from "@/lib/supabase/errors";

export function CloseStudyButton({ studyId }: Readonly<{ studyId: string }>) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);

  const close = useMutation({
    mutationFn: async () => {
      const { error } = await createClient().rpc("close_study", { target_session: studyId });
      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      setConfirming(false);
      router.refresh();
    },
  });

  if (!confirming) {
    return (
      <Button variant="secondary" onClick={() => setConfirming(true)}>
        Close the study
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {close.isError ? <Alert tone="error">{describeDatabaseError(close.error)}</Alert> : null}
      <p className="max-w-prose text-sm">
        Closing stops all answers for good and shows participants the flags again. Do this when
        everyone has finished.
      </p>
      <div className="flex gap-3">
        <Button loading={close.isPending} onClick={() => close.mutate()}>
          Yes, close it
        </Button>
        <Button variant="ghost" onClick={() => setConfirming(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
