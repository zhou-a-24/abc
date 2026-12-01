import type {
  AppState,
  CauseTagId,
  Grade,
  Paper,
  PaperItem,
  Probe,
} from "@/lib/domain/types";
import type {
  ConfirmUpdate,
  CreatePaperInput,
  LittleDetectiveApi,
  ManualItemInput,
} from "@/lib/api/types";
import { buildReport } from "@/lib/engine/report";
import {
  buildFallbackProbe,
  MAX_PROBES_PER_PAPER,
  selectProbeItems,
} from "@/lib/engine/probes";
import { createSeedState, CONSENT_VERSION } from "@/lib/mock/seed";
import { uid } from "@/lib/utils/id";

const STORAGE_KEY = "little-detective:v1";

export const EMPTY_STATE: AppState = {
  family: null,
  papers: [],
  items: [],
  probes: [],
  reports: [],
  draft: null,
  aiMode: "mock",
};

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function read(): AppState | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AppState;
  } catch {
    return null;
  }
}

function write(state: AppState): AppState {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
  return state;
}

function requireState(): AppState {
  const state = read();
  if (!state) throw new Error("尚未完成家长授权，请先登录。");
  return state;
}

const TRANSCRIBE_ITEMS = [
  {
    questionNo: "3",
    questionText: "I have two ___ (box).",
    studentAnswer: "box",
    teacherMark: "×",
    pointsLost: 2,
    knowledgeIds: ["plural_noun", "spelling"],
    causeTag: "vocab" as CauseTagId,
    confidence: "high" as const,
  },
  {
    questionNo: "6",
    questionText: "She ___ (go) to school.",
    studentAnswer: "go",
    teacherMark: "×",
    pointsLost: 2,
    knowledgeIds: ["third_person"],
    causeTag: "grammar" as CauseTagId,
    confidence: "high" as const,
  },
];

class MockApi implements LittleDetectiveApi {
  readonly mode = "mock" as const;

  async load(): Promise<AppState | null> {
    return read();
  }

  async initFamily(grade: Grade, consentVersion = CONSENT_VERSION): Promise<AppState> {
    const existing = read();
    if (existing?.family) {
      const state = { ...existing, family: { ...existing.family, grade } };
      return write(state);
    }
    const seed = createSeedState();
    const now = new Date().toISOString();
    const state: AppState = {
      ...seed,
      family: {
        ...seed.family!,
        grade,
        consentAt: now,
        consentVersion,
      },
    };
    return write(state);
  }

  async updateGrade(grade: Grade): Promise<AppState> {
    const state = requireState();
    return write({ ...state, family: { ...state.family!, grade } });
  }

  async createPaper(input: CreatePaperInput) {
    const state = requireState();
    const duplicate = Boolean(
      input.imageHash &&
        state.papers.some((paper) => paper.imageHash === input.imageHash),
    );
    if (duplicate) {
      const existing = state.papers.find(
        (paper) => paper.imageHash === input.imageHash,
      )!;
      return { state, paperId: existing.id, duplicate: true };
    }

    const now = new Date();
    const paper: Paper = {
      id: uid("paper"),
      familyId: state.family!.id,
      title: input.title.trim() || "英语练习卷",
      grade: state.family!.grade,
      imageDataUrl: input.imageDataUrl,
      imageHash: input.imageHash,
      status: "transcribing",
      allCorrect: false,
      confirmedAt: null,
      createdAt: now.toISOString(),
      imageExpiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      imageDeletedAt: null,
    };
    const next = write({ ...state, papers: [paper, ...state.papers] });
    return { state: next, paperId: paper.id, duplicate: false };
  }

  async transcribePaper(paperId: string, forceSuccess = false): Promise<AppState> {
    const state = requireState();
    await delay(1800);

    const paper = state.papers.find((item) => item.id === paperId);
    if (!paper) throw new Error("找不到这份试卷");

    const shouldFail =
      !forceSuccess && /失败|fail/i.test(`${paper.title} ${paper.id}`);
    if (shouldFail) {
      const papers = state.papers.map((item) =>
        item.id === paperId ? { ...item, status: "transcribe_failed" as const } : item,
      );
      return write({ ...state, papers });
    }

    const now = new Date().toISOString();
    const newItems: PaperItem[] = TRANSCRIBE_ITEMS.map((template) => ({
      id: uid("item"),
      familyId: state.family!.id,
      paperId,
      questionNo: template.questionNo,
      questionType: "fill",
      questionText: template.questionText,
      studentAnswer: template.studentAnswer,
      teacherMark: template.teacherMark,
      pointsLost: template.pointsLost,
      knowledgeIds: template.knowledgeIds,
      causeEvidence: [
        {
          tag: template.causeTag,
          source: "ai_hypothesis",
          status: "pending",
          evidenceRef: "根据卷面标记推测",
        },
      ],
      transcriptionConfidence: template.confidence,
      confirmStatus: "pending",
      source: "ai",
      confirmedAt: null,
      updatedAt: now,
    }));

    const papers = state.papers.map((item) =>
      item.id === paperId ? { ...item, status: "pending_confirm" as const } : item,
    );

    return write({
      ...state,
      papers,
      items: [
        ...state.items.filter(
          (item) => item.paperId !== paperId || item.source === "parent_manual",
        ),
        ...newItems,
      ],
      draft: { paperId, step: "confirm", updatedAt: now },
    });
  }

