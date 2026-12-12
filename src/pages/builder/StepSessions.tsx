import { useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useDroppable,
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
import { deleteSession, reorderHallSessions, upsertSession } from '@/api/client';
import { addMinutesIso } from '@/api/mockStore';
import type {
  HallRecord,
  SessionParticipant,
  SessionRecord,
} from '@/api/types';
import {
  Button,
  ConfirmDialog,
  CsvImportDrawer,
  Drawer,
  EmptyState,
  FilterChip,
  Input,
  Select,
  StatusPill,
  Textarea,
  useToast,
} from '@/components/ui';
import { downloadSampleCsv } from '@/utils/sessionCsv';
import { formatTimeHHMM } from '@/utils/time';

const CATEGORY_SUGGESTIONS = [
  'Music',
  'Dance',
  'Theatre',
  'Keynote',
  'Workshop',
  'Ceremony',
  'Panel',
];

const sessionSchema = z.object({
  title: z.string().trim().min(2, 'Session title is required.'),
  category: z.string().trim().min(1, 'Category is required.'),
  hall_id: z.string().min(1, 'Select a hall.'),
  date: z.string().min(1, 'Date is required.'),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format.'),
  duration_minutes: z
    .number({ error: 'Enter duration.' })
    .int()
    .min(5, 'Min 5 min')
    .max(480, 'Max 480 min'),
  description: z.string().trim().optional(),
});

type SessionFormValues = z.infer<typeof sessionSchema>;

export function findHallOverlaps(sessions: SessionRecord[]): Set<string> {
  const overlapping = new Set<string>();
  const byHall = new Map<string, SessionRecord[]>();
  for (const s of sessions) {
    if (s.status === 'CANCELLED') continue;
    const list = byHall.get(s.hall_id) ?? [];
    list.push(s);
    byHall.set(s.hall_id, list);
  }
  for (const list of byHall.values()) {
    const sorted = [...list].sort(
      (a, b) =>
        Date.parse(a.estimated_start_time) - Date.parse(b.estimated_start_time),
    );
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const aStart = Date.parse(a.estimated_start_time);
      const aEnd = aStart + a.duration_minutes * 60000;
      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j];
        const bStart = Date.parse(b.estimated_start_time);
        if (bStart < aEnd) {
          overlapping.add(a.id);
          overlapping.add(b.id);
        }
      }
    }
  }
  return overlapping;
}

function SortableSessionCard({
  session,
  hallName,
  hasOverlap,
  onEdit,
  onDuplicate,
  onDelete,
}: {
  session: SessionRecord;
  hallName: string;
  hasOverlap: boolean;
  onEdit: (s: SessionRecord) => void;
  onDuplicate: (s: SessionRecord) => void;
  onDelete: (s: SessionRecord) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: session.id, data: { hallId: session.hall_id } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const startLabel = formatTimeHHMM(session.estimated_start_time);
  const endLabel = formatTimeHHMM(
    addMinutesIso(session.estimated_start_time, session.duration_minutes),
  );

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-sand rounded-lg p-4 border flex flex-col gap-2 ${
        hasOverlap ? 'border-ink' : 'border-ink-25'
      } ${isDragging ? 'opacity-60' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Drag ${session.title}`}
            className="min-h-touch min-w-touch px-2 rounded-sm border border-ink-15 bg-bg text-caption text-ink-60 cursor-grab active:cursor-grabbing shrink-0"
          >
            Drag
          </button>
          <div className="min-w-0">
            <p className="text-caption text-ink-60 tabular-nums">
              {startLabel} – {endLabel} ({session.duration_minutes}m) · {hallName}
            </p>
            <p className="text-body-medium font-semibold text-ink truncate">
              {session.title}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasOverlap && <StatusPill variant="clash" label="Overlap" />}
          <StatusPill variant="upcoming" label={session.category} />
        </div>
      </div>

      {session.participants.length > 0 && (
        <p className="text-caption text-ink-60">
          {session.participants.length} invited{' '}
          {session.participants.length === 1 ? 'participant' : 'participants'}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button
          variant="ghost"
          className="h-9 min-h-touch px-3 text-caption bg-bg"
          onClick={() => onEdit(session)}
        >
          Edit
        </Button>
        <Button
          variant="ghost"
          className="h-9 min-h-touch px-3 text-caption bg-bg"
          onClick={() => onDuplicate(session)}
        >
          Duplicate
        </Button>
        <Button
          variant="ghost"
          className="h-9 min-h-touch px-3 text-caption bg-bg"
          onClick={() => onDelete(session)}
        >
          Delete
        </Button>
      </div>
    </div>
  );
}

function HallLaneDroppable({
  hall,
  children,
}: {
  hall: HallRecord;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `lane-${hall.id}`,
    data: { hallId: hall.id },
  });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg p-4 border flex flex-col gap-3 min-h-[160px] ${
        isOver ? 'border-ink bg-sand-50' : 'border-ink-25 bg-bg'
      }`}
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-ink-15">
        <div>
          <p className="type-eyebrow text-ink-45">{hall.code}</p>
          <h4 className="text-body-medium font-semibold text-ink">{hall.name}</h4>
        </div>
        <span className="text-caption text-ink-60">{hall.total_seats} seats</span>
      </div>
      {children}
    </div>
  );
}

