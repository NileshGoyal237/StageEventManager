export interface SeatBarProps {
  occupiedSeats: number;
  totalSeats: number;
  label?: string;
}

export function SeatBar({
  occupiedSeats,
  totalSeats,
  label = 'Hall occupancy',
}: SeatBarProps) {
  const ratio =
    totalSeats > 0
      ? Math.min(100, Math.max(0, (occupiedSeats / totalSeats) * 100))
      : 0;

  return (
    <div
      className="h-[3px] w-full rounded-pill bg-ink-15 overflow-hidden"
      role="progressbar"
      aria-valuenow={Math.round(ratio)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className="h-full rounded-pill bg-ink transition-[width] duration-base ease-editorial"
        style={{ width: `${ratio}%` }}
      />
    </div>
  );
}
