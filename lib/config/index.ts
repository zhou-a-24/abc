import causeTagsJson from "@/config/cause-tags.json";
import interventionsJson from "@/config/interventions.json";
import reportCopyJson from "@/config/report-copy.json";
import knowledgePointsJson from "@/config/knowledge-points.json";
import questionTemplatesJson from "@/config/question-templates.json";
import fallbackProbesJson from "@/config/fallback-probes.json";
import type {
  CauseTagId,
  CauseTagMeta,
  KnowledgePoint,
} from "@/lib/domain/types";

export const causeTags = causeTagsJson as CauseTagMeta[];

export const causeTagMap = Object.fromEntries(
  causeTags.map((tag) => [tag.id, tag]),
) as Record<CauseTagId, CauseTagMeta>;

export const interventions = interventionsJson as Record<
  CauseTagId,
  { action: string; hint: string }
>;

export const reportCopy = reportCopyJson as Record<
  string,
  { titles?: string[]; emptyNote?: string }
> & {
  global: { keepAdvice: string; noData: string; allUnknown: string };
};

export const knowledgePoints = knowledgePointsJson as KnowledgePoint[];

export const knowledgeMap = Object.fromEntries(
  knowledgePoints.map((point) => [point.id, point]),
) as Record<string, KnowledgePoint>;

type TemplateItem = {
  stem: string;
  answer?: string;
  options?: string[];
  answerIndex?: number;
};

export const questionTemplates = questionTemplatesJson as Record<
  string,
  { type: "fill" | "choice" | "verb_form"; items: TemplateItem[] }
>;

export const fallbackProbes = fallbackProbesJson as Record<
  string,
  {
    prompt: string;
    options: { id: string; text: string; causeTag: CauseTagId }[];
  }
>;

export function getKnowledge(id: string): KnowledgePoint | undefined {
  return knowledgeMap[id];
}

export function causeColor(tag: CauseTagId) {
  const color = causeTagMap[tag]?.color ?? "neutral";
  const palette: Record<string, { bg: string; border: string; icon: string; text: string }> = {
    sun: { bg: "#FDF0D4", border: "#F3DFAE", icon: "#C9942B", text: "#6B4E14" },
    sky: { bg: "#E2F0F8", border: "#C3E1F0", icon: "#3D7E9E", text: "#1F4B60" },
    peach: { bg: "#FBE4DC", border: "#F3CBBD", icon: "#C06A50", text: "#6E3327" },
    forest: { bg: "#E0F0E8", border: "#BFE0D1", icon: "#34745C", text: "#20493B" },
    amber: { bg: "#FBEBD8", border: "#F0D5B6", icon: "#B57C3C", text: "#6B431F" },
    lilac: { bg: "#EFE8F8", border: "#DCCFF0", icon: "#7B61A8", text: "#43305F" },
    neutral: { bg: "#EDF0ED", border: "#DCE3DD", icon: "#64786D", text: "#3A4B42" },
  };
  return palette[color];
}
