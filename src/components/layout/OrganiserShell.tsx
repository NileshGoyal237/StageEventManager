import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { fetchDashboardEvents } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { OfflineBanner, StatusPill } from '@/components/ui';
import { DevPanel } from './DevPanel';

export interface OrganiserShellProps {
  eventId?: string;
  breadcrumb: string[];
  rightAction?: ReactNode;
  children: ReactNode;
}

export function OrganiserShell({
  eventId,
  breadcrumb,
  rightAction,
  children,
}: OrganiserShellProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: events = [] } = useQuery({
    queryKey: ['dashboard-events'],
    queryFn: fetchDashboardEvents,
  });

  const isManager = user?.role === 'MANAGER';
  const activeEvent = events.find((e) => e.event.id === eventId)?.event;

  const consoleBase = eventId
    ? isManager
      ? `/e/${eventId}/manage`
      : `/e/${eventId}/team`
    : '/dashboard';

  const eventNavLinks = eventId
    ? [
        {
          label: 'Live',
          to: `${consoleBase}?tab=live`,
          isActive:
            (location.pathname.endsWith('/manage') ||
              location.pathname.endsWith('/team')) &&
            (!location.search || location.search.includes('tab=live')),
        },
        {
          label: 'Schedule',
          to: `${consoleBase}?tab=schedule`,
          isActive:
            (location.pathname.endsWith('/manage') ||
              location.pathname.endsWith('/team')) &&
            location.search.includes('tab=schedule'),
        },
        {
          label: 'Halls',
          to: `${consoleBase}?tab=halls`,
          isActive:
            (location.pathname.endsWith('/manage') ||
              location.pathname.endsWith('/team')) &&
            location.search.includes('tab=halls'),
        },
        {
          label: 'Announcements',
          to: `${consoleBase}?tab=announcements`,
          isActive:
            (location.pathname.endsWith('/manage') ||
              location.pathname.endsWith('/team')) &&
            location.search.includes('tab=announcements'),
        },
        {
          label: 'People',
          to: `/e/${eventId}/people`,
          isActive: location.pathname === `/e/${eventId}/people`,
        },
        {
          label: 'QR',
          to: `/e/${eventId}/qr`,
          isActive: location.pathname === `/e/${eventId}/qr`,
        },
        ...(isManager
          ? [
              {
                label: 'Settings',
                to: `/e/${eventId}/settings`,
                isActive: location.pathname === `/e/${eventId}/settings`,
              },
            ]
          : []),
      ]
    : [];

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full">
      <div className="pb-4 border-b border-ink-25">
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className="text-[14px] font-semibold text-ink no-underline"
        >
          Samaaroh
        </Link>
        <p className="mt-0.5 type-eyebrow text-ink-45">ORGANISER CONSOLE</p>

        {events.length > 0 && (
          <div className="mt-3">
            <label htmlFor="event-switcher" className="sr-only">
              Switch event
            </label>
            <select
              id="event-switcher"
              value={eventId ?? ''}
              onChange={(e) => {
                const nextId = e.target.value;
                onNavigate?.();
                if (!nextId) {
                  navigate('/dashboard');
                } else {
                  navigate(
                    isManager ? `/e/${nextId}/manage` : `/e/${nextId}/team`,
                  );
                }
              }}
              className="w-full h-10 px-3 rounded-md bg-bg border border-ink-25 text-caption font-medium text-ink focus:outline-none focus:border-ink"
            >
              <option value="">All events</option>
              {events.map((item) => (
                <option key={item.event.id} value={item.event.id}>
                  {item.event.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <nav aria-label="Organiser navigation" className="mt-4 flex flex-col gap-1 flex-1">
        <NavLink
          to="/dashboard"
          end
          onClick={onNavigate}
          className={({ isActive }) =>
            `h-10 min-h-touch px-3 rounded-md flex items-center text-body-medium transition-colors duration-fast ${
              isActive
                ? 'bg-sand text-ink'
                : 'text-ink-60 hover:bg-sand-50 hover:text-ink'
            }`
          }
        >
          Dashboard
        </NavLink>

        {eventId && (
          <>
            <p className="mt-4 mb-1 px-3 type-eyebrow text-ink-45 truncate">
              {activeEvent?.name ?? eventId}
            </p>
            {eventNavLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={onNavigate}
                className={`h-10 min-h-touch px-3 rounded-md flex items-center text-body-medium no-underline transition-colors duration-fast ${
                  item.isActive
                    ? 'bg-sand text-ink'
                    : 'text-ink-60 hover:bg-sand-50 hover:text-ink'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </>
        )}
      </nav>

      <div className="pt-4 border-t border-ink-15 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-caption text-ink-60 truncate">
            {user?.email ?? 'Organiser'}
          </span>
          <StatusPill
            variant={isManager ? 'manager' : 'team'}
            label={isManager ? 'Manager' : 'Team'}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          {eventId && (
            <Link
              to={`/e/${eventId}`}
              onClick={onNavigate}
              className="text-caption font-medium text-ink hover:opacity-70 min-h-touch inline-flex items-center"
            >
              Public page
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              logout();
              onNavigate?.();
              navigate('/login');
            }}
            className="text-caption font-medium text-ink-60 hover:text-ink min-h-touch inline-flex items-center ml-auto"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <OfflineBanner />

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Desktop 240px left sidebar */}
        <aside className="hidden md:flex md:flex-col md:w-60 md:shrink-0 md:border-r md:border-ink-25 md:bg-bg md:p-5">
          {renderSidebarContent()}
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top breadcrumb bar */}
          <header className="w-full border-b border-ink-25 bg-bg">
            <div className="w-full max-w-[1440px] mx-auto px-5 md:px-8 lg:px-10 h-14 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="md:hidden min-h-touch min-w-touch px-3 rounded-md border border-ink-25 text-caption font-medium text-ink inline-flex items-center justify-center"
                >
                  Menu
                </button>
                <nav
                  aria-label="Breadcrumb"
                  className="flex items-center gap-2 text-caption truncate"
                >
                  {breadcrumb.map((crumb, idx) => {
                    const isLast = idx === breadcrumb.length - 1;
                    return (
                      <span key={`${crumb}-${idx}`} className="flex items-center gap-2 min-w-0">
                        {idx > 0 && (
                          <span className="text-ink-45" aria-hidden="true">
                            /
                          </span>
                        )}
                        <span
                          className={
                            isLast
                              ? 'font-medium text-ink truncate'
                              : 'text-ink-60 truncate'
                          }
                        >
                          {crumb}
                        </span>
                      </span>
                    );
                  })}
                </nav>
              </div>

              {rightAction && <div className="shrink-0">{rightAction}</div>}
            </div>
          </header>

          <main className="flex-1 w-full max-w-[1440px] mx-auto px-5 md:px-8 lg:px-10 py-6 md:py-8">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile menu sheet */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex bg-ink-45"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div className="w-[280px] max-w-[85vw] h-full bg-bg border-r border-ink-15 p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <span className="type-eyebrow text-ink-45">NAVIGATION</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-touch px-3 rounded-md border border-ink-15 text-caption font-medium text-ink"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderSidebarContent(() => setMobileMenuOpen(false))}
            </div>
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="flex-1"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      <DevPanel />
    </div>
  );
}
