import { createClient } from "@/lib/supabase/client";
import { toInsertRows } from "./analyze";
import type { DetectedDifference } from "@/features/detection/types";

type SaveOptions = {
  // Replacing removes earlier flags first; the database only allows it before any review.
  readonly replace: boolean;
};

export async function saveDifferences(
  pairId: string,
  detected: readonly DetectedDifference[],
  options: SaveOptions,
): Promise<void> {
  const supabase = createClient();

  if (options.replace) {
    const { error } = await supabase.from("differences").delete().eq("pair_id", pairId);
    if (error) {
      throw error;
    }
  }

  if (detected.length === 0) {
    return;
  }
  const { error } = await supabase.from("differences").insert(toInsertRows(pairId, detected));
  if (error) {
    throw error;
  }
}
