import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import {
  createDraftEvent,
  fetchEventDetail,
  updateEventLifecycle,
  updateEventMeta,
} from '@/api/client';
import type { EventRecord } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { OrganiserShell } from '@/components/layout/OrganiserShell';
import {
  Button,
  PageSkeleton,
  SectionHeader,
  useToast,
} from '@/components/ui';
import { StepEventDetails } from './StepEventDetails';
import { StepHalls } from './StepHalls';
import { StepReviewPublish } from './StepReviewPublish';
import { StepSessions } from './StepSessions';
import { StepTeam } from './StepTeam';

const STEPS = [
  { num: 1, title: 'Event details', eyebrow: 'EVENT' },
  { num: 2, title: 'Halls & seats', eyebrow: 'HALLS' },
  { num: 3, title: 'Sessions', eyebrow: 'SESSIONS' },
  { num: 4, title: 'Organising team', eyebrow: 'TEAM' },
  { num: 5, title: 'Review & publish', eyebrow: 'PUBLISH' },
];

export function EventBuilderPage() {
  const { eventId } = useParams<{ eventId?: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Create draft immediately when entering /builder/new
  useEffect(() => {
    if (eventId) return;
    let active = true;
    void createDraftEvent(user?.email ?? 'organiser@stagesync.app').then(
      (created) => {
        if (!active) return;
        void queryClient.invalidateQueries({ queryKey: ['dashboard-events'] });
        navigate(`/builder/${created.id}`, { replace: true });
      },
    );
    return () => {
      active = false;
    };
  }, [eventId, navigate, queryClient, user?.email]);

  useEffect(() => {
    if (!hasUnsaved) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsaved]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['event-detail', eventId],
    queryFn: () => fetchEventDetail(eventId!),
    enabled: Boolean(eventId),
  });

  const refreshDetail = async () => {
    await queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard-events'] });
  };

  const handleSaveMeta = async (patch: Partial<EventRecord>) => {
    if (!eventId) return;
    await updateEventMeta(eventId, patch);
    await refreshDetail();
    showToast('Draft autosaved');
  };

  const handlePublish = async () => {
    if (!eventId) return;
    setPublishing(true);
    try {
      await updateEventLifecycle(eventId, 'PUBLISHED');
      await refreshDetail();
      setHasUnsaved(false);
      navigate(`/e/${eventId}/qr?published=1`, { replace: true });
    } finally {
      setPublishing(false);
    }
  };

  const currentStepMeta = STEPS[step - 1];
  const progressPercent = (step / STEPS.length) * 100;

  return (
    <OrganiserShell
      eventId={eventId}
      breadcrumb={['Dashboard', data?.event.name ?? 'Event Builder', currentStepMeta.title]}
    >
      {!eventId || isLoading ? (
        <PageSkeleton />
      ) : isError || !data ? (
        <div className="py-8">
          <p className="type-eyebrow text-ink-45">ERROR</p>
          <p className="mt-2 text-body text-ink-60">
            Could not load this draft event.
          </p>
          <Button variant="primary" className="mt-4" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-6 pb-4 md:pb-8">
          <div>
            <div className="flex items-center justify-between gap-4">
              <p className="type-eyebrow text-ink-45">
                STEP {step} / {STEPS.length} · {currentStepMeta.eyebrow}
              </p>
              <span className="text-caption text-ink-60">Autosaved</span>
            </div>

            <div className="mt-2 h-[3px] w-full rounded-pill bg-ink-15 overflow-hidden">
              <div
                className="h-full rounded-pill bg-ink transition-[width] duration-base ease-editorial"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {STEPS.map((s) => (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setStep(s.num)}
                  className={`min-h-touch h-9 px-3 rounded-pill text-caption font-medium border transition-colors duration-fast ${
                    step === s.num
                      ? 'bg-ink text-on-ink border-ink'
                      : 'bg-sand text-ink border-ink-15 hover:border-ink'
                  }`}
                >
                  {s.num}. {s.eyebrow}
                </button>
              ))}
            </div>
          </div>

          <SectionHeader
            eyebrow={`0${step} / ${currentStepMeta.eyebrow}`}
            title={currentStepMeta.title}
          />

          {step === 1 && (
            <StepEventDetails
              event={data.event}
              onSave={handleSaveMeta}
              onDirtyChange={setHasUnsaved}
              onNext={() => setStep(2)}
            />
          )}

          {step === 2 && (
            <StepHalls
              eventId={data.event.id}
              halls={data.halls}
              onChanged={refreshDetail}
            />
          )}

          {step === 3 && (
            <StepSessions
              eventId={data.event.id}
              defaultDate={data.event.start_date}
              halls={data.halls}
              sessions={data.sessions}
              onChanged={refreshDetail}
            />
          )}

          {step === 4 && (
            <StepTeam
              eventId={data.event.id}
              members={data.teamMembers}
              onChanged={refreshDetail}
            />
          )}

          {step === 5 && (
            <StepReviewPublish
              event={data.event}
              halls={data.halls}
              sessions={data.sessions}
              members={data.teamMembers}
              onPublish={handlePublish}
              publishing={publishing}
            />
          )}

          {/* Desktop step footer (steps 2..4) */}
          {step > 1 && (
            <div className="hidden md:flex items-center justify-between pt-4 border-t border-ink-15">
              <Button variant="ghost" onClick={() => setStep((s) => Math.max(1, s - 1))}>
                Back
              </Button>
              {step < 5 && (
                <Button variant="primary" onClick={() => setStep((s) => Math.min(5, s + 1))}>
                  Continue
                </Button>
              )}
            </div>
          )}

          {/* Sticky mobile Back / Continue bar */}
          <div className="md:hidden sticky bottom-0 -mx-5 px-5 z-30 bg-bg border-t border-ink-15 py-3 flex items-center justify-between gap-3">
            <Button
              variant="ghost"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              Back
            </Button>

            {step === 1 ? (
              <Button type="submit" form="builder-step-1-form" variant="primary">
                Continue
              </Button>
            ) : step < 5 ? (
              <Button variant="primary" onClick={() => setStep((s) => Math.min(5, s + 1))}>
                Continue
              </Button>
            ) : (
              <Button
                variant="primary"
                disabled={publishing}
                onClick={() => void handlePublish()}
              >
                Publish event
              </Button>
            )}
          </div>
        </div>
      )}
    </OrganiserShell>
  );
}
