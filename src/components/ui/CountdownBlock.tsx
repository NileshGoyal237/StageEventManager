import { splitCountdown } from '@/utils/time';

export interface CountdownBlockProps {
  remainingSeconds: number;
  liveText?: string;
  eyebrow?: string;
}

export function CountdownBlock({
  remainingSeconds,
  liveText,
  eyebrow = 'STARTS IN',
}: CountdownBlockProps) {
  if (remainingSeconds <= 0 && liveText) {
    return (
      <section
        aria-live="polite"
        className="bg-ink text-on-ink rounded-lg border border-ink p-8 flex flex-col gap-2"
      >
        <div className="flex items-center gap-2">
          <span
            className="w-1.5 h-1.5 rounded-pill bg-on-ink animate-live-dot"
            aria-hidden="true"
          />
          <span className="type-eyebrow text-on-ink-60">LIVE NOW</span>
        </div>
        <p className="text-display md:text-display-xl text-on-ink">{liveText}</p>
      </section>
    );
  }

  const { days, hours, minutes, seconds } = splitCountdown(remainingSeconds);
  const units = [
    { label: 'DAYS', value: String(days).padStart(2, '0') },
    { label: 'HOURS', value: String(hours).padStart(2, '0') },
    { label: 'MINUTES', value: String(minutes).padStart(2, '0') },
    { label: 'SECONDS', value: String(seconds).padStart(2, '0') },
  ];

  return (
    <section
      aria-live="polite"
      className="bg-sand rounded-lg border border-ink-25 p-6 md:p-8"
    >
      <p className="type-eyebrow text-ink-45 mb-4">{eyebrow}</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-ink-25">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="py-3 sm:py-0 sm:px-4 first:sm:pl-0 last:sm:pr-0 flex flex-col items-start"
          >
            <span className="text-display md:text-countdown-xl text-ink tabular-nums">
              {unit.value}
            </span>
            <span className="mt-1 type-eyebrow text-ink-45">{unit.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
