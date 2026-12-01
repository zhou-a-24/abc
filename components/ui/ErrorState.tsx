import { AlertCircle } from "lucide-react";

export function ErrorState({
  title = "这条线索暂时读不出来",
  description = "可以重拍一张，或者手动补录错题，流程仍然可以继续。",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[24px] border border-[#F3CBBD] bg-[#FBE4DC]/80 px-6 py-7 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-[#C06A50]">
        <AlertCircle size={22} />
      </div>
      <p className="text-[16px] font-semibold text-ink">{title}</p>
      <p className="max-w-[260px] text-[13px] leading-relaxed text-ink-soft">
        {description}
      </p>
      {action}
    </div>
  );
}
