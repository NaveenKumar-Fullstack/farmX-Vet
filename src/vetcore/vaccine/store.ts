/* eslint-disable no-bitwise -- the schedule ID is a small hash */
import {VET} from '../cases/sample';
import {addDays, clock, dayDate, daysBetween, fromToday, long, short, stamp, todayIso} from '../dates';
import {live} from '../live';
import {say} from '../../vetkit/platform';
import {BREEDS, careFor, doseFor, type FlockKind, type Read, readSchedule, templates, vax} from './catalog';

export interface FarmKyc {
  farm: string;
  owner: string;
  mobile: string;
  reg: string;
  place: string;
  gps: string;
  capacity: string;
  verified: string | null;
}
export interface Row {
  id: string;
  vax: string;
  age: number;
  route: string;
  dose: string;
  brand: string;
  farmer?: string;
  given?: string;
  ai?: string;
  care: [string, string][];
}
export interface Approval {
  method: 'Face' | 'Fingerprint' | 'OTP';
  at: string;
  sid: string;
}
export interface Schedule {
  id: string;
  link: {id: string; kind: 'Visit request' | 'Case report'} | null;
  kyc: FarmKyc;
  attached: string;
  flock: {kind: FlockKind; breed: string; shed: string; batch: string; birds: number; hatchery: string; placed: string; chickAge: number};
  rows: Row[];
  from: string;
  approval: Approval | null;
  issued: string | null;
  saved: string;
  clashOk: string;
}
export interface Request {
  id: string;
  kind: 'Visit request' | 'Case report';
  why: string;
  when: string;
  note: string;
  kyc: FarmKyc;
  flock: Schedule['flock'];
  chat: string;
}
const V = `VR-${stamp(todayIso())}-0087`;
const V2 = `VR-${stamp(fromToday(-1))}-0074`;
const C3 = `CR-${stamp(fromToday(-2))}-0431`;
const REG = 'Velpur, Tanuku mandal, West Godavari, Andhra Pradesh 534222';
const SRI: FarmKyc = {farm: 'Sri Lakshmi Poultry Farm', owner: 'K. Venkata Ramana', mobile: '+91 98480 •••17', reg: 'APAH/WG/LF/2024/1187', place: REG, gps: '16.7550° N, 81.6820° E', capacity: '4 sheds · 44,000 birds', verified: '12 Sep 2026'};
const ANN: FarmKyc = {farm: 'Annapurna Layer Farm', owner: 'P. Annapurna', mobile: '+91 99xxx xx402', reg: 'APAH/WG/LF/2023/0871', place: 'Attili, West Godavari', gps: '16.6880° N, 81.6030° E', capacity: '5 sheds · 1,20,000 birds', verified: '3 Aug 2026'};
const GAN: FarmKyc = {farm: 'Ganga Breeder Farm', owner: 'S. Ganga Rao', mobile: '+91 94xxx xx118', reg: 'APAH/EG/BF/2022/0233', place: 'Ravulapalem, East Godavari', gps: '16.7610° N, 81.8440° E', capacity: '3 sheds · 26,000 birds', verified: '21 Mar 2026'};
const KRI: FarmKyc = {farm: 'Krishna Breeder Farm', owner: 'M. Prasad', mobile: '+91 97xxx xx560', reg: 'AP/KR/BRD/0118', place: 'Gudivada, Krishna', gps: '16.4350° N, 80.9930° E', capacity: '3 sheds · 26,000 birds', verified: '9 Oct 2026'};
export const FARMER_TEXT = '1 day - hatchery vaccine\n5th day - RD + IB (Lasota) eye drop\n12th day - Gumboro intermediate in water\n18 day Lasota booster water\n22 day Gumboro booster\n28 day RD Clone 30 water';
/** SAMPLE requests from the client's designs, with dates counted from today. */
export const REQUESTS: Request[] = [
  {id: V, kind: 'Visit request', why: 'Vaccination schedule review', when: 'Today, 16:40', note: 'Farmer sent a schedule in chat', kyc: SRI, chat: FARMER_TEXT, flock: {kind: 'Broiler', breed: 'Cobb 430Y', shed: 'Shed 3', batch: 'B-2026-21', birds: 11000, hatchery: 'Contract hatchery, Tanuku', placed: fromToday(-11), chickAge: 1}},
  {id: V2, kind: 'Visit request', why: 'Pre-lay vaccination', when: 'Tomorrow, 10:00', note: 'Farmer sent a schedule in chat', kyc: ANN, chat: 'Day 1 Marek\nDay 7 RD + IB eye drop\nDay 14 Gumboro water\nWeek 5 fowl pox wing web\nWeek 8 Lasota water', flock: {kind: 'Layer', breed: 'BV-300', shed: 'Shed 5', batch: 'L-2026-11', birds: 25000, hatchery: 'BV hatchery, Hyderabad', placed: fromToday(-104), chickAge: 1}},
  {id: C3, kind: 'Case report', why: 'Respiratory signs', when: `${short(fromToday(-2))}, 11:20`, note: 'Vaccination history in chat', kyc: GAN, chat: "Day 1 Marek's at hatchery\nDay 7 Reo SC\nDay 10 Gumboro eye drop\nDay 24 Lasota water\nWeek 5 fowl pox wing web", flock: {kind: 'Broiler breeder', breed: 'Vencobb 400 PS', shed: 'Shed 2', batch: 'PS-2026-03', birds: 8500, hatchery: 'Venkateshwara hatchery', placed: fromToday(-40), chickAge: 1}},
];
export const NO_KYC: FarmKyc = {farm: '', owner: '', mobile: '', reg: '', place: '', gps: '', capacity: '', verified: null};

