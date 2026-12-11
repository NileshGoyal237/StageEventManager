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
    ? 'bg-sand rounded-sm px-2 my-1'
    : hasBottomBorder
      ? 'border-b border-ink-15'
      : '';

  const textOpacityClass = isDone
    ? 'opacity-50'
    : isCancelled
      ? 'opacity-60'
      : '';

  return (
    <div
      className={`min-h-[52px] py-2 grid grid-cols-[56px_1fr_auto] items-center gap-3 transition-colors duration-fast ease-editorial ${rowClasses}`}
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
    <div>
      <div className="grid grid-cols-[56px_1fr_auto] items-center gap-3 pb-2 border-b border-ink-15 type-eyebrow text-ink-45">
        <span>TIME</span>
        <span>SESSION</span>
        <span className="text-right">STATUS</span>
      </div>

      {sessions.length === 0 ? (
        <div className="py-8 text-caption text-ink-60">{emptyMessage}</div>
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
