import { useEffect, type ReactNode } from 'react';

export interface DrawerProps {
  open: boolean;
  eyebrow?: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function Drawer({
  open,
  eyebrow,
  title,
  onClose,
  children,
  footer,
}: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-ink-45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div className="w-full max-w-[460px] h-full bg-bg border-l border-ink-15 flex flex-col">
        <div className="px-5 py-4 border-b border-ink-15 flex items-start justify-between gap-4">
          <div>
            {eyebrow && <p className="type-eyebrow text-ink-45">{eyebrow}</p>}
            <h3 id="drawer-title" className="mt-1 text-card-title text-ink">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="min-h-touch min-w-touch inline-flex items-center justify-center rounded-md border border-ink-15 text-caption font-medium text-ink hover:bg-sand-50"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {footer && (
          <div className="px-5 py-4 border-t border-ink-15 bg-bg">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
