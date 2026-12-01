import { questionTemplates } from "@/lib/config";
import type { PracticeQuestion, PracticeSet } from "@/lib/domain/types";

export const PRACTICE_SIZE = 5;

export function practiceAvailable(knowledgeId: string): boolean {
  return Boolean(questionTemplates[knowledgeId]?.items?.length);
}

export function generatePractice(
  knowledgeId: string,
  attempt = 0,
): PracticeSet | null {
  const template = questionTemplates[knowledgeId];
  if (!template || template.items.length === 0) return null;

  const total = template.items.length;
  const count = Math.min(PRACTICE_SIZE, total);
  const offset = ((attempt * PRACTICE_SIZE) % total + total) % total;

  const questions: PracticeQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const item = template.items[(offset + i) % total];
    const answer =
      template.type === "choice"
        ? item.options?.[item.answerIndex ?? 0] ?? ""
        : item.answer ?? "";
    questions.push({
      id: `${knowledgeId}-${attempt}-${i + 1}`,
      index: i + 1,
      knowledgeId,
      stem: item.stem,
      options: template.type === "choice" ? item.options : undefined,
      answer,
      answerDisplay:
        template.type === "choice"
          ? `${String.fromCharCode(65 + (item.answerIndex ?? 0))}. ${answer}`
          : answer,
    });
  }

  return { knowledgeId, attempt, questions };
}
