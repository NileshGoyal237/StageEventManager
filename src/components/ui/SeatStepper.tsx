import { Button } from './Button';

export interface SeatStepperProps {
  occupiedSeats: number;
  totalSeats: number;
  isClosed: boolean;
  onAdjustOccupied: (delta: number) => void;
  onSetOccupied: (value: number) => void;
  onToggleClosed: (closed: boolean) => void;
}

const DELTAS = [-10, -5, -1, 1, 5, 10];

export function SeatStepper({
  occupiedSeats,
  totalSeats,
  isClosed,
  onAdjustOccupied,
  onSetOccupied,
  onToggleClosed,
}: SeatStepperProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {DELTAS.slice(0, 3).map((d) => (
          <Button
            key={d}
            variant="ghost"
            className="px-3 min-w-[44px]"
            onClick={() => onAdjustOccupied(d)}
            disabled={isClosed}
            aria-label={`Decrease occupied seats by ${Math.abs(d)}`}
          >
            {d}
          </Button>
        ))}

        <input
          type="number"
          min={0}
          max={totalSeats}
          value={occupiedSeats}
          disabled={isClosed}
          onChange={(e) => {
            const parsed = Number.parseInt(e.target.value, 10);
            if (!Number.isNaN(parsed)) {
              onSetOccupied(Math.max(0, Math.min(totalSeats, parsed)));
            }
          }}
          aria-label="Occupied seats"
          className="h-[44px] w-20 px-3 rounded-md bg-bg border border-ink-25 text-center text-body-medium text-ink tabular-nums focus:outline-none focus:border-ink"
        />

        {DELTAS.slice(3).map((d) => (
          <Button
            key={d}
            variant="ghost"
            className="px-3 min-w-[44px]"
            onClick={() => onAdjustOccupied(d)}
            disabled={isClosed}
            aria-label={`Increase occupied seats by ${d}`}
          >
            +{d}
          </Button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-caption text-ink-60">Hall status</span>
        <button
          type="button"
          role="switch"
          aria-checked={!isClosed}
          onClick={() => onToggleClosed(!isClosed)}
          className={`min-h-touch px-3 py-1.5 rounded-pill inline-flex items-center gap-2 border transition-colors duration-fast ease-editorial ${
            isClosed
              ? 'bg-transparent border-ink-25 text-ink-60'
              : 'bg-ink border-ink text-on-ink'
          }`}
        >
          <span className="text-pill">{isClosed ? 'Closed' : 'Open'}</span>
        </button>
      </div>
    </div>
  );
}
