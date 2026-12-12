import { Button } from './Button';

export interface EmptyStateProps {
  eyebrow: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  eyebrow,
  message,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="bg-sand rounded-lg p-6 md:p-8 flex flex-col items-start gap-3 border border-ink-25">
      <p className="type-eyebrow text-ink-45">{eyebrow}</p>
      <p className="text-body text-ink max-w-[460px]">{message}</p>
      {actionLabel && onAction && (
        <Button variant="primary" onClick={onAction} className="mt-1">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
