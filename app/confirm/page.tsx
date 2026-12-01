"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, ClipboardCheck, Plus, ShieldCheck } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { NavigationHeader } from "@/components/ui/NavigationHeader";
import { ProgressIndicator } from "@/components/ui/ProgressIndicator";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Toast } from "@/components/ui/Toast";
import { WrongItemCard } from "@/components/business/WrongItemCard";
import { useApp } from "@/components/providers/AppProvider";
import { causeTags } from "@/lib/config";
import type { ConfirmUpdate } from "@/lib/api/types";
import type { CauseTagId } from "@/lib/domain/types";

type Status = "confirmed" | "rejected" | "pending";

export default function ConfirmPage() {
  const router = useRouter();
  const { state, ready, api, refresh, setToast } = useApp();
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const [edits, setEdits] = useState<
    Record<string, { questionText: string; studentAnswer: string; pointsLost: number | null }>
  >({});
  const [initialized, setInitialized] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [manualNo, setManualNo] = useState("");
  const [manualCause, setManualCause] = useState<CauseTagId>("vocab");
  const [manualPoints, setManualPoints] = useState("");
  const [manualText, setManualText] = useState("");

  useEffect(() => {
    if (ready && !state?.family) router.replace("/login");
  }, [ready, state?.family, router]);

  const paper = useMemo(() => {
    if (!state) return null;
    const byDraft = state.draft
      ? state.papers.find((item) => item.id === state.draft?.paperId)
      : null;
    if (byDraft) return byDraft;
    return (
      state.papers.find(
        (item) =>
          item.status === "pending_confirm" ||
          item.status === "transcribe_failed" ||
          item.status === "transcribing",
      ) ??
      state.papers[0] ??
      null
    );
  }, [state]);

  const items = useMemo(
    () => state?.items.filter((item) => item.paperId === paper?.id) ?? [],
    [state, paper?.id],
  );

  useEffect(() => {
    if (!paper || initialized === paper.id) return;
    const next: Record<string, Status> = {};
    items.forEach((item) => {
      next[item.id] =
        item.confirmStatus === "rejected"
          ? "rejected"
          : item.confirmStatus === "pending"
            ? "pending"
            : "confirmed";
    });
    setStatuses(next);
    setInitialized(paper.id);
  }, [paper, items, initialized]);

  if (!ready || !state?.family) {
    return (
      <AppLayout>
        <PageSkeleton />
      </AppLayout>
    );
  }

  if (!paper) {
    return (
      <AppLayout>
        <NavigationHeader title="确认学习线索" backHref="/dashboard" />
        <EmptyState
          title="还没有等待确认的试卷"
          description="先拍一张老师批改过的英语卷，小侦探把线索找出来后再请你核对。"
          action={
            <div className="mt-2 w-full">
              <PrimaryButton onClick={() => router.push("/upload")}>去拍一张英语卷</PrimaryButton>
            </div>
          }
        />
      </AppLayout>
    );
  }

  const confirmedCount = Object.values(statuses).filter((value) => value === "confirmed").length;
  const pendingCount = Object.values(statuses).filter((value) => value === "pending").length;
  const alreadyConfirmed = paper.status === "confirmed";

  const submit = async (allCorrect = false) => {
    setBusy(true);
    try {
      const updates: ConfirmUpdate[] = items.map((item) => ({
        itemId: item.id,
        status:
          allCorrect || statuses[item.id] === "rejected"
            ? "rejected"
            : edits[item.id]
              ? "corrected"
              : "confirmed",
        ...(edits[item.id] ?? {}),
      }));
      const next = await api.confirmPaper(paper.id, updates, allCorrect);
      await refresh();
      if (allCorrect || confirmedCount === 0) {
        await api.generateReport();
        await refresh();
        router.push("/report");
      } else {
        const hasProbes = next.probes.some(
          (probe) => probe.paperId === paper.id && probe.status === "pending",
        );
        router.push(hasProbes ? "/detective" : "/report");
      }
    } catch (err) {
      setToast(err instanceof Error ? err.message : "保存失败，请重试");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppLayout>
      <Toast />
      <NavigationHeader title="确认学习线索" backHref="/dashboard" />
      <div className="mb-4 flex items-center justify-between">
        <ProgressIndicator current={2} />
        <span className="text-[11.5px] font-semibold text-ink-soft">家长确认</span>
      </div>

      <h2 className="page-title">请家长帮忙核对一下</h2>
      <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">
        小侦探只负责找出老师画出的标记，请确认题目和作答是否转录正确。
      </p>

      <div className="mt-4 rounded-[22px] border border-[#F0DCB0] bg-[#FDF3DC]/85 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/80 text-[#B57C3C]">
            <ClipboardCheck size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold text-ink">{paper.title}</p>
            <p className="mt-0.5 text-[12.5px] text-[#7A652F]">
              {alreadyConfirmed ? "已经确认过 · " : ""}
              {items.length} 道疑似错题 · 请逐条核对
            </p>
          </div>
          {paper.imageDataUrl && (
            <img
              src={paper.imageDataUrl}
              alt="试卷缩略图"
              className="h-12 w-12 rounded-xl object-cover"
            />
          )}
        </div>
        <p className="mt-2.5 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-[#7A652F]">
          <ShieldCheck size={13} className="mt-0.5 shrink-0" />
          没有确认的错题不会进入周报。若有遗漏，可以手动补录。
        </p>
      </div>

      <div className="mt-4 space-y-3">
        {items.length === 0 && (
          <EmptyState
            title="这份卷子没有发现错题"
            description="如果整张卷子全对，请明确确认；如果只是没识别出来，可以手动补录。"
          />
        )}
        {items.map((item) => (
          <WrongItemCard
            key={item.id}
            item={{
              ...item,
              questionText: edits[item.id]?.questionText ?? item.questionText,
              studentAnswer: edits[item.id]?.studentAnswer ?? item.studentAnswer,
              pointsLost:
                edits[item.id]?.pointsLost === undefined
                  ? item.pointsLost
                  : edits[item.id].pointsLost,
              confirmStatus:
                statuses[item.id] === "rejected"
                  ? "rejected"
                  : statuses[item.id] === "confirmed"
                    ? "confirmed"
                    : "pending",
            }}
            onStatusChange={(status) =>
              setStatuses((prev) => ({
                ...prev,
                [item.id]: status === "confirmed" ? "confirmed" : "rejected",
              }))
            }
            onEdit={(patch) => {
              setEdits((prev) => ({ ...prev, [item.id]: patch }));
              setStatuses((prev) => ({ ...prev, [item.id]: "confirmed" }));
            }}
          />
        ))}
      </div>

      {pendingCount > 0 && (
        <div className="mt-3">
          <SecondaryButton
            fullWidth
            onClick={() =>
              setStatuses((prev) => {
                const next = { ...prev };
                Object.keys(next).forEach((key) => {
                  if (next[key] === "pending") next[key] = "confirmed";
                });
                return next;
              })
            }
          >
            <CheckCheck size={16} /> 批量确认清晰的 {pendingCount} 条
          </SecondaryButton>
        </div>
      )}

      <div className="mt-3">
        {!showManual ? (
          <button
            type="button"
            onClick={() => setShowManual(true)}
            className="flex w-full items-center justify-center gap-1 py-2 text-[13px] font-semibold text-action"
          >
            <Plus size={15} /> 补充遗漏的错题
          </button>
        ) : (
          <div className="rounded-[20px] border border-white/80 bg-white/70 p-3.5">
            <p className="text-[13px] font-bold text-ink">手动补录一道错题</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                value={manualNo}
                onChange={(event) => setManualNo(event.target.value)}
                placeholder="题号，如 9"
                className="h-11 rounded-xl border border-white/90 bg-white/85 px-3 text-[14px] outline-none focus:border-forest"
              />
              <select
                value={manualCause}
                onChange={(event) => setManualCause(event.target.value as CauseTagId)}
                className="h-11 rounded-xl border border-white/90 bg-white/85 px-2 text-[14px] outline-none focus:border-forest"
              >
                {causeTags.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.name}
                  </option>
                ))}
              </select>
              <input
                value={manualPoints}
                onChange={(event) => setManualPoints(event.target.value.replace(/[^\d.]/g, ""))}
                placeholder="明确失分（可空）"
                className="h-11 rounded-xl border border-white/90 bg-white/85 px-3 text-[14px] outline-none focus:border-forest"
              />
              <input
                value={manualText}
                onChange={(event) => setManualText(event.target.value)}
                placeholder="题干（选填）"
                className="h-11 rounded-xl border border-white/90 bg-white/85 px-3 text-[14px] outline-none focus:border-forest"
              />
            </div>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowManual(false);
                  setManualNo("");
                  setManualText("");
                  setManualPoints("");
                }}
                className="min-h-[42px] flex-1 rounded-xl bg-white/80 text-[13px] font-semibold text-ink-soft"
              >
                取消
              </button>
              <PrimaryButton
                className="!min-h-[42px] !flex-1 !rounded-xl !text-[13px]"
                disabled={!manualNo.trim() || busy}
                onClick={async () => {
                  await api.addManualItem(paper.id, {
                    questionNo: manualNo.trim(),
                    causeTag: manualCause,
                    pointsLost: manualPoints === "" ? null : Number(manualPoints),
                    questionText: manualText,
                  });
                  await refresh();
                  setManualNo("");
                  setManualText("");
                  setManualPoints("");
                  setShowManual(false);
                  setToast("已补录，记得确认这一条");
                }}
              >
                添加
              </PrimaryButton>
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 space-y-3 pb-4">
        <PrimaryButton onClick={() => submit(false)} loading={busy} disabled={pendingCount > 0}>
          {pendingCount > 0 ? `还有 ${pendingCount} 条待核对` : "确认完成，交给小侦探"}
        </PrimaryButton>
        <button
          type="button"
          onClick={() => submit(true)}
          disabled={busy}
          className="w-full py-1 text-center text-[13px] font-semibold text-ink-soft underline decoration-ink/20 underline-offset-4"
        >
          试卷全对？请明确确认
        </button>
        <p className="text-center text-[11.5px] text-ink-soft/70">
          确认后把手机交给孩子，一起完成错题小侦探
        </p>
      </div>
    </AppLayout>
  );
}
