import { BatteryMedium, Wifi } from "lucide-react";

export function StatusBar() {
  return (
    <div className="relative z-10 flex h-11 items-center justify-between px-6 pt-1 text-[12px] font-semibold text-ink">
      <span>9:41</span>
      <span className="flex items-center gap-1.5" aria-hidden>
        <Wifi size={14} strokeWidth={2.4} />
        <BatteryMedium size={17} strokeWidth={2.2} />
      </span>
    </div>
  );
}