  async confirmPaper(
    paperId: string,
    updates: ConfirmUpdate[],
    allCorrect: boolean,
  ): Promise<AppState> {
    const state = requireState();
    const now = new Date().toISOString();
    const updateMap = new Map(updates.map((update) => [update.itemId, update]));

    const items = state.items.map((item) => {
      if (item.paperId !== paperId) return item;
      const update = updateMap.get(item.id);
      if (!update) return item;
      return {
        ...item,
        confirmStatus: update.status,
        questionText: update.questionText ?? item.questionText,
        studentAnswer: update.studentAnswer ?? item.studentAnswer,
        pointsLost:
          update.pointsLost === undefined ? item.pointsLost : update.pointsLost,
        confirmedAt: update.status === "rejected" ? null : now,
        updatedAt: now,
      };
    });

    const papers = state.papers.map((paper) =>
      paper.id === paperId
        ? {
            ...paper,
            status: "confirmed" as const,
            allCorrect,
            confirmedAt: now,
          }
        : paper,
    );

    const confirmedItems = items.filter(
      (item) =>
        item.paperId === paperId &&
        (item.confirmStatus === "confirmed" || item.confirmStatus === "corrected"),
    );

    let probes = state.probes;
    let draft: AppState["draft"] = null;

    if (!allCorrect && confirmedItems.length > 0) {
      const selected = selectProbeItems(confirmedItems, MAX_PROBES_PER_PAPER);
      const existing = state.probes.filter((probe) => probe.paperId !== paperId);
      const fresh = selected.map((item) =>
        buildFallbackProbe(item, uid(`probe-${item.id}`)),
      );
      probes = [...existing, ...fresh];
      if (fresh.length > 0) {
        draft = { paperId, step: "detective", updatedAt: now };
      }
    } else {
      probes = state.probes.filter((probe) => probe.paperId !== paperId);
    }

    return write({
      ...state,
      papers,
      items,
      probes,
      draft,
    });
  }

  async addManualItem(paperId: string, input: ManualItemInput): Promise<AppState> {
    const state = requireState();
    const now = new Date().toISOString();
    const item: PaperItem = {
      id: uid("item"),
      familyId: state.family!.id,
      paperId,
      questionNo: input.questionNo,
      questionType: "manual",
      questionText: input.questionText?.trim() || "家长补录的错题",
      studentAnswer: "",
      teacherMark: "×",
      pointsLost: input.pointsLost,
      knowledgeIds: [],
      causeEvidence: [
        {
          tag: input.causeTag,
          source: "paper_observation",
          status: "confirmed",
          evidenceRef: "家长补录",
        },
      ],
      transcriptionConfidence: "high",
      confirmStatus: "confirmed",
      source: "parent_manual",
      confirmedAt: now,
      updatedAt: now,
    };
    return write({ ...state, items: [...state.items, item] });
  }

  async generateProbes(paperId: string): Promise<AppState> {
    const state = requireState();
    const paper = state.papers.find((item) => item.id === paperId);
    if (!paper) throw new Error("找不到这份试卷");
    const confirmedItems = state.items.filter(
      (item) =>
        item.paperId === paperId &&
        (item.confirmStatus === "confirmed" || item.confirmStatus === "corrected"),
    );
    const selected = selectProbeItems(confirmedItems, MAX_PROBES_PER_PAPER);
    const probes = [
      ...state.probes.filter((probe) => probe.paperId !== paperId),
      ...selected.map((item) => buildFallbackProbe(item, uid(`probe-${item.id}`))),
    ];
    return write({ ...state, probes });
  }

  async saveProbe(
    probeId: string,
    optionIds: string[],
    status: "answered" | "skipped",
  ): Promise<AppState> {
    const state = requireState();
    const now = new Date().toISOString();
    const probe = state.probes.find((item) => item.id === probeId);
    if (!probe) throw new Error("找不到这条追问");

    const probes: Probe[] = state.probes.map((item) =>
      item.id === probeId
        ? {
            ...item,
            selectedOptionIds: optionIds,
            status,
            answeredAt: now,
          }
        : item,
    );

    let items = state.items;
    if (status === "answered" && optionIds.length > 0) {
      const tags = Array.from(
        new Set(
          optionIds
            .map((id) => probe.options.find((option) => option.id === id)?.causeTag)
            .filter((tag): tag is CauseTagId => Boolean(tag)),
        ),
      );
      items = state.items.map((item) =>
        item.id === probe.itemId
          ? {
              ...item,
              updatedAt: now,
              causeEvidence: [
                ...item.causeEvidence.filter(
                  (evidence) => evidence.source !== "child_self_report",
                ),
                ...tags.map((tag) => ({
                  tag,
                  source: "child_self_report" as const,
                  status: "confirmed" as const,
                  evidenceRef: probeId,
                })),
              ],
            }
          : item,
      );
    }

    return write({ ...state, probes, items });
  }

  async generateReport() {
    const state = requireState();
    const report = buildReport({
      familyId: state.family!.id,
      papers: state.papers,
      items: state.items,
      probes: state.probes,
      now: new Date(),
    });
    const exists = state.reports.find((item) => item.id === report.id);
    const reports = exists
      ? state.reports
      : [report, ...state.reports].slice(0, 12);
    const next = write({ ...state, reports, draft: null });
    return { state: next, report: exists ?? report };
  }

  async clearDraft(): Promise<AppState> {
    const state = requireState();
    return write({ ...state, draft: null });
  }

  async deleteAllData(): Promise<AppState> {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    return { ...EMPTY_STATE };
  }

  async resetDemo(): Promise<AppState> {
    return write(createSeedState());
  }
}

export const mockApi = new MockApi();
