import type { HallStatus } from '@/api/types';
import { SeatBar } from './SeatBar';
import { StatusPill, type StatusPillVariant } from './StatusPill';

export interface HallCardProps {
  hall: HallStatus;
}

function getHallPillVariant(hall: HallStatus): StatusPillVariant {
  if (hall.is_closed) return 'closed';
  const pct =
    hall.total_seats > 0 ? (hall.occupied_seats / hall.total_seats) * 100 : 0;
  if (pct >= 100 || hall.open_seats <= 0) return 'full';
  if (pct >= 70) return 'fillingFast';
  return 'available';
}

export function HallCard({ hall }: HallCardProps) {
  const occupiedPercent =
    hall.total_seats > 0
      ? Math.round((hall.occupied_seats / hall.total_seats) * 100)
      : 0;
  const pillVariant = getHallPillVariant(hall);

  return (
    <article
      className={`bg-sand rounded-lg border border-ink-25 p-5 flex flex-col gap-3 ${
        hall.is_closed ? 'opacity-60' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="type-eyebrow text-ink-45">{hall.code}</span>
        <StatusPill variant={pillVariant} />
      </div>

      <div>
        <h3 className="text-card-title text-ink">{hall.name}</h3>
        <p className="mt-0.5 text-caption text-ink-60">{hall.location}</p>
      </div>

      <SeatBar
        occupiedSeats={hall.is_closed ? 0 : hall.occupied_seats}
        totalSeats={hall.total_seats}
        label={`${hall.name} occupancy`}
      />

      <div className="flex items-center justify-between gap-2 text-caption tabular-nums">
        <span className="font-medium text-ink">
          {hall.is_closed ? 'Hall closed' : `${hall.open_seats} seats open`}
        </span>
        <span className="text-ink-60">{occupiedPercent}% occupied</span>
      </div>
    </article>
  );
}
