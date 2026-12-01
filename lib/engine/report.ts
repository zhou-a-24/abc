import type {
  CauseTagId,
  Paper,
  PaperItem,
  Probe,
  Report,
  ReportGroup,
  ReportSourceRef,
} from "@/lib/domain/types";
import { causeTagMap, interventions, reportCopy } from "@/lib/config";

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getWindow(now: Date) {
  const end = startOfDay(now);
  const start = new Date(end);
  start.setDate(start.getDate() - 6);
  return { start, end };
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatWindow(startKey: string, endKey: string): string {
  const fmt = (key: string) => {
    const [, m, d] = key.split("-");
    return `${Number(m)}.${Number(d)}`;
  };
  return `${fmt(startKey)}—${fmt(endKey)}`;
}

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickTitle(tag: CauseTagId, seed: string): string {
  const pool = reportCopy[tag]?.titles ?? [causeTagMap[tag]?.name ?? "其他"];
  return pool[hash(tag + seed) % pool.length];
}

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export function weekdayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
}

export function buildReport(params: {
  familyId: string;
  papers: Paper[];
  items: PaperItem[];
  probes: Probe[];
  now: Date;
}): Report {
  const { familyId, papers, items, probes, now } = params;
  const { start, end } = getWindow(now);
  const startKey = toDateKey(start);
  const endKey = toDateKey(end);

  const confirmedPapers = papers.filter((paper) => {
    if (paper.status !== "confirmed" || !paper.confirmedAt) return false;
    const key = toDateKey(new Date(paper.confirmedAt));
    return key >= startKey && key <= endKey;
  });
  const paperIds = new Set(confirmedPapers.map((paper) => paper.id));
  const paperMap = new Map(confirmedPapers.map((paper) => [paper.id, paper]));

  const confirmedItems = items.filter(
    (item) =>
      paperIds.has(item.paperId) &&
      (item.confirmStatus === "confirmed" || item.confirmStatus === "corrected"),
  );

  const probeByItem = new Map<string, Probe>();
  probes.forEach((probe) => {
    if (probe.status === "answered") probeByItem.set(probe.itemId, probe);
  });

  const groupsByTag = new Map<CauseTagId, PaperItem[]>();
  let unknownCauseCount = 0;

  confirmedItems.forEach((item) => {
    const tags = Array.from(
      new Set(
        item.causeEvidence
          .filter(
            (evidence) =>
              evidence.status === "confirmed" &&
              (evidence.source === "child_self_report" ||
                evidence.source === "paper_observation"),
          )
          .map((evidence) => evidence.tag),
      ),
    ).filter((tag) => tag !== "other");

    if (tags.length === 0) {
      unknownCauseCount += 1;
      return;
    }
    tags.forEach((tag) => {
      const list = groupsByTag.get(tag) ?? [];
      list.push(item);
      groupsByTag.set(tag, list);
    });
  });

  const groups: ReportGroup[] = Array.from(groupsByTag.entries())
    .map(([tag, groupItems]) => {
      const knownPointsLost = groupItems.reduce(
        (sum, item) => sum + (item.pointsLost ?? 0),
        0,
      );
      const unknownPointsCount = groupItems.filter(
        (item) => item.pointsLost === null,
      ).length;
      const knowledgeIds = Array.from(
        new Set(groupItems.flatMap((item) => item.knowledgeIds)),
      ).slice(0, 3);

      const sources: ReportSourceRef[] = [];
      const byPaper = new Map<string, PaperItem[]>();
      groupItems.forEach((item) => {
        const list = byPaper.get(item.paperId) ?? [];
        list.push(item);
        byPaper.set(item.paperId, list);
      });
      byPaper.forEach((list, paperId) => {
        const paper = paperMap.get(paperId);
        sources.push({
          paperTitle: paper?.title ?? "英语卷",
          questionNo: list.map((item) => item.questionNo).join("、"),
          confirmedAt: paper?.confirmedAt ?? "",
        });
      });

      const childQuotes: string[] = [];
      groupItems.forEach((item) => {
        const probe = probeByItem.get(item.id);
        if (!probe) return;
        probe.selectedOptionIds.forEach((optionId) => {
          const option = probe.options.find((opt) => opt.id === optionId);
          if (option && option.causeTag === tag && childQuotes.length < 2) {
            childQuotes.push(option.text);
          }
        });
      });

      const evidenceStatus: ReportGroup["evidenceStatus"] = groupItems.some((item) =>
        item.causeEvidence.some(
          (evidence) =>
            evidence.tag === tag &&
            evidence.source === "child_self_report" &&
            evidence.status === "confirmed",
        ),
      )
        ? "child"
        : "paper";

      const seed = groupItems
        .map((item) => item.id)
        .sort()
        .join(",");

      return {
        tag,
        title: pickTitle(tag, seed),
        itemCount: groupItems.length,
        knownPointsLost,
        unknownPointsCount,
        knowledgeIds,
        sources,
        childQuotes,
        intervention: interventions[tag]?.action ?? "",
        evidenceStatus,
      };
    })
    .sort((a, b) => {
      if (b.itemCount !== a.itemCount) return b.itemCount - a.itemCount;
      if (b.knownPointsLost !== a.knownPointsLost)
        return b.knownPointsLost - a.knownPointsLost;
      const rank = (g: ReportGroup) => (g.evidenceStatus === "child" ? 1 : 0);
      return rank(b) - rank(a);
    });

  const recommendations =
    groups.length > 0
      ? groups
          .slice(0, 3)
          .map(
            (group) =>
              `${causeTagMap[group.tag].shortName}：${interventions[group.tag].action}`,
          )
      : [];

  const sourceItemIds = confirmedItems.map((item) => item.id).sort();
  const dataVersion = String(
    hash(
      sourceItemIds.join(",") +
        confirmedItems.map((item) => item.updatedAt).join(",") +
        confirmedPapers.map((paper) => paper.confirmedAt).join(","),
    ),
  );

  return {
    id: `report-${endKey}-${dataVersion}`,
    familyId,
    windowStart: startKey,
    windowEnd: endKey,
    paperCount: confirmedPapers.length,
    wrongItemCount: confirmedItems.length,
    unknownCauseCount,
    groups,
    recommendations,
    sourceItemIds,
    dataVersion,
    generatedAt: now.toISOString(),
  };
}

export function reportEmptyMessage(report: Report): string | null {
  if (report.paperCount === 0) return reportCopy.global.noData;
  if (report.wrongItemCount === 0) return reportCopy.global.keepAdvice;
  if (report.groups.length === 0) return reportCopy.global.allUnknown;
  return null;
}
