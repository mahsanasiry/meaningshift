import { z } from "zod";

// What the researcher knows about a pair: "" means it is not part of the study.
export const groundTruthChoiceSchema = z.enum(["", "changed", "unchanged"]);

export const MIN_STUDY_PAIRS = 2;

export const newStudyFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Name the study" })
    .max(200, { error: "Use 200 characters or fewer" }),
  // Keyed by pair id. The count is checked on this field itself, so the message appears even
  // while the name is still empty.
  truths: z
    .record(z.string(), groundTruthChoiceSchema)
    .refine(
      (truths) => Object.values(truths).filter((choice) => choice !== "").length >= MIN_STUDY_PAIRS,
      {
        error: `Choose at least ${MIN_STUDY_PAIRS} pairs and say whether the meaning changed in each`,
      },
    ),
});

export const studyAnswerSchema = z.enum(["changed", "unchanged", "unsure"], {
  error: "Choose an answer",
});

export const studyResponseFormSchema = z.object({ answer: studyAnswerSchema });

export type NewStudyFormValues = z.infer<typeof newStudyFormSchema>;
export type StudyResponseFormValues = z.infer<typeof studyResponseFormSchema>;
export type StudyAnswer = z.infer<typeof studyAnswerSchema>;

export const createdStudyIdSchema = z.uuid();
