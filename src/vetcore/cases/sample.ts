import {fromToday, long, short, stamp, todayIso} from '../dates';

/** SAMPLE DATA from the client's designs. Nothing here comes from a real farm. */
export type FlockType = 'Layer' | 'Broiler' | 'Breeder';
export interface VisitRequest {
  id: string;
  farm: string;
  shed: string;
  type: FlockType;
  breed: string;
  age: number;
  unit: 'wk' | 'day';
  text: string;
  flag: string;
  urgent: boolean;
  owner: string;
  phone: string;
  place: string;
  km: number;
  housed: number;
  live: number;
  when: string;
  visit: string;
  fee: number;
  attached: string;
}
export const REQUESTS: VisitRequest[] = [
  {id: 'sri-3', farm: 'Sri Lakshmi Poultry Farm', shed: 'SHED-03', type: 'Broiler', breed: 'Cobb 430Y', age: 26, unit: 'day', text: 'Birds gasping, bloody droppings since yesterday. Mortality rising.', flag: '0.8% today', urgent: true, owner: 'K. Venkata Ramana', phone: '+91 98480 •••17', place: 'East Godavari', km: 18, housed: 11000, live: 10614, when: '06:52', visit: 'Today 11:30', fee: 1200, attached: '4 photos · voice note · 1 doc'},
  {id: 'god-2', farm: 'Godavari Layers', shed: 'SHED-02', type: 'Layer', breed: 'BV-300', age: 34, unit: 'wk', text: 'Egg production down six percent over ten days, thin shells. Feed intake slightly down.', flag: '−6% HD', urgent: false, owner: 'Ch. Srinivas', phone: '+91 98xxx xx214', place: 'West Godavari', km: 42, housed: 22000, live: 21538, when: '07:20', visit: 'Today 15:00', fee: 1200, attached: '2 photos · 3 docs · voice note'},
  {id: 'kri-1', farm: 'Krishna Breeder Farm', shed: 'SHED-01', type: 'Breeder', breed: 'Cobb 500 PS', age: 38, unit: 'wk', text: 'Hatchability falling for three settings, more floor eggs.', flag: '−3.5% hatch', urgent: false, owner: 'M. Prasad', phone: '+91 97xxx xx560', place: 'Krishna', km: 58, housed: 8800, live: 8400, when: 'Yesterday', visit: 'Tomorrow 10:30', fee: 1500, attached: '1 doc · hatchery report'},
];
export const VET = {name: 'Dr P Rama Narayana', degree: 'BVSc & AH, MVSc', reg: 'AP SVC [REG. NO.]', gps: '16.59 N, 81.46 E', phone: '+91 •••••• 3210'};

export type DocKind = 'weekly' | 'monthly' | 'cumulative';
export interface FarmDoc {
  n: string;
  sub: string;
  kind: DocKind;
}
const slug = (r: VisitRequest) => `${r.farm.split(' ').map(w => w[0]).join('')}_${r.shed.replace('-', '')}`;
export const docsFor = (r: VisitRequest): FarmDoc[] => [
  {n: `${slug(r)}_FlockCard_to_date.xlsx`, sub: 'Placement to date · today 07:17', kind: 'cumulative'},
  {n: `${slug(r)}_Weekly_this_week.pdf`, sub: 'Weekly · today 07:16', kind: 'weekly'},
  {n: `${slug(r)}_Monthly_last_month.pdf`, sub: `Monthly · ${short(fromToday(-19))}`, kind: 'monthly'},
  {n: `${slug(r)}_Weekly_last_week.pdf`, sub: `Weekly · ${short(fromToday(-7))}`, kind: 'weekly'},
];
export const OTHER_DOCS = [
  {n: 'Vaccination card · photo', gives: 'Vaccine history, breed, hatch date'},
  {n: 'Chick delivery invoice', gives: 'Breed, placement date, birds placed'},
  {n: 'Interferon Labs · ND HI report', gives: 'Previous titres, shed no.'},
  {n: 'Feed delivery note', gives: 'Feed supplier, batch'},
  {n: 'Previous case report', gives: 'KYC, treatments, past diagnosis'},
];
export const CHAT = (r: VisitRequest): {who: 'farmer' | 'vet'; t: string; at: string}[] => [
  {who: 'farmer', t: `Namaste doctor. ${r.text}`, at: '07:14'},
  {who: 'farmer', t: 'Flock card and weekly report sent.', at: '07:17'},
  {who: 'vet', t: 'Received. I will visit. Please keep five affected birds aside for post-mortem.', at: '07:25'},
];

