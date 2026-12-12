import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import {
  deleteEvent,
  fetchEventDetail,
  updateEventLifecycle,
  updateEventMeta,
} from '@/api/client';
import { OrganiserShell } from '@/components/layout/OrganiserShell';
import {
  Button,
  ConfirmDialog,
  Input,
  PageSkeleton,
  SectionHeader,
  Select,
  StatusPill,
  Textarea,
  useToast,
} from '@/components/ui';

const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
];

const settingsSchema = z.object({
  name: z.string().trim().min(2, 'Title is required.'),
  description: z.string().trim().max(300),
  venue_name: z.string().trim().min(2, 'Venue is required.'),
  start_date: z.string().min(1),
  end_date: z.string().min(1),
  timezone: z.string().min(1),
});

type SettingsValues = z.infer<typeof settingsSchema>;

export function SettingsPage() {
  const { eventId = 'annual-cultural-fest-2026' } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [confirmAction, setConfirmAction] = useState<'close' | 'delete' | null>(
    null,
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['event-detail', eventId],
    queryFn: () => fetchEventDetail(eventId),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
  });

  useEffect(() => {
    if (!data) return;
    reset({
      name: data.event.name,
      description: data.event.description,
      venue_name: data.event.venue_name,
      start_date: data.event.start_date,
      end_date: data.event.end_date,
      timezone: data.event.timezone,
    });
  }, [data, reset]);

  const handleSave = async (values: SettingsValues) => {
    await updateEventMeta(eventId, values);
    await queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard-events'] });
    await queryClient.invalidateQueries({ queryKey: ['event-status', eventId] });
    showToast('Event settings saved');
  };

  const handleConfirm = async () => {
    if (confirmAction === 'close') {
      await updateEventLifecycle(eventId, 'CLOSED');
      await queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-events'] });
      setConfirmAction(null);
      showToast('Event closed');
      return;
    }
    if (confirmAction === 'delete') {
      await deleteEvent(eventId);
      await queryClient.invalidateQueries({ queryKey: ['dashboard-events'] });
      await queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
      await queryClient.invalidateQueries({ queryKey: ['event-status', eventId] });
      setConfirmAction(null);
      showToast('Event marked as cancelled');
      navigate('/dashboard', { replace: true });
    }
  };

  return (
    <OrganiserShell
      eventId={eventId}
      breadcrumb={['Dashboard', data?.event.name ?? eventId, 'Settings']}
    >
      {isLoading ? (
        <PageSkeleton />
      ) : isError || !data ? (
        <div className="py-8">
          <p className="type-eyebrow text-ink-45">ERROR</p>
          <p className="mt-2 text-body text-ink-60">Could not load settings.</p>
          <Button variant="primary" className="mt-4" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-8 items-start">
          <div>
            <SectionHeader
              eyebrow="01 / CONFIGURATION"
              title="Event settings"
              rightSlot={
                <StatusPill
                  variant={
                    data.event.status === 'LIVE'
                      ? 'live'
                      : data.event.status === 'PUBLISHED'
                        ? 'published'
                        : data.event.status === 'CLOSED'
                          ? 'closed'
                          : data.event.status === 'CANCELLED'
                            ? 'cancelled'
                            : 'draft'
                  }
                />
              }
            />

            <form
              onSubmit={handleSubmit(handleSave)}
              className="rounded-lg border border-ink-25 bg-bg p-5 md:p-6 flex flex-col gap-4"
              noValidate
            >
              <Input
                label="EVENT TITLE"
                error={errors.name?.message}
                {...register('name')}
              />
              <Textarea
                label="DESCRIPTION"
                error={errors.description?.message}
                {...register('description')}
              />
              <Input
                label="VENUE"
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
              <Select label="TIMEZONE" {...register('timezone')}>
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </Select>

              <div className="pt-2">
                <Button type="submit" variant="primary" disabled={isSubmitting}>
                  Save settings
                </Button>
              </div>
            </form>
          </div>

          <section
            aria-labelledby="lifecycle-heading"
            className="flex flex-col gap-4"
          >
            <SectionHeader
              eyebrow="02 / LIFECYCLE"
              title="Event state"
              titleId="lifecycle-heading"
            />
            <div className="bg-sand rounded-lg p-5 border border-ink-25 flex flex-col gap-4">
              <div>
                <p className="text-body-medium text-ink">
                  {data.event.status === 'CLOSED'
                    ? 'Event is closed'
                    : data.event.status === 'CANCELLED'
                      ? 'Event is cancelled'
                      : data.event.status === 'DRAFT'
                        ? 'Draft event'
                        : 'Active public event'}
                </p>
                <p className="mt-1 text-caption text-ink-60">
                  {data.event.status === 'CLOSED'
                    ? 'Reopen to allow live stage updates again.'
                    : data.event.status === 'CANCELLED'
                      ? 'This event is marked as cancelled and hidden from dashboards.'
                      : 'Closing locks live controls; deleting marks the event as cancelled.'}
                </p>
              </div>

              <div className="pt-3 border-t border-ink-15 flex flex-wrap gap-2">
                {data.event.status === 'CLOSED' ? (
                  <Button
                    variant="surface"
                    onClick={async () => {
                      await updateEventLifecycle(eventId, 'LIVE');
                      await queryClient.invalidateQueries({
                        queryKey: ['event-detail', eventId],
                      });
                      showToast('Event reopened');
                    }}
                  >
                    Reopen event
                  </Button>
                ) : data.event.status !== 'CANCELLED' ? (
                  <Button
                    variant="ghost"
                    className="border-ink bg-bg"
                    onClick={() => setConfirmAction('close')}
                  >
                    Close event
                  </Button>
                ) : null}

                {data.event.status !== 'CANCELLED' && (
                  <Button
                    variant="ghost"
                    className="border-ink bg-bg"
                    onClick={() => setConfirmAction('delete')}
                  >
                    Delete event
                  </Button>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirmAction !== null}
        eyebrow={confirmAction === 'delete' ? 'DELETE EVENT' : 'CLOSE EVENT'}
        title={
          confirmAction === 'delete'
            ? 'Delete this event?'
            : 'Close this event?'
        }
        description={
          confirmAction === 'delete'
            ? 'This event will be marked as cancelled and hidden from all dashboards.'
            : 'The public page will display a concluded read-only summary.'
        }
        confirmLabel={confirmAction === 'delete' ? 'Delete event' : 'Close event'}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirmAction(null)}
      />
    </OrganiserShell>
  );
}
