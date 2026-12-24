import {clock, fromToday, long, todayIso} from '../dates';
import {live} from '../live';
import {say} from '../../vetkit/platform';
import {groupOf, SAMPLES, type Sev, suggest, TESTS} from './library';
import {docsFor, INDICATORS, type Kyc, kycFromDoc, kycFromRequest, OPINION, reportId, REQUESTS, VET, type VisitRequest} from './sample';

export interface Finding {
  n: string;
  sys: string;
  sev: Sev;
  /** Share of the flock for a sign; unused for a lesion. */
  pct: string;
  /** Numbers of the opened birds that show the lesion. */
  birds: number[];
  photos?: number;
}
export type Role = 'Primary' | 'Differential' | 'Rule out';
export interface CaseDoc {
  id: string;
  req: string;
  started: string;
  source: 'doc' | 'manual' | null;
  kind: 'weekly' | 'monthly' | 'cumulative' | null;
  file: string;
  others: string[];
  /** The last step the vet was on, to carry on from there. */
  step: string;
  kyc: Kyc;
  kycOk: boolean;
  signSys: string[];
  signs: Finding[];
  readings: {temp: number | null; rh: number | null; nh3: number | null; light: number | null};
  birds: number;
  perBird: boolean;
  lesSys: string[];
  lesions: Finding[];
  scores: Record<string, number>;
  dx: {d: string; role: Role}[];
  reason: string;
  samples: Record<string, number>;
  tests: string[];
  booked: boolean;
  opinion: string;
  agreed: boolean;
  /** The drawn signature, as an SVG path. */
  mark: string;
  signed: string | null;
  to: string[];
  channels: string[];
  lang: string;
  shows: string[];
  sent: string | null;
  added: string[];
}
export const CHANNELS = ['Chat room', 'WhatsApp', 'SMS link', 'PDF'];
export const SHOWS = ['Summary and advice', 'Final opinion', 'Performance infographics', 'Signs and post-mortem', 'Tentative diagnosis', 'Sample pickup', 'Farm KYC'];
export const PCTS = ['1%', '2%', '5%', '8%', '10%', '25%', '50%', 'Flock'];
export const SEVS: Sev[] = ['Mild', 'Moderate', 'Severe'];

const blank = (r: VisitRequest, n: number): CaseDoc => ({
  id: reportId(n), req: r.id, started: `${long(todayIso())} ${clock()}`, source: null, kind: null, file: '', others: [], step: '', kyc: kycFromRequest(r), kycOk: false, signSys: [], signs: [], readings: {temp: null, rh: null, nh3: null, light: null},
  birds: 5, perBird: true, lesSys: [], lesions: [], scores: {duo: 0, jej: 0, cae: 0}, dx: [], reason: '', samples: {}, tests: [], booked: false, opinion: '', agreed: false, mark: '', signed: null,
  to: ['owner'], channels: ['Chat room', 'WhatsApp'], lang: 'English', shows: SHOWS.slice(0, 6), sent: null, added: [],
});
const sign = (n: string, sys: string, sev: Sev, pct: string): Finding => ({n, sys, sev, pct, birds: []});
const lesion = (n: string, sys: string, sev: Sev, birds: number[]): Finding => ({n, sys, sev, pct: '', birds});
/** The design's own example, filled up to the diagnosis plan, so every screen can be shown at once. */
const example = (): CaseDoc => {
  const r = REQUESTS[1];
  return {
    ...blank(r, 418), source: 'doc', kind: 'cumulative', file: docsFor(r)[0].n, kyc: kycFromDoc(r), kycOk: true, signSys: ['egg', 'resp'],
    signs: [sign('Drop in production', 'egg', 'Moderate', 'Flock'), sign('Soft-shelled eggs', 'egg', 'Moderate', '2%'), sign('Depigmented shell', 'egg', 'Mild', '5%'), sign('Watery albumen', 'egg', 'Moderate', '8%'), sign('Misshapen eggs', 'egg', 'Mild', '2%'), sign('Rales', 'resp', 'Mild', '5%'), sign('Snicking', 'resp', 'Mild', '2%')],
    readings: {temp: 31, rh: 74, nh3: 18, light: 16}, lesSys: ['repro', 'resp', 'liver'],
    lesions: [lesion('Regressed ovary', 'repro', 'Moderate', [1, 2, 4]), lesion('Ovarian follicle haemorrhage', 'repro', 'Moderate', [1, 4]), lesion('Egg peritonitis', 'repro', 'Mild', [2]), lesion('Salpingitis', 'repro', 'Mild', [5]), lesion('Tracheal mucus or exudate', 'resp', 'Mild', [1, 3]), lesion('Swollen pale kidneys', 'liver', 'Mild', [2, 4])],
    dx: [{d: 'Infectious bronchitis (IBV)', role: 'Primary'}, {d: 'Egg drop syndrome (EDS-76)', role: 'Differential'}, {d: 'Avian influenza · LPAI H9N2', role: 'Differential'}, {d: 'Mycoplasma gallisepticum (CRD)', role: 'Rule out'}, {d: 'Calcium / vitamin D3 deficiency (shell quality)', role: 'Rule out'}],
    reason: 'Production drop with watery albumen, soft and depigmented shells, mild rales and swollen kidneys; IB booster at wk 30 not recorded. EDS-76 and H9N2 kept open until serology.',
    samples: {'Serum (clotted blood)': 20, 'Tracheal swab': 10, 'Oviduct tissue': 5, 'Caecal tonsil': 5, Kidney: 5, Feed: 1, Water: 1},
    tests: ['ELISA · IBV', 'HI · ND', 'HI · AI H9', 'HI · EDS-76', 'SPA · MG / MS', 'Respiratory panel · IBV, NDV, AIV H9/H5, MG', 'IBV genotyping (S1 sequencing)', 'Histopathology · oviduct, kidney (H&E)', 'Feed · calcium, phosphorus, salt', 'Mycotoxin panel · AF, OTA, T-2, ZEN, FUM, DON', 'Water · TDS, hardness, pH, coliforms'],
    opinion: OPINION,
  };
};

