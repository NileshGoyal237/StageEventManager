import type {
  AnnouncementItem,
  AuthUser,
  BreakInfo,
  DashboardEventSummary,
  EventLifecycleStatus,
  EventRecord,
  EventStatusResponse,
  HallRecord,
  HallStatus,
  MeResponse,
  ScheduleSession,
  SessionRecord,
  SessionStatus,
  SubscriptionRecord,
  TeamMemberRecord,
  UpNextInfo,
  UserRole,
} from './types';

const STORAGE_KEY = 'samaaroh_mock_db_v1';
const EVENT_DATE = '2026-12-11';
const BASE_NOW_ISO = `${EVENT_DATE}T14:25:00+05:30`;

function isoAt(date: string, time: string): string {
  return `${date}T${time}+05:30`;
}

export interface MockDatabase {
  events: EventRecord[];
  halls: HallRecord[];
  sessions: SessionRecord[];
  announcements: AnnouncementItem[];
  teamMembers: TeamMemberRecord[];
  subscriptions: SubscriptionRecord[];
  clockOffsetMinutes: number;
  breakScenarioActive: boolean;
}

function createInitialDb(): MockDatabase {
  return {
    clockOffsetMinutes: 0,
    breakScenarioActive: false,
    events: [
      {
        id: 'annual-cultural-fest-2026',
        name: 'Annual Cultural Fest 2026',
        description:
          'Inter-collegiate performing arts, acoustic showcases, and evening music finals across two stages.',
        venue_name: 'Central Arts Campus',
        start_date: EVENT_DATE,
        end_date: EVENT_DATE,
        timezone: 'Asia/Kolkata',
        status: 'LIVE',
        owner_email: 'organiser@samaaroh.app',
        qr_revision: 1,
        created_at: `${EVENT_DATE}T09:00:00+05:30`,
      },
      {
        id: 'winter-design-summit',
        name: 'Winter Design Summit',
        description:
          'Typography, systems architecture, and live critique sessions for product teams.',
        venue_name: 'North Pavilion',
        start_date: '2026-12-18',
        end_date: '2026-12-18',
        timezone: 'Asia/Kolkata',
        status: 'DRAFT',
        owner_email: 'organiser@samaaroh.app',
        qr_revision: 1,
        created_at: `${EVENT_DATE}T10:30:00+05:30`,
      },
    ],
    halls: [
      {
        id: 'hall-1',
        event_id: 'annual-cultural-fest-2026',
        code: 'HALL 01',
        name: 'Main Auditorium',
        type: 'Auditorium',
        location: 'Ground floor · East wing',
        total_seats: 200,
        occupied_seats: 152,
        is_closed: false,
        active_break: null,
      },
      {
        id: 'hall-2',
        event_id: 'annual-cultural-fest-2026',
        code: 'HALL 02',
        name: 'Studio Hall',
        type: 'Main Hall',
        location: 'First floor · West wing',
        total_seats: 124,
        occupied_seats: 52,
        is_closed: false,
        active_break: null,
      },
      {
        id: 'hall-w1',
        event_id: 'winter-design-summit',
        code: 'HALL 01',
        name: 'Pavilion Stage',
        type: 'Main Hall',
        location: 'Level 1 · North Atrium',
        total_seats: 160,
        occupied_seats: 0,
        is_closed: false,
        active_break: null,
      },
    ],
    sessions: [
      {
        id: 'sess-1',
        event_id: 'annual-cultural-fest-2026',
        title: 'Opening Ceremony',
        hall_id: 'hall-1',
        category: 'Ceremony',
        date: EVENT_DATE,
        scheduled_start_time: isoAt(EVENT_DATE, '13:30:00'),
        estimated_start_time: isoAt(EVENT_DATE, '13:30:00'),
        duration_minutes: 35,
        description: 'Welcome address and lighting of the stage.',
        status: 'DONE',
        order: 1,
        participants: [{ contact: 'performer@samaaroh.app', status: 'joined' }],
        subscriber_count: 140,
      },
      {
        id: 'sess-2',
        event_id: 'annual-cultural-fest-2026',
        title: 'Dance Finals',
        hall_id: 'hall-1',
        category: 'Dance',
        date: EVENT_DATE,
        scheduled_start_time: isoAt(EVENT_DATE, '14:11:00'),
        estimated_start_time: isoAt(EVENT_DATE, '14:11:00'),
        duration_minutes: 25,
        description: 'Contemporary and classical ensemble finals.',
        status: 'LIVE',
        order: 2,
        participants: [{ contact: 'performer@samaaroh.app', status: 'joined' }],
        subscriber_count: 182,
      },
      {
        id: 'sess-3',
        event_id: 'annual-cultural-fest-2026',
        title: 'Jazz Ensemble',
        hall_id: 'hall-2',
        category: 'Music',
        date: EVENT_DATE,
        scheduled_start_time: isoAt(EVENT_DATE, '14:20:00'),
        estimated_start_time: isoAt(EVENT_DATE, '14:20:00'),
        duration_minutes: 30,
        description: 'Quartet improvisation and standard arrangements.',
        status: 'LIVE',
        order: 1,
        participants: [{ contact: 'jazz@samaaroh.app', status: 'invited' }],
        subscriber_count: 68,
      },
      {
        id: 'sess-4',
        event_id: 'annual-cultural-fest-2026',
        title: 'Acoustic Showcase',
        hall_id: 'hall-1',
        category: 'Music',
        date: EVENT_DATE,
        scheduled_start_time: isoAt(EVENT_DATE, '14:40:00'),
        estimated_start_time: isoAt(EVENT_DATE, '14:40:00'),
        duration_minutes: 40,
        description: 'Solo vocalists and unplugged sets.',
        status: 'UPCOMING',
        order: 3,
        participants: [{ contact: 'performer@samaaroh.app', status: 'joined' }],
        subscriber_count: 115,
      },
      {
        id: 'sess-5',
        event_id: 'annual-cultural-fest-2026',
        title: 'Improv Workshop',
        hall_id: 'hall-2',
        category: 'Theatre',
        date: EVENT_DATE,
        scheduled_start_time: isoAt(EVENT_DATE, '15:00:00'),
        estimated_start_time: isoAt(EVENT_DATE, '15:00:00'),
        duration_minutes: 45,
        description: 'Interactive theatre games.',
        status: 'CANCELLED',
        order: 2,
        participants: [],
        subscriber_count: 34,
      },
      {
        id: 'sess-6',
        event_id: 'annual-cultural-fest-2026',
        title: 'Battle of the Bands',
        hall_id: 'hall-1',
        category: 'Music',
        date: EVENT_DATE,
        scheduled_start_time: isoAt(EVENT_DATE, '15:30:00'),
        estimated_start_time: isoAt(EVENT_DATE, '15:30:00'),
        duration_minutes: 60,
        description: 'Headlining campus rock and indie bands.',
        status: 'UPCOMING',
        order: 4,
        participants: [{ contact: 'performer@samaaroh.app', status: 'joined' }],
        subscriber_count: 194,
      },
      {
        id: 'sess-w1',
        event_id: 'winter-design-summit',
        title: 'Opening Keynote: Systems in Print',
        hall_id: 'hall-w1',
        category: 'Design',
        date: '2026-12-18',
        scheduled_start_time: isoAt('2026-12-18', '10:00:00'),
        estimated_start_time: isoAt('2026-12-18', '10:00:00'),
        duration_minutes: 45,
        description: 'Editorial grids in modern software interfaces.',
        status: 'UPCOMING',
        order: 1,
        participants: [],
        subscriber_count: 0,
      },
      {
        id: 'sess-w2',
        event_id: 'winter-design-summit',
        title: 'Typography Critique',
        hall_id: 'hall-w1',
        category: 'Workshop',
        date: '2026-12-18',
        scheduled_start_time: isoAt('2026-12-18', '11:00:00'),
        estimated_start_time: isoAt('2026-12-18', '11:00:00'),
        duration_minutes: 60,
        description: 'Live review of hierarchy and legibility.',
        status: 'UPCOMING',
        order: 2,
        participants: [],
        subscriber_count: 0,
      },
    ],
    announcements: [
      {
        id: 'ann-1',
        event_id: 'annual-cultural-fest-2026',
        message: 'Hall 01 is filling up. Try Hall 02.',
        target: 'ALL',
        created_at: isoAt(EVENT_DATE, '14:22:00'),
      },
      {
        id: 'ann-2',
        event_id: 'annual-cultural-fest-2026',
        message: 'Acoustic Showcase performers report backstage 10 min early.',
        target: 'PARTICIPANTS',
        created_at: isoAt(EVENT_DATE, '14:20:00'),
      },
      {
        id: 'ann-3',
        event_id: 'annual-cultural-fest-2026',
        message: 'Sound check for Battle of the Bands starts at 15:15.',
        target: 'SESSION',
        session_id: 'sess-6',
        created_at: isoAt(EVENT_DATE, '14:18:00'),
      },
    ],
    teamMembers: [
      {
        id: 'tm-1',
        event_id: 'annual-cultural-fest-2026',
        email: 'organiser@samaaroh.app',
        role: 'MANAGER',
        is_owner: true,
        invite_status: 'accepted',
        invited_at: `${EVENT_DATE}T09:00:00+05:30`,
      },
      {
        id: 'tm-2',
        event_id: 'annual-cultural-fest-2026',
        email: 'team@samaaroh.app',
        role: 'TEAM',
        is_owner: false,
        invite_status: 'accepted',
        invited_at: `${EVENT_DATE}T09:15:00+05:30`,
      },
      {
        id: 'tm-3',
        event_id: 'winter-design-summit',
        email: 'organiser@samaaroh.app',
        role: 'MANAGER',
        is_owner: true,
        invite_status: 'accepted',
        invited_at: `${EVENT_DATE}T10:30:00+05:30`,
      },
    ],
    subscriptions: [
      {
        event_id: 'annual-cultural-fest-2026',
        user_email: 'alex@samaaroh.app',
        role: 'AUDIENCE',
        mode: 'MULTIPLE',
        session_ids: ['sess-2', 'sess-4', 'sess-6'],
        updated_at: isoAt(EVENT_DATE, '13:15:00'),
      },
      {
        event_id: 'annual-cultural-fest-2026',
        user_email: 'performer@samaaroh.app',
        role: 'PARTICIPANT',
        mode: 'MULTIPLE',
        session_ids: ['sess-4', 'sess-6'],
        updated_at: isoAt(EVENT_DATE, '13:20:00'),
      },
    ],
  };
}

