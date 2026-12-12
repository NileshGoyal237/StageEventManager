import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

export interface SidebarItem {
  to: string;
  label: string;
  end?: boolean;
}

export interface SidebarProps {
  title: string;
  subtitle?: string;
  items: SidebarItem[];
  footerSlot?: ReactNode;
}

export function Sidebar({ title, subtitle, items, footerSlot }: SidebarProps) {
  return (
    <>
      {/* Desktop 240px left sidebar */}
      <aside
        aria-label="Console navigation"
        className="hidden md:flex md:flex-col md:w-60 md:shrink-0 md:bg-bg md:border-r md:border-ink-25 md:min-h-screen md:p-5"
      >
        <div className="pb-5 border-b border-ink-15">
          <p className="text-body-medium font-semibold text-ink">{title}</p>
          {subtitle && (
            <p className="mt-0.5 text-caption text-ink-60 truncate">{subtitle}</p>
          )}
        </div>

        <nav className="mt-5 flex flex-col gap-1 flex-1">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `h-10 min-h-touch px-3 rounded-md flex items-center text-body-medium transition-colors duration-fast ease-editorial ${
                  isActive
                    ? 'bg-sand text-ink'
                    : 'text-ink-60 hover:bg-sand-50 hover:text-ink'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {footerSlot && (
          <div className="pt-4 border-t border-ink-15">{footerSlot}</div>
        )}
      </aside>

      {/* Mobile top navigation strip */}
      <nav
        aria-label="Console navigation"
        className="md:hidden w-full border-b border-ink-15 bg-bg px-5 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar"
      >
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `min-h-touch h-9 px-3 rounded-pill text-caption font-medium inline-flex items-center whitespace-nowrap transition-colors duration-fast ${
                isActive
                  ? 'bg-ink text-on-ink'
                  : 'bg-sand text-ink border border-ink-15'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
