import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchEventStatus } from '@/api/client';
import type { HallStatus } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { AttendeeShell } from '@/components/layout/AttendeeShell';
import {
  AnnouncementBar,
  BreakCard,
  Button,
  EmptyState,
  FilterChip,
  HallCard,
  LiveCard,
  PageSkeleton,
  ScheduleTable,
  SectionHeader,
  StatusPill,
  UpNextCard,
} from '@/components/ui';
import { formatMMSS, formatTimeHHMM, useSyncedServerNow } from '@/utils/time';

type ScheduleFilter =
  | { type: 'ALL' }
  | { type: 'HALL'; hallId: string }
  | { type: 'CATEGORY'; category: string };

function renderStageCard(hall: HallStatus, nowMs: number) {
  if (hall.current_state === 'BREAK' && hall.current_break) {
    const startMs = Date.parse(hall.current_break.started_at);
    const resumeMs = Date.parse(hall.current_break.resumes_at);
    const totalSec = Math.max(1, (resumeMs - startMs) / 1000);
    const remainingSec = Math.max(0, (resumeMs - nowMs) / 1000);
    const elapsedSec = Math.max(0, (nowMs - startMs) / 1000);
    const progressPercent = (elapsedSec / totalSec) * 100;

    return (
      <BreakCard
        hallCode={hall.code}
        hallName={hall.name}
        title={hall.current_break.title}
        resumesAtLabel={formatTimeHHMM(hall.current_break.resumes_at)}
        remainingLabel={`${formatMMSS(remainingSec)} left`}
        progressPercent={progressPercent}
      />
    );
  }

  if (hall.current_state === 'LIVE' && hall.current_session) {
    const startMs = Date.parse(hall.current_session.started_at);
    const elapsedMinutes = Math.max(0, Math.floor((nowMs - startMs) / 60000));
    const durationMinutes = Math.max(1, hall.current_session.duration_minutes);
    const progressPercent = (elapsedMinutes / durationMinutes) * 100;

    return (
      <LiveCard
        hallCode={hall.code}
        hallName={hall.name}
        title={hall.current_session.title}
        startedMinutesAgo={elapsedMinutes}
        progressPercent={progressPercent}
      />
    );
  }

  return (
    <article className="bg-sand rounded-lg border border-ink-25 p-5 flex flex-col justify-between min-h-[156px] md:min-h-[172px]">
      <div className="flex items-center justify-between gap-3">
        <span className="type-eyebrow text-ink-45">STANDBY</span>
        <span className="type-eyebrow text-ink-45">{hall.code}</span>
      </div>
      <div>
        <h3 className="text-card-title md:text-card-title-lg text-ink">
          {hall.name}
        </h3>
        <p className="mt-1 text-caption text-ink-60">No session live right now</p>
      </div>
    </article>
  );
}

