import type { ButtonHTMLAttributes } from 'react';

export type FilterChipVariant = 'hall' | 'plain';

export interface FilterChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  variant?: FilterChipVariant;
}

export function FilterChip({
  active = false,
  variant = 'plain',
  className = '',
  children,
  type = 'button',
  ...props
}: FilterChipProps) {
  const stateClasses = active
    ? 'bg-ink text-on-ink border-ink'
    : variant === 'hall'
      ? 'bg-sand text-ink border-ink-25 hover:border-ink-45'
      : 'bg-transparent text-ink border-ink-25 hover:border-ink-45 hover:bg-sand-50';

  return (
    <button
      type={type}
      aria-pressed={active}
      className={`relative h-8 px-[14px] rounded-pill border text-caption font-medium inline-flex items-center justify-center whitespace-nowrap transition-colors duration-fast ease-editorial before:content-[''] before:absolute before:-inset-y-1.5 before:inset-x-0 ${stateClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