export interface Kyc {
  [k: string]: string;
}
export const KYC_FIELDS: [string, string][] = [
  ['farm', 'Farm'],
  ['owner', 'Owner'],
  ['phone', 'Phone'],
  ['place', 'Location'],
  ['reg', 'Registration'],
  ['shed', 'Shed no.'],
  ['type', 'Flock type'],
  ['breed', 'Breed / strain'],
  ['age', 'Age'],
  ['housed', 'Birds housed'],
  ['live', 'Live today'],
  ['housing', 'Housing'],
  ['sheds', 'Sheds · capacity'],
  ['feed', 'Feed'],
  ['water', 'Water'],
  ['bio', 'Biosecurity'],
];
const REST: Record<string, Kyc> = {
  'god-2': {place: 'Undi, West Godavari', reg: 'AP/WG/LYR/0412', housing: 'Cages · 3-tier A-frame', sheds: '4 sheds · 88,000 birds', feed: 'Own mill · layer mash', water: 'Borewell · no treatment', bio: 'Level 2 · footbath, fenced'},
  'sri-3': {place: 'Velpur, Tanuku', reg: 'APAH/WG/LF/2024/1187', housing: 'Deep litter · open sided', sheds: '4 sheds · 44,000 birds', feed: 'Purchased · broiler finisher', water: 'Borewell · chlorinated', bio: 'Level 2 · footbath'},
  'kri-1': {place: 'Gudivada, Krishna', reg: 'AP/KR/BRD/0118', housing: 'Slats and litter', sheds: '3 sheds · 26,000 birds', feed: 'Own mill · breeder mash', water: 'Municipal', bio: 'Level 3 · shower in'},
};
/** What the visit request alone tells; the rest comes from a document or the vet. */
export const kycFromRequest = (r: VisitRequest): Kyc => ({farm: r.farm, owner: r.owner, phone: r.phone, place: r.place, type: r.type});
export const kycFromDoc = (r: VisitRequest): Kyc => ({...kycFromRequest(r), shed: r.shed, breed: r.breed, age: `${r.age} ${r.unit === 'wk' ? 'weeks' : 'days'}`, housed: r.housed.toLocaleString('en-IN'), live: r.live.toLocaleString('en-IN'), ...REST[r.id]});

