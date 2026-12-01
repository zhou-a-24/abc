export type Grade = 3 | 4 | 5 | 6;

export type CauseTagId =
  | "vocab"
  | "grammar"
  | "misread"
  | "reading_locate"
  | "expression"
  | "handwriting"
  | "unfinished"
  | "other";

export type ConfirmStatus = "pending" | "confirmed" | "corrected" | "rejected";
export type EvidenceSource = "child_self_report" | "paper_observation" | "ai_hypothesis";
export type PaperStatus =
  | "uploading"
  | "transcribing"
  | "transcribe_failed"
  | "pending_confirm"
  | "confirmed";
export type ProbeStatus = "pending" | "answered" | "skipped";

export interface Family {
  id: string;
  grade: Grade;
  consentAt: string;
  consentVersion: string;
  createdAt: string;
}

export interface Paper {
  id: string;
  familyId: string;
  title: string;
  grade: Grade;
  imageDataUrl: string | null;
  imageHash: string | null;
  status: PaperStatus;
  allCorrect: boolean;
  confirmedAt: string | null;
  createdAt: string;
  imageExpiresAt: string | null;
  imageDeletedAt: string | null;
}

export interface CauseEvidence {
  tag: CauseTagId;
  source: EvidenceSource;
  evidenceRef?: string;
  status: "confirmed" | "pending" | "unknown";
}

export interface PaperItem {
  id: string;
  familyId: string;
  paperId: string;
  questionNo: string;
  questionType: string;
  questionText: string;
  studentAnswer: string;
  teacherMark: string;
  pointsLost: number | null;
  knowledgeIds: string[];
  causeEvidence: CauseEvidence[];
  transcriptionConfidence: "high" | "low";
  confirmStatus: ConfirmStatus;
  source: "ai" | "parent_manual";
  confirmedAt: string | null;
  updatedAt: string;
}

export interface ProbeOption {
  id: string;
  text: string;
  causeTag: CauseTagId;
}

export interface Probe {
  id: string;
  familyId: string;
  paperId: string;
  itemId: string;
  prompt: string;
  options: ProbeOption[];
  selectedOptionIds: string[];
  status: ProbeStatus;
  answeredAt: string | null;
  createdAt: string;
}

export interface ReportSourceRef {
  paperTitle: string;
  questionNo: string;
  confirmedAt: string;
}

export interface ReportGroup {
  tag: CauseTagId;
  title: string;
  itemCount: number;
  knownPointsLost: number;
  unknownPointsCount: number;
  knowledgeIds: string[];
  sources: ReportSourceRef[];
  childQuotes: string[];
  intervention: string;
  evidenceStatus: "child" | "paper" | "pending";
}

export interface Report {
  id: string;
  familyId: string;
  windowStart: string;
  windowEnd: string;
  paperCount: number;
  wrongItemCount: number;
  unknownCauseCount: number;
  groups: ReportGroup[];
  recommendations: string[];
  sourceItemIds: string[];
  dataVersion: string;
  generatedAt: string;
}

export interface DraftState {
  paperId: string;
  step: "upload" | "confirm" | "detective";
  updatedAt: string;
}

export interface AppState {
  family: Family | null;
  papers: Paper[];
  items: PaperItem[];
  probes: Probe[];
  reports: Report[];
  draft: DraftState | null;
  /** 当前部署的试卷转录来源：配置了 AI Key 为 ai，否则为本地示例数据。 */
  aiMode?: "ai" | "mock";
}

export interface KnowledgePoint {
  id: string;
  name: string;
  category: "vocab" | "grammar" | "strategy";
  grades: Grade[];
  summary: string;
  rules: string[];
  examples: { en: string; zh: string }[];
  commonMistakes: string[];
  practiceEnabled: boolean;
  symbol: string;
}

export interface CauseTagMeta {
  id: CauseTagId;
  name: string;
  shortName: string;
  color: "sun" | "sky" | "peach" | "forest" | "amber" | "lilac" | "neutral";
  icon: string;
  description: string;
}

export interface PracticeQuestion {
  id: string;
  index: number;
  knowledgeId: string;
  stem: string;
  options?: string[];
  answer: string;
  answerDisplay: string;
}

export interface PracticeSet {
  knowledgeId: string;
  attempt: number;
  questions: PracticeQuestion[];
}
