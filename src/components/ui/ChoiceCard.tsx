import type { ButtonHTMLAttributes } from 'react';

export interface ChoiceCardProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  title: string;
  description?: string;
  eyebrow?: string;
  selected?: boolean;
}

export function ChoiceCard({
  title,
  description,
  eyebrow,
  selected = false,
  className = '',
  type = 'button',
  ...props
}: ChoiceCardProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`w-full text-left bg-sand rounded-lg p-5 border transition-colors duration-fast ease-editorial flex items-start justify-between gap-4 ${
        selected ? 'border-ink' : 'border-transparent hover:border-ink-15'
      } ${className}`}
      {...props}
    >
      <div className="min-w-0">
        {eyebrow && <p className="type-eyebrow text-ink-45 mb-1.5">{eyebrow}</p>}
        <p className="text-card-title text-ink">{title}</p>
        {description && (
          <p className="mt-1 text-caption text-ink-60">{description}</p>
        )}
      </div>

      <span
        className={`mt-0.5 w-5 h-5 rounded-pill border flex items-center justify-center shrink-0 transition-colors duration-fast ${
          selected ? 'bg-ink border-ink text-on-ink' : 'border-ink-15 bg-transparent'
        }`}
        aria-hidden="true"
      >
        {selected && (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M2.5 6.2L5 8.7L9.5 3.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
    </button>
  );
}
