import { z } from "zod";

export const transcribedItemSchema = z.object({
  questionNo: z.string().min(1),
  questionType: z.string().default("fill"),
  questionText: z.string().min(1),
  studentAnswer: z.string().nullable(),
  teacherMark: z.string().default("×"),
  pointsLost: z.number().min(0).nullable().default(null),
  knowledgeIds: z.array(z.string()).default([]),
  confidence: z.enum(["high", "low"]).default("high"),
});

export const transcriptionSchema = z.object({
  items: z.array(transcribedItemSchema).max(30),
});

export type TranscriptionResult = z.infer<typeof transcriptionSchema>;

export const probeResultSchema = z.object({
  prompt: z.string().min(1),
  options: z
    .array(
      z.object({
        text: z.string().min(1),
        causeTag: z.enum([
          "vocab",
          "grammar",
          "misread",
          "reading_locate",
          "expression",
          "handwriting",
          "unfinished",
          "other",
        ]),
      }),
    )
    .min(3)
    .max(5),
});

export type AiProbeResult = z.infer<typeof probeResultSchema>;
