import type {Consult, ConsultStatus, Flock, HoursRule, Notes, TimeOff} from './types';

/** Time limits of the backend (vet settings); the API phase reads them from the server. */
export const LIMITS = {
  startEarlyMinutes: 10,
  noShowGraceMinutes: 15,
  assignStartMinutes: 5,
  instantMaxWaitMinutes: 30,
  instantSlotMinutes: 20,
  dmWindowDays: 90,
  patientWindowDays: 90,
  maxCallAttempts: 3,
  notesOverdueHours: 24,
  labConsentHours: 48,
} as const;

const MIN = 60_000;
const DAY = 86_400_000;

export type Tone = 'success' | 'warning' | 'error' | 'info' | 'primary' | 'neutral';
export const STATUS_TONE: Record<ConsultStatus, Tone> = {
  BOOKED: 'info',
  WAITING: 'warning',
  ASSIGNED: 'warning',
  IN_PROGRESS: 'primary',
  COMPLETED: 'success',
  TIMED_OUT: 'neutral',
  CANCELLED_BY_FARMER: 'neutral',
  CANCELLED_BY_VET: 'neutral',
  NO_SHOW_FARMER: 'error',
  NO_SHOW_VET: 'error',
};

const OPEN: ConsultStatus[] = ['BOOKED', 'WAITING', 'ASSIGNED', 'IN_PROGRESS'];
export const isPast = (c: Consult) => !OPEN.includes(c.status);
/** The moment a consult belongs to, for lists and charts. */
export const whenOf = (c: Consult) => c.slotStart ?? c.startedAt ?? c.queuedAt ?? c.createdAt;

export type StartCheck = {ok: true} | {ok: false; why: 'tooEarly' | 'busy' | 'state'};
export const canStart = (c: Consult, all: Consult[], now: number): StartCheck => {
  if (c.status !== 'BOOKED' && c.status !== 'ASSIGNED') {
    return {ok: false, why: 'state'};
  }
  if (all.some(o => o.id !== c.id && o.status === 'IN_PROGRESS')) {
    return {ok: false, why: 'busy'};
  }
  if (c.status === 'BOOKED' && c.slotStart && now < Date.parse(c.slotStart) - LIMITS.startEarlyMinutes * MIN) {
    return {ok: false, why: 'tooEarly'};
  }
  return {ok: true};
};

export const canMarkNoShow = (c: Consult, now: number) =>
  (c.status === 'BOOKED' || c.status === 'IN_PROGRESS') && !!c.slotStart && now >= Date.parse(c.slotStart) + LIMITS.noShowGraceMinutes * MIN;

/** ms left to start an accepted instant request. */
export const assignLeft = (c: Consult, now: number) =>
  c.status === 'ASSIGNED' && c.acceptedAt ? Date.parse(c.acceptedAt) + LIMITS.assignStartMinutes * MIN - now : 0;

/** Messages may be sent for this long after the last consult; history stays readable. */
export const chatOpen = (lastConsultAt: string | undefined, now: number) =>
  !!lastConsultAt && now - Date.parse(lastConsultAt) < LIMITS.dmWindowDays * DAY;

export type NotesState = 'final' | 'draft' | 'empty';
export const notesState = (n: Notes): NotesState =>
  n.finalizedAt ? 'final' : n.history || n.observations || n.provisionalDiagnosis || n.advice || n.differentials.length ? 'draft' : 'empty';
/** Hours since the consult ended while the notes are still open; null when nothing is due. */
export const notesDueHours = (c: Consult, now: number): number | null =>
  c.status === 'COMPLETED' && c.endedAt && !c.notes.finalizedAt ? Math.floor((now - Date.parse(c.endedAt)) / 3_600_000) : null;
/** Enough to finalise: what was seen, the diagnosis and the advice. */
export const notesComplete = (n: Pick<Notes, 'observations' | 'provisionalDiagnosis' | 'advice'>) =>
  n.observations.trim().length > 0 && n.provisionalDiagnosis.trim().length > 0 && n.advice.trim().length > 0;

const rate = (days: Flock['trend']) => days.reduce((s, d) => s + (d.birds ? d.deaths / d.birds : 0), 0) / Math.max(days.length, 1);
/** Daily mortality % over the last 3 days, and whether it clearly rose against the week before. */
export const mortality = (f: Flock) => {
  const last = rate(f.trend.slice(-3)) * 100;
  const before = rate(f.trend.slice(-10, -3)) * 100;
  return {last, before, rising: last > 0.1 && last > before * 1.5};
};

const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
export const weekdayOf = (d: Date) => d.getDay() || 7;

export type HoursProblem = 'order' | 'overlap' | 'modes';
export const hoursProblem = (rules: HoursRule[]): HoursProblem | null => {
  for (const r of rules) {
    if (minutesOf(r.end) - minutesOf(r.start) < r.slotMinutes) {
      return 'order';
    }
    if (!r.modes.length) {
      return 'modes';
    }
    if (rules.some(o => o !== r && o.weekday === r.weekday && minutesOf(o.start) < minutesOf(r.end) && minutesOf(r.start) < minutesOf(o.end))) {
      return 'overlap';
    }
  }
  return null;
};

const upcoming = (all: Consult[], now: number) => all.filter(c => c.status === 'BOOKED' && c.slotStart && Date.parse(c.slotStart) > now);

/** Booked consults that new weekly hours would leave outside. */
export const bookingsOutside = (rules: HoursRule[], all: Consult[], now: number) =>
  upcoming(all, now).filter(c => {
    const s = new Date(c.slotStart ?? 0);
    const from = s.getHours() * 60 + s.getMinutes();
    const to = from + (Date.parse(c.slotEnd ?? '') - s.getTime()) / MIN;
    return !rules.some(r => r.weekday === weekdayOf(s) && minutesOf(r.start) <= from && minutesOf(r.end) >= to && r.modes.includes(c.mode));
  });

/** Booked consults inside a planned time off. */
export const bookingsDuring = (off: Pick<TimeOff, 'startsAt' | 'endsAt'>, all: Consult[], now: number) =>
  upcoming(all, now).filter(c => Date.parse(c.slotStart ?? '') < Date.parse(off.endsAt) && Date.parse(c.slotEnd ?? '') > Date.parse(off.startsAt));

export interface Slot {
  start: number;
  end: number;
}
/** Free slots of one day: inside working hours, without bookings and time off. */
export const freeSlots = (day: Date, rules: HoursRule[], offs: TimeOff[], all: Consult[], now: number): Slot[] => {
  const base = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const busy = [
    ...all
      .filter(c => c.slotStart && c.slotEnd && ['BOOKED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED'].includes(c.status))
      .map(c => [Date.parse(c.slotStart ?? ''), Date.parse(c.slotEnd ?? '')]),
    ...offs.map(o => [Date.parse(o.startsAt), Date.parse(o.endsAt)]),
  ];
  const out: Slot[] = [];
  for (const r of rules.filter(x => x.weekday === weekdayOf(day))) {
    for (let m = minutesOf(r.start); m + r.slotMinutes <= minutesOf(r.end); m += r.slotMinutes) {
      const start = base + m * MIN;
      const end = start + r.slotMinutes * MIN;
      if (start > now && !busy.some(([a, b]) => a < end && b > start)) {
        out.push({start, end});
      }
    }
  }
  return out.sort((a, b) => a.start - b.start);
};
