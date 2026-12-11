import type { ReactNode } from 'react';

export interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  titleId?: string;
  rightSlot?: ReactNode;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  titleId,
  rightSlot,
  className = '',
}: SectionHeaderProps) {
  return (
    <div className={`mb-4 flex items-end justify-between gap-4 ${className}`}>
      <div>
        <p className="type-eyebrow text-ink-45">{eyebrow}</p>
        <h2 id={titleId} className="mt-2 text-h2 text-ink">
          {title}
        </h2>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}