export interface Indicator {
  k: string;
  n: string;
  u: string;
  d: number;
  v: number[];
  std: number[] | null;
  ref: string;
  tone: 'red' | 'amb' | 'ok';
}
const HEN = [21679, 21664, 21650, 21635, 21621, 21606, 21592, 21577, 21563, 21548];
/** Weeks 25 to 34 of the layer flock, straight from the design's history table. */
export const LAYER = {
  weeks: [25, 26, 27, 28, 29, 30, 31, 32, 33, 34],
  hens: HEN,
  hd: [94.6, 94.9, 94.8, 94.6, 94.4, 94.2, 93.8, 91.0, 88.6, 87.9],
  std: [95, 95.2, 95.2, 95.0, 94.9, 94.8, 94.6, 94.5, 94.3, 94.1],
  mort: [0.05, 0.06, 0.05, 0.06, 0.07, 0.06, 0.08, 0.11, 0.14, 0.18],
  feed: [109, 110, 111, 111, 112, 111, 111, 108, 105, 104],
  ew: [55.4, 56.0, 56.6, 57.0, 57.5, 57.9, 58.1, 57.6, 57.1, 56.9],
  bw: [1.532, 1.541, 1.543, 1.549, 1.552, 1.551, 1.553, 1.546, 1.538, 1.53],
  soiled: [1.1, 1.2, 1.3, 1.2, 1.1, 1.3, 1.4, 1.9, 2.4, 2.8],
  cracked: [1.4, 1.5, 1.6, 1.5, 1.6, 1.7, 1.9, 2.6, 3.3, 3.9],
  soft: [0.3, 0.2, 0.3, 0.3, 0.3, 0.4, 0.5, 1.2, 2.0, 2.6],
};
const flat = (n: number) => LAYER.weeks.map(() => n);
const rise = (a: number, b: number) => LAYER.weeks.map((_, i) => +(a + ((b - a) * i) / 9).toFixed(3));
/** A gentle drift from the standard to today's value, for the example flocks that only have an end value. */
const drift = (now: number, std: number, n = 7) => Array.from({length: n}, (_, i) => +(std + (now - std) * Math.pow(i / (n - 1), 1.6)).toFixed(3));
const one = (k: string, n: string, u: string, d: number, now: number, std: number, ref: string, tone: Indicator['tone']): Indicator => ({k, n, u, d, v: drift(now, std), std: Array(7).fill(std), ref, tone});
export const INDICATORS: Record<FlockType, Indicator[]> = {
  Layer: [
    {k: 'mort', n: 'Mortality · weekly', u: '%', d: 2, v: LAYER.mort, std: flat(0.08), ref: 'norm < 0.08% / wk', tone: 'red'},
    {k: 'hd', n: 'Egg production · hen-day', u: '%', d: 1, v: LAYER.hd, std: LAYER.std, ref: 'BV-300 std 94.1%', tone: 'red'},
    {k: 'soiled', n: 'Soiled eggs', u: '%', d: 1, v: LAYER.soiled, std: flat(1.5), ref: 'target < 1.5%', tone: 'amb'},
    {k: 'cracked', n: 'Damaged / cracked eggs', u: '%', d: 1, v: LAYER.cracked, std: flat(2), ref: 'target < 2.0%', tone: 'red'},
    {k: 'soft', n: 'Leathery / soft-shell eggs', u: '%', d: 1, v: LAYER.soft, std: flat(0.5), ref: 'target < 0.5%', tone: 'red'},
    {k: 'feed', n: 'Feed intake', u: 'g/bird/day', d: 0, v: LAYER.feed, std: flat(110), ref: 'BV-300 std 110 g', tone: 'amb'},
    {k: 'ew', n: 'Egg weight', u: 'g', d: 1, v: LAYER.ew, std: rise(55.6, 58.6), ref: 'BV-300 std 58.6 g', tone: 'amb'},
    {k: 'bw', n: 'Body weight', u: 'kg', d: 2, v: LAYER.bw, std: rise(1.53, 1.56), ref: 'BV-300 std 1.56 kg', tone: 'ok'},
  ],
  Broiler: [
    one('mort', 'Mortality · daily', '% today', 1, 0.8, 0.1, 'norm < 0.1% / day', 'red'),
    one('bw', 'Body weight', 'kg', 2, 1.02, 1.11, 'Cobb 430Y std 1.11 kg', 'red'),
    one('gain', 'Daily weight gain', 'g/day', 0, 61, 74, 'std 74 g', 'red'),
    one('fcr', 'FCR · cumulative', '', 2, 1.52, 1.38, 'std 1.38', 'red'),
    one('feed', 'Feed intake', 'g/bird/day', 0, 104, 118, 'std 118 g', 'amb'),
    one('wf', 'Water : feed', '', 1, 2.4, 1.85, 'range 1.7 – 2.0', 'amb'),
    one('unif', 'Uniformity', '%', 0, 71, 80, 'target 80%+', 'amb'),
    one('liv', 'Livability', '%', 1, 96.5, 97.5, 'EPEF projected 312', 'ok'),
  ],
  Breeder: [
    one('hd', 'Hen-day production', '%', 1, 78.4, 82.5, 'Cobb 500 PS std 82.5%', 'red'),
    one('he', 'Hatching eggs', '%', 1, 94.1, 96, 'std 96%', 'amb'),
    one('fert', 'Fertility', '%', 1, 91.2, 95, 'std 95%', 'red'),
    one('hos', 'Hatchability · HOS', '%', 1, 84, 87.5, 'std 87.5%', 'red'),
    one('fbw', 'Female body weight', 'kg', 2, 3.62, 3.7, 'std 3.70 kg', 'ok'),
    one('mbw', 'Male body weight', 'kg', 2, 4.55, 4.6, 'std 4.60 kg', 'ok'),
    one('feed', 'Feed · per female', 'g/day', 0, 162, 160, 'std 160 g', 'ok'),
    one('mortf', 'Mortality · female', '% wk', 2, 0.09, 0.1, 'norm 0.1 (male 0.25, norm 0.2)', 'ok'),
    one('ew', 'Egg weight', 'g', 1, 62.1, 62.8, 'std 62.8 g', 'ok'),
    one('chicks', 'Chicks / hen housed', 'cum.', 1, 46.2, 49, 'std 49.0', 'amb'),
  ],
};
export const EVENTS: [string, string][] = [
  ['Wk 30', 'IB live booster not recorded in vaccine history'],
  ['Wk 32', 'Soft-shell eggs 0.5 → 1.2%, cracked 1.9 → 2.6%'],
  ['Wk 33', 'Calcium + vitamin D3 given 5 days, no change'],
  ['Wk 34', 'Feed intake 104 g, 6 g under standard'],
];
export interface Shot {
  at: string;
  n: string;
  route: string;
  ok: boolean;
}
export const VACCINES: Record<FlockType, Shot[]> = {
  Layer: [
    ['Day 1', 'Marek’s · HVT + CVI988', 'SC · hatchery'],
    ['Day 7', 'ND + IB live (B1 + H120)', 'Eye drop'],
    ['Day 12', 'IBD intermediate', 'Drinking water'],
    ['Day 21', 'ND LaSota', 'Drinking water'],
    ['Day 24', 'IBD intermediate plus', 'Drinking water'],
    ['Wk 6', 'Fowl pox', 'Wing web'],
    ['Wk 8', 'ND + IB live', 'Drinking water'],
    ['Wk 10', 'AE + pox', 'Wing web'],
    ['Wk 16', 'ND + IB + EDS inactivated', 'IM · breast'],
    ['Wk 17', 'AI H9N2 inactivated', 'SC · neck'],
    ['Wk 24', 'ND LaSota booster', 'Drinking water'],
    ['Wk 30', 'IB live booster (Mass)', 'Drinking water', 'no'],
  ].map(([at, n, route, no]) => ({at, n, route, ok: !no})),
  Broiler: [
    {at: 'Day 1', n: 'HVT-IBD vector', route: 'SC · hatchery', ok: true},
    {at: 'Day 5', n: 'ND + IB live', route: 'Eye drop', ok: true},
    {at: 'Day 12', n: 'IBD intermediate', route: 'Drinking water', ok: true},
    {at: 'Day 18', n: 'ND LaSota', route: 'Drinking water', ok: true},
    {at: 'Day 22', n: 'IBD intermediate plus', route: 'Drinking water', ok: false},
  ],
  Breeder: [
    {at: 'Day 1', n: 'Marek’s · HVT + CVI988', route: 'SC · hatchery', ok: true},
    {at: 'Wk 1', n: 'Reovirus live', route: 'SC · neck', ok: true},
    {at: 'Wk 5', n: 'Fowl pox', route: 'Wing web', ok: true},
    {at: 'Wk 18', n: 'ND + IB + IBD + Reo inactivated', route: 'IM · breast', ok: true},
  ],
};
export interface Course {
  at: string;
  n: string;
  days: number;
  why: string;
  out: string;
}
export const COURSES: Record<FlockType, Course[]> = {
  Layer: [
    {at: 'Wk 3', n: 'Amoxicillin · 20 mg/kg', days: 5, why: 'E. coli · yolk sac', out: 'Resolved'},
    {at: 'Wk 14', n: 'Toltrazuril · 7 mg/kg', days: 2, why: 'Coccidiosis', out: 'Resolved'},
    {at: 'Wk 22', n: 'Fenbendazole · 10 mg/kg', days: 3, why: 'Routine deworming', out: 'Done'},
    {at: 'Wk 33', n: 'Calcium + vitamin D3 liquid', days: 5, why: 'Thin shells (farmer)', out: 'No change'},
  ],
  Broiler: [{at: 'Day 3', n: 'Vitamin + electrolytes', days: 3, why: 'Placement stress', out: 'Done'}],
  Breeder: [{at: 'Wk 28', n: 'Fenbendazole · 10 mg/kg', days: 3, why: 'Routine deworming', out: 'Done'}],
};
export const OPINION =
  'Production drop with soft and misshapen shells, watery albumen and mild respiratory signs fits an infectious bronchitis challenge after the wk 30 booster was missed. Hold antibiotics until serology and PCR are back. If feed calcium is below the BV-300 specification, correct the ration first. Review the IB booster plan for the next flock. I will call in two days with results.';
