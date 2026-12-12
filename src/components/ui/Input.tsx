import { forwardRef, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, id, className = '', ...props }, ref) => {
    const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="type-eyebrow text-ink-45">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`min-h-touch h-[44px] px-[14px] rounded-md bg-bg border border-ink-25 text-body text-ink placeholder:text-ink-45 focus:outline-none focus:border-ink transition-colors duration-fast ease-editorial ${className}`}
          {...props}
        />
        {error && <p className="text-caption text-ink">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';