export function loadDb(): MockDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as MockDatabase;
    }
  } catch {
    // Fallback to fresh seed if localStorage is unavailable or corrupt
  }
  const seeded = createInitialDb();
  saveDb(seeded);
  return seeded;
}

export function saveDb(db: MockDatabase): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors in restricted modes
  }
}

export function resetDb(): MockDatabase {
  const fresh = createInitialDb();
  saveDb(fresh);
  return fresh;
}

export function getEffectiveNowIso(db: MockDatabase, breakOverride = false): string {
  const baseMs = Date.parse(BASE_NOW_ISO);
  const breakOffsetMs = breakOverride || db.breakScenarioActive ? 7 * 60000 : 0;
  const totalMs = baseMs + db.clockOffsetMinutes * 60000 + breakOffsetMs;
  // Return formatted +05:30 ISO string so HH:mm parsing stays in event local time
  const shifted = new Date(totalMs + 330 * 60000);
  const yyyy = shifted.getUTCFullYear();
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const min = String(shifted.getUTCMinutes()).padStart(2, '0');
  const ss = String(shifted.getUTCSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}+05:30`;
}

export function addMinutesIso(iso: string, deltaMinutes: number): string {
  const ms = Date.parse(iso) + deltaMinutes * 60000;
  const shifted = new Date(ms + 330 * 60000);
  const yyyy = shifted.getUTCFullYear();
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const min = String(shifted.getUTCMinutes()).padStart(2, '0');
  const ss = String(shifted.getUTCSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}+05:30`;
}

