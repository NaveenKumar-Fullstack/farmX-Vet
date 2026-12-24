/** Sample dates are counted from today, so the example flock is always on day 12 and the visit is always today. */
const two = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const addDays = (s: string, n: number) => {
  const d = new Date(`${s}T12:00:00`);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const todayIso = () => iso(new Date());
export const fromToday = (n: number) => addDays(todayIso(), n);
export const daysBetween = (a: string, b: string) => Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / 864e5);
const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "21 Dec" */
export const short = (s: string) => {
  const d = new Date(`${s}T12:00:00`);
  return `${d.getDate()} ${M[d.getMonth()]}`;
};
/** "Mon 21 Dec" */
export const dayDate = (s: string) => `${D[new Date(`${s}T12:00:00`).getDay()]} ${short(s)}`;
/** "21 Dec 2026" */
export const long = (s: string) => `${short(s)} ${s.slice(0, 4)}`;
export const clock = (d = new Date()) => `${two(d.getHours())}:${two(d.getMinutes())}`;
/** "2026-1221", the middle of a report or request number. */
export const stamp = (s: string) => s.slice(0, 4) + '-' + s.slice(5, 7) + s.slice(8, 10);