export interface CaseState {
  cases: CaseDoc[];
  next: number;
}
export const caseStore = live<CaseState, CaseState>('farmx-vet-cases-1', () => ({cases: [example()], next: 419}), s => s, (s, saved) => Object.assign(s, saved));
const S = caseStore.s;

export const requestOf = (id: string) => REQUESTS.find(r => r.id === id) as VisitRequest;
export const caseFor = (req: string) => S.cases.find(c => c.req === req && !c.sent) ?? S.cases.find(c => c.req === req);
export const findCase = (id: string) => S.cases.find(c => c.id === id);
export const openCaseFor = (req: string): string => {
  const at = caseFor(req);
  if (at) {
    return at.id;
  }
  const c = blank(requestOf(req), S.next);
  caseStore.set(s => {
    s.cases.unshift(c);
    s.next += 1;
  });
  return c.id;
};
/** Every edit goes through here. A signed report is locked. */
export const editCase = (id: string, fn: (c: CaseDoc) => void) => {
  const c = findCase(id);
  if (!c) {
    return;
  }
  if (c.signed) {
    say('The report is signed and locked', 'error');
    return;
  }
  caseStore.set(() => fn(c));
};
export const restartCase = (id: string) =>
  caseStore.set(s => {
    const i = s.cases.findIndex(c => c.id === id);
    if (i >= 0) {
      s.cases[i] = {...blank(requestOf(s.cases[i].req), 0), id};
    }
  });

/* ── A to C ── */
export const attachDoc = (id: string, file: string, kind: CaseDoc['kind']) => editCase(id, c => Object.assign(c, {source: 'doc', file, kind, kyc: kycFromDoc(requestOf(c.req)), kycOk: false}));
export const readOthers = (id: string) =>
  editCase(id, c => {
    c.source = 'manual';
    const all = kycFromDoc(requestOf(c.req));
    const got: string[] = [];
    const take = (doc: string, ...k: string[]) => c.others.includes(doc) && got.push(...k);
    take('Vaccination card · photo', 'breed', 'age');
    take('Chick delivery invoice', 'breed', 'housed');
    take('Interferon Labs · ND HI report', 'shed');
    take('Feed delivery note', 'feed');
    take('Previous case report', 'reg', 'housing', 'sheds', 'water', 'bio', 'shed');
    got.forEach(k => (c.kyc[k] = all[k]));
  });
export const NEEDED = ['shed', 'type', 'breed', 'age'];
export const kycMissing = (c: CaseDoc) => NEEDED.filter(k => !c.kyc[k]?.trim());

export const setStep = (id: string, step: string) => caseStore.set(() => Object.assign(findCase(id) ?? {}, {step}));

/* ── D and E ── */
type Part = 'signs' | 'lesions';
export const toggleSystem = (id: string, part: Part, sys: string) =>
  editCase(id, c => {
    const k = part === 'signs' ? 'signSys' : 'lesSys';
    const on = c[k].includes(sys);
    c[k] = on ? c[k].filter(x => x !== sys) : [...c[k], sys];
    if (on) {
      c[part] = c[part].filter(f => f.sys !== sys);
    }
  });