let seq = 0;
const uid = () => `v${Date.now().toString(36)}${(seq += 1)}`;
export const makeRow = (id: string, age: number, p: Partial<Row> = {}): Row => {
  const x = vax(id);
  const route = p.route ?? x.route;
  return {id: uid(), vax: id, age, route, dose: doseFor(route, x.live), brand: 'Any', care: careFor(route), ...p};
};
const make = (r: Request): Schedule => ({id: uid(), link: {id: r.id, kind: r.kind}, kyc: {...r.kyc}, attached: `${long(todayIso())}, ${clock()}`, flock: {...r.flock}, rows: [], from: '', approval: null, issued: null, saved: `${long(todayIso())}, ${clock()}`, clashOk: ''});
const saved = (kyc: FarmKyc, link: string | null, flock: Partial<Schedule['flock']> & {kind: FlockKind}, method: Approval['method'] | null, missed = ''): Schedule => {
  const f = {breed: BREEDS[flock.kind][0], shed: 'Shed 1', batch: 'B-2026-19', birds: 9000, hatchery: '', placed: fromToday(-60), chickAge: 1, ...flock};
  const age = daysBetween(f.placed, todayIso()) + f.chickAge;
  const rows = templates(f.kind)[0].rows.map(([d, id]) => makeRow(id, d, d < age && !(id === missed && d > age - 10) ? {given: addDays(f.placed, d - f.chickAge)} : {}));
  const s: Schedule = {id: uid(), link: link ? {id: link, kind: 'Visit request'} : null, kyc, attached: long(fromToday(-30)), flock: f, rows, from: 'FarmX standard', approval: null, issued: method ? long(fromToday(-30)) : null, saved: long(fromToday(-30)), clashOk: ''};
  s.approval = method ? {method, at: `${long(fromToday(-30))}, 11:20`, sid: scheduleId(s)} : null;
  return s;
};

