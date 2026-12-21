import {whenOf} from './consult';
import type {Consult, ConsultMode, Prescription} from './types';

const DAY = 86_400_000;
export type Period = 7 | 30 | 90;

export const startOfDay = (t: number | string | Date) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

const share = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

const slice = (consults: Consult[], rx: Prescription[], from: number, to: number) => {
  const within = (iso: string | undefined) => !!iso && Date.parse(iso) >= from && Date.parse(iso) < to;
  const cs = consults.filter(c => within(whenOf(c)));
  const done = cs.filter(c => c.status === 'COMPLETED');
  const issued = rx.filter(p => within(p.issuedAt));
  return {
    done,
    cancelled: cs.filter(c => c.status === 'CANCELLED_BY_FARMER' || c.status === 'CANCELLED_BY_VET').length,
    missed: cs.filter(c => c.status === 'NO_SHOW_FARMER' || c.status === 'NO_SHOW_VET').length,
    fees: done.reduce((s, c) => s + c.fee, 0),
    rating: avg(done.flatMap(c => (c.review ? [c.review.stars] : []))),
    issued: issued.length,
    antimicrobialPct: share(issued.filter(p => p.antimicrobial).length, issued.length),
  };
};

export interface Bucket {
  from: number;
  CHAT: number;
  VOICE: number;
  VIDEO: number;
  rating: number | null;
}

/** Everything the dashboard, earnings and analytics show, from the same records. */
export const analyse = (consults: Consult[], rx: Prescription[], days: Period, now: number) => {
  const end = startOfDay(now) + DAY;
  const start = end - days * DAY;
  const cur = slice(consults, rx, start, end);
  const prev = slice(consults, rx, start - days * DAY, start);

  const step = days === 7 ? 1 : days === 30 ? 3 : 9;
  const buckets: Bucket[] = [];
  const byMode: Record<ConsultMode, number> = {CHAT: 0, VOICE: 0, VIDEO: 0};
  const diagnoses = new Map<string, number>();
  const hours = Array.from({length: 24}, () => 0);
  for (let from = start; from < end; from += step * DAY) {
    const inside = cur.done.filter(c => Date.parse(whenOf(c)) >= from && Date.parse(whenOf(c)) < from + step * DAY);
    const count = (m: ConsultMode) => inside.filter(c => c.mode === m).length;
    buckets.push({
      from,
      CHAT: count('CHAT'),
      VOICE: count('VOICE'),
      VIDEO: count('VIDEO'),
      rating: avg(inside.flatMap(c => (c.review ? [c.review.stars] : []))),
    });
  }
  for (const c of cur.done) {
    byMode[c.mode]++;
    hours[new Date(whenOf(c)).getHours()]++;
    const d = c.notes.provisionalDiagnosis.trim();
    if (d) {
      diagnoses.set(d, (diagnoses.get(d) ?? 0) + 1);
    }
  }
  return {
    cur: {...cur, completed: cur.done.length},
    prev: {...prev, completed: prev.done.length},
    buckets,
    step,
    byMode,
    hours,
    diagnoses: [...diagnoses]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({name, count})),
  };
};
export type Analysis = ReturnType<typeof analyse>;

/** Change against the period before, in %; null when there is nothing to compare with. */
export const change = (cur: number, prev: number): number | null => (prev ? Math.round(((cur - prev) / prev) * 100) : null);
