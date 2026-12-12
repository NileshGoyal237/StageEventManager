import {
  addMinutesIso,
  buildEventStatusResponse,
  buildMeResponse,
  getDashboardSummaries,
  getEffectiveNowIso,
  loadDb,
  resetDb,
  saveDb,
  setEventStatusLifecycle,
  type MockDatabase,
} from './mockStore';
import type {
  AnnouncementItem,
  AnnouncementTarget,
  AuthUser,
  DashboardEventSummary,
  EventLifecycleStatus,
  EventRecord,
  EventStatusResponse,
  HallRecord,
  MeResponse,
  SessionParticipant,
  SessionRecord,
  SessionStatus,
  TeamMemberRecord,
} from './types';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    throw new Error(`API error ${response.status}: ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

export async function fetchEventStatus(
  eventId: string,
  scenario: 'live' | 'break' = 'live',
): Promise<EventStatusResponse> {
  if (USE_MOCK) {
    return buildEventStatusResponse(eventId, scenario);
  }
  return requestJson<EventStatusResponse>(
    `/events/${encodeURIComponent(eventId)}/status`,
  );
}

export async function fetchMe(eventId: string, user: AuthUser): Promise<MeResponse> {
  if (USE_MOCK) {
    return buildMeResponse(eventId, user);
  }
  return requestJson<MeResponse>(`/events/${encodeURIComponent(eventId)}/me`);
}

export async function saveSubscription(
  eventId: string,
  user: AuthUser,
  payload: {
    role: 'AUDIENCE' | 'PARTICIPANT';
    mode: 'SINGLE' | 'MULTIPLE';
    session_ids: string[];
  },
): Promise<void> {
  if (!USE_MOCK) {
    await requestJson(`/events/${encodeURIComponent(eventId)}/subscriptions`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return;
  }

  const db = loadDb();
  const idx = db.subscriptions.findIndex(
    (s) =>
      s.event_id === eventId &&
      s.user_email.toLowerCase() === user.email.toLowerCase(),
  );
  const record = {
    event_id: eventId,
    user_email: user.email,
    role: payload.role,
    mode: payload.mode,
    session_ids: payload.session_ids,
    updated_at: getEffectiveNowIso(db),
  };

  if (idx >= 0) {
    db.subscriptions[idx] = record;
  } else {
    db.subscriptions.push(record);
  }
  saveDb(db);
}

export async function fetchDashboardEvents(): Promise<DashboardEventSummary[]> {
  if (USE_MOCK) {
    return getDashboardSummaries();
  }
  return requestJson<DashboardEventSummary[]>('/events');
}

export interface EventDetailBundle {
  event: EventRecord;
  halls: HallRecord[];
  sessions: SessionRecord[];
  teamMembers: TeamMemberRecord[];
  announcements: AnnouncementItem[];
}

export async function fetchEventDetail(eventId: string): Promise<EventDetailBundle> {
  if (!USE_MOCK) {
    return requestJson<EventDetailBundle>(
      `/events/${encodeURIComponent(eventId)}/detail`,
    );
  }
  const db = loadDb();
  const event = db.events.find((e) => e.id === eventId);
  if (!event) {
    throw new Error(`Event "${eventId}" not found`);
  }
  return {
    event,
    halls: db.halls.filter((h) => h.event_id === eventId),
    sessions: db.sessions
      .filter((s) => s.event_id === eventId && !s.is_break)
      .sort((a, b) => a.order - b.order),
    teamMembers: db.teamMembers.filter((t) => t.event_id === eventId),
    announcements: db.announcements
      .filter((a) => a.event_id === eventId)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
  };
}

export async function createDraftEvent(
  ownerEmail: string,
  partial?: Partial<EventRecord>,
): Promise<EventRecord> {
  if (!USE_MOCK) {
    return requestJson<EventRecord>('/events', {
      method: 'POST',
      body: JSON.stringify(partial ?? {}),
    });
  }
  const db = loadDb();
  const slugBase = (partial?.name || 'untitled-event')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const id = `${slugBase || 'event'}-${Math.random().toString(36).slice(2, 6)}`;
  const today = '2026-12-11';
  const created: EventRecord = {
    id,
    name: partial?.name ?? 'Untitled Event',
    description: partial?.description ?? '',
    venue_name: partial?.venue_name ?? '',
    start_date: partial?.start_date ?? today,
    end_date: partial?.end_date ?? today,
    timezone: partial?.timezone ?? 'Asia/Kolkata',
    logo_data_url: partial?.logo_data_url,
    status: 'DRAFT',
    owner_email: ownerEmail,
    qr_revision: 1,
    created_at: getEffectiveNowIso(db),
  };
  db.events.unshift(created);
  db.teamMembers.push({
    id: `tm-${Date.now()}`,
    event_id: id,
    email: ownerEmail,
    role: 'MANAGER',
    is_owner: true,
    invite_status: 'accepted',
    invited_at: created.created_at,
  });
  saveDb(db);
  return created;
}

export async function updateEventMeta(
  eventId: string,
  patch: Partial<EventRecord>,
): Promise<EventRecord> {
  if (!USE_MOCK) {
    return requestJson<EventRecord>(`/events/${encodeURIComponent(eventId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }
  const db = loadDb();
  const idx = db.events.findIndex((e) => e.id === eventId);
  if (idx === -1) throw new Error('Event not found');
  db.events[idx] = { ...db.events[idx], ...patch };
  saveDb(db);
  return db.events[idx];
}

export async function updateEventLifecycle(
  eventId: string,
  status: EventLifecycleStatus,
): Promise<EventRecord> {
  if (!USE_MOCK) {
    return requestJson<EventRecord>(
      `/events/${encodeURIComponent(eventId)}/lifecycle`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
    );
  }
  return setEventStatusLifecycle(eventId, status);
}

export async function deleteEvent(eventId: string): Promise<void> {
  if (!USE_MOCK) {
    await requestJson(`/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    });
    return;
  }
  setEventStatusLifecycle(eventId, 'CANCELLED');
}

export const deleteDraftEvent = deleteEvent;

export async function regenerateQrRevision(eventId: string): Promise<EventRecord> {
  const db = loadDb();
  const idx = db.events.findIndex((e) => e.id === eventId);
  if (idx === -1) throw new Error('Event not found');
  db.events[idx] = {
    ...db.events[idx],
    qr_revision: (db.events[idx].qr_revision || 1) + 1,
  };
  saveDb(db);
  return db.events[idx];
}

export async function upsertHall(
  eventId: string,
  hall: Omit<HallRecord, 'id' | 'event_id' | 'code' | 'occupied_seats' | 'active_break'> & {
    id?: string;
    code?: string;
  },
): Promise<HallRecord> {
  const db = loadDb();
  if (hall.id) {
    const idx = db.halls.findIndex((h) => h.id === hall.id && h.event_id === eventId);
    if (idx === -1) throw new Error('Hall not found');
    const clampedOccupied = Math.min(db.halls[idx].occupied_seats, hall.total_seats);
    db.halls[idx] = {
      ...db.halls[idx],
      ...hall,
      occupied_seats: clampedOccupied,
    };
    saveDb(db);
    return db.halls[idx];
  }
  const existingCount = db.halls.filter((h) => h.event_id === eventId).length;
  const code = hall.code ?? `HALL ${String(existingCount + 1).padStart(2, '0')}`;
  const created: HallRecord = {
    id: `hall-${Math.random().toString(36).slice(2, 8)}`,
    event_id: eventId,
    code,
    name: hall.name,
    type: hall.type,
    location: hall.location,
    total_seats: hall.total_seats,
    occupied_seats: 0,
    is_closed: hall.is_closed,
    active_break: null,
  };
  db.halls.push(created);
  saveDb(db);
  return created;
}

export async function deleteHall(eventId: string, hallId: string): Promise<void> {
  const db = loadDb();
  db.halls = db.halls.filter((h) => !(h.event_id === eventId && h.id === hallId));
  db.sessions = db.sessions.filter(
    (s) => !(s.event_id === eventId && s.hall_id === hallId),
  );
  saveDb(db);
}

export async function adjustHallSeats(
  eventId: string,
  hallId: string,
  patch: { occupied_seats?: number; is_closed?: boolean },
): Promise<HallRecord> {
  const db = loadDb();
  const idx = db.halls.findIndex((h) => h.event_id === eventId && h.id === hallId);
  if (idx === -1) throw new Error('Hall not found');
  const current = db.halls[idx];
  const nextOccupied =
    patch.occupied_seats !== undefined
      ? Math.max(0, Math.min(current.total_seats, patch.occupied_seats))
      : current.occupied_seats;
  db.halls[idx] = {
    ...current,
    occupied_seats: nextOccupied,
    is_closed: patch.is_closed ?? current.is_closed,
  };
  saveDb(db);
  return db.halls[idx];
}

export async function upsertSession(
  eventId: string,
  session: Omit<
    SessionRecord,
    'id' | 'event_id' | 'order' | 'subscriber_count' | 'status'
  > & {
    id?: string;
    order?: number;
    status?: SessionStatus;
  },
): Promise<SessionRecord> {
  const db = loadDb();
  if (session.id) {
    const idx = db.sessions.findIndex(
      (s) => s.event_id === eventId && s.id === session.id,
    );
    if (idx === -1) throw new Error('Session not found');
    db.sessions[idx] = {
      ...db.sessions[idx],
      ...session,
    };
    saveDb(db);
    return db.sessions[idx];
  }
  const hallSessions = db.sessions.filter(
    (s) => s.event_id === eventId && s.hall_id === session.hall_id,
  );
  const created: SessionRecord = {
    id: `sess-${Math.random().toString(36).slice(2, 8)}`,
    event_id: eventId,
    title: session.title,
    hall_id: session.hall_id,
    category: session.category,
    date: session.date,
    scheduled_start_time: session.scheduled_start_time,
    estimated_start_time: session.estimated_start_time,
    duration_minutes: session.duration_minutes,
    description: session.description,
    status: session.status ?? 'UPCOMING',
    order: session.order ?? hallSessions.length + 1,
    participants: session.participants,
    subscriber_count: 0,
  };
  db.sessions.push(created);
  saveDb(db);
  return created;
}

export interface BulkSessionImportRow {
  title: string;
  hall_id?: string;
  hall_name: string;
  category: string;
  date: string;
  start_time: string;
  duration_minutes: number;
  description?: string;
  participants: SessionParticipant[];
}

export interface BulkSessionImportResult {
  snapshot: MockDatabase;
  importedCount: number;
  createdHallsCount: number;
}

export async function bulkImportSessions(
  eventId: string,
  rows: BulkSessionImportRow[],
): Promise<BulkSessionImportResult> {
  if (!USE_MOCK) {
    return requestJson<BulkSessionImportResult>(
      `/events/${encodeURIComponent(eventId)}/sessions/bulk`,
      {
        method: 'POST',
        body: JSON.stringify({ sessions: rows }),
      },
    );
  }

  const snapshot = loadDb();
  const db = loadDb();
  const eventHalls = db.halls.filter((h) => h.event_id === eventId);
  const hallById = new Map(eventHalls.map((h) => [h.id, h]));
  const hallByName = new Map(
    eventHalls.map((h) => [h.name.trim().toLowerCase(), h]),
  );

  let createdHallsCount = 0;

  for (const row of rows) {
    let targetHall = row.hall_id ? hallById.get(row.hall_id) : undefined;
    if (!targetHall) {
      const nameKey = row.hall_name.trim().toLowerCase();
      targetHall = hallByName.get(nameKey);
    }

    if (!targetHall) {
      const nextNum =
        db.halls.filter((h) => h.event_id === eventId).length + 1;
      targetHall = {
        id: `hall-${Math.random().toString(36).slice(2, 8)}`,
        event_id: eventId,
        code: `HALL ${String(nextNum).padStart(2, '0')}`,
        name: row.hall_name.trim() || `Hall ${nextNum}`,
        type: 'Main Hall',
        location: 'Main venue',
        total_seats: 150,
        occupied_seats: 0,
        is_closed: false,
        active_break: null,
      };
      db.halls.push(targetHall);
      hallById.set(targetHall.id, targetHall);
      hallByName.set(targetHall.name.trim().toLowerCase(), targetHall);
      createdHallsCount++;
    }

    const hallSessionsCount = db.sessions.filter(
      (s) => s.event_id === eventId && s.hall_id === targetHall.id,
    ).length;

    const iso = `${row.date}T${row.start_time}:00+05:30`;
    db.sessions.push({
      id: `sess-${Math.random().toString(36).slice(2, 8)}`,
      event_id: eventId,
      title: row.title,
      hall_id: targetHall.id,
      category: row.category || 'General',
      date: row.date,
      scheduled_start_time: iso,
      estimated_start_time: iso,
      duration_minutes: row.duration_minutes,
      description: row.description || undefined,
      status: 'UPCOMING',
      order: hallSessionsCount + 1,
      participants: row.participants,
      subscriber_count: 0,
    });
  }

  saveDb(db);
  return {
    snapshot,
    importedCount: rows.length,
    createdHallsCount,
  };
}

export async function deleteSession(eventId: string, sessionId: string): Promise<void> {
  const db = loadDb();
  db.sessions = db.sessions.filter(
    (s) => !(s.event_id === eventId && s.id === sessionId),
  );
  saveDb(db);
}

export async function reorderHallSessions(
  eventId: string,
  updates: { id: string; hall_id: string; order: number }[],
): Promise<void> {
  const db = loadDb();
  const map = new Map(updates.map((u) => [u.id, u]));
  db.sessions = db.sessions.map((s) => {
    if (s.event_id !== eventId) return s;
    const upd = map.get(s.id);
    return upd ? { ...s, hall_id: upd.hall_id, order: upd.order } : s;
  });
  saveDb(db);
}

/**
 * Reorder upcoming sessions inside a single hall and automatically recalculate
 * their estimated_start_time sequentially while preserving each duration.
 */
export async function reorderUpcomingHallSessions(
  eventId: string,
  hallId: string,
  orderedUpcomingIds: string[],
): Promise<MockDatabase> {
  const snapshot = loadDb();
  const db = loadDb();

  const hallSessions = db.sessions.filter(
    (s) => s.event_id === eventId && s.hall_id === hallId && !s.is_break,
  );
  const upcomingSet = new Set(orderedUpcomingIds);
  const upcomingSessions = hallSessions.filter(
    (s) => s.status === 'UPCOMING' && upcomingSet.has(s.id),
  );

  if (upcomingSessions.length === 0) {
    return snapshot;
  }

  // Anchor at the earliest current start time among the sessions being reordered
  let cursorIso = upcomingSessions.reduce((earliest, s) =>
    Date.parse(s.estimated_start_time) < Date.parse(earliest)
      ? s.estimated_start_time
      : earliest,
  upcomingSessions[0].estimated_start_time);

  const byId = new Map(upcomingSessions.map((s) => [s.id, s]));
  const nonUpcomingCount = hallSessions.filter(
    (s) => !(s.status === 'UPCOMING' && upcomingSet.has(s.id)),
  ).length;

  const updatedById = new Map<
    string,
    { estimated_start_time: string; order: number }
  >();

  orderedUpcomingIds.forEach((id, idx) => {
    const sess = byId.get(id);
    if (!sess) return;
    updatedById.set(id, {
      estimated_start_time: cursorIso,
      order: nonUpcomingCount + idx + 1,
    });
    cursorIso = addMinutesIso(cursorIso, sess.duration_minutes);
  });

  db.sessions = db.sessions.map((s) => {
    if (s.event_id !== eventId || s.hall_id !== hallId) return s;
    const upd = updatedById.get(s.id);
    return upd
      ? {
          ...s,
          estimated_start_time: upd.estimated_start_time,
          order: upd.order,
        }
      : s;
  });

  saveDb(db);
  return snapshot;
}

export function captureDbSnapshot(): MockDatabase {
  return loadDb();
}

export async function restoreDbSnapshot(snapshot: MockDatabase): Promise<void> {
  saveDb(snapshot);
}

export async function completeAndStartNext(
  eventId: string,
  hallId: string,
): Promise<MockDatabase> {
  const prev = loadDb();
  const db = loadDb();
  const nowIso = getEffectiveNowIso(db);

  // End any active break on this hall
  db.halls = db.halls.map((h) =>
    h.event_id === eventId && h.id === hallId ? { ...h, active_break: null } : h,
  );

  const hallSessions = db.sessions
    .filter((s) => s.event_id === eventId && s.hall_id === hallId && !s.is_break)
    .sort((a, b) => Date.parse(a.estimated_start_time) - Date.parse(b.estimated_start_time));

  const currentLive = hallSessions.find((s) => s.status === 'LIVE');
  if (currentLive) {
    currentLive.status = 'DONE';
  }
  const nextUpcoming = hallSessions.find((s) => s.status === 'UPCOMING');
  if (nextUpcoming) {
    nextUpcoming.status = 'LIVE';
    nextUpcoming.estimated_start_time = nowIso;
  }

  saveDb(db);
  return prev;
}

export async function startSessionOutOfTurn(
  eventId: string,
  hallId: string,
  sessionId: string,
): Promise<MockDatabase> {
  const prev = loadDb();
  const db = loadDb();
  const nowIso = getEffectiveNowIso(db);

  db.halls = db.halls.map((h) =>
    h.event_id === eventId && h.id === hallId ? { ...h, active_break: null } : h,
  );

  db.sessions = db.sessions.map((s) => {
    if (s.event_id !== eventId || s.hall_id !== hallId) return s;
    if (s.id === sessionId) {
      return { ...s, status: 'LIVE', estimated_start_time: nowIso };
    }
    if (s.status === 'LIVE') {
      return { ...s, status: 'DONE' };
    }
    return s;
  });

  saveDb(db);
  return prev;
}

export async function delayHallSessions(
  eventId: string,
  hallId: string,
  deltaMinutes: number,
): Promise<MockDatabase> {
  const prev = loadDb();
  const db = loadDb();

  db.sessions = db.sessions.map((s) => {
    if (s.event_id !== eventId || s.hall_id !== hallId) return s;
    if (s.status === 'UPCOMING') {
      return {
        ...s,
        estimated_start_time: addMinutesIso(s.estimated_start_time, deltaMinutes),
      };
    }
    return s;
  });

  saveDb(db);
  return prev;
}

export async function startHallBreak(
  eventId: string,
  target: 'ALL' | string,
  durationMinutes: number,
  title = 'Tea Break',
): Promise<MockDatabase> {
  const prev = loadDb();
  const db = loadDb();
  const nowIso = getEffectiveNowIso(db);
  const resumesIso = addMinutesIso(nowIso, durationMinutes);

  db.halls = db.halls.map((h) => {
    if (h.event_id !== eventId) return h;
    if (target !== 'ALL' && h.id !== target) return h;
    return {
      ...h,
      active_break: {
        title,
        started_at: nowIso,
        resumes_at: resumesIso,
        duration_minutes: durationMinutes,
      },
    };
  });

  db.sessions = db.sessions.map((s) => {
    if (s.event_id !== eventId) return s;
    if (target !== 'ALL' && s.hall_id !== target) return s;
    if (s.status === 'LIVE') return { ...s, status: 'DONE' };
    if (s.status === 'UPCOMING') {
      return {
        ...s,
        estimated_start_time: addMinutesIso(s.estimated_start_time, durationMinutes),
      };
    }
    return s;
  });

  saveDb(db);
  return prev;
}

export async function endHallBreak(
  eventId: string,
  target: 'ALL' | string,
): Promise<MockDatabase> {
  const prev = loadDb();
  const db = loadDb();
  const nowIso = getEffectiveNowIso(db);

  const affectedHallIds = db.halls
    .filter((h) => h.event_id === eventId && (target === 'ALL' || h.id === target))
    .map((h) => h.id);

  db.halls = db.halls.map((h) => {
    if (h.event_id !== eventId || !affectedHallIds.includes(h.id)) return h;
    return { ...h, active_break: null };
  });

  for (const hId of affectedHallIds) {
    const next = db.sessions
      .filter((s) => s.event_id === eventId && s.hall_id === hId && s.status === 'UPCOMING')
      .sort((a, b) => Date.parse(a.estimated_start_time) - Date.parse(b.estimated_start_time))[0];
    if (next) {
      next.status = 'LIVE';
      next.estimated_start_time = nowIso;
    }
  }

  saveDb(db);
  return prev;
}

export async function createAnnouncement(
  eventId: string,
  payload: { message: string; target: AnnouncementTarget; session_id?: string },
): Promise<AnnouncementItem> {
  const db = loadDb();
  const item: AnnouncementItem = {
    id: `ann-${Math.random().toString(36).slice(2, 8)}`,
    event_id: eventId,
    message: payload.message.trim(),
    target: payload.target,
    session_id: payload.session_id,
    created_at: getEffectiveNowIso(db),
  };
  db.announcements.unshift(item);
  saveDb(db);
  return item;
}

export async function deleteAnnouncement(
  eventId: string,
  announcementId: string,
): Promise<void> {
  const db = loadDb();
  db.announcements = db.announcements.filter(
    (a) => !(a.event_id === eventId && a.id === announcementId),
  );
  saveDb(db);
}

export async function inviteTeamMember(
  eventId: string,
  email: string,
  role: 'MANAGER' | 'TEAM',
): Promise<TeamMemberRecord> {
  const db = loadDb();
  const normalized = email.trim().toLowerCase();
  const existing = db.teamMembers.find(
    (t) => t.event_id === eventId && t.email.toLowerCase() === normalized,
  );
  if (existing) {
    existing.role = role;
    saveDb(db);
    return existing;
  }
  const member: TeamMemberRecord = {
    id: `tm-${Math.random().toString(36).slice(2, 8)}`,
    event_id: eventId,
    email: normalized,
    role,
    is_owner: false,
    invite_status: 'pending',
    invited_at: getEffectiveNowIso(db),
  };
  db.teamMembers.push(member);
  saveDb(db);
  return member;
}

export async function removeTeamMember(
  eventId: string,
  memberId: string,
): Promise<void> {
  const db = loadDb();
  db.teamMembers = db.teamMembers.filter(
    (t) => !(t.event_id === eventId && t.id === memberId && !t.is_owner),
  );
  saveDb(db);
}

export async function resendTeamInvite(
  eventId: string,
  memberId: string,
): Promise<void> {
  const db = loadDb();
  const member = db.teamMembers.find(
    (t) => t.event_id === eventId && t.id === memberId,
  );
  if (member) {
    member.invited_at = getEffectiveNowIso(db);
    saveDb(db);
  }
}

export function setDevClockOffset(minutes: number): void {
  const db = loadDb();
  db.clockOffsetMinutes = minutes;
  saveDb(db);
}

export function setDevBreakScenario(active: boolean): void {
  const db = loadDb();
  db.breakScenarioActive = active;
  saveDb(db);
}

export function getDevState(): {
  clockOffsetMinutes: number;
  breakScenarioActive: boolean;
} {
  const db = loadDb();
  return {
    clockOffsetMinutes: db.clockOffsetMinutes,
    breakScenarioActive: db.breakScenarioActive,
  };
}

export function resetAllMockData(): void {
  resetDb();
}
