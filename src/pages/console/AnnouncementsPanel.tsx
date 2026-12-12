import { useMemo, useState, type FormEvent } from 'react';
import { createAnnouncement, deleteAnnouncement } from '@/api/client';
import type {
  AnnouncementItem,
  AnnouncementTarget,
  ScheduleSession,
} from '@/api/types';
import {
  AnnouncementBar,
  Button,
  EmptyState,
  Select,
  StatusPill,
  Textarea,
  useToast,
} from '@/components/ui';
import { formatTimeHHMM } from '@/utils/time';

export interface AnnouncementsPanelProps {
  eventId: string;
  announcements: AnnouncementItem[];
  sessions: ScheduleSession[];
  onChanged: () => Promise<void>;
}

const MAX_CHARS = 160;

export function AnnouncementsPanel({
  eventId,
  announcements,
  sessions,
  onChanged,
}: AnnouncementsPanelProps) {
  const { showToast } = useToast();
  const [target, setTarget] = useState<AnnouncementTarget>('ALL');
  const [sessionId, setSessionId] = useState<string>(sessions[0]?.id ?? '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nonBreakSessions = useMemo(
    () => sessions.filter((s) => !s.is_break),
    [sessions],
  );

  const recipientEstimate = useMemo(() => {
    if (target === 'ALL') {
      return Math.max(
        220,
        nonBreakSessions.reduce((max, s) => Math.max(max, s.subscriber_count ?? 0), 0) + 40,
      );
    }
    if (target === 'PARTICIPANTS') {
      return nonBreakSessions.reduce(
        (sum, s) => sum + (s.participants?.length ?? 0),
        0,
      );
    }
    if (target === 'AUDIENCE') {
      return Math.max(
        180,
        nonBreakSessions.reduce((max, s) => Math.max(max, s.subscriber_count ?? 0), 0),
      );
    }
    const found = nonBreakSessions.find((s) => s.id === sessionId);
    return found?.subscriber_count ?? 0;
  }, [nonBreakSessions, sessionId, target]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    try {
      await createAnnouncement(eventId, {
        message: message.trim(),
        target,
        session_id: target === 'SESSION' ? sessionId : undefined,
      });
      setMessage('');
      await onChanged();
      showToast('Announcement sent');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteAnnouncement(eventId, id);
    await onChanged();
    showToast('Announcement deleted');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-8 items-start">
      <form
        onSubmit={handleSend}
        className="bg-sand rounded-lg p-5 border border-ink-25 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="type-eyebrow text-ink-45">PUBLISH NOTICE</p>
          <span className="text-caption text-ink-60 tabular-nums">
            Will reach ~{recipientEstimate}{' '}
            {recipientEstimate === 1 ? 'person' : 'people'}
          </span>
        </div>

        <Select
          label="TARGET AUDIENCE"
          value={target}
          onChange={(e) => setTarget(e.target.value as AnnouncementTarget)}
        >
          <option value="ALL">All attendees & staff (ALL)</option>
          <option value="AUDIENCE">Audience only (AUDIENCE)</option>
          <option value="PARTICIPANTS">Participants only (PARTICIPANTS)</option>
          <option value="SESSION">Specific session subscribers (SESSION)</option>
        </Select>

        {target === 'SESSION' && (
          <Select
            label="SESSION"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
          >
            {nonBreakSessions.map((s) => (
              <option key={s.id} value={s.id}>
                {formatTimeHHMM(s.estimated_start_time)} · {s.title} (
                {s.subscriber_count ?? 0} subscribers)
              </option>
            ))}
          </Select>
        )}

        <div>
          <Textarea
            label="MESSAGE"
            maxLength={MAX_CHARS}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="e.g. Hall 01 is filling up. Try Hall 02."
          />
          <p className="mt-1 text-right text-caption text-ink-60 tabular-nums">
            {message.length} / {MAX_CHARS}
          </p>
        </div>

        {message.trim() && (
          <div className="pt-2 border-t border-ink-15">
            <p className="type-eyebrow text-ink-45 mb-2">PUBLIC PILL PREVIEW</p>
            <AnnouncementBar
              announcements={[
                {
                  id: 'preview',
                  message: message.trim(),
                  target,
                  created_at: new Date().toISOString(),
                },
              ]}
            />
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          disabled={!message.trim() || submitting}
        >
          {submitting ? 'Sending...' : 'Send announcement'}
        </Button>
      </form>

      <div className="flex flex-col gap-3">
        <p className="type-eyebrow text-ink-45">
          RECENT NOTICES ({announcements.length})
        </p>

        {announcements.length === 0 ? (
          <EmptyState
            eyebrow="NO NOTICES SENT"
            message="Published announcements appear on the public event bar and attendee feeds."
          />
        ) : (
          <div className="flex flex-col rounded-lg border border-ink-25 bg-bg overflow-hidden">
            {announcements.map((a, idx) => (
              <div
                key={a.id}
                className={`p-4 flex items-start justify-between gap-3 ${
                  idx < announcements.length - 1 ? 'border-b border-ink-15' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusPill variant="upcoming" label={a.target} />
                    <span className="text-caption text-ink-60 tabular-nums">
                      {formatTimeHHMM(a.created_at)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-body text-ink">{a.message}</p>
                </div>

                <Button
                  variant="ghost"
                  className="h-9 min-h-touch px-3 text-caption shrink-0"
                  onClick={() => void handleDelete(a.id)}
                >
                  Delete
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
