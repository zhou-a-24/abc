"use client";

import { X } from "lucide-react";

export function Sheet({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-end" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="关闭"
        onClick={onClose}
        className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]"
      />
      <div className="relative z-10 max-h-[82%] w-full overflow-y-auto rounded-t-[28px] border-t border-white/80 bg-[#FFFCF4]/98 px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-4 shadow-[0_-18px_40px_-20px_rgba(41,72,61,0.4)]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/15" />
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-ink-soft"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-3 text-[14px] leading-relaxed text-ink/85">{children}</div>
        {footer && <div className="mt-5">{footer}</div>}
      </div>
    </div>
  );
}
