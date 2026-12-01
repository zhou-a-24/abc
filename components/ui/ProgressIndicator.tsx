export function ProgressIndicator({
  current,
  labels = ["拍卷", "确认", "小侦探"],
}: {
  current: 1 | 2 | 3;
  labels?: string[];
}) {
  return (
    <div className="flex items-center gap-2 text-[13px] font-semibold">
      {labels.map((label, index) => {
        const step = index + 1;
        const active = step === current;
        const done = step < current;
        return (
          <div key={label} className="flex items-center gap-2">
            <span
              className={
                active
                  ? "text-action"
                  : done
                    ? "text-forest"
                    : "text-ink-soft/60"
              }
            >
              {done ? "✓" : `0${step}`} {label}
            </span>
            {index < labels.length - 1 && (
              <span className="h-px w-4 bg-ink/15" aria-hidden />
            )}
          </div>
        );
      })}
    </div>
  );
}
