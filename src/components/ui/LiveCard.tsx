export interface LiveCardProps {
  hallCode: string;
  hallName: string;
  title: string;
  startedMinutesAgo: number;
  progressPercent: number;
}

export function LiveCard({
  hallCode,
  hallName,
  title,
  startedMinutesAgo,
  progressPercent,
}: LiveCardProps) {
  const clampedProgress = Math.min(100, Math.max(4, progressPercent));
  const startedLabel =
    startedMinutesAgo <= 0 ? 'Just started' : `Started ${startedMinutesAgo} min ago`;

  return (
    <article className="bg-ink text-on-ink rounded-lg border border-ink p-5 flex flex-col justify-between min-h-[156px] md:min-h-[172px]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className="w-[6px] h-[6px] rounded-pill bg-on-ink animate-live-dot shrink-0"
              aria-hidden="true"
            />
            <span className="type-eyebrow text-on-ink">NOW LIVE</span>
          </div>
          <span className="type-eyebrow text-on-ink-60">{hallCode}</span>
        </div>

        <h3 className="mt-3 text-card-title md:text-card-title-lg text-on-ink">
          {title}
        </h3>
        <p className="mt-1 text-caption text-on-ink-60">{hallName}</p>
      </div>

      <div className="mt-6">
        <p className="text-caption text-on-ink-60 tabular-nums">{startedLabel}</p>
        <div
          className="mt-2 h-[3px] w-full rounded-pill bg-on-ink-20 overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(clampedProgress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${title} progress`}
        >
          <div
            className="h-full rounded-pill bg-on-ink transition-[width] duration-base ease-editorial"
            style={{ width: `${clampedProgress}%` }}
          />
        </div>
      </div>
    </article>
  );
}
