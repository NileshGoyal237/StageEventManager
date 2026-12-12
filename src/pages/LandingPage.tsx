import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import {
  Button,
  Footer,
  OfflineBanner,
  SectionHeader,
  TopBar,
} from '@/components/ui';
import { DevPanel } from '@/components/layout/DevPanel';

const FEATURES = [
  {
    eyebrow: '01 / LIVE SCHEDULE',
    title: 'Real-time stage timing',
    body: 'Track active halls, breaks, and recalculated ETAs across every session on one calm timeline.',
  },
  {
    eyebrow: '02 / SEAT AVAILABILITY',
    title: 'Clear hall capacity',
    body: 'Update occupancy in one tap at the door so attendees know where seats are open before walking over.',
  },
  {
    eyebrow: '03 / TARGETED ALERTS',
    title: 'Audience and stage notices',
    body: 'Send announcements to everyone, backstage participants, or subscribers of a single session.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleCreateEvent = () => {
    if (user && user.role === 'MANAGER') {
      navigate('/builder/new');
      return;
    }
    navigate('/login?redirect=%2Fbuilder%2Fnew');
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <OfflineBanner />
      <TopBar
        eventName="Live event schedule and crowd management"
        brandTo="/"
        rightSlot={
          user ? (
            <Link
              to={
                user.role === 'MANAGER' || user.role === 'TEAM'
                  ? '/dashboard'
                  : '/e/annual-cultural-fest-2026/me'
              }
              className="min-h-touch inline-flex items-center gap-[6px] text-[13px] font-medium text-ink hover:opacity-70"
            >
              {user.role === 'MANAGER' || user.role === 'TEAM'
                ? 'Dashboard'
                : 'My schedule'}
            </Link>
          ) : undefined
        }
      />

      <main className="flex-1 w-full max-w-container mx-auto px-5 md:px-10 py-10 md:py-16">
        <section
          aria-labelledby="landing-hero-heading"
          className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 lg:gap-12 items-center"
        >
          <div>
            <p className="type-eyebrow text-ink-45">SAMAAROH PLATFORM</p>
            <h1
              id="landing-hero-heading"
              className="mt-2 text-display md:text-display-xl text-ink max-w-[680px]"
            >
              Run your event live
            </h1>
            <p className="mt-4 text-body text-ink-60 max-w-[540px]">
              One public event guide for attendees and one live console for your team.
              Publish schedules, track hall capacity, and shift timings without confusion.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button variant="primary" onClick={handleCreateEvent}>
                Create an event
              </Button>
              {!user && (
                <Button variant="ghost" onClick={() => navigate('/login')}>
                  Log in
                </Button>
              )}
              <Link
                to="/e/annual-cultural-fest-2026"
                className="min-h-touch h-[44px] inline-flex items-center px-4 rounded-md border border-ink-25 text-button text-ink hover:border-ink-45 hover:bg-sand-50 no-underline"
              >
                View live demo
              </Link>
            </div>
          </div>

          <aside
            aria-label="Live guide snapshot"
            className="bg-sand rounded-lg border border-ink-25 p-5 md:p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-ink-25">
              <span className="type-eyebrow text-ink-45">LIVE GUIDE PREVIEW</span>
              <span className="type-eyebrow text-ink">2 HALLS · REAL-TIME</span>
            </div>

            <div className="bg-ink text-on-ink rounded-lg border border-ink p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 type-eyebrow text-on-ink">
                  <span className="w-[6px] h-[6px] rounded-pill bg-on-ink animate-live-dot" aria-hidden="true" />
                  NOW LIVE
                </span>
                <span className="type-eyebrow text-on-ink-60">HALL 01</span>
              </div>
              <div>
                <p className="text-card-title text-on-ink">Dance Finals</p>
                <p className="mt-0.5 text-caption text-on-ink-60">Main Auditorium · 48 seats open</p>
              </div>
              <div className="h-[3px] w-full rounded-pill bg-on-ink-20 overflow-hidden">
                <div className="h-full w-3/5 rounded-pill bg-on-ink" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-bg rounded-md border border-ink-25 p-3">
                <p className="type-eyebrow text-ink-45">UP NEXT</p>
                <p className="mt-1 text-body-medium text-ink truncate">Acoustic Showcase</p>
                <p className="text-caption text-ink-60 tabular-nums">14:40 · 15 min</p>
              </div>
              <div className="bg-bg rounded-md border border-ink-25 p-3">
                <p className="type-eyebrow text-ink-45">STUDIO HALL</p>
                <p className="mt-1 text-body-medium text-ink">72 seats open</p>
                <p className="text-caption text-ink-60 tabular-nums">42% occupied</p>
              </div>
            </div>
          </aside>
        </section>

        <section
          aria-labelledby="landing-features-heading"
          className="mt-12 md:mt-16"
        >
          <SectionHeader
            eyebrow="CAPABILITIES"
            title="Built for live rooms"
            titleId="landing-features-heading"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {FEATURES.map((f) => (
              <article key={f.eyebrow} className="bg-sand rounded-lg border border-ink-25 p-5 md:p-6">
                <p className="type-eyebrow text-ink-45">{f.eyebrow}</p>
                <h3 className="mt-2 text-card-title text-ink">{f.title}</h3>
                <p className="mt-2 text-body text-ink-60">{f.body}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <Footer rightLabel="EVENT OPERATIONS" />
      <DevPanel />
    </div>
  );
}
