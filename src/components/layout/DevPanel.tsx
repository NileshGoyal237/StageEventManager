import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  getDevState,
  resetAllMockData,
  setDevBreakScenario,
  setDevClockOffset,
} from '@/api/client';
import type { UserRole } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { Button, StatusPill } from '@/components/ui';

const ROLES: Array<UserRole | 'PUBLIC'> = [
  'PUBLIC',
  'AUDIENCE',
  'PARTICIPANT',
  'TEAM',
  'MANAGER',
];

export function DevPanel() {
  const [searchParams] = useSearchParams();
  const isDevVisible =
    searchParams.get('dev') === '1' ||
    (typeof window !== 'undefined' &&
      window.sessionStorage.getItem('stagesync_dev') === '1');

  if (searchParams.get('dev') === '1' && typeof window !== 'undefined') {
    window.sessionStorage.setItem('stagesync_dev', '1');
  }

  const { user, switchRoleDev } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(true);
  const [, setTick] = useState(0);

  if (!isDevVisible) return null;

  const devState = getDevState();

  const refreshAll = () => {
    setTick((n) => n + 1);
    void queryClient.invalidateQueries();
  };

  return (
    <aside
      aria-label="Developer controls"
      className="fixed bottom-4 left-4 z-50 bg-bg border border-ink rounded-lg p-3 max-w-[340px]"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="type-eyebrow text-ink">DEV CONTROLS</span>
        <div className="flex items-center gap-2">
          <StatusPill variant="upcoming" label={user?.role ?? 'PUBLIC'} />
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="text-caption font-medium text-ink underline px-1"
          >
            {open ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-3 flex flex-col gap-3">
          <div>
            <p className="type-eyebrow text-ink-45 mb-1.5">SWITCH ROLE</p>
            <div className="flex flex-wrap gap-1.5">
              {ROLES.map((r) => {
                const active = (user?.role ?? 'PUBLIC') === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      switchRoleDev(r);
                      refreshAll();
                    }}
                    className={`h-7 px-2.5 rounded-pill text-pill border ${
                      active
                        ? 'bg-ink text-on-ink border-ink'
                        : 'bg-sand text-ink border-ink-15'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="type-eyebrow text-ink-45 mb-1.5">
              EVENT CLOCK ({devState.clockOffsetMinutes >= 0 ? '+' : ''}
              {devState.clockOffsetMinutes}m)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[-15, -5, 5, 15, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setDevClockOffset(devState.clockOffsetMinutes + m);
                    refreshAll();
                  }}
                  className="h-7 px-2 rounded-sm border border-ink-15 text-caption text-ink bg-bg hover:bg-sand-50"
                >
                  {m > 0 ? `+${m}m` : `${m}m`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setDevClockOffset(0);
                  refreshAll();
                }}
                className="h-7 px-2 rounded-sm border border-ink-15 text-caption text-ink bg-sand"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-ink-15">
            <Button
              variant="ghost"
              className="h-8 min-h-0 px-2.5 text-caption"
              onClick={() => {
                setDevBreakScenario(!devState.breakScenarioActive);
                refreshAll();
              }}
            >
              {devState.breakScenarioActive ? 'Break: ON' : 'Break: OFF'}
            </Button>
            <Button
              variant="ghost"
              className="h-8 min-h-0 px-2.5 text-caption"
              onClick={() => {
                resetAllMockData();
                refreshAll();
              }}
            >
              Reset DB
            </Button>
          </div>
        </div>
      )}
    </aside>
  );
}
