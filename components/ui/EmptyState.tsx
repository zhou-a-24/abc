import { Compass } from "lucide-react";

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[24px] border border-white/70 bg-white/55 px-6 py-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/80 text-action">
        {icon ?? <Compass size={22} />}
      </div>
      <p className="text-[16px] font-semibold text-ink">{title}</p>
      {description && (
        <p className="max-w-[260px] text-[13px] leading-relaxed text-ink-soft">
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
