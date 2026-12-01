export function PageSkeleton() {
  return (
    <div className="animate-fade-in space-y-4 pt-14">
      <div className="h-7 w-40 rounded-full bg-white/50" />
      <div className="h-36 rounded-[24px] bg-white/45" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 rounded-[24px] bg-white/40" />
        <div className="h-24 rounded-[24px] bg-white/40" />
      </div>
      <div className="h-28 rounded-[24px] bg-white/35" />
    </div>
  );
}
