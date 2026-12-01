"use client";

import type { PracticeQuestion } from "@/lib/domain/types";

export function PracticeQuestionCard({
  question,
  revealed,
  onOpenKnowledge,
}: {
  question: PracticeQuestion;
  revealed: boolean;
  onOpenKnowledge?: () => void;
}) {
  return (
    <div className="rounded-[22px] border border-white/80 bg-white/78 p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E7F2EB] text-[14px] font-bold text-action">
          {question.index}
        </span>
        <div className="min-w-0 flex-1">
          <p className="english-stem">{question.stem}</p>
          {question.options && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[17px] text-ink/85">
              {question.options.map((option, index) => (
                <span key={option}>
                  {String.fromCharCode(65 + index)}. {option}
                </span>
              ))}
            </div>
          )}
          {revealed ? (
            <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#E0F0E8] px-3 py-1 text-[14px] font-bold text-action">
              参考答案：{question.answerDisplay}
            </p>
          ) : (
            <p className="mt-2 text-[12.5px] text-ink-soft">
              先自己想一想，答案在最下面
            </p>
          )}
        </div>
      </div>
      {onOpenKnowledge && (
        <button
          type="button"
          onClick={onOpenKnowledge}
          className="mt-2 text-[12px] font-semibold text-action/80"
        >
          忘记规则？回知识卡看一眼 ›
        </button>
      )}
    </div>
  );
}
