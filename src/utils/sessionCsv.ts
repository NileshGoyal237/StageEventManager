import type { HallRecord, SessionParticipant } from '@/api/types';

export interface ParsedCsvSessionRow {
  rowNumber: number;
  title: string;
  hallInput: string;
  matchedHallId?: string;
  resolvedHallName: string;
  willCreateHall: boolean;
  category: string;
  date: string;
  startTime: string; // HH:MM (24h)
  durationMinutes: number;
  description: string;
  participants: SessionParticipant[];
}

export interface CsvRowError {
  rowNumber: number;
  title: string;
  message: string;
}

export interface CsvParseResult {
  headers: string[];
  validRows: ParsedCsvSessionRow[];
  errors: CsvRowError[];
  newHallNames: string[];
}

const HEADER_ALIASES: Record<string, keyof CanonicalRow> = {
  title: 'title',
  session: 'title',
  session_title: 'title',
  name: 'title',
  event_name: 'title',
  hall: 'hall',
  hall_name: 'hall',
  stage: 'hall',
  room: 'hall',
  venue: 'hall',
  category: 'category',
  type: 'category',
  track: 'category',
  date: 'date',
  day: 'date',
  start_time: 'start_time',
  start: 'start_time',
  time: 'start_time',
  duration_minutes: 'duration_minutes',
  duration: 'duration_minutes',
  minutes: 'duration_minutes',
  length: 'duration_minutes',
  description: 'description',
  notes: 'description',
  details: 'description',
  participants: 'participants',
  performers: 'participants',
  speakers: 'participants',
  contacts: 'participants',
};

interface CanonicalRow {
  title: string;
  hall: string;
  category: string;
  date: string;
  start_time: string;
  duration_minutes: string;
  description: string;
  participants: string;
}

/**
 * Parse RFC-4180 CSV text into rows of cells, handling BOM, quoted commas,
 * doubled quotes, and CRLF/LF line endings.
 */
export function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) {
    rows.push(row);
  }
  return rows;
}

function normalizeHeader(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function normalizeStartTime(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;

  // 24-hour HH:MM or H:MM
  const match24 = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value);
  if (match24) {
    const hh = Number.parseInt(match24[1], 10);
    const mm = Number.parseInt(match24[2], 10);
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    }
    return null;
  }

  // 12-hour h:mm AM/PM
  const match12 = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(value);
  if (match12) {
    let hh = Number.parseInt(match12[1], 10);
    const mm = Number.parseInt(match12[2], 10);
    const period = match12[3].toLowerCase();
    if (hh < 1 || hh > 12 || mm < 0 || mm > 59) return null;
    if (period === 'pm' && hh !== 12) hh += 12;
    if (period === 'am' && hh === 12) hh = 0;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  return null;
}

function normalizeDate(raw: string, defaultDate: string): string | null {
  const value = raw.trim();
  if (!value) return defaultDate;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return null;
}

function parseParticipants(raw: string): SessionParticipant[] {
  if (!raw.trim()) return [];
  const seen = new Set<string>();
  const result: SessionParticipant[] = [];
  for (const part of raw.split(/[;|]/)) {
    const contact = part.trim();
    if (!contact) continue;
    const key = contact.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ contact, status: 'invited' });
  }
  return result;
}

function findMatchingHall(
  hallInput: string,
  existingHalls: Pick<HallRecord, 'id' | 'code' | 'name'>[],
): Pick<HallRecord, 'id' | 'code' | 'name'> | undefined {
  const norm = hallInput.trim().toLowerCase();
  if (!norm) return existingHalls[0];
  return existingHalls.find(
    (h) =>
      h.name.trim().toLowerCase() === norm ||
      h.code.trim().toLowerCase() === norm ||
      h.id.trim().toLowerCase() === norm,
  );
}

/**
 * Validate and transform CSV text into ready-to-import sessions and row errors.
 */
