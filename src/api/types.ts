export type UserRole = 'AUDIENCE' | 'PARTICIPANT' | 'TEAM' | 'MANAGER';

export type EventLifecycleStatus = 'DRAFT' | 'PUBLISHED' | 'LIVE' | 'CLOSED' | 'CANCELLED';

export type SessionStatus = 'DONE' | 'LIVE' | 'UPCOMING' | 'CANCELLED';

export type AnnouncementTarget = 'ALL' | 'PARTICIPANTS' | 'AUDIENCE' | 'SESSION';

export type HallCurrentState = 'LIVE' | 'BREAK' | 'IDLE';

export type HallType =
  | 'Main Hall'
  | 'Auditorium'
  | 'Overflow Hall'
  | 'Outdoor / Tent'
  | 'Classroom'
  | 'Lounge'
  | 'Custom';

export interface EventInfo {
  id: string;
  name: string;
  description?: string;
  venue_name?: string;
  start_date?: string;
  end_date?: string;
  timezone?: string;
  logo_data_url?: string;
  status: EventLifecycleStatus;
  qr_revision?: number;
}

export interface EventRecord extends EventInfo {
  description: string;
  venue_name: string;
  start_date: string;
  end_date: string;
  timezone: string;
  owner_email: string;
  qr_revision: number;
  created_at: string;
}

export interface AnnouncementItem {
  id: string;
  event_id?: string;
  message: string;
  target: AnnouncementTarget;
  session_id?: string;
  created_at: string;
}

export interface LiveSessionInfo {
  session_id: string;
  title: string;
  started_at: string;
  duration_minutes: number;
}

export interface BreakInfo {
  title: string;
  started_at: string;
  resumes_at: string;
  duration_minutes: number;
}

export interface HallRecord {
  id: string;
  event_id: string;
  code: string;
  name: string;
  type: HallType;
  location: string;
  total_seats: number;
  occupied_seats: number;
  is_closed: boolean;
  active_break: BreakInfo | null;
}

export interface HallStatus {
  id: string;
  code: string;
  name: string;
  type?: HallType;
  location: string;
  total_seats: number;
  occupied_seats: number;
  open_seats: number;
  is_closed: boolean;
  current_state: HallCurrentState;
  current_session: LiveSessionInfo | null;
  current_break: BreakInfo | null;
}

export interface UpNextInfo {
  session_id: string;
  title: string;
  hall_id: string;
  hall_name: string;
  scheduled_start_time: string;
  estimated_start_time: string;
}

export interface SessionParticipant {
  contact: string;
  status: 'invited' | 'joined';
}

export interface SessionRecord {
  id: string;
  event_id: string;
  title: string;
  hall_id: string;
  category: string;
  date: string;
  scheduled_start_time: string;
  estimated_start_time: string;
  duration_minutes: number;
  description?: string;
  status: SessionStatus;
  is_break?: boolean;
  order: number;
  participants: SessionParticipant[];
  subscriber_count: number;
}

export interface ScheduleSession {
  id: string;
  title: string;
  hall_id: string;
  hall_name: string;
  category: string;
  date?: string;
  scheduled_start_time: string;
  estimated_start_time: string;
  duration_minutes: number;
  description?: string;
  status: SessionStatus;
  is_break?: boolean;
  order?: number;
  participants?: SessionParticipant[];
  subscriber_count?: number;
}

export interface TeamMemberRecord {
  id: string;
  event_id: string;
  email: string;
  role: 'MANAGER' | 'TEAM';
  is_owner: boolean;
  invite_status: 'accepted' | 'pending';
  invited_at: string;
}

export interface SubscriptionRecord {
  event_id: string;
  user_email: string;
  role: 'AUDIENCE' | 'PARTICIPANT';
  mode: 'SINGLE' | 'MULTIPLE';
  session_ids: string[];
  updated_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  name?: string;
}

export interface EventStatusResponse {
  server_time: string;
  event: EventInfo;
  announcements: AnnouncementItem[];
  halls: HallStatus[];
  up_next: UpNextInfo | null;
  sessions: ScheduleSession[];
  categories: string[];
}

export interface MeResponse {
  server_time: string;
  user: AuthUser;
  event: EventInfo;
  selection_mode: 'SINGLE' | 'MULTIPLE' | null;
  selected_session_ids: string[];
  is_eligible_participant: boolean;
  sessions: ScheduleSession[];
  announcements: AnnouncementItem[];
}

export interface DashboardEventSummary {
  event: EventRecord;
  halls_count: number;
  sessions_count: number;
  total_seats: number;
  subscribers_count: number;
}
