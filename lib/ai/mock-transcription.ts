import type { TranscriptionResult } from "@/lib/ai/schema";

/**
 * 未配置 AI Key 时使用的示例转录结果。
 * 仅用于演示链路，题目固定，不代表真实识别。
 */
export function mockTranscription(grade: number): TranscriptionResult {
  if (grade >= 5) {
    return {
      items: [
        {
          questionNo: "2",
          questionType: "fill",
          questionText: "There ___ some apples on the table.",
          studentAnswer: "have",
          teacherMark: "×",
          pointsLost: 2,
          knowledgeIds: ["there_be", "plural_noun"],
          confidence: "high",
        },
        {
          questionNo: "5",
          questionType: "fill",
          questionText: "He ___ (watch) TV every evening.",
          studentAnswer: "watch",
          teacherMark: "×",
          pointsLost: 2,
          knowledgeIds: ["third_person", "present_simple"],
          confidence: "high",
        },
        {
          questionNo: "8",
          questionType: "choice",
          questionText: "Look! The children ___ in the park.",
          studentAnswer: "B",
          teacherMark: "×",
          pointsLost: null,
          knowledgeIds: ["present_continuous"],
          confidence: "low",
        },
      ],
    };
  }

  return {
    items: [
      {
        questionNo: "3",
        questionType: "fill",
        questionText: "I have two ___ (box).",
        studentAnswer: "box",
        teacherMark: "×",
        pointsLost: 2,
        knowledgeIds: ["plural_noun", "spelling"],
        confidence: "high",
      },
      {
        questionNo: "6",
        questionType: "fill",
        questionText: "She ___ (go) to school by bus.",
        studentAnswer: "go",
        teacherMark: "×",
        pointsLost: 2,
        knowledgeIds: ["third_person", "present_simple"],
        confidence: "high",
      },
    ],
  };
}