export function parseSessionsCsv(
  csvText: string,
  options: {
    defaultDate: string;
    existingHalls: Pick<HallRecord, 'id' | 'code' | 'name'>[];
  },
): CsvParseResult {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length === 0) {
    return {
      headers: [],
      validRows: [],
      errors: [{ rowNumber: 1, title: '', message: 'The CSV file is empty.' }],
      newHallNames: [],
    };
  }

  const rawHeaders = matrix[0];
  const columnMap = new Map<number, keyof CanonicalRow>();
  rawHeaders.forEach((h, idx) => {
    const canonical = HEADER_ALIASES[normalizeHeader(h)];
    if (canonical && !Array.from(columnMap.values()).includes(canonical)) {
      columnMap.set(idx, canonical);
    }
  });

  if (!Array.from(columnMap.values()).includes('title')) {
    return {
      headers: rawHeaders,
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          title: '',
          message: 'Missing required "title" column in header row.',
        },
      ],
      newHallNames: [],
    };
  }

  if (!Array.from(columnMap.values()).includes('start_time')) {
    return {
      headers: rawHeaders,
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          title: '',
          message: 'Missing required "start_time" column in header row.',
        },
      ],
      newHallNames: [],
    };
  }

  const dataRows = matrix.slice(1);
  if (dataRows.length === 0) {
    return {
      headers: rawHeaders,
      validRows: [],
      errors: [
        {
          rowNumber: 2,
          title: '',
          message: 'No session rows found beneath the header row.',
        },
      ],
      newHallNames: [],
    };
  }

  const validRows: ParsedCsvSessionRow[] = [];
  const errors: CsvRowError[] = [];
  const newHallsSet = new Map<string, string>();

  dataRows.forEach((cells, idx) => {
    const rowNumber = idx + 2;
    const record: CanonicalRow = {
      title: '',
      hall: '',
      category: '',
      date: '',
      start_time: '',
      duration_minutes: '',
      description: '',
      participants: '',
    };

    columnMap.forEach((field, colIdx) => {
      record[field] = cells[colIdx] ?? '';
    });

    const title = record.title.trim();
    if (title.length < 2) {
      errors.push({
        rowNumber,
        title: title || '(blank)',
        message: 'Title must be at least 2 characters.',
      });
      return;
    }

    const startTime = normalizeStartTime(record.start_time);
    if (!startTime) {
      errors.push({
        rowNumber,
        title,
        message: `Invalid start_time "${record.start_time}". Use HH:MM (e.g. 14:30).`,
      });
      return;
    }

    const date = normalizeDate(record.date, options.defaultDate);
    if (!date) {
      errors.push({
        rowNumber,
        title,
        message: `Invalid date "${record.date}". Use YYYY-MM-DD.`,
      });
      return;
    }

    const rawDuration = record.duration_minutes.trim();
    const durationMinutes = rawDuration ? Number.parseInt(rawDuration, 10) : 30;
    if (
      Number.isNaN(durationMinutes) ||
      durationMinutes < 5 ||
      durationMinutes > 480
    ) {
      errors.push({
        rowNumber,
        title,
        message: `Invalid duration_minutes "${record.duration_minutes}". Use 5–480.`,
      });
      return;
    }

    const hallInput = record.hall.trim();
    const matched = findMatchingHall(hallInput, options.existingHalls);
    const resolvedHallName = matched
      ? matched.name
      : hallInput || 'Main Auditorium';
    const willCreateHall = !matched;

    if (willCreateHall) {
      const key = resolvedHallName.toLowerCase();
      if (!newHallsSet.has(key)) {
        newHallsSet.set(key, resolvedHallName);
      }
    }

    validRows.push({
      rowNumber,
      title,
      hallInput,
      matchedHallId: matched?.id,
      resolvedHallName,
      willCreateHall,
      category: record.category.trim() || 'General',
      date,
      startTime,
      durationMinutes,
      description: record.description.trim(),
      participants: parseParticipants(record.participants),
    });
  });

  return {
    headers: rawHeaders,
    validRows,
    errors,
    newHallNames: Array.from(newHallsSet.values()),
  };
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Generate sample.csv contents tailored to the event's date and halls.
 */
export function buildSampleCsv(
  defaultDate: string,
  halls: Pick<HallRecord, 'name'>[] = [],
): string {
  const primaryHall = halls[0]?.name || 'Main Auditorium';
  const secondaryHall = halls[1]?.name || primaryHall;
  const date = defaultDate || '2026-12-11';

  const rows = [
    [
      'title',
      'hall',
      'category',
      'date',
      'start_time',
      'duration_minutes',
      'description',
      'participants',
    ],
    [
      'Opening Ceremony',
      primaryHall,
      'Ceremony',
      date,
      '10:00',
      '45',
      'Welcome address and lighting of the stage.',
      'host@samaaroh.app',
    ],
    [
      'Contemporary Dance Finals',
      primaryHall,
      'Dance',
      date,
      '11:00',
      '60',
      'Solo and group finals across classical and contemporary styles.',
      'performer@samaaroh.app;team@samaaroh.app',
    ],
    [
      'Acoustic Songwriters Circle',
      secondaryHall,
      'Music',
      date,
      '11:30',
      '45',
      'Unplugged vocalists and acoustic guitar showcase.',
      'acoustic@samaaroh.app',
    ],
    [
      'Stagecraft & Lighting Workshop',
      secondaryHall,
      'Workshop',
      date,
      '13:00',
      '60',
      'Hands-on walkthrough for backstage cues and sound checks.',
      '',
    ],
  ];

  return rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n') + '\r\n';
}

export function downloadSampleCsv(
  defaultDate: string,
  halls: Pick<HallRecord, 'name'>[] = [],
): void {
  const csv = buildSampleCsv(defaultDate, halls);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sample.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