export function buildEventStatusResponse(
  eventId: string,
  scenario: 'live' | 'break' = 'live',
): EventStatusResponse {
  const db = loadDb();
  const event = db.events.find((e) => e.id === eventId);
  if (!event) {
    throw new Error(`Event "${eventId}" not found`);
  }

  const isBreakDemo = scenario === 'break' || db.breakScenarioActive;
  const serverTime = getEffectiveNowIso(db, scenario === 'break');
  const serverMs = Date.parse(serverTime);

  const eventHalls = db.halls.filter((h) => h.event_id === eventId);
  const hallMap = new Map(eventHalls.map((h) => [h.id, h]));

  let eventSessions = db.sessions
    .filter((s) => s.event_id === eventId)
    .map<ScheduleSession>((s) => {
      const hallName = hallMap.get(s.hall_id)?.name ?? 'Stage';
      let status: SessionStatus = s.status;

      // Apply break demo overlay cleanly for the reference Tea Break scenario
      if (isBreakDemo && eventId === 'annual-cultural-fest-2026' && s.id === 'sess-2') {
        status = 'DONE';
      }

      return {
        ...s,
        hall_name: hallName,
        status,
      };
    });

  if (isBreakDemo && eventId === 'annual-cultural-fest-2026') {
    const breakAlreadyPresent = eventSessions.some((s) => s.is_break);
    if (!breakAlreadyPresent) {
      eventSessions.push({
        id: 'sess-break-demo',
        title: 'Tea Break',
        hall_id: 'hall-1',
        hall_name: 'Main Auditorium',
        category: 'Break',
        date: EVENT_DATE,
        scheduled_start_time: isoAt(EVENT_DATE, '14:30:00'),
        estimated_start_time: isoAt(EVENT_DATE, '14:30:00'),
        duration_minutes: 10,
        status: 'LIVE',
        is_break: true,
        order: 2.5,
      });
    }
  }

  eventSessions.sort((a, b) => {
    const tDiff =
      Date.parse(a.estimated_start_time) - Date.parse(b.estimated_start_time);
    if (tDiff !== 0) return tDiff;
    return (a.order ?? 0) - (b.order ?? 0);
  });

  const halls: HallStatus[] = eventHalls.map((hall) => {
    const openSeats = Math.max(0, hall.total_seats - hall.occupied_seats);
    let activeBreak: BreakInfo | null = hall.active_break;

    if (
      isBreakDemo &&
      eventId === 'annual-cultural-fest-2026' &&
      hall.id === 'hall-1' &&
      !activeBreak
    ) {
      activeBreak = {
        title: 'Tea Break',
        started_at: isoAt(EVENT_DATE, '14:30:00'),
        resumes_at: isoAt(EVENT_DATE, '14:40:00'),
        duration_minutes: 10,
      };
    }

    if (activeBreak) {
      return {
        id: hall.id,
        code: hall.code,
        name: hall.name,
        type: hall.type,
        location: hall.location,
        total_seats: hall.total_seats,
        occupied_seats: hall.occupied_seats,
        open_seats: openSeats,
        is_closed: hall.is_closed,
        current_state: 'BREAK',
        current_session: null,
        current_break: activeBreak,
      };
    }

    const liveSession = eventSessions.find(
      (s) => s.hall_id === hall.id && s.status === 'LIVE' && !s.is_break,
    );

    if (liveSession) {
      return {
        id: hall.id,
        code: hall.code,
        name: hall.name,
        type: hall.type,
        location: hall.location,
        total_seats: hall.total_seats,
        occupied_seats: hall.occupied_seats,
        open_seats: openSeats,
        is_closed: hall.is_closed,
        current_state: 'LIVE',
        current_session: {
          session_id: liveSession.id,
          title: liveSession.title,
          started_at: liveSession.estimated_start_time,
          duration_minutes: liveSession.duration_minutes,
        },
        current_break: null,
      };
    }

    return {
      id: hall.id,
      code: hall.code,
      name: hall.name,
      type: hall.type,
      location: hall.location,
      total_seats: hall.total_seats,
      occupied_seats: hall.occupied_seats,
      open_seats: openSeats,
      is_closed: hall.is_closed,
      current_state: 'IDLE',
      current_session: null,
      current_break: null,
    };
  });

  const upcomingSessions = eventSessions.filter(
    (s) =>
      s.status === 'UPCOMING' &&
      !s.is_break &&
      Date.parse(s.estimated_start_time) >= serverMs - 60000,
  );
  const next = upcomingSessions[0] ?? null;
  const up_next: UpNextInfo | null = next
    ? {
        session_id: next.id,
        title: next.title,
        hall_id: next.hall_id,
        hall_name: next.hall_name,
        scheduled_start_time: next.scheduled_start_time,
        estimated_start_time: next.estimated_start_time,
      }
    : null;

  const eventAnnouncements = db.announcements
    .filter((a) => a.event_id === eventId)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

  const publicAnnouncements = eventAnnouncements.filter(
    (a) => a.target === 'ALL' || a.target === 'AUDIENCE',
  );

  // Keep reference filter chip "Music" prominent when available
  const rawCats = Array.from(
    new Set(
      eventSessions
        .filter((s) => !s.is_break && s.category)
        .map((s) => s.category),
    ),
  );
  const categories = rawCats.includes('Music')
    ? ['Music']
    : rawCats.slice(0, 3);

  return {
    server_time: serverTime,
    event,
    announcements:
      publicAnnouncements.length > 0 ? publicAnnouncements : eventAnnouncements,
    halls,
    up_next,
    sessions: eventSessions,
    categories,
  };
}

