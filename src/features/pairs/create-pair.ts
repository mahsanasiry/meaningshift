import { analyzeVersions } from "@/features/differences/analyze";
import { saveDifferences } from "@/features/differences/persist";
import { createClient } from "@/lib/supabase/client";
import { createdPairIdSchema, type ClaimPairFormValues } from "@/lib/validation/pair";

export type CreatedPair = {
  pairId: string;
  // False when the pair was saved but its possible differences could not be.
  analysisSaved: boolean;
};

// Saves both versions in one database call, then records what the detection engine finds.
export async function createPairWithFlags(
  workspaceId: string,
  values: ClaimPairFormValues,
): Promise<CreatedPair> {
  const { data, error } = await createClient().rpc("create_claim_pair", {
    target_workspace: workspaceId,
    pair_title: values.title,
    a_body: values.a.body,
    a_language: values.a.language,
    a_source_name: values.a.sourceName,
    a_source_url: values.a.sourceUrl,
    a_published_on: values.a.publishedOn,
    b_body: values.b.body,
    b_language: values.b.language,
    b_source_name: values.b.sourceName,
    b_source_url: values.b.sourceUrl,
    b_published_on: values.b.publishedOn,
  });
  if (error) {
    throw error;
  }
  const pairId = createdPairIdSchema.parse(data);

  let analysisSaved = true;
  try {
    await saveDifferences(pairId, analyzeVersions(values.a, values.b), { replace: false });
  } catch {
    // The pair exists either way; its page offers to run detection again.
    analysisSaved = false;
  }
  return { pairId, analysisSaved };
}