export const toggleFinding = (id: string, part: Part, sys: string, n: string) =>
  editCase(id, c => {
    const k = part === 'signs' ? 'signSys' : 'lesSys';
    if (c[part].some(f => f.n === n)) {
      c[part] = c[part].filter(f => f.n !== n);
    } else {
      c[part].push({n, sys, sev: 'Mild', pct: part === 'signs' ? '5%' : '', birds: part === 'lesions' ? (c.perBird ? [1] : allBirds(c)) : []});
      if (!c[k].includes(sys)) {
        c[k].push(sys);
      }
    }
  });
export const rate = (id: string, part: Part, n: string, p: Partial<Finding>) => editCase(id, c => Object.assign(c[part].find(f => f.n === n) ?? {}, p));
const allBirds = (c: CaseDoc) => Array.from({length: c.birds}, (_, i) => i + 1);
export const setBirds = (id: string, birds: number, perBird: boolean) =>
  editCase(id, c => {
    Object.assign(c, {birds: Math.max(1, Math.min(20, birds)), perBird});
    c.lesions.forEach(f => (f.birds = perBird ? f.birds.filter(b => b <= c.birds) : allBirds(c)));
  });
export const signText = (f: Finding) => `${f.sev} · ${f.pct}`;
export const lesionText = (c: CaseDoc, f: Finding) => `${f.sev} · ${f.birds.length}/${c.birds} birds`;

/* ── F ── */
export const suggested = (c: CaseDoc) => suggest([...c.signs, ...c.lesions].map(f => f.n));
export const toggleDx = (id: string, d: string) =>
  editCase(id, c => {
    c.dx = c.dx.some(x => x.d === d) ? c.dx.filter(x => x.d !== d) : [...c.dx, {d, role: c.dx.some(x => x.role === 'Primary') ? 'Differential' : 'Primary'}];
  });
/** One primary at most: choosing a new one turns the old one into a differential. */
export const setRole = (id: string, d: string, role: Role) =>
  editCase(id, c => {
    c.dx.forEach(x => {
      if (x.d === d) {
        x.role = role;
      } else if (role === 'Primary' && x.role === 'Primary') {
        x.role = 'Differential';
      }
    });
  });
export const moveDx = (id: string, i: number, by: number) =>
  editCase(id, c => {
    const j = i + by;
    if (c.dx[j]) {
      [c.dx[i], c.dx[j]] = [c.dx[j], c.dx[i]];
    }
  });

/* ── G ── */
export const toggleSample = (id: string, n: string) =>
  editCase(id, c => {
    if (c.samples[n]) {
      delete c.samples[n];
      c.tests = c.tests.filter(t => TESTS.find(x => x.n === t)?.s !== n);
    } else {
      c.samples[n] = SAMPLES.find(s => s.n === n)?.q ?? 1;
    }
  });
/** A test brings the sample it needs with it. */
export const toggleTest = (id: string, n: string) =>
  editCase(id, c => {
    const need = TESTS.find(t => t.n === n)?.s;
    if (c.tests.includes(n)) {
      c.tests = c.tests.filter(t => t !== n);
    } else {
      c.tests.push(n);
      if (need && !c.samples[need]) {
        c.samples[need] = SAMPLES.find(s => s.n === need)?.q ?? 1;
      }
    }
  });
export const suggestedTests = (c: CaseDoc) => TESTS.filter(t => t.for?.some(d => c.dx.some(x => x.d === d)));
export const poolText = (n: string, q: number) => {
  const s = SAMPLES.find(x => x.n === n);
  if (!s) {
    return '';
  }
  const tubes = Math.ceil(q / s.per);
  return s.per === 1 ? s.pool : `${tubes} ${tubes === 1 ? 'pool' : 'pools'} of up to ${s.per}`;
};
export const plan = (c: CaseDoc) => {
  const picked = TESTS.filter(t => c.tests.includes(t.n));
  const now = picked.filter(t => !t.later);
  const tubes = (n: string) => Math.ceil((c.samples[n] ?? 0) / (SAMPLES.find(s => s.n === n)?.per ?? 1));
  const cost = (t: (typeof TESTS)[number]) => t.fee * tubes(t.s);
  const days = now.map(t => t.days);
  return {
    rows: Object.entries(c.samples).map(([n, q]) => {
      const tests = now.filter(t => t.s === n);
      return {n, q, pool: poolText(n, q), tests: tests.map(t => t.n), cost: tests.reduce((a, t) => a + cost(t), 0), days: Math.max(0, ...tests.map(t => t.days))};
    }),
    count: Object.values(c.samples).reduce((a, b) => a + b, 0),
    cost: now.reduce((a, t) => a + cost(t), 0),
    later: picked.filter(t => t.later),
    days: days.length ? (Math.min(...days) === Math.max(...days) ? `${days[0]} days` : `${Math.min(...days)} – ${Math.max(...days)} days`) : '–',
  };
};
export const LAB = {n: 'Interferon Labs', place: 'Tanuku · 38 km', pickup: 'Tomorrow 09:00', cold: 'Ice packs · 2–8 °C'};