export interface StepSessionsProps {
  eventId: string;
  defaultDate: string;
  halls: HallRecord[];
  sessions: SessionRecord[];
  onChanged: () => Promise<void>;
}

export function StepSessions({
  eventId,
  defaultDate,
  halls,
  sessions,
  onChanged,
}: StepSessionsProps) {
  const { showToast } = useToast();
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>('list');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [csvDrawerOpen, setCsvDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<SessionRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SessionRecord | null>(null);
  const [participants, setParticipants] = useState<SessionParticipant[]>([]);
  const [participantInput, setParticipantInput] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const hallMap = useMemo(() => new Map(halls.map((h) => [h.id, h])), [halls]);
  const overlaps = useMemo(() => findHallOverlaps(sessions), [sessions]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SessionFormValues>({
    resolver: zodResolver(sessionSchema),
    defaultValues: {
      title: '',
      category: 'Music',
      hall_id: halls[0]?.id ?? '',
      date: defaultDate,
      start_time: '14:00',
      duration_minutes: 30,
      description: '',
    },
  });

  const openAddDrawer = (presetHallId?: string) => {
    setEditing(null);
    setParticipants([]);
    setParticipantInput('');
    reset({
      title: '',
      category: 'Music',
      hall_id: presetHallId ?? halls[0]?.id ?? '',
      date: defaultDate,
      start_time: '14:00',
      duration_minutes: 30,
      description: '',
    });
    setDrawerOpen(true);
  };

  const openEditDrawer = (s: SessionRecord) => {
    setEditing(s);
    setParticipants(s.participants ?? []);
    setParticipantInput('');
    reset({
      title: s.title,
      category: s.category,
      hall_id: s.hall_id,
      date: s.date,
      start_time: formatTimeHHMM(s.scheduled_start_time),
      duration_minutes: s.duration_minutes,
      description: s.description ?? '',
    });
    setDrawerOpen(true);
  };

  const handleAddParticipant = () => {
    const trimmed = participantInput.trim();
    if (!trimmed) return;
    if (!participants.some((p) => p.contact.toLowerCase() === trimmed.toLowerCase())) {
      setParticipants((prev) => [...prev, { contact: trimmed, status: 'invited' }]);
    }
    setParticipantInput('');
  };

  const handleSaveSession = async (values: SessionFormValues) => {
    const iso = `${values.date}T${values.start_time}:00+05:30`;
    await upsertSession(eventId, {
      id: editing?.id,
      title: values.title,
      category: values.category,
      hall_id: values.hall_id,
      date: values.date,
      scheduled_start_time: iso,
      estimated_start_time: iso,
      duration_minutes: values.duration_minutes,
      description: values.description,
      participants,
    });
    setDrawerOpen(false);
    await onChanged();
    showToast(editing ? 'Session updated' : 'Session added');
  };

  const handleDuplicate = async (s: SessionRecord) => {
    const nextIso = addMinutesIso(s.scheduled_start_time, s.duration_minutes + 10);
    await upsertSession(eventId, {
      title: `${s.title} (Copy)`,
      category: s.category,
      hall_id: s.hall_id,
      date: s.date,
      scheduled_start_time: nextIso,
      estimated_start_time: nextIso,
      duration_minutes: s.duration_minutes,
      description: s.description,
      participants: s.participants,
    });
    await onChanged();
    showToast('Session duplicated');
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await deleteSession(eventId, confirmDelete.id);
    setConfirmDelete(null);
    await onChanged();
    showToast('Session deleted');
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeSession = sessions.find((s) => s.id === activeId);
    if (!activeSession) return;

    let targetHallId = activeSession.hall_id;
    if (overId.startsWith('lane-')) {
      targetHallId = overId.replace('lane-', '');
    } else {
      const overSession = sessions.find((s) => s.id === overId);
      if (overSession) targetHallId = overSession.hall_id;
    }

    if (activeSession.hall_id === targetHallId) {
      const hallItems = sessions
        .filter((s) => s.hall_id === targetHallId)
        .sort((a, b) => a.order - b.order);
      const oldIdx = hallItems.findIndex((s) => s.id === activeId);
      const newIdx = hallItems.findIndex((s) => s.id === overId);
      if (oldIdx >= 0 && newIdx >= 0) {
        const reordered = arrayMove(hallItems, oldIdx, newIdx);
        await reorderHallSessions(
          eventId,
          reordered.map((s, idx) => ({ id: s.id, hall_id: targetHallId, order: idx + 1 })),
        );
        await onChanged();
      }
    } else {
      const targetItems = sessions
        .filter((s) => s.hall_id === targetHallId)
        .sort((a, b) => a.order - b.order);
      const updates = [
        ...targetItems.map((s, idx) => ({
          id: s.id,
          hall_id: targetHallId,
          order: idx + 1,
        })),
        { id: activeId, hall_id: targetHallId, order: targetItems.length + 1 },
      ];
      await reorderHallSessions(eventId, updates);
      await onChanged();
      showToast(`Moved to ${hallMap.get(targetHallId)?.name ?? 'hall'}`);
    }
  };

  if (halls.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <div className="bg-sand rounded-lg p-6 md:p-8 flex flex-col items-start gap-3 border border-ink-25">
          <p className="type-eyebrow text-ink-45">ADD OR IMPORT SESSIONS</p>
          <p className="text-body text-ink max-w-[540px]">
            Add a hall in Step 2 first, or import a CSV file to create sessions and their halls automatically.
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={() => setCsvDrawerOpen(true)}>
              Import CSV
            </Button>
            <Button
              variant="surface"
              onClick={() => {
                downloadSampleCsv(defaultDate, halls);
                showToast('Downloaded sample.csv');
              }}
            >
              Download sample.csv
            </Button>
          </div>
        </div>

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
              }${
                res.createdHallsCount > 0
                  ? ` and ${res.createdHallsCount} ${
                      res.createdHallsCount === 1 ? 'hall' : 'halls'
                    }`
                  : ''
              }`,
            );
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2" role="group" aria-label="Session view">
          <FilterChip
            active={viewMode === 'list'}
            variant="plain"
            onClick={() => setViewMode('list')}
          >
            List
          </FilterChip>
          <FilterChip
            active={viewMode === 'timeline'}
            variant="plain"
            onClick={() => setViewMode('timeline')}
          >
            Timeline
          </FilterChip>
        </div>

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
          <Button variant="primary" onClick={() => openAddDrawer()}>
            Add session
          </Button>
        </div>
      </div>

      {overlaps.size > 0 && (
        <div
          role="alert"
          className="bg-sand border border-ink rounded-lg px-4 py-3 flex items-center justify-between gap-3"
        >
          <span className="text-caption font-medium text-ink">
            Schedule overlap detected inside the same hall. Adjust timings before publishing.
          </span>
          <StatusPill variant="clash" label="Overlap" />
        </div>
      )}

      {sessions.length === 0 ? (
        <EmptyState
          eyebrow="NO SESSIONS YET"
          message="Add sessions to build the public timetable and hall lanes."
          actionLabel="Add session"
          onAction={() => openAddDrawer()}
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={(e) => void handleDragEnd(e)}
        >
          {viewMode === 'list' ? (
            <SortableContext
              items={sessions.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-3">
                {sessions.map((s) => (
                  <SortableSessionCard
                    key={s.id}
                    session={s}
                    hallName={hallMap.get(s.hall_id)?.name ?? 'Hall'}
                    hasOverlap={overlaps.has(s.id)}
                    onEdit={openEditDrawer}
                    onDuplicate={(item) => void handleDuplicate(item)}
                    onDelete={setConfirmDelete}
                  />
                ))}
              </div>
            </SortableContext>
          ) : (
            <div
              className={`grid grid-cols-1 gap-4 ${
                halls.length >= 3 ? 'md:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2'
              }`}
            >
              {halls.map((hall) => {
                const laneSessions = sessions
                  .filter((s) => s.hall_id === hall.id)
                  .sort(
                    (a, b) =>
                      Date.parse(a.estimated_start_time) -
                      Date.parse(b.estimated_start_time),
                  );
                return (
                  <HallLaneDroppable key={hall.id} hall={hall}>
                    <SortableContext
                      items={laneSessions.map((s) => s.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {laneSessions.length === 0 ? (
                        <p className="text-caption text-ink-60 py-6 text-center">
                          Drop a session here or{' '}
                          <button
                            type="button"
                            onClick={() => openAddDrawer(hall.id)}
                            className="underline text-ink font-medium"
                          >
                            add one
                          </button>
                          .
                        </p>
                      ) : (
                        laneSessions.map((s) => (
                          <SortableSessionCard
                            key={s.id}
                            session={s}
                            hallName={hall.name}
                            hasOverlap={overlaps.has(s.id)}
                            onEdit={openEditDrawer}
                            onDuplicate={(item) => void handleDuplicate(item)}
                            onDelete={setConfirmDelete}
                          />
                        ))
                      )}
                    </SortableContext>
                  </HallLaneDroppable>
                );
              })}
            </div>
          )}
        </DndContext>
      )}

      <Drawer
        open={drawerOpen}
        eyebrow={editing ? 'EDIT SESSION' : 'NEW SESSION'}
        title={editing ? editing.title : 'Add session'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <div className="flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="session-drawer-form"
              variant="primary"
              disabled={isSubmitting}
            >
              {editing ? 'Save changes' : 'Add session'}
            </Button>
          </div>
        }
      >
        <form
          id="session-drawer-form"
          onSubmit={handleSubmit(handleSaveSession)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="SESSION TITLE"
            placeholder="e.g. Acoustic Showcase"
            error={errors.title?.message}
            {...register('title')}
          />

          <div>
            <Input
              label="CATEGORY"
              list="samaaroh-category-suggestions"
              placeholder="Music, Dance, Keynote..."
              error={errors.category?.message}
              {...register('category')}
            />
            <datalist id="samaaroh-category-suggestions">
              {CATEGORY_SUGGESTIONS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <Select label="HALL" error={errors.hall_id?.message} {...register('hall_id')}>
            {halls.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.code})
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="DATE"
              type="date"
              error={errors.date?.message}
              {...register('date')}
            />
            <Input
              label="PLANNED START"
              type="time"
              error={errors.start_time?.message}
              {...register('start_time')}
            />
            <Input
              label="DURATION (MIN)"
              type="number"
              min={5}
              max={480}
              error={errors.duration_minutes?.message}
              {...register('duration_minutes', { valueAsNumber: true })}
            />
          </div>

          <Textarea
            label="DESCRIPTION"
            placeholder="Optional notes for attendees and backstage."
            {...register('description')}
          />

          <div className="pt-2 border-t border-ink-15 flex flex-col gap-2">
            <label htmlFor="participant-contact" className="type-eyebrow text-ink-45">
              PARTICIPANTS (EMAIL OR PHONE)
            </label>
            <div className="flex gap-2">
              <input
                id="participant-contact"
                type="text"
                value={participantInput}
                onChange={(e) => setParticipantInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddParticipant();
                  }
                }}
                placeholder="performer@domain.com"
                className="flex-1 min-h-touch h-[44px] px-[14px] rounded-md bg-bg border border-ink-15 text-body text-ink placeholder:text-ink-45 focus:outline-none focus:border-ink"
              />
              <Button variant="secondary" onClick={handleAddParticipant}>
                Add
              </Button>
            </div>

            {participants.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {participants.map((p) => (
                  <span
                    key={p.contact}
                    className="inline-flex items-center gap-2 h-8 pl-3 pr-2 rounded-pill bg-sand border border-ink-15 text-caption text-ink"
                  >
                    <span>{p.contact}</span>
                    <StatusPill variant={p.status} />
                    <button
                      type="button"
                      aria-label={`Remove ${p.contact}`}
                      onClick={() =>
                        setParticipants((prev) =>
                          prev.filter((item) => item.contact !== p.contact),
                        )
                      }
                      className="text-caption text-ink-60 hover:text-ink px-1"
                    >
                      x
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        open={confirmDelete !== null}
        eyebrow="DELETE SESSION"
        title={`Remove "${confirmDelete?.title ?? 'session'}"?`}
        description="This session will be deleted from the schedule."
        confirmLabel="Delete session"
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(null)}
      />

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
            }${
              res.createdHallsCount > 0
                ? ` and ${res.createdHallsCount} ${
                    res.createdHallsCount === 1 ? 'hall' : 'halls'
                  }`
                : ''
            }`,
          );
        }}
      />
    </div>
  );
}
