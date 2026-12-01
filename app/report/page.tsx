"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarRange,
  Camera,
  History,
  Lightbulb,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { NavigationHeader } from "@/components/ui/NavigationHeader";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Sheet } from "@/components/ui/Sheet";
import { Toast } from "@/components/ui/Toast";
import { CauseCard } from "@/components/business/CauseCard";
import { useApp } from "@/components/providers/AppProvider";
import { formatWindow, reportEmptyMessage } from "@/lib/engine/report";

export default function ReportPage() {
  const router = useRouter();
  const { state, ready, api, refresh, setToast } = useApp();
  const [reportId, setReportId] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    if (ready && !state?.family) router.replace("/login");
  }, [ready, state?.family, router]);

  useEffect(() => {
    if (!ready || !state?.family || initialized) return;
    const queryId =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("id")
        : null;
    if (queryId) {
      setReportId(queryId);
      setInitialized(true);
      return;
    }
    let active = true;
    setLoading(true);
    api
      .generateReport()
      .then(async ({ report }) => {
        if (!active) return;
        await refresh();
        setReportId(report.id);
      })
      .catch(() => setToast("报告生成失败，请重试"))
      .finally(() => {
        if (active) {
          setLoading(false);
          setInitialized(true);
        }
      });
    return () => {
      active = false;
    };
  }, [ready, state?.family, initialized, api, refresh, setToast]);

  const report = useMemo(() => {
    if (!state) return null;
    if (reportId) {
      const found = state.reports.find((item) => item.id === reportId);
      if (found) return found;
    }
    return [...state.reports].sort((a, b) => b.generatedAt.localeCompare(a.generatedAt))[0] ?? null;
  }, [state, reportId]);

  if (!ready || !state?.family || (!initialized && !report)) {
    return (
      <AppLayout>
        <PageSkeleton />
      </AppLayout>
    );
  }

  if (!report) {
    return (
      <AppLayout>
        <NavigationHeader title="我的探索报告" backHref="/dashboard" />
        <EmptyState
          title="还没有可以查看的报告"
          description="先拍一张老师批改过的英语卷，确认后就能生成第一份学情周报。"
          action={
            <div className="mt-2 w-full">
              <PrimaryButton onClick={() => router.push("/upload")}>
                <Camera size={17} /> 去拍一张英语卷
              </PrimaryButton>
            </div>
          }
        />
      </AppLayout>
    );
  }

  const emptyMessage = reportEmptyMessage(report);

  const regenerate = async () => {
    setLoading(true);
    try {
      const { report: next } = await api.generateReport();
      await refresh();
      setReportId(next.id);
      setToast("已按最新数据重新生成");
    } catch {
      setToast("重新生成失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <Toast />
      <NavigationHeader
        title="我的探索报告"
        backHref="/dashboard"
        right={
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="flex h-10 items-center gap-1 rounded-full bg-white/70 px-3 text-[12px] font-semibold text-ink-soft"
          >
            <History size={14} /> 历史
          </button>
        }
      />

      <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-soft">
        <CalendarRange size={14} />
        {formatWindow(report.windowStart, report.windowEnd)} · 最近 7 天
      </div>

      <div className="glass-card mt-3 p-5">
        <p className="eyebrow !text-action">本周英语发现</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[26px] font-bold leading-none text-ink">{report.paperCount}</p>
            <p className="mt-1 text-[11.5px] text-ink-soft">张试卷</p>
          </div>
          <div className="border-x border-white/70">
            <p className="text-[26px] font-bold leading-none text-ink">
              {report.wrongItemCount}
            </p>
            <p className="mt-1 text-[11.5px] text-ink-soft">道错题</p>
          </div>
          <div>
            <p className="text-[26px] font-bold leading-none text-ink">{report.groups.length}</p>
            <p className="mt-1 text-[11.5px] text-ink-soft">类错因</p>
          </div>
        </div>
        <p className="mt-3 text-[11.5px] leading-relaxed text-ink-soft">
          只统计家长已确认的试卷；失分只汇总老师明确写出的分数。
        </p>
      </div>

      {emptyMessage && (
        <div className="mt-4 rounded-[22px] border border-white/75 bg-white/65 px-4 py-4">
          <p className="text-[14px] font-semibold text-ink">这周暂时没有可归类的错因</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">{emptyMessage}</p>
          <div className="mt-3">
            <SecondaryButton fullWidth onClick={() => router.push("/upload")}>
              <Camera size={15} /> 再拍一张英语卷
            </SecondaryButton>
          </div>
        </div>
      )}

      {report.unknownCauseCount > 0 && (
        <div className="mt-3 flex items-start gap-2 rounded-[18px] border border-[#E4E9E4] bg-white/60 px-4 py-3 text-[12px] leading-relaxed text-ink-soft">
          <Sparkles size={14} className="mt-0.5 shrink-0" />
          还有 {report.unknownCauseCount} 道题的错因没有确认，暂不计入下面的分组。
        </div>
      )}

      <div className="mt-4 space-y-3">
        {report.groups.map((group) => (
          <CauseCard
            key={group.tag}
            group={group}
            onKnowledgeClick={(id) => router.push(`/knowledge/${id}`)}
          />
        ))}
      </div>

      {report.recommendations.length > 0 && (
        <div className="glass-card mt-4 p-5">
          <div className="flex items-center gap-1.5">
            <Lightbulb size={16} className="text-[#B57C3C]" />
            <h2 className="text-[16px] font-bold text-ink">接下来的小目标</h2>
          </div>
          <ul className="mt-2.5 space-y-2">
            {report.recommendations.map((item, index) => (
              <li key={item} className="flex gap-2 text-[13px] leading-relaxed text-ink/85">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FDF1D6] text-[11px] font-bold text-[#A97B22]">
                  {index + 1}
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 space-y-2 pb-4">
        <SecondaryButton fullWidth onClick={regenerate} loading={loading}>
          <RefreshCw size={15} /> 重新生成这份报告
        </SecondaryButton>
        <p className="px-2 text-center text-[11px] leading-relaxed text-ink-soft/75">
          依据：家长确认的卷面证据 + 孩子自述。AI 推测不计入统计，报告由固定规则生成。
        </p>
      </div>

      <Sheet open={historyOpen} title="历史报告" onClose={() => setHistoryOpen(false)}>
        <div className="space-y-2">
          {state.reports.length === 0 && (
            <p className="text-[13px] text-ink-soft">还没有历史报告。</p>
          )}
          {[...state.reports]
            .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt))
            .map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setReportId(item.id);
                  setHistoryOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left ${
                  item.id === report.id
                    ? "border-action/30 bg-[#E7F2EB]"
                    : "border-white/90 bg-white/70"
                }`}
              >
                <span>
                  <span className="block text-[12px] font-semibold text-action">
                    {formatWindow(item.windowStart, item.windowEnd)}
                  </span>
                  <span className="mt-0.5 block text-[13.5px] text-ink">
                    {item.wrongItemCount} 道错题 · {item.groups.length} 类错因
                  </span>
                </span>
                <span className="text-[11px] text-ink-soft">
                  {new Date(item.generatedAt).toLocaleDateString("zh-CN", {
                    month: "numeric",
                    day: "numeric",
                  })}
                </span>
              </button>
            ))}
        </div>
      </Sheet>
    </AppLayout>
  );
}
