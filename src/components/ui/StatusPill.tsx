export type StatusPillVariant =
  | 'done'
  | 'live'
  | 'upcoming'
  | 'cancelled'
  | 'available'
  | 'fillingFast'
  | 'full'
  | 'closed'
  | 'draft'
  | 'published'
  | 'pass'
  | 'fail'
  | 'changed'
  | 'clash'
  | 'manager'
  | 'team'
  | 'invited'
  | 'joined'
  | 'pending'
  | 'accepted';

export interface StatusPillProps {
  variant: StatusPillVariant;
  label?: string;
  className?: string;
}

const DEFAULT_LABELS: Record<StatusPillVariant, string> = {
  done: 'Done',
  live: 'Live',
  upcoming: 'Upcoming',
  cancelled: 'Cancelled',
  available: 'Available',
  fillingFast: 'Filling up',
  full: 'Full',
  closed: 'Closed',
  draft: 'Draft',
  published: 'Published',
  pass: 'Pass',
  fail: 'Missing',
  changed: 'Changed',
  clash: 'Clash',
  manager: 'Manager',
  team: 'Team',
  invited: 'Invited',
  joined: 'Joined',
  pending: 'Pending',
  accepted: 'Active',
};

const VARIANT_CLASSES: Record<StatusPillVariant, string> = {
  done: 'bg-transparent border border-ink-15 text-ink-60',
  live: 'bg-ink border border-ink text-on-ink',
  upcoming: 'bg-sand border border-transparent text-ink',
  cancelled: 'bg-transparent border border-ink-15 text-ink-60',
  available: 'bg-transparent border border-ink-15 text-ink-60',
  fillingFast: 'bg-ink border border-ink text-on-ink',
  full: 'bg-ink border border-ink text-on-ink',
  closed: 'bg-transparent border border-ink-15 text-ink-60',
  draft: 'bg-transparent border border-ink-15 text-ink-60',
  published: 'bg-sand border border-ink-15 text-ink',
  pass: 'bg-sand border border-ink-15 text-ink',
  fail: 'bg-transparent border border-ink text-ink',
  changed: 'bg-sand border border-ink-15 text-ink',
  clash: 'bg-ink border border-ink text-on-ink',
  manager: 'bg-ink border border-ink text-on-ink',
  team: 'bg-sand border border-ink-15 text-ink',
  invited: 'bg-transparent border border-ink-15 text-ink-60',
  joined: 'bg-sand border border-transparent text-ink',
  pending: 'bg-transparent border border-ink-15 text-ink-60',
  accepted: 'bg-sand border border-transparent text-ink',
};

export function StatusPill({ variant, label, className = '' }: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center justify-center h-[22px] px-[10px] rounded-pill text-pill whitespace-nowrap shrink-0 ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {label ?? DEFAULT_LABELS[variant]}
    </span>
  );
}
