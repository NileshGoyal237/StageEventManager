import { useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  captureDbSnapshot,
  deleteSession,
  reorderUpcomingHallSessions,
  restoreDbSnapshot,
  upsertSession,
} from '@/api/client';
import type {
  HallStatus,
  ScheduleSession,
  SessionStatus,
} from '@/api/types';
import {
  Button,
  ConfirmDialog,
  CsvImportDrawer,
  Drawer,
  FilterChip,
  Input,
  Select,
  StatusPill,
  useToast,
  type StatusPillVariant,
} from '@/components/ui';
import { downloadSampleCsv } from '@/utils/sessionCsv';
import { formatTimeHHMM } from '@/utils/time';

const STATUS_TO_PILL: Record<SessionStatus, StatusPillVariant> = {
  DONE: 'done',
  LIVE: 'live',
  UPCOMING: 'upcoming',
  CANCELLED: 'cancelled',
};

const addSchema = z.object({
  title: z.string().trim().min(2, 'Title is required.'),
  category: z.string().trim().min(1, 'Category is required.'),
  hall_id: z.string().min(1),
  date: z.string().min(1),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM.'),
  duration_minutes: z.number({ error: 'Enter duration.' }).int().min(5).max(480),
});

type AddValues = z.infer<typeof addSchema>;

