"use client";

import { Database, Sparkles } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

export function DemoBadge() {
  const { mode, state } = useApp();

  const label =
    mode === "mock"
      ? "演示模式 · Mock 数据"
      : state?.aiMode === "mock"
        ? "真实数据库 · 示例转录"
        : null;

  if (!label) return null;

  return (
    <div className="pointer-events-none absolute bottom-3 left-1/2 z-30 -translate-x-1/2">
      <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/80 px-3 py-1 text-[11px] font-semibold text-ink-soft shadow-soft backdrop-blur-md">
        {mode === "mock" ? <Sparkles size={12} /> : <Database size={12} />}
        {label}
      </span>
    </div>
  );
}