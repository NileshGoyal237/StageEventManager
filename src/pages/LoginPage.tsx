import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import {
  Button,
  ChoiceCard,
  Footer,
  Input,
  TopBar,
  useToast,
} from '@/components/ui';
import { DevPanel } from '@/components/layout/DevPanel';

const DEMO_ACCOUNTS = [
  {
    label: 'Organiser (Manager)',
    email: 'organiser@stagesync.app',
    accountType: 'organiser' as const,
  },
  {
    label: 'Organising Team',
    email: 'team@stagesync.app',
    accountType: 'organiser' as const,
  },
  {
    label: 'Participant',
    email: 'performer@stagesync.app',
    accountType: 'attendee' as const,
  },
  {
    label: 'Audience',
    email: 'alex@stagesync.app',
    accountType: 'attendee' as const,
  },
];

export function LoginPage() {
  const { loginWithEmailOtp } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const eventId = searchParams.get('event') ?? undefined;
  const redirectParam = searchParams.get('redirect') ?? undefined;

  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [accountType, setAccountType] = useState<'attendee' | 'organiser'>(
    eventId ? 'attendee' : 'organiser',
  );
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  const handleSendOtp = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setStep('otp');
    showToast(`Verification code sent to ${trimmed}`);
  };

  const handleVerifyOtp = (e: FormEvent) => {
    e.preventDefault();
    try {
      const user = loginWithEmailOtp({ email, otp, accountType });
      setError('');
      if (redirectParam) {
        navigate(redirectParam, { replace: true });
        return;
      }
      if (user.role === 'MANAGER' || user.role === 'TEAM') {
        navigate(eventId ? `/e/${eventId}/${user.role === 'MANAGER' ? 'manage' : 'team'}` : '/dashboard', {
          replace: true,
        });
        return;
      }
      navigate(
        eventId ? `/e/${eventId}/join` : '/e/annual-cultural-fest-2026/join',
        { replace: true },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code.');
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <TopBar
        eventName={eventId ? 'Event Sign In' : 'Organiser & Attendee Access'}
        brandTo={eventId ? `/e/${eventId}` : '/'}
        rightSlot={
          <Link
            to={eventId ? `/e/${eventId}` : '/'}
            className="min-h-touch inline-flex items-center text-caption font-medium text-ink hover:opacity-70"
          >
            Back
          </Link>
        }
      />

      <main className="flex-1 w-full max-w-[460px] mx-auto px-5 py-10 md:py-16">
        <p className="type-eyebrow text-ink-45">ACCOUNT ACCESS</p>
        <h1 className="mt-2 text-display text-ink">Log in</h1>
        <p className="mt-2 text-body text-ink-60">
          {step === 'email'
            ? 'Enter your email for a one-time six-digit sign-in code.'
            : `Enter any 6-digit code sent to ${email}.`}
        </p>

        {step === 'email' ? (
          <form onSubmit={handleSendOtp} className="mt-6 flex flex-col gap-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ChoiceCard
                eyebrow="ATTENDEE"
                title="Join event"
                description="My schedule and alerts"
                selected={accountType === 'attendee'}
                onClick={() => setAccountType('attendee')}
              />
              <ChoiceCard
                eyebrow="ORGANISER"
                title="Run event"
                description="Console and builder"
                selected={accountType === 'organiser'}
                onClick={() => setAccountType('organiser')}
              />
            </div>

            <Input
              label="EMAIL ADDRESS"
              type="email"
              placeholder="you@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={error}
              autoComplete="email"
              required
            />

            <Button type="submit" variant="primary" fullWidth>
              Send verification code
            </Button>

            <div className="pt-4 border-t border-ink-15">
              <p className="type-eyebrow text-ink-45 mb-2">DEMO ACCOUNTS</p>
              <div className="flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    onClick={() => {
                      setEmail(acct.email);
                      setAccountType(acct.accountType);
                      setError('');
                    }}
                    className="h-9 min-h-touch px-3 rounded-pill bg-sand border border-ink-15 text-caption font-medium text-ink hover:border-ink"
                  >
                    {acct.label}
                  </button>
                ))}
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-6 flex flex-col gap-4" noValidate>
            <Input
              label="6-DIGIT CODE"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              error={error}
              autoFocus
              required
            />

            <Button type="submit" variant="primary" fullWidth>
              Verify & continue
            </Button>

            <Button
              type="button"
              variant="ghost"
              fullWidth
              onClick={() => {
                setStep('email');
                setOtp('');
                setError('');
              }}
            >
              Use a different email
            </Button>
          </form>
        )}
      </main>

      <Footer rightLabel="PASSWORDLESS OTP" />
      <DevPanel />
    </div>
  );
}
