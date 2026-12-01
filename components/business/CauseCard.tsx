"use client";

import { causeColor, causeTagMap, interventions, knowledgeMap } from "@/lib/config";
import type { ReportGroup } from "@/lib/domain/types";
import { CauseIcon } from "@/components/business/CauseIcon";

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function weekday(dateKey: string) {
  if (!dateKey) return "";
  const [y, m, d] = dateKey.split("-").map(Number);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
}

export function CauseCard({
  group,
  onKnowledgeClick,
}: {
  group: ReportGroup;
  onKnowledgeClick: (id: string) => void;
}) {
  const palette = causeColor(group.tag);
  const meta = causeTagMap[group.tag];

  return (
    <section
      className="rounded-[24px] border p-4"
      style={{ backgroundColor: palette.bg, borderColor: palette.border }}
    >
      <div className="flex items-start gap-2.5">
        <CauseIcon tag={group.tag} iconKey={meta.icon} size={17} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] font-bold leading-snug" style={{ color: palette.text }}>
            {group.title}
          </h3>
          <p className="mt-1 text-[12px] font-medium" style={{ color: palette.icon }}>
            涉及 {group.itemCount} 道题
            {group.knownPointsLost > 0 && ` · 已知失分 ${group.knownPointsLost} 分`}
            {group.unknownPointsCount > 0 && " · 部分失分未标注"}
            {" · "}
            {group.evidenceStatus === "child" ? "孩子自述 + 卷面" : "卷面证据"}
          </p>
        </div>
      </div>

      {group.knowledgeIds.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {group.knowledgeIds.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onKnowledgeClick(id)}
              className="inline-flex items-center gap-0.5 rounded-full border border-white/80 bg-white/75 px-2.5 py-1 text-[12px] font-semibold text-ink active:scale-95"
            >
              {knowledgeMap[id]?.name ?? id}
              <span aria-hidden>›</span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 space-y-1 text-[12.5px] leading-relaxed" style={{ color: palette.text }}>
        {group.sources.map((source, index) => (
          <p key={`${source.paperTitle}-${index}`} className="opacity-80">
            {weekday(source.confirmedAt)}卷 第{source.questionNo}题
            {index === 0 ? " 等" : ""}
          </p>
        ))}
      </div>

      {group.childQuotes.length > 0 && (
        <div className="mt-3 rounded-2xl bg-white/65 px-3 py-2.5">
          <p className="text-[11px] font-semibold text-ink-soft">孩子自己说</p>
          <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink">
            “{group.childQuotes[0]}”
          </p>
        </div>
      )}

      <div
        className="mt-3 flex items-start gap-2 border-t pt-2.5 text-[13px] leading-relaxed"
        style={{ borderColor: palette.border, color: palette.text }}
      >
        <span
          className="mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold"
          style={{ backgroundColor: "rgba(255,255,255,0.75)", color: palette.icon }}
        >
          怎么做
        </span>
        <span>{interventions[group.tag]?.action}</span>
      </div>
    </section>
  );
}
