import { useEffect, type ChangeEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { EventRecord } from '@/api/types';
import { Button, Input, Select, Textarea } from '@/components/ui';

const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
];

const eventSchema = z
  .object({
    name: z.string().trim().min(2, 'Event title must be at least 2 characters.'),
    description: z.string().trim().max(300, 'Keep description under 300 characters.'),
    venue_name: z.string().trim().min(2, 'Venue name is required.'),
    start_date: z.string().min(1, 'Start date is required.'),
    end_date: z.string().min(1, 'End date is required.'),
    timezone: z.string().min(1, 'Timezone is required.'),
  })
  .refine((d) => d.end_date >= d.start_date, {
    message: 'End date cannot be earlier than start date.',
    path: ['end_date'],
  });

export type EventDetailsFormValues = z.infer<typeof eventSchema>;

export interface StepEventDetailsProps {
  event: EventRecord;
  onSave: (patch: Partial<EventRecord>) => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
  onNext: () => void;
}

export function StepEventDetails({
  event,
  onSave,
  onDirtyChange,
  onNext,
}: StepEventDetailsProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<EventDetailsFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      name: event.name === 'Untitled Event' ? '' : event.name,
      description: event.description,
      venue_name: event.venue_name,
      start_date: event.start_date,
      end_date: event.end_date,
      timezone: event.timezone,
    },
  });

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void onSave({ logo_data_url: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values: EventDetailsFormValues) => {
    await onSave(values);
    reset(values);
    onDirtyChange(false);
    onNext();
  };

  return (
    <form
      id="builder-step-1-form"
      onSubmit={handleSubmit(onSubmit)}
      className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 items-start"
      noValidate
    >
      <div className="rounded-lg border border-ink-25 bg-bg p-5 md:p-6 flex flex-col gap-5">
        <Input
          label="EVENT TITLE"
          placeholder="e.g. Annual Cultural Fest 2026"
          error={errors.name?.message}
          {...register('name')}
        />

        <Textarea
          label="SHORT DESCRIPTION"
          placeholder="One or two calm sentences describing the programme."
          error={errors.description?.message}
          {...register('description')}
        />

        <Input
          label="VENUE NAME"
          placeholder="e.g. Central Arts Campus"
          error={errors.venue_name?.message}
          {...register('venue_name')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="START DATE"
            type="date"
            error={errors.start_date?.message}
            {...register('start_date')}
          />
          <Input
            label="END DATE"
            type="date"
            error={errors.end_date?.message}
            {...register('end_date')}
          />
        </div>

        <Select
          label="TIMEZONE"
          error={errors.timezone?.message}
          {...register('timezone')}
        >
          {TIMEZONES.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-col gap-4">
        <div className="bg-sand rounded-lg p-5 border border-ink-25 flex flex-col gap-4">
          <p className="type-eyebrow text-ink-45">EVENT BRANDING</p>
          <div className="flex items-center gap-3">
            {event.logo_data_url ? (
              <img
                src={event.logo_data_url}
                alt="Event mark preview"
                className="w-12 h-12 rounded-md object-cover border border-ink-25 bg-bg"
              />
            ) : (
              <div className="w-12 h-12 rounded-md border border-ink-25 bg-bg flex items-center justify-center type-eyebrow text-ink-45">
                LOGO
              </div>
            )}
            <div>
              <p className="text-body-medium text-ink">Optional event mark</p>
              <p className="text-caption text-ink-60">Local preview only</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="min-h-touch h-[44px] px-4 rounded-md border border-ink-25 bg-bg text-button text-ink inline-flex items-center cursor-pointer hover:border-ink-45 hover:bg-sand-50">
              <span>Upload image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="sr-only"
              />
            </label>
            {event.logo_data_url && (
              <Button
                variant="ghost"
                className="bg-bg"
                onClick={() => void onSave({ logo_data_url: undefined })}
              >
                Remove
              </Button>
            )}
          </div>
        </div>

        <div className="hidden md:flex justify-end pt-2">
          <Button type="submit" variant="primary" fullWidth disabled={isSubmitting}>
            Save & continue
          </Button>
        </div>
      </div>
    </form>
  );
}
