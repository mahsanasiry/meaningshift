import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { differenceRowSchema, toStoredDifference, type StoredDifference } from "./schemas";

export async function listDifferences(pairId: string): Promise<StoredDifference[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("differences")
    .select("id, category, summary, a_start, a_end, a_excerpt, b_start, b_end, b_excerpt")
    .eq("pair_id", pairId);

  if (error) {
    throw new Error(`Could not load the flagged differences: ${error.message}`);
  }
  return z.array(differenceRowSchema).parse(data).map(toStoredDifference);
}
