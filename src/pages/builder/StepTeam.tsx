import { useState, type FormEvent } from 'react';
import {
  inviteTeamMember,
  removeTeamMember,
  resendTeamInvite,
} from '@/api/client';
import type { TeamMemberRecord } from '@/api/types';
import {
  Button,
  ConfirmDialog,
  Input,
  Select,
  StatusPill,
  useToast,
} from '@/components/ui';

export interface StepTeamProps {
  eventId: string;
  members: TeamMemberRecord[];
  onChanged: () => Promise<void>;
}

export function StepTeam({ eventId, members, onChanged }: StepTeamProps) {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'MANAGER' | 'TEAM'>('TEAM');
  const [error, setError] = useState('');
  const [confirmRemove, setConfirmRemove] = useState<TeamMemberRecord | null>(null);

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    await inviteTeamMember(eventId, trimmed, role);
    setEmail('');
    await onChanged();
    showToast(`Invited ${trimmed}`);
  };

  const handleRemove = async () => {
    if (!confirmRemove) return;
    await removeTeamMember(eventId, confirmRemove.id);
    setConfirmRemove(null);
    await onChanged();
    showToast('Team member removed');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-6 items-start">
      <form
        onSubmit={handleInvite}
        className="bg-sand rounded-lg p-5 border border-ink-25 flex flex-col gap-4"
        noValidate
      >
        <p className="type-eyebrow text-ink-45">INVITE STAFF</p>
        <Input
          label="EMAIL ADDRESS"
          type="email"
          placeholder="teammate@domain.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
        />
        <Select
          label="ROLE"
          value={role}
          onChange={(e) => setRole(e.target.value as 'MANAGER' | 'TEAM')}
        >
          <option value="TEAM">Organising Team</option>
          <option value="MANAGER">Manager</option>
        </Select>
        <Button type="submit" variant="primary" fullWidth>
          Invite
        </Button>
      </form>

      <div className="rounded-lg border border-ink-25 bg-bg overflow-hidden">
        <div className="px-4 py-3 border-b border-ink-25 bg-sand-50 type-eyebrow text-ink-45 flex items-center justify-between">
          <span>TEAM MEMBERS ({members.length})</span>
          <span>ROLE & STATUS</span>
        </div>

        {members.map((m, idx) => (
          <div
            key={m.id}
            className={`min-h-[56px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              idx < members.length - 1 ? 'border-b border-ink-15' : ''
            }`}
          >
            <div className="min-w-0">
              <p className="text-body-medium text-ink truncate">{m.email}</p>
              <p className="text-caption text-ink-60">
                {m.is_owner ? 'Event owner' : 'Invited collaborator'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusPill
                variant={m.role === 'MANAGER' ? 'manager' : 'team'}
                label={m.role === 'MANAGER' ? 'Manager' : 'Organising Team'}
              />
              <StatusPill
                variant={m.invite_status === 'accepted' ? 'accepted' : 'pending'}
              />
              {!m.is_owner && (
                <>
                  {m.invite_status === 'pending' && (
                    <Button
                      variant="ghost"
                      className="h-9 min-h-touch px-3 text-caption"
                      onClick={async () => {
                        await resendTeamInvite(eventId, m.id);
                        showToast(`Invite resent to ${m.email}`);
                      }}
                    >
                      Resend
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    className="h-9 min-h-touch px-3 text-caption"
                    onClick={() => setConfirmRemove(m)}
                  >
                    Remove
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={confirmRemove !== null}
        eyebrow="REMOVE MEMBER"
        title={`Remove ${confirmRemove?.email ?? ''}?`}
        description="They will lose access to this event's console."
        confirmLabel="Remove"
        onConfirm={() => void handleRemove()}
        onCancel={() => setConfirmRemove(null)}
      />
    </div>
  );
}
