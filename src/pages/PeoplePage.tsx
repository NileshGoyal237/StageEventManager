import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { fetchEventDetail } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { OrganiserShell } from '@/components/layout/OrganiserShell';
import {
  Button,
  EmptyState,
  Input,
  PageSkeleton,
  SectionHeader,
  StatusPill,
} from '@/components/ui';
import { StepTeam } from '@/pages/builder/StepTeam';
import { formatTimeHHMM } from '@/utils/time';

export function PeoplePage() {
  const { eventId = 'annual-cultural-fest-2026' } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const isManager = user?.role === 'MANAGER';
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['event-detail', eventId],
    queryFn: () => fetchEventDetail(eventId),
  });

  const participantRows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    const rows: Array<{
      contact: string;
      status: 'invited' | 'joined';
      sessionTitle: string;
      time: string;
    }> = [];

    for (const s of data.sessions) {
      for (const p of s.participants) {
        if (
          q &&
          !p.contact.toLowerCase().includes(q) &&
          !s.title.toLowerCase().includes(q)
        ) {
          continue;
        }
        rows.push({
          contact: p.contact,
          status: p.status,
          sessionTitle: s.title,
          time: formatTimeHHMM(s.estimated_start_time),
        });
      }
    }
    return rows;
  }, [data, search]);

  const refreshDetail = async () => {
    await queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
  };

  return (
    <OrganiserShell
      eventId={eventId}
      breadcrumb={['Dashboard', data?.event.name ?? eventId, 'People']}
    >
      {isLoading ? (
        <PageSkeleton />
      ) : isError || !data ? (
        <div className="py-8">
          <p className="type-eyebrow text-ink-45">ERROR</p>
          <p className="mt-2 text-body text-ink-60">Could not load people lists.</p>
          <Button variant="primary" className="mt-4" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-10">
          <section aria-labelledby="people-team-heading">
            <SectionHeader
              eyebrow="01 / ORGANISERS"
              title="Team members"
              titleId="people-team-heading"
            />
            {isManager ? (
              <StepTeam
                eventId={eventId}
                members={data.teamMembers}
                onChanged={refreshDetail}
              />
            ) : (
              <div className="rounded-lg border border-ink-25 bg-bg overflow-hidden">
                {data.teamMembers.map((m, idx) => (
                  <div
                    key={m.id}
                    className={`min-h-[52px] px-4 py-2.5 flex items-center justify-between gap-3 ${
                      idx < data.teamMembers.length - 1 ? 'border-b border-ink-15' : ''
                    }`}
                  >
                    <span className="text-body-medium text-ink">{m.email}</span>
                    <StatusPill
                      variant={m.role === 'MANAGER' ? 'manager' : 'team'}
                      label={m.role === 'MANAGER' ? 'Manager' : 'Organising Team'}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="people-participants-heading">
            <SectionHeader
              eyebrow="02 / STAGE LINEUP"
              title="Participants"
              titleId="people-participants-heading"
            />

            <div className="max-w-[420px] mb-4">
              <Input
                placeholder="Filter by contact or session..."
                aria-label="Filter participants"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {participantRows.length === 0 ? (
              <EmptyState
                eyebrow="NO PARTICIPANTS"
                message="Add participant contacts inside sessions in the Event Builder or Manager Console."
              />
            ) : (
              <div className="rounded-lg border border-ink-25 bg-bg overflow-hidden">
                {participantRows.map((row, idx) => (
                  <div
                    key={`${row.contact}-${row.sessionTitle}-${idx}`}
                    className={`min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 ${
                      idx < participantRows.length - 1 ? 'border-b border-ink-15' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-body-medium text-ink truncate">
                        {row.contact}
                      </p>
                      <p className="text-caption text-ink-60 tabular-nums">
                        {row.time} · {row.sessionTitle}
                      </p>
                    </div>
                    <StatusPill variant={row.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </OrganiserShell>
  );
}
