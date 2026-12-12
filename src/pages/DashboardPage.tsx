import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { deleteDraftEvent, fetchDashboardEvents } from '@/api/client';
import type { EventLifecycleStatus } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { OrganiserShell } from '@/components/layout/OrganiserShell';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  PageSkeleton,
  SectionHeader,
  StatusPill,
  useToast,
  type StatusPillVariant,
} from '@/components/ui';

const EVENT_STATUS_PILL: Record<EventLifecycleStatus, StatusPillVariant> = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  LIVE: 'live',
  CLOSED: 'closed',
};

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isManager = user?.role === 'MANAGER';

  const { data: events, isLoading, isError, refetch } = useQuery({
    queryKey: ['dashboard-events'],
    queryFn: fetchDashboardEvents,
  });

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    await deleteDraftEvent(confirmDeleteId);
    setConfirmDeleteId(null);
    await queryClient.invalidateQueries({ queryKey: ['dashboard-events'] });
    showToast('Draft deleted');
  };

  return (
    <OrganiserShell
      breadcrumb={['Dashboard']}
      rightAction={
        isManager ? (
          <Button variant="primary" onClick={() => navigate('/builder/new')}>
            New event
          </Button>
        ) : undefined
      }
    >
      {isLoading ? (
        <PageSkeleton />
      ) : isError ? (
        <div className="py-8">
          <p className="type-eyebrow text-ink-45">ERROR</p>
          <p className="mt-2 text-body text-ink-60">
            Could not load events.
          </p>
          <Button variant="primary" className="mt-4" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <section aria-labelledby="dashboard-events-heading">
          <SectionHeader
            eyebrow="01 / ORGANISER WORKSPACE"
            title="My events"
            titleId="dashboard-events-heading"
          />

          {!events || events.length === 0 ? (
            <EmptyState
              eyebrow="NO EVENTS YET"
              message="Create your first event to set up halls, sessions, and a live attendee guide."
              actionLabel={isManager ? 'New event' : undefined}
              onAction={isManager ? () => navigate('/builder/new') : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {events.map(({ event, halls_count, sessions_count, total_seats }) => (
                <article
                  key={event.id}
                  className="bg-sand rounded-lg p-5 flex flex-col justify-between gap-4 border border-ink-25"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="type-eyebrow text-ink-45 tabular-nums">
                        {event.start_date}
                        {event.end_date !== event.start_date
                          ? ` – ${event.end_date}`
                          : ''}
                      </span>
                      <StatusPill variant={EVENT_STATUS_PILL[event.status]} />
                    </div>

                    <h3 className="mt-2 text-card-title text-ink">{event.name}</h3>
                    <p className="mt-0.5 text-caption text-ink-60">
                      {event.venue_name || 'Venue not set'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-ink-15 flex flex-col gap-3">
                    <p className="text-caption text-ink-60 tabular-nums">
                      {halls_count} {halls_count === 1 ? 'hall' : 'halls'} ·{' '}
                      {sessions_count}{' '}
                      {sessions_count === 1 ? 'session' : 'sessions'} ·{' '}
                      {total_seats} seats
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      {event.status === 'DRAFT' ? (
                        isManager && (
                          <>
                            <Button
                              variant="surface"
                              onClick={() => navigate(`/builder/${event.id}`)}
                            >
                              Continue draft
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => setConfirmDeleteId(event.id)}
                            >
                              Delete
                            </Button>
                          </>
                        )
                      ) : (
                        <>
                          <Button
                            variant="surface"
                            onClick={() =>
                              navigate(
                                isManager
                                  ? `/e/${event.id}/manage`
                                  : `/e/${event.id}/team`,
                              )
                            }
                          >
                            Open console
                          </Button>
                          <Link
                            to={`/e/${event.id}/qr`}
                            className="min-h-touch h-[44px] px-4 rounded-md border border-ink-25 bg-bg text-button text-ink inline-flex items-center hover:border-ink-45 hover:bg-sand-50 no-underline"
                          >
                            QR & Share
                          </Link>
                          <Link
                            to={`/e/${event.id}`}
                            className="min-h-touch h-[44px] px-3 rounded-md text-button text-ink-60 hover:text-ink inline-flex items-center no-underline"
                          >
                            Public guide
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        eyebrow="DELETE DRAFT"
        title="Delete this draft event?"
        description="All halls and sessions in this draft will be removed."
        confirmLabel="Delete draft"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </OrganiserShell>
  );
}
