import type { CauseTagId, PaperItem, Probe, ProbeOption } from "@/lib/domain/types";
import { fallbackProbes, getKnowledge } from "@/lib/config";

export const MAX_PROBES_PER_PAPER = 5;
export const UNSURE_OPTION_ID = "unsure";

export function selectProbeItems(items: PaperItem[], max = MAX_PROBES_PER_PAPER): PaperItem[] {
  const eligible = items.filter(
    (item) =>
      (item.confirmStatus === "confirmed" || item.confirmStatus === "corrected") &&
      item.causeEvidence.every((evidence) => evidence.status !== "confirmed"),
  );

  const knowledgeCount = new Map<string, number>();
  eligible.forEach((item) => {
    item.knowledgeIds.forEach((id) => {
      knowledgeCount.set(id, (knowledgeCount.get(id) ?? 0) + 1);
    });
  });

  const score = (item: PaperItem) => {
    let value = 0;
    if (item.transcriptionConfidence === "low") value += 4;
    if (item.pointsLost !== null) value += 2 + Math.min(item.pointsLost, 4) / 4;
    item.knowledgeIds.forEach((id) => {
      if ((knowledgeCount.get(id) ?? 0) > 1) value += 1;
    });
    if (!item.studentAnswer.trim()) value += 1;
    return value;
  };

  const ranked = [...eligible].sort((a, b) => score(b) - score(a));
  const picked: PaperItem[] = [];
  const usedKnowledge = new Set<string>();

  // 第一轮优先覆盖新的知识点，保证追问的多样性。
  for (const item of ranked) {
    if (picked.length >= max) break;
    const fresh =
      item.knowledgeIds.length === 0 ||
      item.knowledgeIds.some((id) => !usedKnowledge.has(id));
    if (!fresh) continue;
    picked.push(item);
    item.knowledgeIds.forEach((id) => usedKnowledge.add(id));
  }

  // 第二轮按得分补足数量，确保不超过上限时取满。
  for (const item of ranked) {
    if (picked.length >= max) break;
    if (picked.includes(item)) continue;
    picked.push(item);
  }

  return picked;
}

function pickFallbackKey(item: PaperItem): string {
  if (!item.studentAnswer.trim()) return "unfinished";
  if (item.knowledgeIds.includes("reading_locate")) return "reading_locate";
  const tag = item.causeEvidence.find((e) => e.source === "ai_hypothesis")?.tag;
  if (tag === "reading_locate") return "reading_locate";
  if (tag === "expression") return "expression";
  if (tag === "handwriting") return "handwriting";
  if (tag === "vocab") return "vocab";
  if (tag === "unfinished") return "unfinished";
  if (tag === "grammar") return "grammar";
  const knowledge = item.knowledgeIds[0] ? getKnowledge(item.knowledgeIds[0]) : undefined;
  if (knowledge?.category === "vocab") return "vocab";
  if (knowledge?.category === "strategy") return "reading_locate";
  return "grammar";
}

export function buildFallbackProbe(
  item: PaperItem,
  probeId: string,
): Probe {
  const key = pickFallbackKey(item);
  const template = fallbackProbes[key] ?? fallbackProbes.default;
  const knowledge = item.knowledgeIds[0] ? getKnowledge(item.knowledgeIds[0]) : undefined;

  const options: ProbeOption[] = template.options.slice(0, 4).map((option) => ({
    id: option.id,
    text: option.text,
    causeTag: option.causeTag as CauseTagId,
  }));
  options.push({ id: UNSURE_OPTION_ID, text: "记不清了", causeTag: "other" });

  const prompt = knowledge
    ? `这道题和「${knowledge.name}」有关。${template.prompt}`
    : template.prompt;

  return {
    id: probeId,
    familyId: item.familyId,
    paperId: item.paperId,
    itemId: item.id,
    prompt,
    options,
    selectedOptionIds: [],
    status: "pending",
    answeredAt: null,
    createdAt: new Date().toISOString(),
  };
}

export function toggleProbeOption(
  probe: Probe,
  optionId: string,
): string[] {
  const selected = probe.selectedOptionIds;
  if (optionId === UNSURE_OPTION_ID) {
    return selected.includes(UNSURE_OPTION_ID) ? [] : [UNSURE_OPTION_ID];
  }
  const withoutUnsure = selected.filter((id) => id !== UNSURE_OPTION_ID);
  return withoutUnsure.includes(optionId)
    ? withoutUnsure.filter((id) => id !== optionId)
    : [...withoutUnsure, optionId];
}

export function probeResultTags(probe: Probe): CauseTagId[] {
  return Array.from(
    new Set(
      probe.selectedOptionIds
        .map((id) => probe.options.find((option) => option.id === id)?.causeTag)
        .filter((tag): tag is CauseTagId => Boolean(tag)),
    ),
  );
}
