import i18n from 'i18next';
import {startOfDay} from '@/domain/analytics';

const DAY = 86_400_000;
const locale = () => (i18n.language === 'hi' ? 'hi-IN' : 'en-IN');

export const num = (x: number, digits = 0) => x.toLocaleString('en-IN', {maximumFractionDigits: digits});
export const money = (x: number) => `₹${num(x)}`;

export const time = (at: string | number) => new Date(at).toLocaleTimeString('en-IN', {hour: 'numeric', minute: '2-digit', hour12: true}).toUpperCase();

/** "Today", "Yesterday", "Tomorrow" or "18 Dec" (with the year when it differs). */
export const day = (at: string | number) => {
  const d = new Date(at);
  const diff = Math.round((startOfDay(d) - startOfDay(Date.now())) / DAY);
  if (diff === 0) {
    return i18n.t('time.today');
  }
  if (diff === -1) {
    return i18n.t('time.yesterday');
  }
  if (diff === 1) {
    return i18n.t('time.tomorrow');
  }
  return date(at, d.getFullYear() !== new Date().getFullYear());
};
export const date = (at: string | number, year = true) =>
  new Date(at).toLocaleDateString(locale(), {day: 'numeric', month: 'short', ...(year ? {year: 'numeric'} : {})});
export const month = (at: string | number) => new Date(at).toLocaleDateString(locale(), {month: 'long', year: 'numeric'});
export const weekday = (at: string | number, width: 'short' | 'long' | 'narrow' = 'short') => new Date(at).toLocaleDateString(locale(), {weekday: width});
export const dayTime = (at: string | number) => `${day(at)}, ${time(at)}`;

/** "Just now", "5 min ago", "3 h ago", then the day. */
export const ago = (at: string | number, now = Date.now()) => {
  const m = Math.floor((now - new Date(at).getTime()) / 60_000);
  if (m < 1) {
    return i18n.t('time.now');
  }
  if (m < 60) {
    return i18n.t('time.minAgo', {count: m});
  }
  return m < 720 ? i18n.t('time.hAgo', {count: Math.floor(m / 60)}) : day(at);
};

/** 75 → "01:15", 3675 → "1:01:15". */
export const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  const two = (x: number) => String(x).padStart(2, '0');
  const h = Math.floor(s / 3600);
  return `${h ? `${h}:` : ''}${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
};

export const age = (days: number) => (days < 70 ? i18n.t('flock.ageDays', {count: days}) : i18n.t('flock.ageWeeks', {count: Math.floor(days / 7)}));

/** Text from a number field → number (0 when empty or not a number). */
export const toNumber = (s: string) => Number(s.replace(/,/g, '').trim()) || 0;
