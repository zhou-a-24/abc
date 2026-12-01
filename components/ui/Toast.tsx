"use client";

import { CheckCircle2, Info } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

export function Toast() {
  const { toast, error } = useApp();
  if (!toast && !error) return null;
  const isError = Boolean(error);
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-12 z-40 flex justify-center px-5">
      <div
        className={`flex max-w-[340px] items-start gap-2 rounded-2xl px-4 py-3 text-[13px] font-medium shadow-soft backdrop-blur-md ${
          isError ? "bg-[#FBEDE8]/95 text-[#8E452F]" : "bg-white/92 text-ink"
        }`}
        role="status"
      >
        {isError ? <Info size={16} /> : <CheckCircle2 size={16} className="text-action" />}
        <span>{error ?? toast}</span>
      </div>
    </div>
  );
}
