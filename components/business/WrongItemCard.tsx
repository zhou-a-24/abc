"use client";

import { Check, Pencil, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { PaperItem } from "@/lib/domain/types";

export function WrongItemCard({
  item,
  onStatusChange,
  onEdit,
  compact = false,
}: {
  item: PaperItem;
  onStatusChange: (status: "confirmed" | "rejected") => void;
  onEdit: (patch: { questionText: string; studentAnswer: string; pointsLost: number | null }) => void;
  compact?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.questionText);
  const [answer, setAnswer] = useState(item.studentAnswer);
  const [points, setPoints] = useState(item.pointsLost === null ? "" : String(item.pointsLost));

  const rejected = item.confirmStatus === "rejected";

  return (
    <div
      className={`rounded-[22px] border p-4 transition ${
        rejected
          ? "border-white/60 bg-white/40 opacity-60"
          : item.confirmStatus === "confirmed" || item.confirmStatus === "corrected"
            ? "border-[#BFE0D1] bg-white/85"
            : "border-white/80 bg-white/70"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-[#F3F7F1] px-2 py-1 text-[12px] font-bold text-ink-soft">
            第{item.questionNo}题
          </span>
          {item.transcriptionConfidence === "low" && (
            <span className="rounded-full bg-[#FDF0D4] px-2 py-1 text-[11px] font-semibold text-[#8A6516]">
              识别不确定
            </span>
          )}
        </div>
        <span className="flex items-center gap-1 text-[12px] font-semibold text-[#C06A50]">
          老师标记
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FBE4DC] text-[14px] font-bold">
            {item.teacherMark || "×"}
          </span>
        </span>
      </div>

      {editing ? (
        <div className="mt-3 space-y-2">
          <label className="block text-[12px] font-semibold text-ink-soft">
            题干
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={2}
              className="mt-1 w-full rounded-xl border border-white/90 bg-white/85 px-3 py-2 text-[15px] outline-none focus:border-forest"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[12px] font-semibold text-ink-soft">
              孩子作答
              <input
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                className="mt-1 w-full rounded-xl border border-white/90 bg-white/85 px-3 py-2 text-[15px] outline-none focus:border-forest"
              />
            </label>
            <label className="block text-[12px] font-semibold text-ink-soft">
              明确失分
              <input
                value={points}
                inputMode="decimal"
                onChange={(event) => setPoints(event.target.value.replace(/[^\d.]/g, ""))}
                placeholder="可留空"
                className="mt-1 w-full rounded-xl border border-white/90 bg-white/85 px-3 py-2 text-[15px] outline-none focus:border-forest"
              />
            </label>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onEdit({
                  questionText: text,
                  studentAnswer: answer,
                  pointsLost: points === "" ? null : Number(points),
                });
                setEditing(false);
              }}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl bg-action text-[14px] font-semibold text-white"
            >
              <Check size={15} /> 保存修改
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-white/80 px-4 text-[14px] font-semibold text-ink-soft"
            >
              取消
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="english-stem mt-2.5">{item.questionText}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
            <span>
              孩子作答：
              <span className="font-semibold text-ink">
                {item.studentAnswer || "（空着）"}
              </span>
            </span>
            {item.pointsLost !== null && (
              <span>
                明确失分：
                <span className="font-semibold text-[#C06A50]">{item.pointsLost} 分</span>
              </span>
            )}
          </div>

          {!compact && (
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => onStatusChange("confirmed")}
                className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl text-[13px] font-semibold ${
                  item.confirmStatus === "confirmed"
                    ? "bg-action text-white"
                    : "bg-[#E7F2EB] text-action"
                }`}
              >
                <Check size={14} /> {item.confirmStatus === "confirmed" ? "已确认" : "确认"}
              </button>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl bg-white/85 text-[13px] font-semibold text-ink"
              >
                <Pencil size={14} /> 修改
              </button>
              <button
                type="button"
                onClick={() => onStatusChange("rejected")}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#FBEDE8] text-[13px] font-semibold text-[#B4553C]"
              >
                {rejected ? <X size={14} /> : <Trash2 size={14} />}
                {rejected ? "已移除" : "移除"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