export function buildMeResponse(eventId: string, user: AuthUser): MeResponse {
  const db = loadDb();
  const status = buildEventStatusResponse(eventId);
  const sub = db.subscriptions.find(
    (s) =>
      s.event_id === eventId &&
      s.user_email.toLowerCase() === user.email.toLowerCase(),
  );

  const isEligibleParticipant = db.sessions.some(
    (s) =>
      s.event_id === eventId &&
      s.participants.some(
        (p) => p.contact.toLowerCase() === user.email.toLowerCase(),
      ),
  );

  const effectiveRole: UserRole =
    sub?.role ?? (isEligibleParticipant && user.role === 'PARTICIPANT' ? 'PARTICIPANT' : user.role);

  const selectedIds = sub?.session_ids ?? [];
  const allAnnouncements = db.announcements
    .filter((a) => a.event_id === eventId)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

  const filteredAnnouncements = allAnnouncements.filter((a) => {
    if (a.target === 'ALL') return true;
    if (a.target === 'PARTICIPANTS' && effectiveRole === 'PARTICIPANT') return true;
    if (a.target === 'AUDIENCE' && effectiveRole === 'AUDIENCE') return true;
    if (a.target === 'SESSION' && a.session_id && selectedIds.includes(a.session_id)) {
      return true;
    }
    return false;
  });

  return {
    server_time: status.server_time,
    user: { ...user, role: effectiveRole },
    event: status.event,
    selection_mode: sub?.mode ?? null,
    selected_session_ids: selectedIds,
    is_eligible_participant: isEligibleParticipant,
    sessions: status.sessions,
    announcements: filteredAnnouncements,
  };
}

export function getDashboardSummaries(): DashboardEventSummary[] {
  const db = loadDb();
  return db.events
    .filter((event) => event.status !== 'CANCELLED')
    .map((event) => {
    const halls = db.halls.filter((h) => h.event_id === event.id);
    const sessions = db.sessions.filter(
      (s) => s.event_id === event.id && !s.is_break,
    );
    const totalSeats = halls.reduce((sum, h) => sum + h.total_seats, 0);
    const subscribers = sessions.reduce(
      (max, s) => Math.max(max, s.subscriber_count),
      0,
    );
    return {
      event,
      halls_count: halls.length,
      sessions_count: sessions.length,
      total_seats: totalSeats,
      subscribers_count: subscribers,
    };
  });
}

export function setEventStatusLifecycle(
  eventId: string,
  status: EventLifecycleStatus,
): EventRecord {
  const db = loadDb();
  const idx = db.events.findIndex((e) => e.id === eventId);
  if (idx === -1) throw new Error('Event not found');
  db.events[idx] = { ...db.events[idx], status };
  saveDb(db);
  return db.events[idx];
}
