"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Eye, RefreshCcw, Sparkles } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { NavigationHeader } from "@/components/ui/NavigationHeader";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { PracticeQuestionCard } from "@/components/business/PracticeQuestionCard";
import { useApp } from "@/components/providers/AppProvider";
import { knowledgeMap } from "@/lib/config";
import { generatePractice } from "@/lib/engine/practice";

export default function PracticePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { state, ready } = useApp();
  const [attempt, setAttempt] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const knowledge = knowledgeMap[params?.id ?? ""];
  const practice = useMemo(
    () => (knowledge ? generatePractice(knowledge.id, attempt) : null),
    [knowledge, attempt],
  );

  if (!ready) return <AppLayout>{null}</AppLayout>;

  if (!knowledge || !practice) {
    return (
      <AppLayout>
        <NavigationHeader title="我的小挑战" backHref="/dashboard" />
        <EmptyState
          title="这个知识点暂时没有自测题"
          description="自测题只覆盖内容已经核验过的语法和单词知识点。阅读、听力、作文暂不提供。"
          action={
            <div className="mt-2 w-full">
              <PrimaryButton onClick={() => router.push("/dashboard")}>回到主看板</PrimaryButton>
            </div>
          }
        />
      </AppLayout>
    );
  }

  const backToReport = () => {
    if (state?.reports.length) router.push("/report");
    else router.push(`/knowledge/${knowledge.id}`);
  };

  return (
    <AppLayout>
      <NavigationHeader title="我的小挑战" backHref={`/knowledge/${knowledge.id}`} />

      <div className="rounded-[26px] border border-[#F0DCB0] bg-[#FDF3DC]/90 p-5">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-[#A97B22]">
            5 道小挑战
          </span>
          <span className="text-[11px] font-semibold text-[#8A6516]">
            第 {attempt + 1} 组
          </span>
        </div>
        <h2 className="mt-3 text-[24px] font-bold text-ink">{knowledge.name}</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[#7A652F]">
          不计时，不打分，答案先藏起来。做完自己核对就好。
        </p>
      </div>

      <div className="mt-4 space-y-3">
        {practice.questions.map((question) => (
          <PracticeQuestionCard
            key={question.id}
            question={question}
            revealed={revealed}
            onOpenKnowledge={() => router.push(`/knowledge/${knowledge.id}`)}
          />
        ))}
      </div>

      <div className="mt-4 space-y-2 pb-4">
        {!revealed ? (
          <PrimaryButton onClick={() => setRevealed(true)}>
            <Eye size={17} /> 做完啦，看看答案
          </PrimaryButton>
        ) : (
          <>
            <div className="rounded-[20px] border border-[#BFE0D1] bg-[#E7F2EB] px-4 py-3 text-[13px] leading-relaxed text-[#20493B]">
              自己对照一下就好。暂时没写对的题，可以回知识卡再看一遍规则，不用有压力。
            </div>
            <SecondaryButton
              fullWidth
              onClick={() => {
                setRevealed(false);
                setAttempt((value) => value + 1);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <RefreshCcw size={15} /> 再练 5 道
            </SecondaryButton>
          </>
        )}

        <div className="flex items-center justify-between px-1 pt-1">
          <button
            type="button"
            onClick={() => router.push(`/knowledge/${knowledge.id}`)}
            className="flex items-center gap-1 py-2 text-[12.5px] font-semibold text-ink-soft"
          >
            <ArrowLeft size={14} /> 返回知识点
          </button>
          <button
            type="button"
            onClick={backToReport}
            className="py-2 text-[12.5px] font-semibold text-ink-soft"
          >
            返回周报
          </button>
        </div>
        <p className="flex items-center justify-center gap-1 text-center text-[11px] text-ink-soft/70">
          <Sparkles size={11} /> 自测作答不会上传，也不会被记录
        </p>
      </div>
    </AppLayout>
  );
}
