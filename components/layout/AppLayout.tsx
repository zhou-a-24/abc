import { StatusBar } from "@/components/layout/StatusBar";
import { DemoBadge } from "@/components/ui/DemoBadge";

export function AppLayout({
  children,
  hideStatusBar = false,
}: {
  children: React.ReactNode;
  hideStatusBar?: boolean;
}) {
  return (
    <div className="app-viewport">
      <div className="app-frame">
        {!hideStatusBar && <StatusBar />}
        <div
          className={
            hideStatusBar
              ? "absolute inset-0 overflow-y-auto overscroll-contain px-5 pb-8 pt-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              : "app-scroll"
          }
        >
          {children}
        </div>
        <DemoBadge />
      </div>
    </div>
  );
}
