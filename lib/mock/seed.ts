import type { AppState, Paper, PaperItem, Probe, Report } from "@/lib/domain/types";
import { buildReport } from "@/lib/engine/report";

export const CONSENT_VERSION = "v0.4-2026-11";

function daysAgo(days: number, hour = 19): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 20, 0, 0);
  return d.toISOString();
}

function iso(date: Date): string {
  return date.toISOString();
}

export function createSeedState(): AppState {
  const now = new Date();
  const familyId = "family-demo";

  const paperA: Paper = {
    id: "paper-demo-a",
    familyId,
    title: "英语练习卷",
    grade: 4,
    imageDataUrl: null,
    imageHash: null,
    status: "confirmed",
    allCorrect: false,
    confirmedAt: daysAgo(5),
    createdAt: daysAgo(5, 18),
    imageExpiresAt: daysAgo(-2),
    imageDeletedAt: null,
  };

  const paperB: Paper = {
    id: "paper-demo-b",
    familyId,
    title: "英语第五单元测试",
    grade: 4,
    imageDataUrl: null,
    imageHash: null,
    status: "confirmed",
    allCorrect: false,
    confirmedAt: daysAgo(2),
    createdAt: daysAgo(2, 18),
    imageExpiresAt: daysAgo(-5),
    imageDeletedAt: null,
  };

  const base = {
    familyId,
    questionType: "fill",
    transcriptionConfidence: "high" as const,
    source: "ai" as const,
    confirmStatus: "confirmed" as const,
    confirmedAt: daysAgo(5),
    updatedAt: daysAgo(5),
  };

  const items: PaperItem[] = [
    {
      ...base,
      id: "item-a3",
      paperId: paperA.id,
      questionNo: "3",
      questionText: "I have two ___ (box).",
      studentAnswer: "box",
      teacherMark: "×",
      pointsLost: 2,
      knowledgeIds: ["plural_noun", "spelling"],
      causeEvidence: [
        { tag: "vocab", source: "paper_observation", status: "confirmed", evidenceRef: "拼写/词形错误" },
        { tag: "vocab", source: "child_self_report", status: "confirmed", evidenceRef: "probe-a3" },
      ],
    },
    {
      ...base,
      id: "item-a5",
      paperId: paperA.id,
      questionNo: "5",
      questionText: "This is my ___ (book). I like it.",
      studentAnswer: "books",
      teacherMark: "×",
      pointsLost: 2,
      knowledgeIds: ["word_meaning", "plural_noun"],
      causeEvidence: [
        { tag: "vocab", source: "paper_observation", status: "confirmed", evidenceRef: "词形理解错误" },
      ],
    },
    {
      ...base,
      id: "item-a6",
      paperId: paperA.id,
      questionNo: "6",
      questionText: "She ___ (go) to school every day.",
      studentAnswer: "go",
      teacherMark: "×",
      pointsLost: 1,
      knowledgeIds: ["third_person"],
      causeEvidence: [
        { tag: "grammar", source: "paper_observation", status: "confirmed", evidenceRef: "第三人称单数漏加 s" },
      ],
    },
    {
      ...base,
      id: "item-a8",
      paperId: paperA.id,
      questionNo: "8",
      questionText: "My brother ___ (watch) TV in the evening.",
      studentAnswer: "watch",
      teacherMark: "×",
      pointsLost: 1,
      knowledgeIds: ["third_person", "present_simple"],
      causeEvidence: [
        { tag: "grammar", source: "paper_observation", status: "confirmed", evidenceRef: "第三人称单数漏加 es" },
      ],
    },
    {
      ...base,
      id: "item-b1",
      paperId: paperB.id,
      questionNo: "1",
      questionText: "阅读短文，判断 Tom 周六在哪里踢球。",
      studentAnswer: "in the park",
      teacherMark: "×",
      pointsLost: null,
      knowledgeIds: ["reading_locate"],
      causeEvidence: [
        { tag: "reading_locate", source: "paper_observation", status: "confirmed", evidenceRef: "未定位到原文时间句" },
      ],
      confirmedAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      ...base,
      id: "item-b2",
      paperId: paperB.id,
      questionNo: "2",
      questionText: "Lily ___ (have) a new bike. She ___ (like) it.",
      studentAnswer: "have, like",
      teacherMark: "×",
      pointsLost: 2,
      knowledgeIds: ["third_person", "spelling"],
      causeEvidence: [
        { tag: "vocab", source: "paper_observation", status: "confirmed", evidenceRef: "词形变化错误" },
        { tag: "grammar", source: "paper_observation", status: "confirmed", evidenceRef: "第三人称单数" },
        { tag: "grammar", source: "child_self_report", status: "confirmed", evidenceRef: "probe-b2" },
      ],
      confirmedAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      ...base,
      id: "item-b3",
      paperId: paperB.id,
      questionNo: "3",
      questionText: "阅读短文，回答 What does Lily do after school?",
      studentAnswer: "she play football",
      teacherMark: "×",
      pointsLost: null,
      knowledgeIds: ["reading_locate", "present_simple"],
      causeEvidence: [
        { tag: "reading_locate", source: "paper_observation", status: "confirmed", evidenceRef: "答案不在原文对应段" },
      ],
      confirmedAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
  ];

  const probes: Probe[] = [
    {
      id: "probe-a3",
      familyId,
      paperId: paperA.id,
      itemId: "item-a3",
      prompt: "这道题和「名词单复数」有关。当时遇到什么困难了？",
      options: [
        { id: "v1", text: "拼写记不清了", causeTag: "vocab" },
        { id: "v2", text: "认识，但想不起中文意思", causeTag: "vocab" },
        { id: "v3", text: "词形变化没想起来", causeTag: "grammar" },
        { id: "unsure", text: "记不清了", causeTag: "other" },
      ],
      selectedOptionIds: ["v1"],
      status: "answered",
      answeredAt: daysAgo(5),
      createdAt: daysAgo(5),
    },
    {
      id: "probe-b2",
      familyId,
      paperId: paperB.id,
      itemId: "item-b2",
      prompt: "这道题和「第三人称单数」有关。当时遇到什么困难了？",
      options: [
        { id: "g1", text: "不知道什么时候要加 s", causeTag: "grammar" },
        { id: "g2", text: "没看清主语是谁", causeTag: "misread" },
        { id: "g3", text: "知道规则，但当时想错了", causeTag: "grammar" },
        { id: "unsure", text: "记不清了", causeTag: "other" },
      ],
      selectedOptionIds: ["g1"],
      status: "answered",
      answeredAt: daysAgo(2),
      createdAt: daysAgo(2),
    },
  ];

  const report: Report = buildReport({
    familyId,
    papers: [paperA, paperB],
    items,
    probes,
    now,
  });

  return {
    family: {
      id: familyId,
      grade: 4,
      consentAt: iso(new Date(now.getTime() - 1000 * 60 * 60 * 24 * 10)),
      consentVersion: CONSENT_VERSION,
      createdAt: iso(new Date(now.getTime() - 1000 * 60 * 60 * 24 * 10)),
    },
    papers: [paperA, paperB],
    items,
    probes,
    reports: [report],
    draft: null,
    aiMode: "mock",
  };
}
