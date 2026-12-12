import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { adjustHallSeats, upsertHall } from '@/api/client';
import type { HallStatus, HallType } from '@/api/types';
import {
  Button,
  Drawer,
  HallCard,
  Input,
  SeatStepper,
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

const hallEditSchema = z.object({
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
  total_seats: z.number({ error: 'Enter total seats.' }).int().min(1).max(50000),
  location: z.string().trim().min(2, 'Location note is required.'),
});

type HallEditValues = z.infer<typeof hallEditSchema>;

export interface HallsPanelProps {
  eventId: string;
  halls: HallStatus[];
  canEditStructure: boolean;
  onChanged: () => Promise<void>;
}

export function HallsPanel({
  eventId,
  halls,
  canEditStructure,
  onChanged,
}: HallsPanelProps) {
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingHall, setEditingHall] = useState<HallStatus | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<HallEditValues>({
    resolver: zodResolver(hallEditSchema),
    defaultValues: {
      name: '',
      type: 'Main Hall',
      total_seats: 150,
      location: '',
    },
  });

  const openAdd = () => {
    setEditingHall(null);
    reset({ name: '', type: 'Main Hall', total_seats: 150, location: '' });
    setDrawerOpen(true);
  };

  const openEdit = (h: HallStatus) => {
    setEditingHall(h);
    reset({
      name: h.name,
      type: h.type ?? 'Main Hall',
      total_seats: h.total_seats,
      location: h.location,
    });
    setDrawerOpen(true);
  };

  const handleSave = async (values: HallEditValues) => {
    await upsertHall(eventId, {
      id: editingHall?.id,
      name: values.name,
      type: values.type,
      total_seats: values.total_seats,
      location: values.location,
      is_closed: editingHall?.is_closed ?? false,
    });
    setDrawerOpen(false);
    await onChanged();
    showToast(editingHall ? 'Hall updated' : 'Hall added');
  };

  return (
    <div className="flex flex-col gap-5">
      {canEditStructure && (
        <div className="flex items-center justify-between gap-4">
          <p className="text-body text-ink-60">
            Update live occupancy or edit hall configuration.
          </p>
          <Button variant="primary" onClick={openAdd}>
            Add hall
          </Button>
        </div>
      )}

      <div
        className={`grid grid-cols-1 gap-4 ${
          halls.length >= 3 ? 'md:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2'
        }`}
      >
        {halls.map((hall) => (
          <div
            key={hall.id}
            className="bg-bg border border-ink-25 rounded-lg p-4 flex flex-col gap-4"
          >
            <HallCard hall={hall} />

            <SeatStepper
              occupiedSeats={hall.occupied_seats}
              totalSeats={hall.total_seats}
              isClosed={hall.is_closed}
              onAdjustOccupied={async (delta) => {
                await adjustHallSeats(eventId, hall.id, {
                  occupied_seats: hall.occupied_seats + delta,
                });
                await onChanged();
              }}
              onSetOccupied={async (val) => {
                await adjustHallSeats(eventId, hall.id, { occupied_seats: val });
                await onChanged();
              }}
              onToggleClosed={async (closed) => {
                await adjustHallSeats(eventId, hall.id, { is_closed: closed });
                await onChanged();
                showToast(closed ? `${hall.name} closed` : `${hall.name} opened`);
              }}
            />

            {canEditStructure && (
              <div className="pt-2 border-t border-ink-15 flex justify-end">
                <Button
                  variant="ghost"
                  className="h-9 min-h-touch px-3 text-caption"
                  onClick={() => openEdit(hall)}
                >
                  Edit hall
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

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
              form="console-hall-form"
              variant="primary"
              disabled={isSubmitting}
            >
              {editingHall ? 'Save changes' : 'Add hall'}
            </Button>
          </div>
        }
      >
        <form
          id="console-hall-form"
          onSubmit={handleSubmit(handleSave)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="HALL NAME"
            error={errors.name?.message}
            {...register('name')}
          />
          <Select label="HALL TYPE" {...register('type')}>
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
            error={errors.location?.message}
            {...register('location')}
          />
        </form>
      </Drawer>
    </div>
  );
}
