"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

export function NavigationHeader({
  title,
  onBack,
  backHref,
  right,
  hideBack = false,
}: {
  title: string;
  onBack?: () => void;
  backHref?: string;
  right?: React.ReactNode;
  hideBack?: boolean;
}) {
  const router = useRouter();
  return (
    <header className="flex h-14 items-center justify-between">
      <div className="flex min-w-0 items-center gap-1">
        {!hideBack && (
          <button
            type="button"
            aria-label="返回"
            onClick={() => (onBack ? onBack() : backHref ? router.push(backHref) : router.back())}
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-ink transition active:scale-95 active:bg-white/50"
          >
            <ChevronLeft size={24} strokeWidth={2.4} />
          </button>
        )}
        <h1 className="truncate text-[20px] font-bold tracking-tight text-ink">{title}</h1>
      </div>
      {right}
    </header>
  );
}
