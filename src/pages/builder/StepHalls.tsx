import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { deleteHall, upsertHall } from '@/api/client';
import type { HallRecord, HallStatus, HallType } from '@/api/types';
import {
  Button,
  ConfirmDialog,
  Drawer,
  EmptyState,
  HallCard,
  Input,
  Select,
  useToast,
} from '@/components/ui';

const HALL_TYPES: HallType[] = [
  'Main Hall',
  'Auditorium',
  'Overflow Hall',
  'Outdoor / Tent',
  'Classroom',
  'Lounge',
  'Custom',
];

const hallSchema = z.object({
  name: z.string().trim().min(2, 'Hall name is required.'),
  type: z.enum([
    'Main Hall',
    'Auditorium',
    'Overflow Hall',
    'Outdoor / Tent',
    'Classroom',
    'Lounge',
    'Custom',
  ]),
  total_seats: z
    .number({ error: 'Enter total seats.' })
    .int()
    .min(1, 'Total seats must be at least 1.')
    .max(50000, 'Max 50,000 seats.'),
  location: z.string().trim().min(2, 'Location note is required.'),
  is_closed: z.boolean(),
});

type HallFormValues = z.infer<typeof hallSchema>;

function toPreviewHallStatus(hall: HallRecord): HallStatus {
  return {
    id: hall.id,
    code: hall.code,
    name: hall.name,
    type: hall.type,
    location: hall.location,
    total_seats: hall.total_seats,
    occupied_seats: hall.occupied_seats,
    open_seats: Math.max(0, hall.total_seats - hall.occupied_seats),
    is_closed: hall.is_closed,
    current_state: 'IDLE',
    current_session: null,
    current_break: null,
  };
}

export interface StepHallsProps {
  eventId: string;
  halls: HallRecord[];
  onChanged: () => Promise<void>;
}

export function StepHalls({ eventId, halls, onChanged }: StepHallsProps) {
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingHall, setEditingHall] = useState<HallRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<HallRecord | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<HallFormValues>({
    resolver: zodResolver(hallSchema),
    defaultValues: {
      name: '',
      type: 'Main Hall',
      total_seats: 150,
      location: '',
      is_closed: false,
    },
  });

  const isClosedVal = watch('is_closed');

  const openAddDrawer = () => {
    setEditingHall(null);
    reset({
      name: '',
      type: 'Main Hall',
      total_seats: 150,
      location: '',
      is_closed: false,
    });
    setDrawerOpen(true);
  };

  const openEditDrawer = (hall: HallRecord) => {
    setEditingHall(hall);
    reset({
      name: hall.name,
      type: hall.type,
      total_seats: hall.total_seats,
      location: hall.location,
      is_closed: hall.is_closed,
    });
    setDrawerOpen(true);
  };

  const handleSaveHall = async (values: HallFormValues) => {
    await upsertHall(eventId, {
      id: editingHall?.id,
      ...values,
    });
    setDrawerOpen(false);
    await onChanged();
    showToast(editingHall ? 'Hall updated' : 'Hall added');
  };

  const handleDuplicate = async (hall: HallRecord) => {
    await upsertHall(eventId, {
      name: `${hall.name} Copy`,
      type: hall.type,
      total_seats: hall.total_seats,
      location: hall.location,
      is_closed: hall.is_closed,
    });
    await onChanged();
    showToast('Hall duplicated');
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await deleteHall(eventId, confirmDelete.id);
    setConfirmDelete(null);
    await onChanged();
    showToast('Hall deleted');
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <p className="text-body text-ink-60">
          Define each room or stage and its seat capacity.
        </p>
        <Button variant="primary" onClick={openAddDrawer}>
          Add hall
        </Button>
      </div>

      {halls.length === 0 ? (
        <EmptyState
          eyebrow="NO HALLS ADDED"
          message="Add at least one hall or stage before creating your event schedule."
          actionLabel="Add hall"
          onAction={openAddDrawer}
        />
      ) : (
        <div
          className={`grid grid-cols-1 gap-4 ${
            halls.length >= 3 ? 'md:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2'
          }`}
        >
          {halls.map((hall) => (
            <div key={hall.id} className="flex flex-col gap-2">
              <HallCard hall={toPreviewHallStatus(hall)} />
              <div className="flex items-center gap-2 px-1">
                <span className="type-eyebrow text-ink-45 mr-auto">
                  {hall.type}
                </span>
                <Button
                  variant="ghost"
                  className="h-9 min-h-touch px-3 text-caption"
                  onClick={() => openEditDrawer(hall)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  className="h-9 min-h-touch px-3 text-caption"
                  onClick={() => void handleDuplicate(hall)}
                >
                  Duplicate
                </Button>
                <Button
                  variant="ghost"
                  className="h-9 min-h-touch px-3 text-caption"
                  onClick={() => setConfirmDelete(hall)}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Drawer
        open={drawerOpen}
        eyebrow={editingHall ? editingHall.code : 'NEW HALL'}
        title={editingHall ? 'Edit hall' : 'Add hall'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <div className="flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="hall-drawer-form"
              variant="primary"
              disabled={isSubmitting}
            >
              {editingHall ? 'Save changes' : 'Add hall'}
            </Button>
          </div>
        }
      >
        <form
          id="hall-drawer-form"
          onSubmit={handleSubmit(handleSaveHall)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="HALL NAME"
            placeholder="e.g. Main Auditorium"
            error={errors.name?.message}
            {...register('name')}
          />

          <Select label="HALL TYPE" error={errors.type?.message} {...register('type')}>
            {HALL_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>

          <Input
            label="TOTAL SEATS"
            type="number"
            min={1}
            error={errors.total_seats?.message}
            {...register('total_seats', { valueAsNumber: true })}
          />

          <Input
            label="LOCATION NOTE"
            placeholder="e.g. Ground floor · East wing"
            error={errors.location?.message}
            {...register('location')}
          />

          <div className="flex items-center justify-between pt-2 border-t border-ink-15">
            <div>
              <p className="text-body-medium text-ink">Gate status</p>
              <p className="text-caption text-ink-60">
                Closed halls appear muted on the public guide
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={!isClosedVal}
              onClick={() => setValue('is_closed', !isClosedVal)}
              className={`min-h-touch px-3.5 rounded-pill border text-pill ${
                isClosedVal
                  ? 'bg-transparent border-ink-15 text-ink-60'
                  : 'bg-ink border-ink text-on-ink'
              }`}
            >
              {isClosedVal ? 'Closed' : 'Open'}
            </button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        open={confirmDelete !== null}
        eyebrow="DELETE HALL"
        title={`Delete ${confirmDelete?.name ?? 'hall'}?`}
        description="Any sessions scheduled in this hall will also be removed."
        confirmLabel="Delete hall"
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
