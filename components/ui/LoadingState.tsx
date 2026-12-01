import { Loader2 } from "lucide-react";

export function LoadingState({
  title = "正在读取线索…",
  description = "图片只用于识别批改标记，不会发送给其他人。",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="glass-card flex flex-col items-center gap-3 px-6 py-8 text-center">
      <Loader2 size={28} className="animate-spin text-action" />
      <p className="text-[17px] font-semibold text-ink">{title}</p>
      <p className="text-[13px] leading-relaxed text-ink-soft">{description}</p>
    </div>
  );
}
