"use client";

import { Check } from "lucide-react";

export function MultiSelectOption({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex min-h-[54px] w-full items-center gap-3 rounded-[20px] border px-4 text-left text-[17px] font-medium transition active:scale-[0.99] ${
        selected
          ? "border-[#BFE0D1] bg-[#E3F1E9] text-ink shadow-[inset_0_0_0_1px_rgba(101,173,145,0.25)]"
          : "border-white/80 bg-white/72 text-ink/90"
      }`}
    >
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition ${
          selected
            ? "border-action bg-action text-white"
            : "border-ink/20 bg-white/60 text-transparent"
        }`}
        aria-hidden
      >
        <Check size={15} strokeWidth={3} />
      </span>
      {label}
    </button>
  );
}
