import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  completeAndStartNext,
  delayHallSessions,
  endHallBreak,
  fetchEventStatus,
  restoreDbSnapshot,
  startHallBreak,
  startSessionOutOfTurn,
  updateEventLifecycle,
} from '@/api/client';
import type { EventLifecycleStatus, HallStatus } from '@/api/types';
import { OrganiserShell } from '@/components/layout/OrganiserShell';
import {
  BreakCard,
  Button,
  FilterChip,
  LiveCard,
  PageSkeleton,
  ScheduleTable,
  SectionHeader,
  StatusPill,
  useToast,
  type StatusPillVariant,
} from '@/components/ui';
import { formatMMSS, formatTimeHHMM, useSyncedServerNow } from '@/utils/time';
import { AnnouncementsPanel } from './AnnouncementsPanel';
import { HallsPanel } from './HallsPanel';
import { ManagerSchedulePanel } from './ManagerSchedulePanel';

type ConsoleTab = 'live' | 'schedule' | 'halls' | 'announcements';

const EVENT_STATUS_PILL: Record<EventLifecycleStatus, StatusPillVariant> = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  LIVE: 'live',
  CLOSED: 'closed',
  CANCELLED: 'cancelled',
};

export function ConsolePage({ mode }: { mode: 'manage' | 'team' }) {
  const { eventId = 'annual-cultural-fest-2026' } = useParams<{ eventId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const rawTab = searchParams.get('tab');
  const activeTab: ConsoleTab =
    rawTab === 'schedule' || rawTab === 'halls' || rawTab === 'announcements'
      ? rawTab
      : 'live';

  const isManager = mode === 'manage';

  const [customBreakMinutes, setCustomBreakMinutes] = useState<Record<string, string>>({});
  const [outOfTurnSelected, setOutOfTurnSelected] = useState<Record<string, string>>({});

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['event-status', eventId, 'live'],
    queryFn: () => fetchEventStatus(eventId, 'live'),
    refetchInterval: 5000,
  });

  const nowMs = useSyncedServerNow(data?.server_time);

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['event-status', eventId] });
    await queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard-events'] });
  };

  const withUndo = async (
    label: string,
    action: () => Promise<import('@/api/mockStore').MockDatabase>,
  ) => {
    const prevSnapshot = await action();
    await refreshAll();
    showToast(label, {
      durationMs: 5000,
      action: {
        label: 'Undo',
        onClick: async () => {
          await restoreDbSnapshot(prevSnapshot);
          await refreshAll();
          showToast('Change undone');
        },
      },
    });
  };

  const eventClockLabel = useMemo(() => {
    if (!data?.server_time) return '--:--';
    const d = new Date(nowMs + 330 * 60000);
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    const ss = String(d.getUTCSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }, [data?.server_time, nowMs]);

  const setTab = (t: ConsoleTab) => {
    setSearchParams({ tab: t });
  };

  const renderLiveStageCard = (hall: HallStatus) => {
    if (hall.current_state === 'BREAK' && hall.current_break) {
      const startMs = Date.parse(hall.current_break.started_at);
      const resumeMs = Date.parse(hall.current_break.resumes_at);
      const totalSec = Math.max(1, (resumeMs - startMs) / 1000);
      const remainingSec = Math.max(0, (resumeMs - nowMs) / 1000);
      const elapsedSec = Math.max(0, (nowMs - startMs) / 1000);
      return (
        <BreakCard
          hallCode={hall.code}
          hallName={hall.name}
          title={hall.current_break.title}
          resumesAtLabel={formatTimeHHMM(hall.current_break.resumes_at)}
          remainingLabel={`${formatMMSS(remainingSec)} left`}
          progressPercent={(elapsedSec / totalSec) * 100}
        />
      );
    }

    if (hall.current_state === 'LIVE' && hall.current_session) {
      const startMs = Date.parse(hall.current_session.started_at);
      const elapsedMin = Math.max(0, Math.floor((nowMs - startMs) / 60000));
      const pct = (elapsedMin / Math.max(1, hall.current_session.duration_minutes)) * 100;
      return (
        <LiveCard
          hallCode={hall.code}
          hallName={hall.name}
          title={hall.current_session.title}
          startedMinutesAgo={elapsedMin}
          progressPercent={pct}
        />
      );
    }

    return (
      <article className="bg-sand rounded-lg border border-ink-25 p-5 flex flex-col justify-between min-h-[156px]">
        <div className="flex items-center justify-between">
          <span className="type-eyebrow text-ink-45">STANDBY</span>
          <span className="type-eyebrow text-ink-45">{hall.code}</span>
        </div>
        <div>
          <h3 className="text-card-title text-ink">{hall.name}</h3>
          <p className="mt-1 text-caption text-ink-60">Ready to start next session</p>
        </div>
      </article>
    );
  };

  return (
    <OrganiserShell
      eventId={eventId}
      breadcrumb={[
        'Dashboard',
        data?.event.name ?? eventId,
        isManager ? 'Manager Console' : 'Team Console',
      ]}
      rightAction={
        <Link
          to={`/e/${eventId}`}
          className="min-h-touch inline-flex items-center text-caption font-medium text-ink hover:opacity-70"
        >
          Public guide
        </Link>
      }
    >
      {isLoading && !data ? (
        <PageSkeleton />
      ) : isError || !data ? (
        <div className="py-8">
          <p className="type-eyebrow text-ink-45">ERROR</p>
          <p className="mt-2 text-body text-ink-60">Unable to load console.</p>
          <Button variant="primary" className="mt-4" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Top bar: status pill + event clock + Go live */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-ink-25">
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill variant={EVENT_STATUS_PILL[data.event.status]} />
              <span className="type-eyebrow text-ink-45 tabular-nums">
                CLOCK {eventClockLabel} · {data.event.timezone ?? 'LOCAL'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isManager && data.event.status === 'PUBLISHED' && (
                <Button
                  variant="primary"
                  onClick={async () => {
                    await updateEventLifecycle(eventId, 'LIVE');
                    await refreshAll();
                    showToast('Event is now LIVE');
                  }}
                >
                  Go live
                </Button>
              )}
              {isManager && data.event.status === 'LIVE' && (
                <Button
                  variant="ghost"
                  onClick={() =>
                    void withUndo('Event-wide 15 min break started', () =>
                      startHallBreak(eventId, 'ALL', 15, 'Event Break'),
                    )
                  }
                >
                  Event-wide break (15m)
                </Button>
              )}
            </div>
          </div>

          {/* Console Tabs */}
          <div className="flex flex-wrap items-center gap-2" role="tablist">
            {(
              [
                { id: 'live', label: 'Live' },
                { id: 'schedule', label: 'Schedule' },
                { id: 'halls', label: 'Halls' },
                { id: 'announcements', label: 'Announcements' },
              ] as const
            ).map((t) => (
              <FilterChip
                key={t.id}
                role="tab"
                aria-selected={activeTab === t.id}
                active={activeTab === t.id}
                variant="plain"
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </FilterChip>
            ))}
          </div>

          {/* TAB: LIVE */}
          {activeTab === 'live' && (
            <section aria-labelledby="console-live-heading">
              <SectionHeader
                eyebrow="01 / LIVE CONTROL"
                title={isManager ? 'Stage & break control' : 'Live stage status'}
                titleId="console-live-heading"
              />

              <div
                className={`grid grid-cols-1 gap-6 ${
                  data.halls.length >= 3 ? 'lg:grid-cols-2 xl:grid-cols-3' : 'lg:grid-cols-2'
                }`}
              >
                {data.halls.map((hall) => {
                  const upcomingInHall = data.sessions.filter(
                    (s) =>
                      s.hall_id === hall.id &&
                      s.status === 'UPCOMING' &&
                      !s.is_break,
                  );
                  const nextThree = upcomingInHall.slice(0, 3);
                  const selectedOutOfTurn =
                    outOfTurnSelected[hall.id] ?? nextThree[0]?.id ?? '';

                  return (
                    <div
                      key={hall.id}
                      className="bg-bg border border-ink-25 rounded-lg p-4 flex flex-col gap-4"
                    >
                      {renderLiveStageCard(hall)}

                      {isManager && (
                        <div className="flex flex-col gap-3 pt-1">
                          {hall.current_state === 'BREAK' ? (
                            <Button
                              variant="primary"
                              fullWidth
                              onClick={() =>
                                void withUndo(`Resumed ${hall.name}`, () =>
                                  endHallBreak(eventId, hall.id),
                                )
                              }
                            >
                              End break & resume
                            </Button>
                          ) : (
                            <Button
                              variant="primary"
                              fullWidth
                              onClick={() =>
                                void withUndo(
                                  `Advanced ${hall.name} to next session`,
                                  () => completeAndStartNext(eventId, hall.id),
                                )
                              }
                            >
                              Complete & Start Next
                            </Button>
                          )}

                          {/* Delay buttons */}
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="type-eyebrow text-ink-45 mr-auto">
                              SHIFT TIMING
                            </span>
                            {[-5, 5, 10].map((delta) => (
                              <Button
                                key={delta}
                                variant="ghost"
                                className="h-9 min-h-touch px-3 text-caption"
                                onClick={() =>
                                  void withUndo(
                                    `${hall.name} shifted ${delta > 0 ? `+${delta}` : delta}m`,
                                    () => delayHallSessions(eventId, hall.id, delta),
                                  )
                                }
                              >
                                {delta > 0 ? `+${delta}m` : `${delta}m`}
                              </Button>
                            ))}
                          </div>

                          {/* Break presets */}
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="type-eyebrow text-ink-45 mr-auto">
                              BREAK
                            </span>
                            {[15, 20, 30].map((mins) => (
                              <Button
                                key={mins}
                                variant="secondary"
                                className="h-9 min-h-touch px-3 text-caption"
                                onClick={() =>
                                  void withUndo(
                                    `Started ${mins}m break in ${hall.name}`,
                                    () => startHallBreak(eventId, hall.id, mins),
                                  )
                                }
                              >
                                {mins}m
                              </Button>
                            ))}
                            <input
                              type="number"
                              min={5}
                              max={120}
                              placeholder="Min"
                              aria-label={`Custom break minutes for ${hall.name}`}
                              value={customBreakMinutes[hall.id] ?? ''}
                              onChange={(e) =>
                                setCustomBreakMinutes((prev) => ({
                                  ...prev,
                                  [hall.id]: e.target.value,
                                }))
                              }
                              className="w-16 h-9 min-h-touch px-2 rounded-md bg-bg border border-ink-25 text-caption text-ink tabular-nums"
                            />
                            <Button
                              variant="ghost"
                              className="h-9 min-h-touch px-3 text-caption"
                              onClick={() => {
                                const mins = Number.parseInt(
                                  customBreakMinutes[hall.id] || '10',
                                  10,
                                );
                                if (!Number.isNaN(mins) && mins >= 1) {
                                  void withUndo(
                                    `Started ${mins}m break in ${hall.name}`,
                                    () => startHallBreak(eventId, hall.id, mins),
                                  );
                                }
                              }}
                            >
                              Set
                            </Button>
                          </div>

                          {/* Start out of turn */}
                          {upcomingInHall.length > 0 && (
                            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2 border-t border-ink-15">
                              <select
                                aria-label={`Start out of turn in ${hall.name}`}
                                value={selectedOutOfTurn}
                                onChange={(e) =>
                                  setOutOfTurnSelected((prev) => ({
                                    ...prev,
                                    [hall.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-w-0 min-h-touch h-[40px] px-3 rounded-md bg-bg border border-ink-25 text-caption text-ink"
                              >
                                {upcomingInHall.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {formatTimeHHMM(s.estimated_start_time)} · {s.title}
                                  </option>
                                ))}
                              </select>
                              <Button
                                variant="ghost"
                                className="h-[40px] min-h-touch px-3 text-caption shrink-0"
                                onClick={() => {
                                  if (selectedOutOfTurn) {
                                    void withUndo('Started session out of turn', () =>
                                      startSessionOutOfTurn(
                                        eventId,
                                        hall.id,
                                        selectedOutOfTurn,
                                      ),
                                    );
                                  }
                                }}
                              >
                                Start out of turn
                              </Button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Next 3 sessions with recalculated ETAs */}
                      <div className="pt-3 border-t border-ink-15">
                        <p className="type-eyebrow text-ink-45 mb-2">
                          NEXT IN {hall.code}
                        </p>
                        {nextThree.length === 0 ? (
                          <p className="text-caption text-ink-60">
                            No more upcoming sessions in this hall.
                          </p>
                        ) : (
                          <div className="flex flex-col gap-1.5">
                            {nextThree.map((s) => {
                              const shift = Math.round(
                                (Date.parse(s.estimated_start_time) -
                                  Date.parse(s.scheduled_start_time)) /
                                  60000,
                              );
                              return (
                                <div
                                  key={s.id}
                                  className="py-1.5 flex items-center justify-between gap-2 text-caption"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="tabular-nums font-medium text-ink">
                                      {formatTimeHHMM(s.estimated_start_time)}
                                    </span>
                                    <span className="text-ink truncate">
                                      {s.title}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {shift !== 0 && (
                                      <StatusPill
                                        variant="changed"
                                        label={`${shift > 0 ? `+${shift}` : shift}m`}
                                      />
                                    )}
                                    <span className="text-ink-60 tabular-nums">
                                      {s.duration_minutes}m
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB: SCHEDULE */}
          {activeTab === 'schedule' && (
            <section aria-labelledby="console-schedule-heading">
              <SectionHeader
                eyebrow="02 / TIMETABLE"
                title={isManager ? 'Live schedule editor' : 'Full schedule & subscribers'}
                titleId="console-schedule-heading"
              />

              {isManager ? (
                <ManagerSchedulePanel
                  eventId={eventId}
                  defaultDate={data.event.start_date ?? '2026-12-11'}
                  halls={data.halls}
                  sessions={data.sessions}
                  onChanged={refreshAll}
                />
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-6 items-start">
                  <ScheduleTable sessions={data.sessions} />

                  <div className="bg-sand rounded-lg p-5 border border-ink-25">
                    <p className="type-eyebrow text-ink-45 mb-3">
                      SUBSCRIBER COUNTS PER SESSION
                    </p>
                    <div className="divide-y divide-ink-15">
                      {data.sessions
                        .filter((s) => !s.is_break)
                        .map((s) => (
                          <div
                            key={s.id}
                            className="py-2.5 flex items-center justify-between gap-3 text-body"
                          >
                            <span className="text-ink truncate">
                              {formatTimeHHMM(s.estimated_start_time)} · {s.title}
                            </span>
                            <span className="text-caption font-medium text-ink tabular-nums shrink-0">
                              {s.subscriber_count ?? 0} subscribers
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* TAB: HALLS */}
          {activeTab === 'halls' && (
            <section aria-labelledby="console-halls-heading">
              <SectionHeader
                eyebrow="03 / CAPACITY & GATES"
                title="Halls & occupancy"
                titleId="console-halls-heading"
              />
              <HallsPanel
                eventId={eventId}
                halls={data.halls}
                canEditStructure={isManager}
                onChanged={refreshAll}
              />
            </section>
          )}

          {/* TAB: ANNOUNCEMENTS */}
          {activeTab === 'announcements' && (
            <section aria-labelledby="console-announcements-heading">
              <SectionHeader
                eyebrow="04 / TARGETED ALERTS"
                title="Announcements"
                titleId="console-announcements-heading"
              />
              <AnnouncementsPanel
                eventId={eventId}
                announcements={data.announcements}
                sessions={data.sessions}
                onChanged={refreshAll}
              />
            </section>
          )}
        </div>
      )}
    </OrganiserShell>
  );
}