export function PublicEventPage() {
  const { eventId = 'annual-cultural-fest-2026' } = useParams<{ eventId: string }>();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const scenario: 'live' | 'break' =
    searchParams.get('state') === 'break' ? 'break' : 'live';
  const freezeClock = searchParams.get('static') === '1';

  const [filter, setFilter] = useState<ScheduleFilter>({ type: 'ALL' });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['event-status', eventId, scenario],
    queryFn: () => fetchEventStatus(eventId, scenario),
    refetchInterval: 5000,
  });

  const nowMs = useSyncedServerNow(data?.server_time, freezeClock);

  const filteredSessions = useMemo(() => {
    if (!data) return [];
    if (filter.type === 'ALL') return data.sessions;
    if (filter.type === 'HALL') {
      return data.sessions.filter((s) => s.hall_id === filter.hallId);
    }
    return data.sessions.filter((s) => s.category === filter.category);
  }, [data, filter]);

  const upNextMinutes = useMemo(() => {
    if (!data?.up_next) return 0;
    const startMs = Date.parse(data.up_next.estimated_start_time);
    return Math.max(0, Math.ceil((startMs - nowMs) / 60000));
  }, [data?.up_next, nowMs]);

  if (isLoading && !data) {
    return (
      <AttendeeShell eventId={eventId} eventName="Loading event...">
        <PageSkeleton />
      </AttendeeShell>
    );
  }

  if (isError || !data) {
    return (
      <AttendeeShell eventId={eventId} eventName="Samaaroh">
        <main className="max-w-container mx-auto px-5 md:px-10 py-10">
          <p className="type-eyebrow text-ink-45">CONNECTION ISSUE</p>
          <p className="mt-2 text-body text-ink-60">
            Unable to load live event status right now.
          </p>
          <Button variant="primary" className="mt-4" onClick={() => void refetch()}>
            Retry
          </Button>
        </main>
      </AttendeeShell>
    );
  }

  if (data.event.status === 'DRAFT') {
    return (
      <AttendeeShell eventId={eventId} eventName={data.event.name}>
        <main className="max-w-container mx-auto px-5 md:px-10 py-12">
          <EmptyState
            eyebrow="NOT PUBLISHED"
            message="This event guide has not been published by the organisers yet."
          />
        </main>
      </AttendeeShell>
    );
  }

  if (data.event.status === 'CANCELLED') {
    return (
      <AttendeeShell eventId={eventId} eventName={data.event.name}>
        <main className="max-w-container mx-auto px-5 md:px-10 py-12">
          <EmptyState
            eyebrow="EVENT CANCELLED"
            message="This event has been cancelled by the organisers."
          />
        </main>
      </AttendeeShell>
    );
  }

  const isClosed = data.event.status === 'CLOSED';
  const isPublishedNotLive = data.event.status === 'PUBLISHED';
  const showPersonalInvite = !freezeClock && !isClosed && !user;
  const desktopLiveGridCols =
    data.halls.length >= 3
      ? 'md:grid-cols-2 xl:grid-cols-3'
      : data.halls.length === 1 && data.up_next
        ? 'md:grid-cols-[1.45fr_1fr]'
        : 'md:grid-cols-2';

  const personalInviteCard = showPersonalInvite ? (
    <section
      aria-label="Personal schedule invitation"
      className="bg-sand rounded-lg px-5 py-4 border border-ink-25 flex flex-col gap-3"
    >
      <div>
        <p className="type-eyebrow text-ink-45">PERSONAL SCHEDULE</p>
        <p className="mt-1 text-body text-ink">
          Pick the sessions you care about for live countdowns and targeted notices.
        </p>
      </div>
      <Link
        to={`/login?event=${encodeURIComponent(eventId)}`}
        className="min-h-touch h-[44px] px-5 rounded-md bg-ink text-on-ink border border-ink text-button inline-flex items-center justify-center shrink-0 no-underline hover:opacity-90 transition-opacity duration-fast"
      >
        Track my sessions
      </Link>
    </section>
  ) : null;

  return (
    <AttendeeShell eventId={eventId} eventName={data.event.name}>
      <main className="w-full max-w-container mx-auto px-5 md:px-10 pt-4 md:pt-6">
        {isClosed && (
          <div className="mb-5 bg-sand rounded-lg px-4 py-3 border border-ink-25 flex items-center justify-between gap-3">
            <span className="text-caption text-ink">
              This event has concluded. Showing the final schedule summary.
            </span>
            <StatusPill variant="closed" />
          </div>
        )}

        {isPublishedNotLive && (
          <div className="mb-5 bg-sand rounded-lg px-4 py-3 border border-ink-25 flex items-center justify-between gap-3">
            <span className="text-caption text-ink">
              Published schedule · Planned timings shown ahead of event start.
            </span>
            <StatusPill variant="published" />
          </div>
        )}

        {(data.announcements.length > 0 || data.event.venue_name) && (
          <div className="mb-5 md:mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 max-w-full">
              {data.announcements.length > 0 && (
                <AnnouncementBar announcements={data.announcements} />
              )}
            </div>
            {data.event.venue_name && (
              <p className="hidden md:block type-eyebrow text-ink-45 shrink-0">
                {data.event.venue_name}
                {data.event.start_date ? ` · ${data.event.start_date}` : ''}
              </p>
            )}
          </div>
        )}

        {/* Hero + Live / Break Cards + Up Next */}
        <section aria-labelledby="live-programme-heading">
          <p className="type-eyebrow text-ink-45">THE LIVE PROGRAMME</p>

          <div className="mt-[6px] md:mt-2 flex items-baseline justify-between gap-4">
            <h1
              id="live-programme-heading"
              className="text-display md:text-display-xl text-ink"
            >
              On stage now
            </h1>
            <div className="hidden md:inline-flex items-center gap-[6px] shrink-0">
              <span
                className="w-[5px] h-[5px] rounded-pill bg-ink"
                aria-hidden="true"
              />
              <span className="type-eyebrow text-ink-45">
                {data.halls.length} {data.halls.length === 1 ? 'HALL' : 'HALLS'} · LOCAL TIME
              </span>
            </div>
          </div>

          {/* Mobile swipeable live cards */}
          <div className="mt-4 md:hidden">
            <div className="-mx-5 px-5 scroll-px-5 flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar">
              {data.halls.map((hall) => (
                <div
                  key={hall.id}
                  className="flex-none w-[calc(100%-36px)] snap-start"
                >
                  {renderStageCard(hall, nowMs)}
                </div>
              ))}
            </div>
            {data.halls.length > 1 && (
              <div className="mt-[10px] flex items-center gap-2">
                <span
                  className="w-[14px] h-[2px] rounded-pill bg-ink"
                  aria-hidden="true"
                />
                <span className="type-eyebrow text-ink-45">SWIPE FOR HALLS</span>
              </div>
            )}
          </div>

          {/* Desktop side-by-side live cards */}
          <div className={`hidden md:grid ${desktopLiveGridCols} md:gap-4 mt-5`}>
            {data.halls.map((hall) => (
              <div key={hall.id}>{renderStageCard(hall, nowMs)}</div>
            ))}
            {data.halls.length === 1 && data.up_next && (
              <UpNextCard
                title={data.up_next.title}
                hallName={data.up_next.hall_name}
                startTimeLabel={formatTimeHHMM(data.up_next.estimated_start_time)}
                startsInMinutes={upNextMinutes}
              />
            )}
          </div>

          {data.up_next && (
            <div className={`mt-3 md:mt-4 ${data.halls.length === 1 ? 'md:hidden' : ''}`}>
              <UpNextCard
                title={data.up_next.title}
                hallName={data.up_next.hall_name}
                startTimeLabel={formatTimeHHMM(data.up_next.estimated_start_time)}
                startsInMinutes={upNextMinutes}
              />
            </div>
          )}
        </section>

        {/* Schedule (2fr) + Where to sit (1fr) */}
        <div className="mt-8 md:mt-10 grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-8 lg:gap-10 items-start">
          <section aria-labelledby="schedule-heading">
            <SectionHeader
              eyebrow="01 / WHAT'S ON"
              title="Schedule"
              titleId="schedule-heading"
              className="mb-4"
            />

            <div
              className="flex flex-wrap items-center gap-2 mb-4"
              role="group"
              aria-label="Filter schedule"
            >
              <FilterChip
                active={filter.type === 'ALL'}
                variant="plain"
                onClick={() => setFilter({ type: 'ALL' })}
              >
                All
              </FilterChip>

              {data.halls.map((hall) => (
                <FilterChip
                  key={hall.id}
                  active={filter.type === 'HALL' && filter.hallId === hall.id}
                  variant="hall"
                  onClick={() => setFilter({ type: 'HALL', hallId: hall.id })}
                >
                  {hall.name}
                </FilterChip>
              ))}

              {data.categories.map((category) => (
                <FilterChip
                  key={category}
                  active={
                    filter.type === 'CATEGORY' && filter.category === category
                  }
                  variant="plain"
                  onClick={() => setFilter({ type: 'CATEGORY', category })}
                >
                  {category}
                </FilterChip>
              ))}
            </div>

            <ScheduleTable sessions={filteredSessions} />
          </section>

          <section aria-labelledby="where-to-sit-heading" className="lg:sticky lg:top-6">
            <SectionHeader
              eyebrow="02 / FIND A SEAT"
              title="Where to sit"
              titleId="where-to-sit-heading"
              className="mb-4"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3 md:gap-4">
              {data.halls.map((hall) => (
                <HallCard key={hall.id} hall={hall} />
              ))}
            </div>

            {personalInviteCard && (
              <div className="hidden lg:block mt-4">{personalInviteCard}</div>
            )}

            <div className="hidden lg:flex mt-4 rounded-lg border border-ink-25 bg-bg p-5 flex-col gap-2">
              <p className="type-eyebrow text-ink-45">EVENT GUIDE</p>
              <p className="text-body-medium text-ink">{data.event.name}</p>
              {data.event.venue_name && (
                <p className="text-caption text-ink-60">{data.event.venue_name}</p>
              )}
              <div className="pt-2 border-t border-ink-15 flex items-center justify-between text-caption text-ink-60 tabular-nums">
                <span>{data.sessions.filter((s) => !s.is_break).length} sessions</span>
                <span>{data.event.timezone}</span>
              </div>
            </div>
          </section>
        </div>

        {/* Soft login banner for attendees on mobile/tablet (omitted in ?static=1 reference mode) */}
        {personalInviteCard && (
          <div className="lg:hidden mt-8">{personalInviteCard}</div>
        )}
      </main>
    </AttendeeShell>
  );
}
