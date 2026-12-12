import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fetchMe } from '@/api/client';
import type { ScheduleSession } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { AttendeeShell } from '@/components/layout/AttendeeShell';
import {
  Button,
  CountdownBlock,
  EmptyState,
  PageSkeleton,
  SectionHeader,
  StatusPill,
  UpNextCard,
  type StatusPillVariant,
} from '@/components/ui';
import { formatTimeHHMM, useSyncedServerNow } from '@/utils/time';

const STATUS_PILL: Record<ScheduleSession['status'], StatusPillVariant> = {
  DONE: 'done',
  LIVE: 'live',
  UPCOMING: 'upcoming',
  CANCELLED: 'cancelled',
};

function findPersonalClashes(sessions: ScheduleSession[]): Set<string> {
  const clashes = new Set<string>();
  const active = sessions
    .filter((s) => s.status !== 'CANCELLED')
    .sort(
      (a, b) =>
        Date.parse(a.estimated_start_time) - Date.parse(b.estimated_start_time),
    );
  for (let i = 0; i < active.length; i++) {
    const a = active[i];
    const aEnd = Date.parse(a.estimated_start_time) + a.duration_minutes * 60000;
    for (let j = i + 1; j < active.length; j++) {
      const b = active[j];
      if (Date.parse(b.estimated_start_time) < aEnd) {
        clashes.add(a.id);
        clashes.add(b.id);
      }
    }
  }
  return clashes;
}

