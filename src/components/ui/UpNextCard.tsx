export interface UpNextCardProps {
  title: string;
  hallName: string;
  startTimeLabel: string;
  startsInMinutes: number;
}

export function UpNextCard({
  title,
  hallName,
  startTimeLabel,
  startsInMinutes,
}: UpNextCardProps) {
  const countdownText =
    startsInMinutes <= 0 ? 'Now' : `${startsInMinutes} min`;

  return (
    <section
      aria-label="Up next"
      className="bg-sand rounded-lg border border-ink-25 px-5 py-4 flex items-center justify-between gap-4"
    >
      <div className="min-w-0">
        <p className="type-eyebrow text-ink-45">UP NEXT</p>
        <p className="mt-0.5 text-[16px] leading-[22px] font-semibold tracking-[-0.015em] md:text-card-title text-ink truncate">
          {title}
        </p>
        <p className="mt-0.5 text-caption text-ink-60 tabular-nums">
          {hallName} · {startTimeLabel}
        </p>
      </div>

      <div className="text-right shrink-0" aria-live="polite">
        <p className="type-eyebrow text-ink-45">STARTS IN</p>
        <p className="mt-0.5 text-[22px] leading-[26px] md:text-numeric-lg font-semibold text-ink tabular-nums">
          {countdownText}
        </p>
      </div>
    </section>
  );
}