export const INSERTS: [string, string][] = [
  ['Biosecurity', 'Keep the shed closed to visitors and vehicles, and use a footbath with fresh disinfectant at the door.'],
  ['Feed correction', 'Check calcium and phosphorus of the feed against the breed specification and correct the ration first.'],
  ['Vaccination change', 'Review the vaccination plan with me before the next flock.'],
  ['Revisit date', `I will visit again on ${long(fromToday(3))}.`],
  ['When to call me', 'Call me at once if daily mortality doubles or birds stop eating.'],
];
export const reportId = (n: number) => `CR-${stamp(todayIso())}-${String(n).padStart(4, '0')}`;
/** Finished reports that only fill the Signed and Sent lists. */
export const PAST = [
  {id: 'CR-2026-1212-0402', farm: 'Annapurna Layer Farm', shed: 'Shed 5', dx: 'Fowl pox', date: '12 Dec 2026', read: true},
  {id: 'CR-2026-1209-0397', farm: 'Manikanta Rearing Farm', shed: 'Shed 1', dx: 'Coccidiosis · E. necatrix', date: '9 Dec 2026', read: true},
  {id: 'CR-2026-1204-0388', farm: 'Sri Lakshmi Poultry Farm', shed: 'SHED-01', dx: 'Colibacillosis (E. coli)', date: '4 Dec 2026', read: false},
];
