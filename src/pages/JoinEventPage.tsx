import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchMe, saveSubscription } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { AttendeeShell } from '@/components/layout/AttendeeShell';
import {
  Button,
  ChoiceCard,
  EmptyState,
  FilterChip,
  Input,
  PageSkeleton,
  SectionHeader,
  StatusPill,
  useToast,
} from '@/components/ui';
import { formatTimeHHMM } from '@/utils/time';

export function JoinEventPage() {
  const { eventId = 'annual-cultural-fest-2026' } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'SINGLE' | 'MULTIPLE'>('MULTIPLE');
  const [roleChoice, setRoleChoice] = useState<'AUDIENCE' | 'PARTICIPANT'>('AUDIENCE');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [hallFilter, setHallFilter] = useState<string>('ALL');
  const [saving, setSaving] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['me', eventId, user?.email],
    queryFn: () => fetchMe(eventId, user!),
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (!data) return;
    if (data.selection_mode) setMode(data.selection_mode);
    if (data.selected_session_ids.length > 0) {
      setSelectedIds(data.selected_session_ids);
    }
    if (data.user.role === 'PARTICIPANT' && data.is_eligible_participant) {
      setRoleChoice('PARTICIPANT');
    } else {
      setRoleChoice('AUDIENCE');
    }
  }, [data]);

  const availableSessions = useMemo(() => {
    if (!data) return [];
    return data.sessions.filter(
      (s) => !s.is_break && s.status !== 'CANCELLED',
    );
  }, [data]);

  const halls = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of availableSessions) {
      map.set(s.hall_id, s.hall_name);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [availableSessions]);

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return availableSessions.filter((s) => {
      if (hallFilter !== 'ALL' && s.hall_id !== hallFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.hall_name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [availableSessions, hallFilter, search]);

  const handleSelectMode = (nextMode: 'SINGLE' | 'MULTIPLE') => {
    setMode(nextMode);
    if (nextMode === 'SINGLE' && selectedIds.length > 1) {
      setSelectedIds([selectedIds[0]]);
    }
  };

  const toggleSession = (id: string) => {
    if (mode === 'SINGLE') {
      setSelectedIds([id]);
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleContinue = async () => {
    if (!user || selectedIds.length === 0) return;
    setSaving(true);
    try {
      await saveSubscription(eventId, user, {
        role: data?.is_eligible_participant ? roleChoice : 'AUDIENCE',
        mode,
        session_ids: selectedIds,
      });
      await queryClient.invalidateQueries({ queryKey: ['me', eventId] });
      showToast('Schedule saved');
      navigate(`/e/${eventId}/me`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AttendeeShell eventId={eventId} eventName={data?.event.name ?? 'Join Event'}>
      {isLoading || !data ? (
        <PageSkeleton />
      ) : isError ? (
        <main className="max-w-container mx-auto px-5 md:px-10 py-10">
          <p className="type-eyebrow text-ink-45">ERROR</p>
          <p className="mt-2 text-body text-ink-60">Could not load sessions.</p>
          <Button variant="primary" className="mt-4" onClick={() => void refetch()}>
            Retry
          </Button>
        </main>
      ) : (
        <main className="w-full max-w-container mx-auto px-5 md:px-10 pt-6 md:pt-8 pb-4">
          <div className="flex flex-col gap-2">
            <p className="type-eyebrow text-ink-45">PERSONALISE YOUR GUIDE</p>
            <h1 className="text-display md:text-display-xl text-ink">Select your sessions</h1>
            <p className="text-body text-ink-60 max-w-[620px]">
              Choose how you want to follow {data.event.name}. You can adjust this anytime.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 items-start">
            <div className="flex flex-col gap-8">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <section aria-labelledby="mode-heading">
                  <SectionHeader
                    eyebrow="01 / TRACKING MODE"
                    title="How many sessions?"
                    titleId="mode-heading"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <ChoiceCard
                      eyebrow="FOCUS"
                      title="One session"
                      description="Large countdown block for your single priority."
                      selected={mode === 'SINGLE'}
                      onClick={() => handleSelectMode('SINGLE')}
                    />
                    <ChoiceCard
                      eyebrow="TIMELINE"
                      title="Multiple sessions"
                      description="Personal timeline with clash markers and alerts."
                      selected={mode === 'MULTIPLE'}
                      onClick={() => handleSelectMode('MULTIPLE')}
                    />
                  </div>
                </section>

                <section aria-labelledby="role-heading">
                  <SectionHeader
                    eyebrow="02 / ATTENDANCE ROLE"
                    title="Your role"
                    titleId="role-heading"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <ChoiceCard
                      eyebrow="GUEST"
                      title="Audience"
                      description="Live hall status, seats, and general notices."
                      selected={roleChoice === 'AUDIENCE'}
                      onClick={() => setRoleChoice('AUDIENCE')}
                    />
                    <ChoiceCard
                      eyebrow="BACKSTAGE"
                      title="Participant"
                      description={
                        data.is_eligible_participant
                          ? 'Includes participant-targeted dispatch notices.'
                          : 'Available only if your email is on a participant list.'
                      }
                      selected={roleChoice === 'PARTICIPANT'}
                      disabled={!data.is_eligible_participant}
                      className={!data.is_eligible_participant ? 'opacity-50 cursor-not-allowed' : ''}
                      onClick={() => {
                        if (data.is_eligible_participant) setRoleChoice('PARTICIPANT');
                      }}
                    />
                  </div>
                </section>
              </div>

              <section aria-labelledby="pick-sessions-heading">
                <SectionHeader
                  eyebrow="03 / PROGRAMME"
                  title="Pick sessions"
                  titleId="pick-sessions-heading"
                />

                <div className="flex flex-col gap-3 mb-4">
                  <Input
                    placeholder="Search by session, hall, or category..."
                    aria-label="Search sessions"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />

                  <div className="flex flex-wrap gap-2">
                    <FilterChip
                      active={hallFilter === 'ALL'}
                      variant="plain"
                      onClick={() => setHallFilter('ALL')}
                    >
                      All halls
                    </FilterChip>
                    {halls.map((h) => (
                      <FilterChip
                        key={h.id}
                        active={hallFilter === h.id}
                        variant="hall"
                        onClick={() => setHallFilter(h.id)}
                      >
                        {h.name}
                      </FilterChip>
                    ))}
                  </div>
                </div>

                {filteredSessions.length === 0 ? (
                  <EmptyState
                    eyebrow="NO MATCHES"
                    message="No sessions match your search. Clear filters to view the full timetable."
                    actionLabel="Reset filters"
                    onAction={() => {
                      setSearch('');
                      setHallFilter('ALL');
                    }}
                  />
                ) : (
                  <div
                    role={mode === 'SINGLE' ? 'radiogroup' : 'group'}
                    aria-label="Available sessions"
                    className="rounded-lg border border-ink-25 bg-bg overflow-hidden"
                  >
                    {filteredSessions.map((s, idx) => {
                      const checked = selectedIds.includes(s.id);
                      const isLast = idx === filteredSessions.length - 1;
                      return (
                        <label
                          key={s.id}
                          className={`min-h-[56px] py-3 px-4 flex items-center justify-between gap-3 cursor-pointer transition-colors duration-fast ${
                            !isLast ? 'border-b border-ink-15' : ''
                          } ${checked ? 'bg-sand' : 'hover:bg-sand-50'}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type={mode === 'SINGLE' ? 'radio' : 'checkbox'}
                              name="session-selection"
                              checked={checked}
                              onChange={() => toggleSession(s.id)}
                              className="w-5 h-5 accent-ink shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-body-medium font-semibold text-ink truncate">
                                {s.title}
                              </p>
                              <p className="text-caption text-ink-60 tabular-nums">
                                {formatTimeHHMM(s.estimated_start_time)} · {s.hall_name} ·{' '}
                                {s.duration_minutes} min
                              </p>
                            </div>
                          </div>

                          <StatusPill variant="upcoming" label={s.category} />
                        </label>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Desktop sticky selection summary */}
            <aside
              aria-label="Selection summary"
              className="hidden lg:flex flex-col gap-4 bg-sand rounded-lg border border-ink-25 p-5 sticky top-6"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-ink-25">
                <span className="type-eyebrow text-ink-45">YOUR PLAN</span>
                <StatusPill
                  variant="upcoming"
                  label={mode === 'SINGLE' ? 'One session' : 'Multiple'}
                />
              </div>

              <div>
                <p className="text-numeric-lg text-ink tabular-nums">
                  {selectedIds.length}
                </p>
                <p className="text-caption text-ink-60">
                  {selectedIds.length === 1 ? 'session selected' : 'sessions selected'} ·{' '}
                  {roleChoice === 'PARTICIPANT' ? 'Participant' : 'Audience'}
                </p>
              </div>

              {selectedIds.length > 0 && (
                <div className="flex flex-col gap-2 pt-2 border-t border-ink-15 max-h-[260px] overflow-y-auto">
                  {availableSessions
                    .filter((s) => selectedIds.includes(s.id))
                    .map((s) => (
                      <div key={s.id} className="text-caption flex items-center justify-between gap-2">
                        <span className="text-ink font-medium truncate">{s.title}</span>
                        <span className="text-ink-60 tabular-nums shrink-0">
                          {formatTimeHHMM(s.estimated_start_time)}
                        </span>
                      </div>
                    ))}
                </div>
              )}

              <Button
                variant="primary"
                fullWidth
                disabled={selectedIds.length === 0 || saving}
                onClick={() => void handleContinue()}
              >
                {saving ? 'Saving...' : 'Continue'}
              </Button>
            </aside>
          </div>

          {/* Sticky Continue bar for mobile & tablet */}
          <div className="lg:hidden sticky bottom-0 -mx-5 md:-mx-10 px-5 md:px-10 mt-6 z-30 bg-bg border-t border-ink-25 py-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-caption text-ink-60 tabular-nums">
                {selectedIds.length} {selectedIds.length === 1 ? 'session' : 'sessions'} selected
              </span>
              <Button
                variant="primary"
                disabled={selectedIds.length === 0 || saving}
                onClick={() => void handleContinue()}
              >
                {saving ? 'Saving...' : 'Continue'}
              </Button>
            </div>
          </div>
        </main>
      )}
    </AttendeeShell>
  );
}
