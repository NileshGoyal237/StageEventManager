# StageSync — Live Event Schedule & Crowd-Management Frontend

StageSync is a mobile-first live event guide and organiser operations console built with React, TypeScript, Vite, Tailwind CSS, and TanStack Query.

## Getting Started

```bash
pnpm install
pnpm run dev
```

Open `http://localhost:5173/`.

### Scripts

- `pnpm run dev` — Start the Vite development server
- `pnpm run typecheck` — Run `tsc --noEmit`
- `pnpm run build` — Type-check and build the production bundle in `dist/`
- `pnpm run preview` — Preview the production build locally
- `node scripts/generate-tokens.mjs` — Regenerate `src/styles/tokens.css` and `tailwind.config.ts` from `designtoken.json`

## Environment Variables

Configured in `.env` (see `.env.example`):

- `VITE_USE_MOCK=true` — Uses the localStorage-backed mock API (`src/api/mockStore.ts`). Set to `false` to send requests to `VITE_API_BASE_URL`.
- `VITE_API_BASE_URL=http://localhost:8000/api` — Base URL for the backend API when `VITE_USE_MOCK=false`.

## Demo Accounts & Developer Controls

On `/login`, any 6-digit OTP code works in mock mode. You can also click any demo account chip or append `?dev=1` to any URL to open the Dev Controls panel (switch roles between `PUBLIC`, `AUDIENCE`, `PARTICIPANT`, `TEAM`, `MANAGER`, fast-forward the event clock, toggle Tea Break mode, or reset the mock database).

Seeded accounts:
- `organiser@stagesync.app` (`MANAGER`) — Full access to Dashboard, Event Builder, Manager Console, QR & Share, People, and Settings
- `team@stagesync.app` (`TEAM`) — Organising Team console (seat steppers, gate toggles, announcements, people, QR)
- `performer@stagesync.app` (`PARTICIPANT`) — Attendee with participant eligibility & participant dispatch notices
- `alex@stagesync.app` (`AUDIENCE`) — Attendee with a saved multi-session schedule

## Routes

### Public & Attendee
- `/` — Landing page
- `/login` — Passwordless Email OTP login
- `/e/:eventId` — Public Event Page (5-second `/status` polling; `?state=break` previews Tea Break)
- `/e/:eventId/join` — Interest & tracking mode selection (`One session` / `Multiple sessions`, Audience / Participant)
- `/e/:eventId/me` — Personal countdown or timeline with clash markers and filtered notices

### Organiser
- `/dashboard` — My events overview (`Draft`, `Published`, `Live`, `Closed`)
- `/builder/new` & `/builder/:eventId` — 5-step Event Builder with autosave, drag-and-drop sessions, and readiness checklist
- `/e/:eventId/manage` — Manager Console (Live, Schedule, Halls, Announcements, 5-second Undo)
- `/e/:eventId/team` — Team Console (SeatStepper, gate toggle, Announcements, subscriber counts)
- `/e/:eventId/qr` — QR & Share page (Copy link, PNG download, A4 & A5 PDF poster export, mobile preview)
- `/e/:eventId/people` — Team members and session participants
- `/e/:eventId/settings` — Event metadata, close/reopen lifecycle, draft deletion
