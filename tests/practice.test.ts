import { describe, expect, it } from "vitest";
import { generatePractice, practiceAvailable } from "@/lib/engine/practice";
import { knowledgePoints } from "@/lib/config";

describe("五道小挑战", () => {
  it("每个可自测知识点都固定生成 5 道不重复的题", () => {
    const enabled = knowledgePoints.filter((point) => point.practiceEnabled);
    expect(enabled.length).toBeGreaterThanOrEqual(15);
    enabled.forEach((point) => {
      expect(practiceAvailable(point.id)).toBe(true);
      const set = generatePractice(point.id, 0)!;
      expect(set.questions).toHaveLength(5);
      expect(new Set(set.questions.map((question) => question.stem)).size).toBe(5);
      set.questions.forEach((question) => {
        expect(question.answer.trim().length).toBeGreaterThan(0);
        expect(question.answerDisplay.trim().length).toBeGreaterThan(0);
      });
    });
  });

  it("再练一组会更换题目", () => {
    const first = generatePractice("third_person", 0)!;
    const second = generatePractice("third_person", 1)!;
    const firstStems = new Set(first.questions.map((question) => question.stem));
    expect(second.questions.some((question) => !firstStems.has(question.stem))).toBe(true);
  });

  it("阅读策略不开放自测", () => {
    expect(practiceAvailable("reading_locate")).toBe(false);
    expect(generatePractice("reading_locate", 0)).toBeNull();
  });

  it("选择题答案与选项一致", () => {
    const set = generatePractice("article", 0)!;
    set.questions.forEach((question) => {
      expect(question.options).toBeDefined();
      const answer = question.answerDisplay.replace(/^[A-D]\.\s*/, "");
      expect(question.options).toContain(answer);
    });
  });
});
