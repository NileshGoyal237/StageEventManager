import { useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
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
  reorderHallSessions,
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
  CsvImportDrawer,
  Drawer,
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
  onInlineUpdate,
  onCancelSession,
}: {
  session: ScheduleSession;
  halls: HallStatus[];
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
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: session.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  const shiftMinutes = Math.round(
    (Date.parse(session.estimated_start_time) -
      Date.parse(session.scheduled_start_time)) /
      60000,
  );

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`py-3 px-3.5 rounded-md border flex flex-col gap-3 ${
        session.status === 'LIVE'
          ? 'bg-sand border-ink-25'
          : 'bg-bg border-ink-25'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${session.title}`}
            className="min-h-touch px-2.5 rounded-sm border border-ink-15 bg-bg text-caption text-ink-60 cursor-grab"
          >
            Drag
          </button>
          <div className="min-w-0">
            <p
              className={`text-body-medium font-semibold text-ink truncate ${
                session.status === 'CANCELLED' ? 'line-through opacity-60' : ''
              }`}
            >
              {session.title}
            </p>
            <p className="text-caption text-ink-60 tabular-nums">
              {session.subscriber_count ?? 0} subscribers
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {shiftMinutes !== 0 && (
            <StatusPill
              variant="changed"
              label={`Changed ${shiftMinutes > 0 ? `+${shiftMinutes}` : shiftMinutes}m`}
            />
          )}
          <StatusPill variant={STATUS_TO_PILL[session.status]} />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
        <input
          type="time"
          aria-label={`${session.title} start time`}
          value={formatTimeHHMM(session.estimated_start_time)}
          onChange={(e) => {
            if (/^\d{2}:\d{2}$/.test(e.target.value)) {
              void onInlineUpdate(session, { start_time: e.target.value });
            }
          }}
          className="h-[44px] px-2.5 rounded-md bg-bg border border-ink-25 text-caption text-ink tabular-nums"
        />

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
          className="h-[44px] px-2.5 rounded-md bg-bg border border-ink-25 text-caption text-ink tabular-nums"
        />

        <select
          aria-label={`${session.title} hall`}
          value={session.hall_id}
          onChange={(e) => void onInlineUpdate(session, { hall_id: e.target.value })}
          className="h-[44px] px-2.5 rounded-md bg-bg border border-ink-25 text-caption text-ink"
        >
          {halls.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>

        <select
          aria-label={`${session.title} status`}
          value={session.status}
          onChange={(e) =>
            void onInlineUpdate(session, {
              status: e.target.value as SessionStatus,
            })
          }
          className="h-[44px] px-2.5 rounded-md bg-bg border border-ink-25 text-caption text-ink"
        >
          <option value="UPCOMING">Upcoming</option>
          <option value="LIVE">Live</option>
          <option value="DONE">Done</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

        {session.status !== 'CANCELLED' && (
          <Button
            variant="ghost"
            className="h-[44px] px-3 text-caption"
            onClick={() => void onCancelSession(session)}
          >
            Cancel
          </Button>
        )}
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

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const nonBreakSessions = useMemo(
    () => sessions.filter((s) => !s.is_break),
    [sessions],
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

  const handleDragEnd = async (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = nonBreakSessions.findIndex((s) => s.id === active.id);
    const newIdx = nonBreakSessions.findIndex((s) => s.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;

    const moved = arrayMove(nonBreakSessions, oldIdx, newIdx);
    await reorderHallSessions(
      eventId,
      moved.map((s, idx) => ({ id: s.id, hall_id: s.hall_id, order: idx + 1 })),
    );
    await onChanged();
    showToast('Schedule reordered');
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-body text-ink-60">
          Edit live timings inline, drag to reorder, add a session, or import a CSV schedule.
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

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={(ev) => void handleDragEnd(ev)}
      >
        <SortableContext
          items={nonBreakSessions.map((s) => s.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex flex-col gap-3">
            {nonBreakSessions.map((s) => (
              <SortableManageRow
                key={s.id}
                session={s}
                halls={halls}
                onInlineUpdate={handleInlineUpdate}
                onCancelSession={handleCancelSession}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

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
    </div>
  );
}
