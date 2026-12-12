export interface BreakCardProps {
  hallCode: string;
  hallName: string;
  title: string;
  resumesAtLabel: string;
  remainingLabel: string;
  progressPercent: number;
}

export function BreakCard({
  hallCode,
  hallName,
  title,
  resumesAtLabel,
  remainingLabel,
  progressPercent,
}: BreakCardProps) {
  const clampedProgress = Math.min(100, Math.max(4, progressPercent));

  return (
    <article className="bg-sand text-on-sand rounded-lg border border-ink-25 p-5 flex flex-col justify-between min-h-[156px] md:min-h-[172px]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className="w-[6px] h-[6px] rounded-pill bg-ink animate-live-dot shrink-0"
              aria-hidden="true"
            />
            <span className="type-eyebrow text-ink">ON BREAK</span>
          </div>
          <span className="type-eyebrow text-ink-45">{hallCode}</span>
        </div>

        <h3 className="mt-3 text-card-title md:text-card-title-lg text-ink">
          {title}
        </h3>
        <p className="mt-1 text-caption text-ink-60">{hallName}</p>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between gap-3 text-caption tabular-nums">
          <span className="text-ink-60">Resumes at {resumesAtLabel}</span>
          <span className="font-medium text-ink" aria-live="polite">
            {remainingLabel}
          </span>
        </div>
        <div
          className="mt-2 h-[3px] w-full rounded-pill bg-ink-15 overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(clampedProgress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${title} remaining`}
        >
          <div
            className="h-full rounded-pill bg-ink transition-[width] duration-base ease-editorial"
            style={{ width: `${clampedProgress}%` }}
          />
        </div>
      </div>
    </article>
  );
}