function SortableManageRow({
  session,
  halls,
  canMoveUp,
  canMoveDown,
  isReorderable,
  onMoveStep,
  onInlineUpdate,
  onCancelSession,
  onDeleteSession,
}: {
  session: ScheduleSession;
  halls: HallStatus[];
  canMoveUp: boolean;
  canMoveDown: boolean;
  isReorderable: boolean;
  onMoveStep: (sessionId: string, direction: -1 | 1) => Promise<void>;
  onInlineUpdate: (
    s: ScheduleSession,
    patch: {
      start_time?: string;
      duration_minutes?: number;
      hall_id?: string;
      status?: SessionStatus;
    },
  ) => Promise<void>;
  onCancelSession: (s: ScheduleSession) => Promise<void>;
  onDeleteSession: (s: ScheduleSession) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: session.id, disabled: !isReorderable });
  const style = { transform: CSS.Transform.toString(transform), transition };

  const shiftMinutes = Math.round(
    (Date.parse(session.estimated_start_time) -
      Date.parse(session.scheduled_start_time)) /
      60000,
  );

  const isLive = session.status === 'LIVE';
  const isDone = session.status === 'DONE';
  const isCancelled = session.status === 'CANCELLED';

  const cardSurfaceClass = isLive
    ? 'bg-ink text-on-ink border-ink'
    : isDone || isCancelled
      ? 'bg-bg text-ink border-ink-25'
      : 'bg-sand text-ink border-ink-25';

  const labelToneClass = isLive ? 'text-on-ink-60' : 'text-ink-45';
  const subTextToneClass = isLive ? 'text-on-ink-60' : 'text-ink-60';
  const dividerToneClass = isLive ? 'border-on-ink-20' : 'border-ink-15';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`p-3 sm:p-4 md:p-5 rounded-lg border flex flex-col gap-2.5 sm:gap-3.5 transition-colors duration-fast ${cardSurfaceClass} ${
        isCancelled ? 'opacity-70' : isDone ? 'opacity-85' : ''
      } ${isDragging ? 'opacity-60' : ''}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {isReorderable && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`Drag to reorder ${session.title}`}
              title="Drag to reorder"
              className="touch-none w-8 h-8 sm:w-9 sm:h-9 rounded-md border border-ink-25 bg-bg text-ink hover:border-ink inline-flex items-center justify-center cursor-grab active:cursor-grabbing shrink-0 transition-colors duration-fast"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M8 2.5V13.5M8 2.5L5.25 5.25M8 2.5L10.75 5.25M8 13.5L5.25 10.75M8 13.5L10.75 10.75"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p
                className={`text-body-medium font-semibold truncate ${
                  isLive ? 'text-on-ink' : 'text-ink'
                } ${isCancelled ? 'line-through' : ''}`}
              >
                {session.title}
              </p>
              <span className={`hidden sm:inline type-eyebrow ${labelToneClass}`}>
                {session.category}
              </span>
            </div>
            <p className={`text-caption tabular-nums ${subTextToneClass}`}>
              {session.category} · {session.subscriber_count ?? 0} subs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isReorderable && (canMoveUp || canMoveDown) && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={!canMoveUp}
                aria-label={`Move ${session.title} earlier`}
                title="Move earlier"
                onClick={() => void onMoveStep(session.id, -1)}
                className="w-7 h-7 rounded-sm border border-ink-25 bg-bg text-ink hover:border-ink disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path
                    d="M6 9.5V2.5M6 2.5L3 5.5M6 2.5L9 5.5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                disabled={!canMoveDown}
                aria-label={`Move ${session.title} later`}
                title="Move later"
                onClick={() => void onMoveStep(session.id, 1)}
                className="w-7 h-7 rounded-sm border border-ink-25 bg-bg text-ink hover:border-ink disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path
                    d="M6 2.5V9.5M6 9.5L3 6.5M6 9.5L9 6.5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          )}

          {shiftMinutes !== 0 && (
            <StatusPill
              variant="changed"
              label={`${shiftMinutes > 0 ? `+${shiftMinutes}` : shiftMinutes}m`}
            />
          )}
          <StatusPill
            variant={STATUS_TO_PILL[session.status]}
            className={isLive ? 'border-on-ink-20' : ''}
          />
        </div>
      </div>

      <div
        className={`pt-2.5 sm:pt-3 border-t ${dividerToneClass} grid grid-cols-[84px_60px_1fr] sm:grid-cols-[100px_76px_minmax(150px,1.25fr)_minmax(118px,0.9fr)_auto] gap-2 sm:gap-3 items-end`}
      >
        <label className="flex flex-col gap-1 sm:order-1">
          <span className={`type-eyebrow ${labelToneClass}`}>START</span>
          <input
            type="time"
            aria-label={`${session.title} start time`}
            value={formatTimeHHMM(session.estimated_start_time)}
            onChange={(e) => {
              if (/^\d{2}:\d{2}$/.test(e.target.value)) {
                void onInlineUpdate(session, { start_time: e.target.value });
              }
            }}
            className="h-8 sm:h-9 px-1.5 sm:px-2 rounded-md bg-bg border border-ink-25 text-caption font-medium text-ink tabular-nums focus:outline-none focus:border-ink"
          />
        </label>

        <label className="flex flex-col gap-1 sm:order-2">
          <span className={`type-eyebrow ${labelToneClass}`}>MIN</span>
          <input
            type="number"
            min={5}
            max={480}
            aria-label={`${session.title} duration`}
            value={session.duration_minutes}
            onChange={(e) => {
              const val = Number.parseInt(e.target.value, 10);
              if (!Number.isNaN(val) && val >= 5) {
                void onInlineUpdate(session, { duration_minutes: val });
              }
            }}
            className="h-8 sm:h-9 px-1.5 sm:px-2 rounded-md bg-bg border border-ink-25 text-caption font-medium text-ink text-center tabular-nums focus:outline-none focus:border-ink"
          />
        </label>

        <label className="flex flex-col gap-1 sm:order-4">
          <span className={`type-eyebrow ${labelToneClass}`}>STATUS</span>
          <select
            aria-label={`${session.title} status`}
            value={session.status}
            onChange={(e) =>
              void onInlineUpdate(session, {
                status: e.target.value as SessionStatus,
              })
            }
            className="h-8 sm:h-9 px-2 rounded-md bg-bg border border-ink-25 text-caption font-medium text-ink focus:outline-none focus:border-ink"
          >
            <option value="UPCOMING">Upcoming</option>
            <option value="LIVE">Live</option>
            <option value="DONE">Done</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 col-span-2 sm:col-span-1 sm:order-3">
          <span className={`type-eyebrow ${labelToneClass}`}>HALL</span>
          <select
            aria-label={`${session.title} hall`}
            value={session.hall_id}
            onChange={(e) => void onInlineUpdate(session, { hall_id: e.target.value })}
            className="h-8 sm:h-9 px-2 rounded-md bg-bg border border-ink-25 text-caption font-medium text-ink focus:outline-none focus:border-ink"
          >
            {halls.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-1.5 justify-self-end sm:order-5">
          {!isCancelled && (
            <Button
              variant="surface"
              className="h-8 sm:h-9 min-h-0 px-2.5 sm:px-3 text-caption"
              onClick={() => void onCancelSession(session)}
            >
              Cancel
            </Button>
          )}
          <Button
            variant="surface"
            aria-label={`Delete ${session.title}`}
            className="h-8 sm:h-9 min-h-0 px-2.5 sm:px-3 text-caption"
            onClick={() => onDeleteSession(session)}
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2.5 4.5H13.5M6 4.5V3C6 2.45 6.45 2 7 2H9C9.55 2 10 2.45 10 3V4.5M12 4.5V13C12 13.55 11.55 14 11 14H5C4.45 14 4 13.55 4 13V4.5H12Z"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Delete</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

export interface ManagerSchedulePanelProps {
  eventId: string;
  defaultDate: string;
  halls: HallStatus[];
  sessions: ScheduleSession[];
  onChanged: () => Promise<void>;
}

export function ManagerSchedulePanel({
  eventId,
  defaultDate,
  halls,
  sessions,
  onChanged,
}: ManagerSchedulePanelProps) {
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [csvDrawerOpen, setCsvDrawerOpen] = useState(false);
  const [selectedHallId, setSelectedHallId] = useState<string>('ALL');
  const [confirmDelete, setConfirmDelete] = useState<ScheduleSession | null>(
    null,
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 5 },
    }),
  );

  const nonBreakSessions = useMemo(
    () => sessions.filter((s) => !s.is_break),
    [sessions],
  );

  const visibleHalls = useMemo(
    () =>
      selectedHallId === 'ALL'
        ? halls
        : halls.filter((h) => h.id === selectedHallId),
    [halls, selectedHallId],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddValues>({
    resolver: zodResolver(addSchema),
    defaultValues: {
      title: '',
      category: 'Music',
      hall_id: halls[0]?.id ?? '',
      date: defaultDate,
      start_time: '16:00',
      duration_minutes: 30,
    },
  });

  const handleInlineUpdate = async (
    session: ScheduleSession,
    patch: {
      start_time?: string;
      duration_minutes?: number;
      hall_id?: string;
      status?: SessionStatus;
    },
  ) => {
    const snap = captureDbSnapshot();
    const datePart = session.date ?? defaultDate;
    const nextEstimated = patch.start_time
      ? `${datePart}T${patch.start_time}:00+05:30`
      : session.estimated_start_time;

    await upsertSession(eventId, {
      id: session.id,
      title: session.title,
      category: session.category,
      hall_id: patch.hall_id ?? session.hall_id,
      date: datePart,
      scheduled_start_time: session.scheduled_start_time,
      estimated_start_time: nextEstimated,
      duration_minutes: patch.duration_minutes ?? session.duration_minutes,
      description: session.description,
      status: patch.status ?? session.status,
      participants: session.participants ?? [],
    });

    await onChanged();
    showToast(`Updated ${session.title}`, {
      durationMs: 5000,
      action: {
        label: 'Undo',
        onClick: async () => {
          await restoreDbSnapshot(snap);
          await onChanged();
        },
      },
    });
  };

  const handleCancelSession = async (session: ScheduleSession) => {
    await handleInlineUpdate(session, { status: 'CANCELLED' });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    const snap = captureDbSnapshot();
    await deleteSession(eventId, target.id);
    setConfirmDelete(null);
    await onChanged();
    showToast(`Deleted "${target.title}"`, {
      durationMs: 5000,
      action: {
        label: 'Undo',
        onClick: async () => {
          await restoreDbSnapshot(snap);
          await onChanged();
          showToast('Session restored');
        },
      },
    });
  };

  const commitHallReorder = async (
    hallId: string,
    hallName: string,
    orderedUpcomingIds: string[],
  ) => {
    const snap = await reorderUpcomingHallSessions(
      eventId,
      hallId,
      orderedUpcomingIds,
    );
    await onChanged();
    showToast(`Reordered ${hallName} · Start times updated`, {
      durationMs: 5000,
      action: {
        label: 'Undo',
        onClick: async () => {
          await restoreDbSnapshot(snap);
          await onChanged();
          showToast('Reorder undone');
        },
      },
    });
  };

  const handleDragEnd = async (hall: HallStatus, e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const upcoming = nonBreakSessions.filter(
      (s) => s.hall_id === hall.id && s.status === 'UPCOMING',
    );
    const oldIdx = upcoming.findIndex((s) => s.id === active.id);
    const newIdx = upcoming.findIndex((s) => s.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;

    const moved = arrayMove(upcoming, oldIdx, newIdx);
    await commitHallReorder(
      hall.id,
      hall.name,
      moved.map((s) => s.id),
    );
  };

  const handleMoveStep = async (
    hall: HallStatus,
    sessionId: string,
    direction: -1 | 1,
  ) => {
    const upcoming = nonBreakSessions.filter(
      (s) => s.hall_id === hall.id && s.status === 'UPCOMING',
    );
    const idx = upcoming.findIndex((s) => s.id === sessionId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= upcoming.length) return;

    const moved = arrayMove(upcoming, idx, targetIdx);
    await commitHallReorder(
      hall.id,
      hall.name,
      moved.map((s) => s.id),
    );
  };

  const handleAddMidEvent = async (values: AddValues) => {
    const iso = `${values.date}T${values.start_time}:00+05:30`;
    await upsertSession(eventId, {
      title: values.title,
      category: values.category,
      hall_id: values.hall_id,
      date: values.date,
      scheduled_start_time: iso,
      estimated_start_time: iso,
      duration_minutes: values.duration_minutes,
      participants: [],
    });
    setDrawerOpen(false);
    reset();
    await onChanged();
    showToast('Session added to live schedule');
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body text-ink-60">
          Edit timings inline, reorder upcoming sessions per hall, or import a CSV schedule.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              downloadSampleCsv(defaultDate, halls);
              showToast('Downloaded sample.csv');
            }}
          >
            Download sample.csv
          </Button>
          <Button variant="surface" onClick={() => setCsvDrawerOpen(true)}>
            Import CSV
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              reset({
                title: '',
                category: 'Music',
                hall_id: halls[0]?.id ?? '',
                date: defaultDate,
                start_time: '16:00',
                duration_minutes: 30,
              });
              setDrawerOpen(true);
            }}
          >
            Add session
          </Button>
        </div>
      </div>

      {halls.length > 1 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by hall">
          <FilterChip
            active={selectedHallId === 'ALL'}
            variant="plain"
            onClick={() => setSelectedHallId('ALL')}
          >
            All halls
          </FilterChip>
          {halls.map((h) => (
            <FilterChip
              key={h.id}
              active={selectedHallId === h.id}
              variant="hall"
              onClick={() => setSelectedHallId(h.id)}
            >
              {h.name}
            </FilterChip>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-6">
        {visibleHalls.map((hall) => {
          const hallSessions = nonBreakSessions.filter(
            (s) => s.hall_id === hall.id,
          );
          const upcomingSessions = hallSessions.filter(
            (s) => s.status === 'UPCOMING',
          );
          const upcomingIndexById = new Map(
            upcomingSessions.map((s, idx) => [s.id, idx]),
          );

          return (
            <section
              key={hall.id}
              aria-label={`${hall.name} schedule`}
              className="flex flex-col gap-2.5 sm:gap-3"
            >
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-ink-25">
                <div className="flex items-center gap-2">
                  <span className="type-eyebrow text-ink-45">{hall.code}</span>
                  <h3 className="text-body-medium font-semibold text-ink">
                    {hall.name}
                  </h3>
                </div>
                <span className="text-caption text-ink-60 tabular-nums">
                  {upcomingSessions.length} upcoming
                </span>
              </div>

              {hallSessions.length === 0 ? (
                <p className="text-caption text-ink-60 py-3">
                  No sessions scheduled in {hall.name}.
                </p>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={(ev) => void handleDragEnd(hall, ev)}
                >
                  <SortableContext
                    items={upcomingSessions.map((s) => s.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="flex flex-col gap-2.5 sm:gap-4">
                      {hallSessions.map((s) => {
                        const upcomingIdx = upcomingIndexById.get(s.id);
                        const isReorderable =
                          upcomingIdx !== undefined && upcomingSessions.length > 1;
                        return (
                          <SortableManageRow
                            key={s.id}
                            session={s}
                            halls={halls}
                            isReorderable={isReorderable}
                            canMoveUp={
                              upcomingIdx !== undefined && upcomingIdx > 0
                            }
                            canMoveDown={
                              upcomingIdx !== undefined &&
                              upcomingIdx < upcomingSessions.length - 1
                            }
                            onMoveStep={(id, dir) =>
                              handleMoveStep(hall, id, dir)
                            }
                            onInlineUpdate={handleInlineUpdate}
                            onCancelSession={handleCancelSession}
                            onDeleteSession={setConfirmDelete}
                          />
                        );
                      })}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </section>
          );
        })}
      </div>

      <Drawer
        open={drawerOpen}
        eyebrow="MID-EVENT ADDITION"
        title="Add session"
        onClose={() => setDrawerOpen(false)}
        footer={
          <div className="flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="mid-event-session-form"
              variant="primary"
              disabled={isSubmitting}
            >
              Add session
            </Button>
          </div>
        }
      >
        <form
          id="mid-event-session-form"
          onSubmit={handleSubmit(handleAddMidEvent)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="TITLE"
            error={errors.title?.message}
            {...register('title')}
          />
          <Input
            label="CATEGORY"
            error={errors.category?.message}
            {...register('category')}
          />
          <Select label="HALL" {...register('hall_id')}>
            {halls.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="START TIME"
              type="time"
              error={errors.start_time?.message}
              {...register('start_time')}
            />
            <Input
              label="DURATION (MIN)"
              type="number"
              min={5}
              error={errors.duration_minutes?.message}
              {...register('duration_minutes', { valueAsNumber: true })}
            />
          </div>
        </form>
      </Drawer>

      <CsvImportDrawer
        open={csvDrawerOpen}
        eventId={eventId}
        defaultDate={defaultDate}
        halls={halls}
        onClose={() => setCsvDrawerOpen(false)}
        onImported={async (res) => {
          await onChanged();
          showToast(
            `Imported ${res.importedCount} ${
              res.importedCount === 1 ? 'session' : 'sessions'
            }`,
            {
              durationMs: 5000,
              action: {
                label: 'Undo',
                onClick: async () => {
                  await restoreDbSnapshot(res.snapshot);
                  await onChanged();
                  showToast('Import undone');
                },
              },
            },
          );
        }}
      />
      <ConfirmDialog
        open={confirmDelete !== null}
        eyebrow="DELETE SESSION"
        title={`Delete "${confirmDelete?.title ?? 'session'}"?`}
        description="This scheduled card will be removed from the live timetable."
        confirmLabel="Delete session"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
