import type { AppState, Grade, PaperItem, Report } from "@/lib/domain/types";

export interface CreatePaperInput {
  title: string;
  imageDataUrl: string;
  imageHash: string;
}

export interface ConfirmUpdate {
  itemId: string;
  status: "confirmed" | "corrected" | "rejected";
  questionText?: string;
  studentAnswer?: string;
  pointsLost?: number | null;
}

export interface ManualItemInput {
  questionNo: string;
  causeTag: PaperItem["causeEvidence"][number]["tag"];
  pointsLost: number | null;
  questionText?: string;
}

export interface LittleDetectiveApi {
  readonly mode: "mock" | "supabase";
  load(): Promise<AppState | null>;
  initFamily(grade: Grade, consentVersion: string): Promise<AppState>;
  updateGrade(grade: Grade): Promise<AppState>;
  createPaper(input: CreatePaperInput): Promise<{
    state: AppState;
    paperId: string;
    duplicate: boolean;
  }>;
  transcribePaper(paperId: string, forceSuccess?: boolean): Promise<AppState>;
  confirmPaper(
    paperId: string,
    updates: ConfirmUpdate[],
    allCorrect: boolean,
  ): Promise<AppState>;
  addManualItem(paperId: string, input: ManualItemInput): Promise<AppState>;
  generateProbes(paperId: string): Promise<AppState>;
  saveProbe(
    probeId: string,
    optionIds: string[],
    status: "answered" | "skipped",
  ): Promise<AppState>;
  generateReport(): Promise<{ state: AppState; report: Report }>;
  clearDraft(): Promise<AppState>;
  deleteAllData(): Promise<AppState>;
  resetDemo(): Promise<AppState>;
}
