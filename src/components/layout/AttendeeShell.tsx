import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { Footer, OfflineBanner, TopBar } from '@/components/ui';
import { DevPanel } from './DevPanel';

export interface AttendeeShellProps {
  eventId?: string;
  eventName: string;
  footerLabel?: string;
  children: ReactNode;
}

export function AttendeeShell({
  eventId,
  eventName,
  footerLabel = 'PUBLIC EVENT GUIDE',
  children,
}: AttendeeShellProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === '1';
  const [menuOpen, setMenuOpen] = useState(false);

  const isOrganiser = user?.role === 'MANAGER' || user?.role === 'TEAM';

  const rightSlot =
    user && !isPreview ? (
      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="min-h-touch inline-flex items-center gap-2 px-3 rounded-pill bg-sand border border-ink-15 text-caption font-medium text-ink"
        >
          <span className="max-w-[130px] truncate">{user.email.split('@')[0]}</span>
          <span className="type-eyebrow text-ink-45">{user.role}</span>
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-[208px] bg-bg border border-ink rounded-lg p-[6px] z-40"
          >
          {eventId && !isOrganiser && (
            <>
              <Link
                to={`/e/${eventId}/me`}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="min-h-touch px-3 rounded-md flex items-center text-body-medium text-ink hover:bg-sand no-underline"
              >
                My schedule
              </Link>
              <Link
                to={`/e/${eventId}/join`}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="min-h-touch px-3 rounded-md flex items-center text-body-medium text-ink hover:bg-sand no-underline"
              >
                Change interests
              </Link>
            </>
          )}
          {isOrganiser && (
            <Link
              to="/dashboard"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="min-h-touch px-3 rounded-md flex items-center text-body-medium text-ink hover:bg-sand no-underline"
            >
              Organiser dashboard
            </Link>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              logout();
              navigate(eventId ? `/e/${eventId}` : '/');
            }}
            className="w-full text-left min-h-touch px-3 rounded-md flex items-center text-body-medium text-ink-60 hover:bg-sand hover:text-ink"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  ) : undefined;

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <OfflineBanner />
      <TopBar
        eventName={eventName}
        brandTo={eventId ? `/e/${eventId}` : '/'}
        loginTo={eventId ? `/login?event=${encodeURIComponent(eventId)}` : '/login'}
        rightSlot={rightSlot}
      />

      <div className="flex-1">{children}</div>

      <Footer rightLabel={footerLabel} />
      <DevPanel />
    </div>
  );
}
