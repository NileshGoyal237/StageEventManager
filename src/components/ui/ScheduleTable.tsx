import type { ScheduleSession } from '@/api/types';
import { formatTimeHHMM } from '@/utils/time';
import { StatusPill, type StatusPillVariant } from './StatusPill';

export interface ScheduleRowProps {
  session: ScheduleSession;
  hasBottomBorder?: boolean;
}

const STATUS_TO_PILL: Record<ScheduleSession['status'], StatusPillVariant> = {
  DONE: 'done',
  LIVE: 'live',
  UPCOMING: 'upcoming',
  CANCELLED: 'cancelled',
};

export function ScheduleRow({
  session,
  hasBottomBorder = true,
}: ScheduleRowProps) {
  const isLive = session.status === 'LIVE';
  const isDone = session.status === 'DONE';
  const isCancelled = session.status === 'CANCELLED';

  const rowClasses = isLive
    ? 'bg-sand border border-ink-25 rounded-sm mx-2 my-1.5 px-3'
    : hasBottomBorder
      ? 'px-4 md:px-5 border-b border-ink-15'
      : 'px-4 md:px-5';

  const textOpacityClass = isDone
    ? 'opacity-50'
    : isCancelled
      ? 'opacity-60'
      : '';

  return (
    <div
      className={`min-h-[56px] py-2.5 grid grid-cols-[56px_1fr_auto] md:grid-cols-[64px_1.5fr_110px_64px_auto] items-center gap-3 md:gap-4 transition-colors duration-fast ease-editorial ${rowClasses}`}
    >
      <div
        className={`text-body tabular-nums text-ink ${textOpacityClass}`}
      >
        {formatTimeHHMM(session.estimated_start_time)}
      </div>

      <div className={`min-w-0 ${textOpacityClass}`}>
        <p
          className={`text-body-medium text-ink truncate ${
            isCancelled ? 'line-through' : ''
          }`}
        >
          {session.title}
        </p>
        <p className="text-caption text-ink-60 truncate">{session.hall_name}</p>
      </div>

      <div className={`hidden md:block text-caption text-ink-60 truncate ${textOpacityClass}`}>
        {session.category}
      </div>

      <div className={`hidden md:block text-caption text-ink-60 tabular-nums ${textOpacityClass}`}>
        {session.duration_minutes} min
      </div>

      <div className={`justify-self-end ${isDone ? 'opacity-70' : isCancelled ? 'opacity-80' : ''}`}>
        <StatusPill variant={STATUS_TO_PILL[session.status]} />
      </div>
    </div>
  );
}

export interface ScheduleTableProps {
  sessions: ScheduleSession[];
  emptyMessage?: string;
}

export function ScheduleTable({
  sessions,
  emptyMessage = 'No sessions match this filter.',
}: ScheduleTableProps) {
  return (
    <div className="rounded-lg border border-ink-25 bg-bg overflow-hidden">
      <div className="px-4 md:px-5 py-3 grid grid-cols-[56px_1fr_auto] md:grid-cols-[64px_1.5fr_110px_64px_auto] items-center gap-3 md:gap-4 border-b border-ink-25 bg-sand-50 type-eyebrow text-ink-45">
        <span>TIME</span>
        <span>SESSION</span>
        <span className="hidden md:block">CATEGORY</span>
        <span className="hidden md:block">LENGTH</span>
        <span className="text-right">STATUS</span>
      </div>

      {sessions.length === 0 ? (
        <div className="px-4 md:px-5 py-8 text-caption text-ink-60">{emptyMessage}</div>
      ) : (
        <div role="list">
          {sessions.map((session, index) => {
            const nextSession = sessions[index + 1];
            const isCurrentLive = session.status === 'LIVE';
            const isNextLive = nextSession?.status === 'LIVE';
            const isLast = index === sessions.length - 1;
            const showBorder = !isCurrentLive && !isNextLive && !isLast;

            return (
              <div key={session.id} role="listitem">
                <ScheduleRow session={session} hasBottomBorder={showBorder} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
