"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, Sparkles } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { NavigationHeader } from "@/components/ui/NavigationHeader";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Toast } from "@/components/ui/Toast";
import { DetectiveMascot } from "@/components/mascot/DetectiveMascot";
import { MultiSelectOption } from "@/components/business/MultiSelectOption";
import { useApp } from "@/components/providers/AppProvider";
import { toggleProbeOption } from "@/lib/engine/probes";

export default function DetectivePage() {
  const router = useRouter();
  const { state, ready, api, refresh, setToast } = useApp();
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (ready && !state?.family) router.replace("/login");
  }, [ready, state?.family, router]);

  const paper = useMemo(() => {
    if (!state) return null;
    const draftPaper = state.draft
      ? state.papers.find((item) => item.id === state.draft?.paperId)
      : null;
    if (draftPaper) return draftPaper;
    const pendingProbe = state.probes.find((probe) => probe.status === "pending");
    return (
      (pendingProbe && state.papers.find((item) => item.id === pendingProbe.paperId)) ??
      state.papers.find((item) => item.status === "confirmed") ??
      null
    );
  }, [state]);

  const paperProbes = useMemo(
    () => state?.probes.filter((probe) => probe.paperId === paper?.id) ?? [],
    [state, paper?.id],
  );
  const pendingProbes = paperProbes.filter((probe) => probe.status === "pending");
  const current = pendingProbes[0];
  const doneCount = paperProbes.filter((probe) => probe.status !== "pending").length;

  const item = current ? state?.items.find((entry) => entry.id === current.itemId) : null;

  useEffect(() => {
    setSelected(current?.selectedOptionIds ?? []);
  }, [current?.id, current?.selectedOptionIds]);

  useEffect(() => {
    if (paperProbes.length > 0 && pendingProbes.length === 0 && !finished) {
      setFinished(true);
    }
  }, [paperProbes.length, pendingProbes.length, finished]);

  if (!ready || !state?.family) {
    return (
      <AppLayout>
        <PageSkeleton />
      </AppLayout>
    );
  }

  if (!paper || (!current && paperProbes.length === 0)) {
    return (
      <AppLayout>
        <NavigationHeader title="错题小侦探" backHref="/dashboard" />
        <EmptyState
          title="现在没有侦探任务"
          description="等家长确认完一份试卷后，这里会出现几道需要孩子回答的小问题。"
          action={
            <div className="mt-2 w-full">
              <PrimaryButton onClick={() => router.push("/dashboard")}>回到主看板</PrimaryButton>
            </div>
          }
        />
      </AppLayout>
    );
  }

  if (!current) {
    return (
      <AppLayout>
        <Toast />
        <NavigationHeader title="错题小侦探" backHref="/dashboard" />
        <div className="mt-6 flex flex-col items-center gap-3 text-center">
          <DetectiveMascot size={150} />
          <h2 className="text-[24px] font-bold text-ink">线索收集完成</h2>
          <p className="max-w-[280px] text-[14px] leading-relaxed text-ink-soft">
            谢谢你说出当时的想法。这些线索会交给家长，一起看看接下来可以补什么。
          </p>
          <div className="mt-3 w-full space-y-2">
            <PrimaryButton
              loading={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const { report } = await api.generateReport();
                  await refresh();
                  router.push(`/report?id=${report.id}`);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Sparkles size={17} /> 查看本周发现
            </PrimaryButton>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="w-full py-2 text-[13px] font-semibold text-ink-soft"
            >
              先回主看板
            </button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const save = async (status: "answered" | "skipped") => {
    setBusy(true);
    try {
      await api.saveProbe(
        current.id,
        status === "answered" ? selected : [],
        status,
      );
      await refresh();
      setSelected([]);
      if (pendingProbes.length <= 1) setFinished(true);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "保存失败，请重试");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppLayout>
      <Toast />
      <NavigationHeader title="错题小侦探" backHref="/dashboard" />

      <div className="mb-3 flex items-center justify-between">
        <span className="text-[13px] font-bold text-ink">
          {doneCount + 1}/{paperProbes.length} · 侦探任务
        </span>
        <span className="text-[11.5px] text-ink-soft">{paper.title}</span>
      </div>
      <div className="flex gap-1.5">
        {paperProbes.map((probe, index) => (
          <span
            key={probe.id}
            className={`h-1.5 flex-1 rounded-full ${
              probe.status !== "pending"
                ? "bg-forest"
                : index === doneCount
                  ? "bg-action"
                  : "bg-white/70"
            }`}
          />
        ))}
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-[22px] border border-[#F0DCB0] bg-[#FDF3DC]/90 px-4 py-3">
        <div className="shrink-0">
          <DetectiveMascot size={46} halo={false} />
        </div>
        <p className="text-[12.5px] leading-relaxed text-[#7A652F]">
          <span className="font-bold text-[#6B4E14]">没有标准答案哦！</span>
          选你当时真实的想法就好，答错也不会被扣分。
        </p>
      </div>

      <div className="glass-card mt-4 p-5">
        <p className="text-[11.5px] font-semibold text-ink-soft">
          第{item?.questionNo ?? current.id}题 · {paper.title}
        </p>
        <p className="english-stem mt-2">{item?.questionText ?? "这道题的题干"}</p>
        {item?.studentAnswer && (
          <p className="mt-2 text-[13px] text-ink-soft">
            你当时写的是
            <span className="mx-1 rounded-md bg-white/80 px-2 py-0.5 font-semibold text-ink">
              {item.studentAnswer}
            </span>
          </p>
        )}

        <p className="mt-4 text-[18px] font-bold leading-snug text-ink">
          {current.prompt}
        </p>
        <p className="mt-1 text-[12px] text-ink-soft">可以选多个</p>

        <div className="mt-3 space-y-2.5">
          {current.options.map((option) => (
            <MultiSelectOption
              key={option.id}
              label={option.text}
              selected={selected.includes(option.id)}
              onClick={() =>
                setSelected((prev) =>
                  toggleProbeOption(
                    { ...current, selectedOptionIds: prev },
                    option.id,
                  ),
                )
              }
            />
          ))}
        </div>

        <div className="mt-4 space-y-2">
          <PrimaryButton
            onClick={() => save("answered")}
            disabled={selected.length === 0}
            loading={busy}
          >
            {doneCount + 1 === paperProbes.length ? "完成这次探索" : "下一条线索"}
            <ArrowRight size={17} />
          </PrimaryButton>
          <button
            type="button"
            onClick={() => save("skipped")}
            disabled={busy}
            className="w-full py-1.5 text-center text-[13px] font-semibold text-ink-soft"
          >
            这道题先跳过
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => router.push("/dashboard")}
        className="mt-4 flex w-full items-center justify-center gap-1 py-2 text-[12.5px] text-ink-soft"
      >
        <Search size={13} /> 稍后继续，先回主看板
      </button>
    </AppLayout>
  );
}