export interface VaxState {
  list: Schedule[];
}
export const vaxStore = live<VaxState, VaxState>(
  'farmx-vet-vaccine-1',
  () => ({
    list: [
      saved(KRI, `VR-${stamp(fromToday(-70))}-0031`, {kind: 'Broiler breeder', breed: 'Ross 308 PS', shed: 'SHED-01', birds: 8400, placed: fromToday(-62)}, 'OTP'),
      saved({...ANN, farm: 'Manikanta Rearing Farm', owner: 'B. Manikanta'}, `VR-${stamp(fromToday(-3))}-0061`, {kind: 'Layer', breed: 'Hy-Line W-80', birds: 30000, placed: fromToday(-49)}, 'Face', 'coryza'),
      saved(SRI, null, {kind: 'Broiler', breed: 'Cobb 500', placed: fromToday(-62), birds: 11000}, 'OTP'),
    ],
  }),
  s => s,
  (s, k) => Object.assign(s, k),
);
const S = vaxStore.s;
export const find = (id: string) => S.list.find(x => x.id === id);

/* ── Dates and state of a row ── */
export const dateOf = (s: Schedule, age: number) => addDays(s.flock.placed, age - s.flock.chickAge);
export const ageToday = (s: Schedule) => Math.max(0, daysBetween(s.flock.placed, todayIso()) + s.flock.chickAge);
export type State = 'Given' | 'Overdue' | 'Today' | 'Upcoming';
export const stateOf = (s: Schedule, r: Row): {k: State; t: string; tone: 'ok' | 'red' | 'amb' | 'gry'} => {
  if (r.given) {
    return {k: 'Given', t: 'Given', tone: 'ok'};
  }
  const n = daysBetween(todayIso(), dateOf(s, r.age));
  return n < 0 ? {k: 'Overdue', t: `Overdue ${-n} ${n === -1 ? 'day' : 'days'}`, tone: 'red'} : n === 0 ? {k: 'Today', t: 'Today', tone: 'amb'} : {k: 'Upcoming', t: n <= 7 ? `In ${n} ${n === 1 ? 'day' : 'days'}` : 'Upcoming', tone: 'gry'};
};
export const counts = (s: Schedule) => {
  const c = {Given: 0, Overdue: 0, Today: 0, Upcoming: 0};
  s.rows.forEach(r => (c[stateOf(s, r).k] += 1));
  return c;
};
export const vaxName = (r: Row) => vax(r.vax).n;
export const nextRow = (s: Schedule) => s.rows.find(r => !r.given);
/** Birds plus 5% wastage, in packs of 1,000 doses. */
export const vials = (birds: number) => Math.ceil((birds * 1.05) / 1000);
export const stage = (age: number, k: FlockKind) => (age <= 7 ? 'First week' : k === 'Broiler' ? 'Grow-out' : age <= 56 ? 'Brooding' : age <= 112 ? 'Growing' : 'Pre-lay');
export const ageText = (age: number) => (age % 7 === 0 && age >= 35 ? `Week ${age / 7}` : `Day ${age}`);
/** Live vaccines given less than a week apart, among those still to come. */
export const clashes = (s: Schedule): [Row, Row][] => {
  const l = s.rows.filter(r => !r.given && vax(r.vax).live);
  return l.slice(1).flatMap((r, i) => (r.age - l[i].age < 7 ? [[l[i], r] as [Row, Row]] : []));
};
/** Changes with the flock, the KYC and every vaccine row, but not with "given" marks. */
export function scheduleId(s: Schedule): string {
  const text = JSON.stringify([s.kyc, s.flock, s.rows.map(r => [r.vax, r.age, r.route, r.dose, r.brand, r.care])]);
  let a = 0x811c9dc5;
  let b = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193);
    b = Math.imul(b + text.charCodeAt(i), 0x5bd1e995) ^ (b >>> 13);
  }
  const hex = ((a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0')).toUpperCase();
  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

/* ── Editing ── */
export const edit = (id: string, fn: (s: Schedule) => void) => {
  const s = find(id);
  if (!s) {
    return;
  }
  let lost = false;
  vaxStore.set(() => {
    fn(s);
    s.rows.sort((a, b) => a.age - b.age);
    s.saved = `${long(todayIso())}, ${clock()}`;
    if (s.approval && s.approval.sid !== scheduleId(s)) {
      s.approval = null;
      s.issued = null;
      lost = true;
    }
  });
  if (lost) {
    say('Approval removed because the schedule changed. Approve again before sharing.', 'error');
  }
};
export const start = (reqId: string): string => {
  const at = S.list.find(s => s.link?.id === reqId);
  if (at) {
    return at.id;
  }
  const s = make(REQUESTS.find(r => r.id === reqId) as Request);
  vaxStore.set(x => x.list.unshift(s));
  return s.id;
};
export const startNew = (farm: string, place: string): string => {
  const s: Schedule = {...make(REQUESTS[0]), link: null, kyc: {...NO_KYC, farm, place}};
  s.flock = {...s.flock, batch: '', hatchery: '', placed: todayIso(), birds: 10000};
  vaxStore.set(x => x.list.unshift(s));
  return s.id;
};
export const copyFor = (id: string): string => {
  const o = find(id) as Schedule;
  const s: Schedule = {...o, id: uid(), link: null, approval: null, issued: null, clashOk: '', saved: `${long(todayIso())}, ${clock()}`, kyc: {...o.kyc}, flock: {...o.flock, placed: todayIso(), batch: ''}, rows: o.rows.map(r => ({...r, id: uid(), given: undefined, farmer: undefined}))};
  vaxStore.set(x => x.list.unshift(s));
  return s.id;
};
export const remove = (id: string) => vaxStore.set(x => (x.list = x.list.filter(s => s.id !== id)));
/** Vaccines whose day has passed come in as given; the vet can take the mark off. */
const past = (s: Schedule, age: number) => (age < ageToday(s) ? {given: dateOf(s, age)} : {});
export const applyTemplate = (id: string, tid: string) =>
  edit(id, s => {
    const t = templates(s.flock.kind).find(x => x.id === tid);
    if (t) {
      s.rows = t.rows.map(([d, v]) => makeRow(v, d, past(s, d)));
      s.from = t.n;
    }
  });
export const importRows = (id: string, reads: Read[], mode: 'replace' | 'add') => {
  const ok = reads.filter((r): r is Read & {age: number} => !!r.id && r.age !== null);
  edit(id, s => {
    const rows = ok.map(r => makeRow(r.id, r.age, {route: r.route, farmer: r.text, ...past(s, r.age)}));
    s.rows = mode === 'replace' ? rows : [...s.rows, ...rows.filter(r => !s.rows.some(x => x.vax === r.vax && x.age === r.age))];
    s.from = 'the farmer’s schedule';
  });
  say(`${ok.length} vaccines imported`);
};
export const addVax = (id: string, v: string, brand: string) =>
  edit(id, s => {
    const last = s.rows[s.rows.length - 1]?.age ?? 0;
    s.rows.push(makeRow(v, Math.max(ageToday(s) + 1, last + 7), {brand}));
  });
export const setRow = (id: string, row: string, p: Partial<Row>) => edit(id, s => Object.assign(s.rows.find(r => r.id === row) ?? {}, p));
export const dropRow = (id: string, row: string) => edit(id, s => (s.rows = s.rows.filter(r => r.id !== row)));
export const swap = (id: string, a: string, b: string) => {
  edit(id, s => {
    const x = s.rows.find(r => r.id === a);
    const y = s.rows.find(r => r.id === b);
    if (x && y) {
      [x.age, y.age] = [y.age, x.age];
    }
  });
  say('Dates swapped');
};

/* ── Approval and sharing ── */
export const approve = (id: string, method: Approval['method']) => {
  vaxStore.set(() => {
    const s = find(id);
    if (s) {
      s.approval = {method, at: `${long(todayIso())}, ${clock()}`, sid: scheduleId(s)};
    }
  });
  say(`Schedule approved via ${method} (demo)`);
};
export const issue = (id: string) =>
  vaxStore.set(() => {
    const s = find(id);
    if (s?.approval) {
      s.issued = `${long(todayIso())}, ${clock()}`;
    }
  });
export const shareBody = (s: Schedule): string =>
  [
    'FarmX vaccination schedule (SAMPLE DATA)', `${s.kyc.farm}, ${s.flock.shed} · ${s.flock.breed} · placed ${long(s.flock.placed)}`, ...(s.link ? [`Ref: ${s.link.id}`] : []), '',
    ...s.rows.filter(r => !r.given).map(r => `${short(dateOf(s, r.age))} (${ageText(r.age)}): ${vax(r.vax).short}, ${r.route.toLowerCase()}`), '',
    s.approval ? `Approved by ${VET.name} (${s.approval.method}, demo), ID ${s.approval.sid}` : 'Draft, not approved',
  ].join('\n');
export const csv = (s: Schedule): string =>
  [['#', 'Age', 'Date', 'Vaccine', 'Disease', 'Route', 'Dose', 'Brand', 'Vials', 'Status', 'Farmer wrote'], ...s.rows.map((r, i) => [i + 1, ageText(r.age), dayDate(dateOf(s, r.age)), vax(r.vax).n, vax(r.vax).dis.join(' '), r.route, r.dose, r.brand, vials(s.flock.birds), stateOf(s, r).t, r.farmer ?? ''])]
    .map(l => l.map(x => `"${String(x).replace(/"/g, '""')}"`).join(','))
    .join('\n');

/* ── Lists on the first page ── */
export const dueSoon = () =>
  S.list
    .flatMap(s => s.rows.filter(r => !r.given).map(r => ({s, r, n: daysBetween(todayIso(), dateOf(s, r.age))})))
    .filter(x => x.n <= 7)
    .sort((a, b) => a.n - b.n);
export const waiting = () => REQUESTS.filter(q => !S.list.some(s => s.link?.id === q.id && s.approval));
export const drafts = () => S.list.filter(s => !s.approval);

/* ── Review of lab results (sample rules) ── */
export interface Titre {
  flock: 'Present' | 'Previous';
  test: string;
  age: number;
  mean: string;
  cv: number;
}
export const TITRES: Titre[] = [
  {flock: 'Present', test: 'IBD ELISA', age: 10, mean: '2,140', cv: 41},
  {flock: 'Present', test: 'ND HI', age: 10, mean: '5.2 log2', cv: 28},
  {flock: 'Previous', test: 'IBD ELISA', age: 35, mean: '9,860', cv: 22},
];
export const titreNote = (t: Titre): [string, 'red' | 'amb' | 'ok'] => (t.cv > 35 ? ['Low · uneven', 'red'] : t.flock === 'Previous' ? ['Field challenge', 'amb'] : ['In range', 'ok']);
export interface Tip {
  id: string;
  kind: 'Change' | 'Add' | 'Remove';
  t: string;
  why: string;
  level: 'high' | 'medium' | 'low';
  apply: () => void;
}
export const tips = (s: Schedule): Tip[] => {
  const out: Tip[] = [];
  const plus = s.rows.find(r => r.vax === 'ibdplus' && !r.given);
  const clone = s.rows.find(r => r.vax === 'clone' && !r.given);
  if (plus && plus.age > 18) {
    out.push({id: 'move', kind: 'Change', t: `IBD int. plus · Day ${plus.age} → Day 18`, level: 'high', why: 'Bring the booster forward to close the window before the day-26 risk seen in the previous flock.', apply: () => setRow(s.id, plus.id, {age: 18, ai: 'Moved forward after low, uneven IBD titres'})});
  }
  if (s.flock.kind === 'Broiler' && !s.rows.some(r => r.vax === 'ibdplus' && r.age === 26)) {
    out.push({id: 'add', kind: 'Add', t: 'IBD int. plus · Day 26 · drinking water', level: 'medium', why: 'A third IBD dose given the field challenge in the district.', apply: () => edit(s.id, x => x.rows.push(makeRow('ibdplus', 26, {ai: 'Third dose for district field pressure'})))});
  }
  if (clone) {
    out.push({id: 'drop', kind: 'Remove', t: `ND Clone 30 · Day ${clone.age}`, level: 'low', why: 'Lasota at day 18 is enough for a 35-day broiler; drop to reduce stress.', apply: () => dropRow(s.id, clone.id)});
  }
  return out;
};
export {readSchedule};
