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
        <section aria-labelledby="landing-hero-heading">
          <p className="type-eyebrow text-ink-45">STAGESYNC PLATFORM</p>
          <h1
            id="landing-hero-heading"
            className="mt-2 text-display md:text-display-xl text-ink max-w-[680px]"
          >
            Run your event live
          </h1>
          <p className="mt-4 text-body text-ink-60 max-w-[520px]">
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
              className="min-h-touch inline-flex items-center px-2 text-button text-ink hover:opacity-70"
            >
              View live demo
            </Link>
          </div>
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
            {FEATURES.map((f) => (
              <article key={f.eyebrow} className="bg-sand rounded-lg p-5">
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
