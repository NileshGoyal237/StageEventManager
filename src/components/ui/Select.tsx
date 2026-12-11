import { forwardRef, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, id, className = '', children, ...props }, ref) => {
    const selectId =
      id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={selectId} className="type-eyebrow text-ink-45">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={`min-h-touch h-[44px] px-[14px] rounded-md bg-bg border border-ink-15 text-body text-ink focus:outline-none focus:border-ink transition-colors duration-fast ease-editorial ${className}`}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-caption text-ink">{error}</p>}
      </div>
    );
  },
);

Select.displayName = 'Select';

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, id, className = '', ...props }, ref) => {
    const areaId =
      id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={areaId} className="type-eyebrow text-ink-45">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={areaId}
          className={`min-h-[88px] py-3 px-[14px] rounded-md bg-bg border border-ink-15 text-body text-ink placeholder:text-ink-45 focus:outline-none focus:border-ink transition-colors duration-fast ease-editorial ${className}`}
          {...props}
        />
        {error && <p className="text-caption text-ink">{error}</p>}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
