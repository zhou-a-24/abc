"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Lightbulb, Sparkles, TriangleAlert } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { NavigationHeader } from "@/components/ui/NavigationHeader";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { useApp } from "@/components/providers/AppProvider";
import { knowledgeMap } from "@/lib/config";
import { weekdayLabel } from "@/lib/engine/report";
import type { KnowledgePoint } from "@/lib/domain/types";

const CATEGORY_META: Record<
  KnowledgePoint["category"],
  { label: string; bg: string; border: string; accent: string }
> = {
  grammar: { label: "语法知识卡", bg: "#E2F0F8", border: "#C3E1F0", accent: "#3D7E9E" },
  vocab: { label: "单词知识卡", bg: "#FDF0D4", border: "#F3DFAE", accent: "#C9942B" },
  strategy: { label: "阅读策略卡", bg: "#E0F0E8", border: "#BFE0D1", accent: "#34745C" },
};

export default function KnowledgePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { state, ready } = useApp();
  const knowledge = knowledgeMap[params?.id ?? ""];

  if (!ready) {
    return (
      <AppLayout>
        <PageSkeleton />
      </AppLayout>
    );
  }

  if (!knowledge) {
    return (
      <AppLayout>
        <NavigationHeader title="知识探险手册" backHref="/dashboard" />
        <EmptyState title="没有找到这张知识卡" description="它可能已经被移除，请从周报里重新进入。" />
      </AppLayout>
    );
  }

  const meta = CATEGORY_META[knowledge.category];
  const relatedItems =
    state?.items.filter(
      (item) =>
        item.knowledgeIds.includes(knowledge.id) &&
        (item.confirmStatus === "confirmed" || item.confirmStatus === "corrected"),
    ) ?? [];
  const paperMap = new Map(state?.papers.map((paper) => [paper.id, paper]) ?? []);

  return (
    <AppLayout>
      <NavigationHeader title="知识探险手册" backHref="/dashboard" />

      <section
        className="rounded-[26px] border p-5"
        style={{ backgroundColor: meta.bg, borderColor: meta.border }}
      >
        <div className="flex items-start justify-between">
          <span
            className="rounded-full bg-white/75 px-3 py-1 text-[11px] font-bold"
            style={{ color: meta.accent }}
          >
            {meta.label}
          </span>
          <span className="text-[11px] font-semibold" style={{ color: meta.accent }}>
            适合 {knowledge.grades.join("、")} 年级
          </span>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <span
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-white/85 text-[20px] font-bold"
            style={{ color: meta.accent }}
          >
            {knowledge.symbol}
          </span>
          <div>
            <h2 className="text-[24px] font-bold leading-tight text-ink">{knowledge.name}</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed" style={{ color: meta.accent }}>
              {knowledge.summary}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-3 rounded-[24px] border border-[#F0DCB0] bg-[#FDF3DC]/90 p-5">
        <div className="flex items-center gap-1.5">
          <Lightbulb size={16} className="text-[#B57C3C]" />
          <h3 className="text-[16px] font-bold text-ink">记住这个秘密</h3>
        </div>
        <ul className="mt-2.5 space-y-2">
          {knowledge.rules.map((rule) => (
            <li key={rule} className="flex gap-2 text-[14px] leading-relaxed text-[#5F4D24]">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D9A83F]" />
              {rule}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-3 rounded-[24px] border border-white/80 bg-white/74 p-5">
        <div className="flex items-center gap-1.5">
          <BookOpen size={16} className="text-action" />
          <h3 className="text-[16px] font-bold text-ink">看看小例子</h3>
        </div>
        <div className="mt-2.5 space-y-2.5">
          {knowledge.examples.map((example) => (
            <div key={example.en} className="rounded-2xl bg-[#F6FAF7] px-3.5 py-3">
              <p className="english-stem !text-[19px]">{example.en}</p>
              <p className="mt-1 text-[12.5px] text-ink-soft">{example.zh}</p>
            </div>
          ))}
        </div>
      </section>

      {knowledge.commonMistakes.length > 0 && (
        <section className="mt-3 rounded-[24px] border border-[#F3CBBD] bg-[#FBE4DC]/75 p-5">
          <div className="flex items-center gap-1.5">
            <TriangleAlert size={16} className="text-[#C06A50]" />
            <h3 className="text-[16px] font-bold text-ink">容易绕晕的地方</h3>
          </div>
          <ul className="mt-2.5 space-y-1.5">
            {knowledge.commonMistakes.map((mistake) => (
              <li key={mistake} className="text-[13px] leading-relaxed text-[#6E3327]">
                · {mistake}
              </li>
            ))}
          </ul>
        </section>
      )}

      {relatedItems.length > 0 && (
        <section className="mt-3 px-1">
          <h3 className="section-title text-[15px]">出现过的卷子</h3>
          <div className="mt-2 space-y-1.5">
            {relatedItems.slice(0, 4).map((item) => {
              const paper = paperMap.get(item.paperId);
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/75 bg-white/60 px-3.5 py-2.5 text-[12.5px] text-ink-soft"
                >
                  <span className="font-semibold text-ink">
                    {paper ? `${weekdayLabel(paper.confirmedAt?.slice(0, 10) ?? "")}卷` : "英语卷"} 第
                    {item.questionNo}题
                  </span>
                  <span className="mx-1.5 text-ink/20">|</span>
                  {item.questionText}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="mt-5 pb-4">
        {knowledge.practiceEnabled ? (
          <PrimaryButton onClick={() => router.push(`/practice/${knowledge.id}`)}>
            <Sparkles size={17} /> 来试试 5 道小挑战
            <ArrowRight size={16} />
          </PrimaryButton>
        ) : (
          <div className="rounded-[22px] border border-white/80 bg-white/65 px-4 py-3 text-center text-[12.5px] leading-relaxed text-ink-soft">
            {knowledge.name}属于策略类知识，暂不提供自测题。下次做阅读题时，先圈关键词再回原文找句子。
          </div>
        )}
        <p className="mt-2 text-center text-[11px] text-ink-soft/70">
          知识卡内容为固定教学文案，不经 AI 实时生成
        </p>
      </div>
    </AppLayout>
  );
}
