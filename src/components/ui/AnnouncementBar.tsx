import { useEffect, useState } from 'react';
import type { AnnouncementItem } from '@/api/types';

export interface AnnouncementBarProps {
  announcements: AnnouncementItem[];
  rotateMs?: number;
}

export function AnnouncementBar({
  announcements,
  rotateMs = 6000,
}: AnnouncementBarProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [announcements.length]);

  useEffect(() => {
    if (announcements.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % announcements.length);
    }, rotateMs);
    return () => window.clearInterval(id);
  }, [announcements.length, rotateMs]);

  if (announcements.length === 0) return null;

  const current = announcements[index % announcements.length];

  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center max-w-full h-8 px-3 rounded-pill bg-sand border border-ink-15"
    >
      <span className="type-eyebrow text-ink-45 shrink-0">ANNOUNCEMENT</span>
      <span className="w-px h-[14px] bg-ink-15 mx-[10px] shrink-0" aria-hidden="true" />
      <span className="text-caption text-ink truncate">{current.message}</span>
    </div>
  );
}
