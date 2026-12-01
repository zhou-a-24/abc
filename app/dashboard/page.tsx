"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  ChevronRight,
  FileText,
  Lightbulb,
  Lock,
  RotateCcw,
  Settings,
  Sparkles,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { GlassCard } from "@/components/ui/GlassCard";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Sheet } from "@/components/ui/Sheet";
import { Toast } from "@/components/ui/Toast";
import { DetectiveMascot } from "@/components/mascot/DetectiveMascot";
import { useApp } from "@/components/providers/AppProvider";
import { causeTagMap, knowledgeMap } from "@/lib/config";
import { formatWindow, getWindow, toDateKey } from "@/lib/engine/report";
import type { Grade } from "@/lib/domain/types";

export default function DashboardPage() {
  const router = useRouter();
  const {
    state,
    ready,
    api,
    updateGrade,
    deleteAllData,
    resetDemo,
    refresh,
    setToast,
  } = useApp();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (ready && !state?.family) router.replace("/login");
  }, [ready, state?.family, router]);

  const stats = useMemo(() => {
    if (!state?.family) return { papers: 0, items: 0, knowledge: [] as { id: string; count: number }[] };
    const { start, end } = getWindow(new Date());
    const startKey = toDateKey(start);
    const endKey = toDateKey(end);
    const papers = state.papers.filter((paper) => {
      if (paper.status !== "confirmed" || !paper.confirmedAt) return false;
      const key = toDateKey(new Date(paper.confirmedAt));
      return key >= startKey && key <= endKey;
    });
    const paperIds = new Set(papers.map((paper) => paper.id));
    const items = state.items.filter(
      (item) =>
        paperIds.has(item.paperId) &&
        (item.confirmStatus === "confirmed" || item.confirmStatus === "corrected"),
    );
    const counter = new Map<string, number>();
    items.forEach((item) =>
      item.knowledgeIds.forEach((id) => counter.set(id, (counter.get(id) ?? 0) + 1)),
    );
    const knowledge = Array.from(counter.entries())
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
    return { papers: papers.length, items: items.length, knowledge };
  }, [state]);

  if (!ready || !state?.family) {
    return (
      <AppLayout>
        <PageSkeleton />
      </AppLayout>
    );
  }

  const family = state.family;
  const range = getWindow(new Date());
  const windowLabel = formatWindow(toDateKey(range.start), toDateKey(range.end));
  const recentReports = [...state.reports]
    .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt))
    .slice(0, 3);

  const generateReport = async () => {
    setGenerating(true);
    try {
      const { report } = await api.generateReport();
      await refresh();
      router.push(`/report?id=${report.id}`);
    } catch {
      setToast("周报生成失败，请稍后重试");
    } finally {
      setGenerating(false);
    }
  };

  const draft = state.draft;
  const draftPaper = draft ? state.papers.find((paper) => paper.id === draft.paperId) : null;
  const draftRoute = draft?.step === "confirm" ? "/confirm" : "/detective";

  return (
    <AppLayout>
      <Toast />
      <header className="flex items-center justify-between pt-2">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-ink">你好，小侦探！</h1>
          <p className="mt-1 text-[13.5px] font-medium text-ink-soft">
            {["", "", "", "三年级", "四年级", "五年级", "六年级"][family.grade]} · 英语
            <span className="mx-1.5 text-ink/20">|</span>
            今天也来找找线索吧
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="设置与数据管理"
            onClick={() => setSettingsOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/65 text-ink-soft"
          >
            <Settings size={19} />
          </button>
          <div className="-mr-2">
            <DetectiveMascot size={74} halo={false} />
          </div>
        </div>
      </header>

      <div className="mt-4 space-y-4">
        <GlassCard className="overflow-hidden p-5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Sparkles size={15} className="text-action" />
                <span className="eyebrow !text-action">新的探索</span>
              </div>
              <h2 className="mt-1.5 text-[21px] font-bold leading-snug text-ink">
                发现新线索！
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                拍一张老师批改过的英语卷，
                <br />
                看看错题里藏着什么秘密。
              </p>
              <div className="mt-4">
                <PrimaryButton onClick={() => router.push("/upload")} className="!min-h-[52px] !text-[16px]">
                  <Camera size={18} /> 拍一张英语卷
                </PrimaryButton>
              </div>
            </div>
            <div className="shrink-0 pt-1">
              <DetectiveMascot size={104} />
            </div>
          </div>
        </GlassCard>

        {draft && draftPaper && (
          <button
            type="button"
            onClick={() => router.push(draftRoute)}
            className="flex w-full items-center gap-3 rounded-[22px] border border-[#F0D5B6] bg-[#FBEBD8]/85 px-4 py-3 text-left active:scale-[0.99]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#B57C3C]">
              <RotateCcw size={17} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14.5px] font-bold text-ink">还有一次探索没完成</span>
              <span className="mt-0.5 block truncate text-[12px] text-[#7A5A2E]">
                {draftPaper.title} · {draft.step === "confirm" ? "等家长确认" : "等孩子回答小侦探"}
              </span>
            </span>
            <ChevronRight size={18} className="text-[#B57C3C]" />
          </button>
        )}

        <div>
          <div className="mb-2 flex items-end justify-between px-1">
            <h2 className="section-title">最近的探索记录</h2>
            <span className="text-[11.5px] text-ink-soft">{windowLabel}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[24px] border border-white/70 bg-[#E1F0E7]/90 p-4">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-action">
                <FileText size={14} /> 英语试卷
              </div>
              <p className="mt-2 text-[30px] font-bold leading-none text-ink">
                {stats.papers}
                <span className="ml-1 text-[13px] font-medium text-ink-soft">张</span>
              </p>
              <p className="mt-1 text-[11.5px] text-ink-soft">最近 7 天已确认</p>
            </div>
            <div className="rounded-[24px] border border-white/70 bg-[#FDF1D6]/90 p-4">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#A97B22]">
                <Lightbulb size={14} /> 学习线索
              </div>
              <p className="mt-2 text-[30px] font-bold leading-none text-ink">
                {stats.items}
                <span className="ml-1 text-[13px] font-medium text-ink-soft">条</span>
              </p>
              <p className="mt-1 text-[11.5px] text-ink-soft">每条都值得看一看</p>
            </div>
          </div>
        </div>

        <GlassCard className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[17px] font-bold text-ink">英语学情周报</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                {stats.items > 0
                  ? "把这周的错题整理成一份能看懂的发现。"
                  : "本周还没有已确认的试卷，先拍一张吧。"}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <span className="text-[11px] text-ink-soft">{windowLabel}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={generateReport}
            disabled={generating}
            className="mt-3 flex w-full items-center justify-between rounded-[18px] bg-[#34745C] px-4 py-3.5 text-left text-white active:scale-[0.99] disabled:opacity-70"
          >
            <span className="flex items-center gap-2 text-[15px] font-semibold">
              <Sparkles size={17} /> {generating ? "正在整理…" : "一键生成周报"}
            </span>
            <ChevronRight size={18} />
          </button>
        </GlassCard>

        {stats.knowledge.length > 0 && (
          <section className="px-1">
            <h2 className="section-title">最近发现的知识点</h2>
            <div className="mt-2 space-y-2">
              {stats.knowledge.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => router.push(`/knowledge/${entry.id}`)}
                  className="flex w-full items-center justify-between rounded-[18px] border border-white/75 bg-white/70 px-4 py-3 text-left active:scale-[0.99]"
                >
                  <span className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E1F0E7] text-[12px] font-bold text-action">
                      {knowledgeMap[entry.id]?.symbol ?? "Aa"}
                    </span>
                    <span>
                      <span className="block text-[15px] font-semibold text-ink">
                        {knowledgeMap[entry.id]?.name ?? entry.id}
                      </span>
                      <span className="text-[11.5px] text-ink-soft">
                        涉及 {entry.count} 道错题
                      </span>
                    </span>
                  </span>
                  <ChevronRight size={17} className="text-ink-soft/60" />
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="px-1">
          <h2 className="section-title">最近的学情报告</h2>
          <div className="mt-2 space-y-2">
            {recentReports.length === 0 ? (
              <p className="rounded-[18px] border border-white/70 bg-white/55 px-4 py-3 text-[13px] text-ink-soft">
                还没有报告。确认一份试卷后，这里会出现你的第一份发现。
              </p>
            ) : (
              recentReports.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => router.push(`/report?id=${report.id}`)}
                  className="flex w-full items-center justify-between rounded-[18px] border border-white/75 bg-white/70 px-4 py-3 text-left active:scale-[0.99]"
                >
                  <span>
                    <span className="block text-[12px] font-semibold text-action">
                      {formatWindow(report.windowStart, report.windowEnd)}
                    </span>
                    <span className="mt-0.5 block text-[14px] text-ink">
                      {report.wrongItemCount} 道错题 · {report.groups.length} 类错因
                      {report.groups.length > 0 &&
                        ` · ${report.groups
                          .slice(0, 2)
                          .map((group) => causeTagMap[group.tag].shortName)
                          .join("、")}`}
                    </span>
                  </span>
                  <ChevronRight size={17} className="text-ink-soft/60" />
                </button>
              ))
            )}
          </div>
        </section>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="flex w-full items-center justify-center gap-1.5 py-3 text-[12px] text-ink-soft/80"
        >
          <Lock size={13} /> 隐私说明与数据管理
        </button>
      </div>

      <Sheet
        open={settingsOpen}
        title="设置与数据管理"
        onClose={() => setSettingsOpen(false)}
      >
        <div className="space-y-4">
          <div>
            <p className="text-[13px] font-semibold text-ink">孩子年级</p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {([3, 4, 5, 6] as Grade[]).map((grade) => (
                <button
                  key={grade}
                  type="button"
                  onClick={() => updateGrade(grade)}
                  className={`min-h-[44px] rounded-xl text-[14px] font-semibold ${
                    family.grade === grade
                      ? "bg-action text-white"
                      : "bg-white/80 text-ink"
                  }`}
                >
                  {grade} 年级
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 p-3 text-[12.5px] leading-relaxed text-ink-soft">
            <p>· 原图保留 7 天，结构化学习数据保留 90 天。</p>
            <p>· 不采集孩子姓名、学校、班级和联系方式。</p>
            <p>· 家长可随时撤回同意并删除全部数据（72 小时内完成）。</p>
            <p className="mt-1">· 匿名账号与当前浏览器绑定，更换设备后可能无法恢复。</p>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={async () => {
                await refresh();
                setToast("数据已刷新");
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-white/85 text-[14px] font-semibold text-ink"
            >
              <RotateCcw size={15} /> 刷新本地数据
            </button>
            <button
              type="button"
              onClick={async () => {
                await resetDemo();
                setSettingsOpen(false);
                setToast("已恢复演示数据");
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-white/85 text-[14px] font-semibold text-ink"
            >
              恢复演示数据
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm("确认撤回同意并删除全部数据？删除后无法恢复。")) return;
                await deleteAllData();
                setSettingsOpen(false);
                router.replace("/login");
              }}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#FBEDE8] text-[14px] font-semibold text-[#B4553C]"
            >
              撤回同意并删除全部数据
            </button>
          </div>
        </div>
      </Sheet>
    </AppLayout>
  );
}