export function MySchedulePage() {
  const { eventId = 'annual-cultural-fest-2026' } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['me', eventId, user?.email],
    queryFn: () => fetchMe(eventId, user!),
    enabled: Boolean(user),
    refetchInterval: 5000,
  });

  const nowMs = useSyncedServerNow(data?.server_time);

  const selectedSessions = useMemo(() => {
    if (!data) return [];
    const set = new Set(data.selected_session_ids);
    return data.sessions
      .filter((s) => set.has(s.id))
      .sort(
        (a, b) =>
          Date.parse(a.estimated_start_time) -
          Date.parse(b.estimated_start_time),
      );
  }, [data]);

  const clashes = useMemo(
    () => findPersonalClashes(selectedSessions),
    [selectedSessions],
  );

  const participantNotices = useMemo(() => {
    if (!data || data.user.role !== 'PARTICIPANT') return [];
    return data.announcements.filter((a) => a.target === 'PARTICIPANTS');
  }, [data]);

  const nextUpcoming = useMemo(() => {
    return (
      selectedSessions.find(
        (s) => s.status === 'UPCOMING' && Date.parse(s.estimated_start_time) >= nowMs - 60000,
      ) ?? null
    );
  }, [selectedSessions, nowMs]);

  if (isLoading && !data) {
    return (
      <AttendeeShell eventId={eventId} eventName="My Schedule">
        <PageSkeleton />
      </AttendeeShell>
    );
  }

  if (isError || !data) {
    return (
      <AttendeeShell eventId={eventId} eventName="My Schedule">
        <main className="max-w-container mx-auto px-5 md:px-10 py-10">
          <p className="type-eyebrow text-ink-45">ERROR</p>
          <p className="mt-2 text-body text-ink-60">Could not load your schedule.</p>
          <Button variant="primary" className="mt-4" onClick={() => void refetch()}>
            Retry
          </Button>
        </main>
      </AttendeeShell>
    );
  }

  const singleSession = selectedSessions[0];
  const isSingleMode = data.selection_mode === 'SINGLE' && singleSession;

  return (
    <AttendeeShell
      eventId={eventId}
      eventName={data.event.name}
      footerLabel="MY PERSONAL SCHEDULE"
    >
      <main className="max-w-container mx-auto px-5 md:px-10 py-6 md:py-8 flex flex-col gap-8">
        {/* Top heading & Change interests */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow text-ink-45">
              {data.user.role === 'PARTICIPANT' ? 'PARTICIPANT PASS' : 'ATTENDEE GUIDE'}
            </p>
            <h1 className="mt-2 text-display md:text-display-xl text-ink">
              My schedule
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={`/e/${eventId}`}
              className="min-h-touch h-[44px] px-4 rounded-md border border-ink-25 text-button text-ink inline-flex items-center hover:border-ink-45 hover:bg-sand-50 no-underline"
            >
              Public guide
            </Link>
            <Link
              to={`/e/${eventId}/join`}
              className="min-h-touch h-[44px] px-4 rounded-md bg-sand border border-ink-25 text-ink text-button inline-flex items-center hover:border-ink-45 no-underline"
            >
              Change interests
            </Link>
          </div>
        </div>

        {/* Participant pinned dispatch banner */}
        {participantNotices.length > 0 && (
          <section
            aria-label="Participant dispatch"
            aria-live="polite"
            className="bg-ink text-on-ink rounded-lg p-5 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="type-eyebrow text-on-ink-60">
                PARTICIPANT DISPATCH
              </span>
              <span className="type-eyebrow text-on-ink-60 tabular-nums">
                {formatTimeHHMM(participantNotices[0].created_at)}
              </span>
            </div>
            <p className="text-body-medium text-on-ink">
              {participantNotices[0].message}
            </p>
          </section>
        )}

        {selectedSessions.length === 0 ? (
          <EmptyState
            eyebrow="NO SESSIONS SELECTED"
            message="Pick one or more sessions to unlock your live countdown and targeted announcements."
            actionLabel="Select sessions"
            onAction={() => navigate(`/e/${eventId}/join`)}
          />
        ) : isSingleMode ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 items-start">
            <section aria-labelledby="single-countdown-heading" className="flex flex-col gap-4">
              <SectionHeader
                eyebrow="PRIORITY SESSION"
                title={singleSession.title}
                titleId="single-countdown-heading"
                rightSlot={<StatusPill variant={STATUS_PILL[singleSession.status]} />}
              />

              {singleSession.status === 'DONE' ? (
                <div className="bg-sand rounded-lg p-8 border border-ink-25">
                  <p className="type-eyebrow text-ink-45">SESSION STATUS</p>
                  <p className="mt-2 text-display text-ink">Completed</p>
                  <p className="mt-1 text-body text-ink-60">
                    {singleSession.hall_name} · Ended at{' '}
                    {formatTimeHHMM(singleSession.estimated_start_time)}
                  </p>
                </div>
              ) : singleSession.status === 'CANCELLED' ? (
                <div className="bg-sand rounded-lg p-8 border border-ink-25">
                  <p className="type-eyebrow text-ink-45">SESSION STATUS</p>
                  <p className="mt-2 text-display text-ink line-through">Cancelled</p>
                  <p className="mt-1 text-body text-ink-60">
                    Check the public schedule for alternative sessions.
                  </p>
                </div>
              ) : (
                <CountdownBlock
                  remainingSeconds={
                    singleSession.status === 'LIVE'
                      ? 0
                      : Math.max(
                          0,
                          (Date.parse(singleSession.estimated_start_time) - nowMs) /
                            1000,
                        )
                  }
                  liveText={`Now live in ${singleSession.hall_name}`}
                  eyebrow={`STARTS AT ${formatTimeHHMM(
                    singleSession.estimated_start_time,
                  )} · ${singleSession.hall_name.toUpperCase()}`}
                />
              )}
            </section>

            <section aria-labelledby="single-feed-heading">
              <SectionHeader
                eyebrow="02 / NOTICES"
                title="Announcements"
                titleId="single-feed-heading"
              />

              {data.announcements.length === 0 ? (
                <EmptyState
                  eyebrow="ALL QUIET"
                  message="No targeted notices for your session right now."
                />
              ) : (
                <div className="flex flex-col gap-3" aria-live="polite">
                  {data.announcements.map((a) => (
                    <article
                      key={a.id}
                      className="bg-sand rounded-lg p-4 border border-ink-25"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StatusPill variant="upcoming" label={a.target} />
                        <span className="text-caption text-ink-60 tabular-nums">
                          {formatTimeHHMM(a.created_at)}
                        </span>
                      </div>
                      <p className="mt-2 text-body text-ink">{a.message}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-8 items-start">
            <section aria-labelledby="timeline-heading" className="flex flex-col gap-4">
              {nextUpcoming && (
                <UpNextCard
                  title={nextUpcoming.title}
                  hallName={nextUpcoming.hall_name}
                  startTimeLabel={formatTimeHHMM(nextUpcoming.estimated_start_time)}
                  startsInMinutes={Math.max(
                    0,
                    Math.ceil(
                      (Date.parse(nextUpcoming.estimated_start_time) - nowMs) /
                        60000,
                    ),
                  )}
                />
              )}

              <SectionHeader
                eyebrow="01 / YOUR TIMELINE"
                title="Selected sessions"
                titleId="timeline-heading"
              />

              <div className="rounded-lg border border-ink-25 bg-bg overflow-hidden">
                {selectedSessions.map((s, idx) => {
                  const hasClash = clashes.has(s.id);
                  const shift = Math.round(
                    (Date.parse(s.estimated_start_time) -
                      Date.parse(s.scheduled_start_time)) /
                      60000,
                  );
                  const isLast = idx === selectedSessions.length - 1;

                  return (
                    <div
                      key={s.id}
                      className={`min-h-[60px] py-3 px-4 flex items-center justify-between gap-3 ${
                        s.status === 'LIVE'
                          ? 'bg-sand border border-ink-25 rounded-sm mx-2 my-1.5'
                          : !isLast
                            ? 'border-b border-ink-15'
                            : ''
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="text-body tabular-nums text-ink shrink-0">
                          {formatTimeHHMM(s.estimated_start_time)}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-body-medium font-semibold text-ink truncate ${
                              s.status === 'CANCELLED' ? 'line-through opacity-60' : ''
                            }`}
                          >
                            {s.title}
                          </p>
                          <p className="text-caption text-ink-60 truncate">
                            {s.hall_name} · {s.duration_minutes} min
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {shift !== 0 && (
                          <StatusPill
                            variant="changed"
                            label={`${shift > 0 ? `+${shift}` : shift}m`}
                          />
                        )}
                        {hasClash && <StatusPill variant="clash" />}
                        <StatusPill variant={STATUS_PILL[s.status]} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Filtered announcements feed */}
            <section aria-labelledby="feed-heading">
              <SectionHeader
                eyebrow="02 / NOTICES"
                title="Announcements"
                titleId="feed-heading"
              />

              {data.announcements.length === 0 ? (
                <EmptyState
                  eyebrow="ALL QUIET"
                  message="No targeted notices for your sessions right now."
                />
              ) : (
                <div className="flex flex-col gap-3" aria-live="polite">
                  {data.announcements.map((a) => (
                    <article
                      key={a.id}
                      className="bg-sand rounded-lg p-4 border border-ink-25"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StatusPill variant="upcoming" label={a.target} />
                        <span className="text-caption text-ink-60 tabular-nums">
                          {formatTimeHHMM(a.created_at)}
                        </span>
                      </div>
                      <p className="mt-2 text-body text-ink">{a.message}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </AttendeeShell>
  );
}
