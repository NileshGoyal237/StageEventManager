import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'surface' | 'ghost';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-on-ink border border-ink hover:opacity-90',
  secondary: 'bg-sand text-ink border border-ink-25 hover:border-ink-45',
  surface: 'bg-bg text-ink border border-ink-25 hover:border-ink-45 hover:bg-sand-50',
  ghost: 'bg-transparent text-ink border border-ink-25 hover:border-ink-45 hover:bg-sand-50',
};

export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  type = 'button',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`min-h-touch h-[44px] px-5 rounded-md text-button inline-flex items-center justify-center gap-2 transition-colors duration-fast ease-editorial disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant]
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
