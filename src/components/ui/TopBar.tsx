import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface TopBarProps {
  eventName: string;
  loginTo?: string;
  rightSlot?: ReactNode;
  brandTo?: string;
}

export function TopBar({
  eventName,
  loginTo = '/login',
  rightSlot,
  brandTo = '/',
}: TopBarProps) {
  return (
    <header className="w-full bg-bg">
      <div className="max-w-container mx-auto px-5 md:px-10">
        <div className="h-14 flex items-center justify-between gap-4 border-b border-ink-15">
          <Link
            to={brandTo}
            className="min-h-touch flex flex-col justify-center md:flex-row md:items-center md:gap-3 rounded-sm no-underline text-ink"
          >
            <span className="text-[14px] leading-[18px] md:leading-[20px] font-semibold tracking-[-0.01em] text-ink">
              StageSync
            </span>
            <span
              className="hidden md:inline-block h-[14px] w-px bg-ink-15"
              aria-hidden="true"
            />
            <span className="text-caption text-ink-60 truncate max-w-[220px] sm:max-w-none">
              {eventName}
            </span>
          </Link>

          <div className="shrink-0 flex items-center">
            {rightSlot ?? (
              <Link
                to={loginTo}
                className="min-h-touch inline-flex items-center gap-[6px] text-[12px] md:text-[13px] leading-[16px] font-medium text-ink hover:opacity-70 transition-opacity duration-fast ease-editorial rounded-sm px-1"
              >
                <span>Log in</span>
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3.5 8.5L8.5 3.5M8.5 3.5H4.5M8.5 3.5V7.5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
