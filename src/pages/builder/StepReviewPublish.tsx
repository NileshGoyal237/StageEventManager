import { useMemo } from 'react';
import { addMinutesIso } from '@/api/mockStore';
import type {
  EventRecord,
  HallRecord,
  SessionRecord,
  TeamMemberRecord,
} from '@/api/types';
import { Button, StatusPill } from '@/components/ui';
import { formatTimeHHMM } from '@/utils/time';
import { findHallOverlaps } from './StepSessions';

export interface StepReviewPublishProps {
  event: EventRecord;
  halls: HallRecord[];
  sessions: SessionRecord[];
  members: TeamMemberRecord[];
  onPublish: () => Promise<void>;
  publishing: boolean;
}

export function StepReviewPublish({
  event,
  halls,
  sessions,
  members,
  onPublish,
  publishing,
}: StepReviewPublishProps) {
  const totalSeats = useMemo(
    () => halls.reduce((sum, h) => sum + h.total_seats, 0),
    [halls],
  );

  const timeRange = useMemo(() => {
    if (sessions.length === 0) return 'No sessions';
    const sorted = [...sessions].sort(
      (a, b) =>
        Date.parse(a.estimated_start_time) - Date.parse(b.estimated_start_time),
    );
    const first = formatTimeHHMM(sorted[0].estimated_start_time);
    const lastSession = sorted[sorted.length - 1];
    const last = formatTimeHHMM(
      addMinutesIso(lastSession.estimated_start_time, lastSession.duration_minutes),
    );
    return `${first} – ${last}`;
  }, [sessions]);

  const overlaps = useMemo(() => findHallOverlaps(sessions), [sessions]);

  const checks = [
    { label: 'At least 1 hall configured', pass: halls.length >= 1 },
    { label: 'At least 1 session scheduled', pass: sessions.length >= 1 },
    { label: 'No overlap errors inside a hall', pass: overlaps.size === 0 },
    { label: 'Organising team present', pass: members.length >= 1 },
  ];

  const allPass = checks.every((c) => c.pass);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-sand rounded-lg p-5 border border-ink-25">
          <p className="type-eyebrow text-ink-45">HALLS & SEATS</p>
          <p className="mt-1 text-numeric-lg text-ink tabular-nums">
            {halls.length} / {totalSeats}
          </p>
          <p className="mt-1 text-caption text-ink-60">Halls and total capacity</p>
        </div>

        <div className="bg-sand rounded-lg p-5 border border-ink-25">
          <p className="type-eyebrow text-ink-45">SESSIONS</p>
          <p className="mt-1 text-numeric-lg text-ink tabular-nums">
            {sessions.length}
          </p>
          <p className="mt-1 text-caption text-ink-60">Scheduled programme items</p>
        </div>

        <div className="bg-sand rounded-lg p-5 border border-ink-25">
          <p className="type-eyebrow text-ink-45">RUN WINDOW</p>
          <p className="mt-1 text-card-title text-ink tabular-nums">{timeRange}</p>
          <p className="mt-1 text-caption text-ink-60">{event.timezone}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6 items-start">
        <section aria-label="Publish readiness checklist">
          <p className="type-eyebrow text-ink-45 mb-3">READINESS CHECKLIST</p>
          <div className="rounded-lg border border-ink-25 bg-bg overflow-hidden">
            {checks.map((item, idx) => (
              <div
                key={item.label}
                className={`min-h-[52px] px-4 py-2.5 flex items-center justify-between gap-3 ${
                  idx < checks.length - 1 ? 'border-b border-ink-15' : ''
                }`}
              >
                <span className="text-body text-ink">{item.label}</span>
                <StatusPill variant={item.pass ? 'pass' : 'fail'} />
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-4 bg-sand rounded-lg p-5 border border-ink-25">
          <div>
            <p className="type-eyebrow text-ink-45">READY TO GO LIVE</p>
            <p className="mt-1 text-card-title text-ink">{event.name}</p>
            <p className="mt-0.5 text-caption text-ink-60">
              {event.venue_name || 'Venue'} · {event.start_date}
            </p>
          </div>
          <Button
            variant="primary"
            fullWidth
            disabled={!allPass || publishing}
            onClick={() => void onPublish()}
          >
            {publishing ? 'Publishing...' : 'Publish event'}
          </Button>
        </div>
      </div>
    </div>
  );
}