/* ── H ── */
export type SectionId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
export const SECTIONS: [SectionId, string][] = [
  ['A', 'Farm KYC'],
  ['B', 'Flock performance'],
  ['C', 'History'],
  ['D', 'Clinical signs'],
  ['E', 'Post-mortem'],
  ['F', 'Tentative diagnosis'],
  ['G', 'Diagnosis plan'],
  ['H', 'Review and send'],
];
export const status = (c: CaseDoc): Record<SectionId, {t: string; done: boolean}> => {
  const skip = c.source === 'manual';
  const n = (x: number) => ({t: x ? String(x) : 'Open', done: x > 0});
  return {
    A: {t: c.kycOk ? (skip ? 'Manual' : 'Done') : 'Open', done: c.kycOk},
    B: skip ? {t: 'Skipped', done: true} : c.source ? {t: `${INDICATORS[requestOf(c.req).type].length} KPIs`, done: true} : {t: 'Open', done: false},
    C: skip ? {t: 'Skipped', done: true} : c.source ? {t: '3 records', done: true} : {t: 'Open', done: false},
    D: n(c.signs.length),
    E: n(c.lesions.length),
    F: n(c.dx.length),
    G: {t: c.booked ? 'Booked' : c.tests.length ? 'Ready' : 'Open', done: c.tests.length > 0},
    H: {t: c.sent ? 'Sent' : c.signed ? 'Signed' : 'Open', done: !!c.signed},
  };
};
/** What still stops the vet from signing. */
export const blockers = (c: CaseDoc): string[] =>
  [
    !c.kycOk && 'Confirm the farm KYC',
    !c.signs.length && !c.lesions.length && 'Record at least one sign or lesion',
    !c.dx.some(x => x.role === 'Primary') && 'Choose a primary diagnosis',
    !c.opinion.trim() && 'Write your final opinion',
  ].filter((x): x is string => !!x);
export const signCase = (id: string) =>
  editCase(id, c => {
    c.signed = clock();
    say('Report signed (demo)');
  });
/** Signing locks the report; the vet can take the signature back until it has been sent. */
export const unsign = (id: string) =>
  caseStore.set(() => {
    const c = findCase(id);
    if (c && !c.sent) {
      c.signed = null;
      c.agreed = false;
      c.mark = '';
    }
  });
/** Who gets the report is chosen after signing, so these do not go through the lock. */
export const setSend = (id: string, p: Partial<Pick<CaseDoc, 'to' | 'channels' | 'lang' | 'shows'>>) => caseStore.set(() => Object.assign(findCase(id) ?? {}, p));
export const sendCase = (id: string) =>
  caseStore.set(() => {
    const c = findCase(id);
    if (c) {
      c.sent = clock();
    }
  });
export const list = (xs: string[]) => (xs.length ? xs.join(' · ') : 'None recorded');
export const summary = (c: CaseDoc) => {
  const r = requestOf(c.req);
  const by = (role: Role) => c.dx.filter(x => x.role === role).map(x => x.d);
  const p = plan(c);
  return {
    r,
    primary: by('Primary')[0] ?? '',
    group: groupOf(by('Primary')[0] ?? ''),
    differ: by('Differential'),
    out: by('Rule out'),
    signs: list(c.signs.map(f => `${f.n} (${f.sev.toLowerCase()}, ${f.pct})`)),
    lesions: list(c.lesions.map(f => `${f.n} ${f.birds.length}/${c.birds}`)),
    plan: p.count ? `${p.count} samples to ${LAB.n} · pickup ${LAB.pickup.toLowerCase()} · results in ${p.days}` : 'No samples planned',
    kpis: c.source === 'doc' ? INDICATORS[r.type].slice(0, 8).filter(x => x.tone === 'red').slice(0, 4) : [],
  };
};
export const reportText = (c: CaseDoc): string => {
  const x = summary(c);
  return [
    'FarmX field case report (SAMPLE DATA)', c.id, `${x.r.farm} · ${x.r.shed} · ${c.kyc.breed ?? x.r.breed}`, '',
    `Clinical signs: ${x.signs}`, `Post-mortem (${c.birds} birds): ${x.lesions}`, `Tentative diagnosis: ${x.primary || '–'}${x.differ.length ? `; differentials: ${x.differ.join(', ')}` : ''}${x.out.length ? `; to rule out: ${x.out.join(', ')}` : ''}`,
    `Plan: ${x.plan}`, '', `Opinion: ${c.opinion}`, '', `${VET.name}${c.signed ? ` · signed ${c.signed} (demo)` : ' · not signed'}`,
  ].join('\n');
};
export const followUp = () => long(fromToday(3));
