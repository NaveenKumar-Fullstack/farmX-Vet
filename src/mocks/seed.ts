/**
 * SAMPLE DATA for the UI phase. Every person, farm and number is invented, and every dose, label
 * withdrawal time and lab value is a placeholder, not medical guidance.
 * All dates are relative to `now`, so the demo never looks old.
 */
import {docNo} from '@/domain/docNo';
import {isAntimicrobial, safeDates} from '@/domain/rx';
import {startOfDay} from '@/domain/analytics';
import type {
  BirdType,
  ChatMessage,
  Consult,
  ConsultMode,
  ConsultStatus,
  Conversation,
  Farm,
  Flock,
  HoursRule,
  LabBooking,
  LabResult,
  LabStatus,
  LabTest,
  Medicine,
  Notes,
  Notice,
  OutsideRx,
  Prescription,
  QuickReply,
  RxItem,
  RxStatus,
  RxTemplate,
  TimeOff,
  Vet,
} from '@/domain/types';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** Small deterministic generator, so the demo is the same on every start. */
const random = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

export interface Db {
  vet: Vet;
  farms: Farm[];
  flocks: Flock[];
  consults: Consult[];
  conversations: Conversation[];
  prescriptions: Prescription[];
  outside: OutsideRx[];
  labs: LabBooking[];
  hours: HoursRule[];
  timeOff: TimeOff[];
  quickReplies: QuickReply[];
  notices: Notice[];
  hiddenRequests: string[];
  counters: {VC: number; RX: number; LT: number};
}

const FARMS: [string, string, string, string, string, BirdType[]][] = [
  ['Narmada Layer Farm', 'Suresh Patel', 'Budhni', 'Sehore', 'Madhya Pradesh', ['LAYER']],
  ['Shri Ganesh Broilers', 'Ramesh Yadav', 'Berasia', 'Bhopal', 'Madhya Pradesh', ['BROILER']],
  ['Green Acre Breeders', 'Kavita Deshmukh', 'Baramati', 'Pune', 'Maharashtra', ['BREEDER', 'PULLET']],
  ['Sahyadri Poultry and Hatchery Cooperative Society', 'Anil Jadhav', 'Karad', 'Satara', 'Maharashtra', ['LAYER', 'PULLET']],
  ['Maa Durga Farm', 'Pooja Kumari', 'Bihta', 'Patna', 'Bihar', ['BROILER']],
  ['Al-Noor Broilers', 'Imran Shaikh', 'Malegaon', 'Nashik', 'Maharashtra', ['BROILER']],
  ['Kaveri Egg Farm', 'Lakshmi Narayan', 'Namakkal', 'Namakkal', 'Tamil Nadu', ['LAYER']],
  ['Singh Poultry', 'Harpreet Singh', 'Khanna', 'Ludhiana', 'Punjab', ['BROILER']],
  ['Vindhya Layers', 'Dinesh Chouhan', 'Ashta', 'Sehore', 'Madhya Pradesh', ['LAYER']],
  ['Annapurna Farm', 'Meena Joshi', 'Sanwer', 'Indore', 'Madhya Pradesh', ['BROILER', 'COCKEREL']],
  ['Sunrise Broilers', 'Vijay Rathod', 'Anand', 'Anand', 'Gujarat', ['BROILER']],
  ['Gokul Poultry', 'Sanjay Verma', 'Sanchi', 'Raisen', 'Madhya Pradesh', ['LAYER']],
];

export const MEDICINES: Medicine[] = [
  {id: 'm1', name: 'Enrocare 10% Oral', molecule: 'enrofloxacin', strength: {mg: 100, per: 'ML'}, strengthLabel: 'Enrofloxacin 100 mg/ml', pack: {size: 500, unit: 'ML'}, inStock: true, antimicrobial: true, birdTypes: ['BROILER', 'COCKEREL', 'PULLET', 'BREEDER'], eggDays: null, meatDays: 8, defaults: {dose: 10, doseUnit: 'MG_PER_KG_PER_DAY', route: 'WATER', frequency: 'DAILY', days: 5}},
  {id: 'm2', name: 'Tylosure Soluble', molecule: 'tylosin', strength: {mg: 1000, per: 'G'}, strengthLabel: 'Tylosin tartrate 1000 mg/g', pack: {size: 100, unit: 'G'}, inStock: true, antimicrobial: true, birdTypes: ['BROILER', 'LAYER', 'BREEDER', 'PULLET', 'COCKEREL'], eggDays: 7, meatDays: 5, defaults: {dose: 50, doseUnit: 'MG_PER_KG_PER_DAY', route: 'WATER', frequency: 'DAILY', days: 5}},
  {id: 'm3', name: 'Amprosol 20%', molecule: 'amprolium', strength: {mg: 200, per: 'G'}, strengthLabel: 'Amprolium 200 mg/g', pack: {size: 100, unit: 'G'}, inStock: true, antimicrobial: false, birdTypes: ['BROILER', 'LAYER', 'BREEDER', 'PULLET', 'COCKEREL'], eggDays: 0, meatDays: 3, defaults: {dose: 1.2, doseUnit: 'G_PER_L_WATER', route: 'WATER', frequency: 'DAILY', days: 5}},
  {id: 'm4', name: 'CoolFlock Electrolyte + Vitamin C', molecule: 'electrolytes', strengthLabel: 'Oral powder', pack: {size: 1000, unit: 'G'}, inStock: true, antimicrobial: false, birdTypes: ['BROILER', 'LAYER', 'BREEDER', 'PULLET', 'COCKEREL'], eggDays: 0, meatDays: 0, defaults: {dose: 1, doseUnit: 'G_PER_L_WATER', route: 'WATER', frequency: 'DAILY', days: 5}},
  {id: 'm5', name: 'HepaPlus Liver Tonic', molecule: 'liver tonic', strengthLabel: 'Oral liquid', pack: {size: 1000, unit: 'ML'}, inStock: true, antimicrobial: false, birdTypes: ['BROILER', 'LAYER', 'BREEDER', 'PULLET', 'COCKEREL'], eggDays: 0, meatDays: 0, defaults: {dose: 1, doseUnit: 'ML_PER_L_WATER', route: 'WATER', frequency: 'DAILY', days: 7}},
  {id: 'm6', name: 'ND LaSota Live Vaccine', molecule: 'newcastle vaccine', strengthLabel: 'Live freeze-dried', pack: {size: 1000, unit: 'DOSE'}, inStock: true, antimicrobial: false, birdTypes: ['BROILER', 'LAYER', 'BREEDER', 'PULLET', 'COCKEREL'], eggDays: 0, meatDays: 21, defaults: {dose: 1, doseUnit: 'DOSE_PER_BIRD', route: 'EYE_DROP', frequency: 'ONCE', days: 1}},
  {id: 'm7', name: 'Tiaguard 45%', molecule: 'tiamulin', strength: {mg: 450, per: 'G'}, strengthLabel: 'Tiamulin 450 mg/g', pack: {size: 100, unit: 'G'}, inStock: false, antimicrobial: true, birdTypes: ['BROILER', 'BREEDER', 'PULLET'], eggDays: 0, meatDays: 5, defaults: {dose: 25, doseUnit: 'MG_PER_KG_PER_DAY', route: 'WATER', frequency: 'DAILY', days: 5}},
  {id: 'm8', name: 'Salinox 12% Premix', molecule: 'salinomycin', strength: {mg: 120, per: 'G'}, strengthLabel: 'Salinomycin 120 mg/g', pack: {size: 1000, unit: 'G'}, inStock: true, antimicrobial: false, birdTypes: ['BROILER'], eggDays: null, meatDays: 1, defaults: {dose: 0.5, doseUnit: 'G_PER_KG_FEED', route: 'FEED', frequency: 'DAILY', days: 7}},
  {id: 'm9', name: 'Doxywell 20%', molecule: 'doxycycline', strength: {mg: 200, per: 'G'}, strengthLabel: 'Doxycycline 200 mg/g', pack: {size: 100, unit: 'G'}, inStock: true, antimicrobial: true, birdTypes: ['BROILER', 'COCKEREL', 'PULLET'], eggDays: null, meatDays: 7, defaults: {dose: 20, doseUnit: 'MG_PER_KG_PER_DAY', route: 'WATER', frequency: 'DAILY', days: 5}},
  {id: 'm10', name: 'CalciShell D3', molecule: 'calcium', strengthLabel: 'Oral liquid', pack: {size: 1000, unit: 'ML'}, inStock: true, antimicrobial: false, birdTypes: ['LAYER', 'BREEDER'], eggDays: 0, meatDays: 0, defaults: {dose: 2, doseUnit: 'ML_PER_L_WATER', route: 'WATER', frequency: 'DAILY', days: 10}},
];

export const LAB_TESTS: LabTest[] = [
  {id: 't1', name: 'Newcastle disease HI titre', sample: 'Blood serum', price: 850},
  {id: 't2', name: 'Bacterial culture and sensitivity', sample: 'Dead birds', price: 1200},
  {id: 't3', name: 'Feed aflatoxin', sample: 'Feed', price: 650},
  {id: 't4', name: 'Water quality panel', sample: 'Water', price: 500},
  {id: 't5', name: 'Mycoplasma serology', sample: 'Blood serum', price: 950},
];

const RESULTS: Record<string, LabResult> = {
  t1: {titre: {buckets: [1, 2, 5, 8, 6, 2], firstLog2: 3, mean: 5.9, cv: 21, target: 6}},
  t5: {titre: {buckets: [9, 7, 4, 2, 1, 1], firstLog2: 1, mean: 2.3, cv: 38, target: 3}},
  t2: {
    ast: {
      organism: 'E. coli',
      rows: [
        {drug: 'Enrofloxacin', result: 'R'},
        {drug: 'Florfenicol', result: 'S'},
        {drug: 'Doxycycline', result: 'I'},
        {drug: 'Colistin', result: 'S'},
        {drug: 'Neomycin', result: 'S'},
      ],
    },
  },
  t3: {
    table: [
      {label: 'Aflatoxin B1', value: '14 ppb', range: '< 20 ppb', ok: true},
      {label: 'Moisture', value: '13.4%', range: '< 12%', ok: false},
    ],
  },
  t4: {
    table: [
      {label: 'pH', value: '7.2', range: '6.5 – 7.5', ok: true},
      {label: 'Total coliform', value: '48 /100 ml', range: '< 10 /100 ml', ok: false},
      {label: 'TDS', value: '620 mg/L', range: '< 1000 mg/L', ok: true},
    ],
  },
};
export const resultFor = (testId: string): LabResult => RESULTS[testId] ?? RESULTS.t4;

export const item = (id: string, patch: Partial<RxItem> = {}): RxItem => {
  const m = MEDICINES.find(x => x.id === id) ?? MEDICINES[0];
  return {medicineId: m.id, ...m.defaults, ...patch};
};

interface Case {
  diagnosis: string;
  question: string;
  observations: string;
  differentials: string[];
  advice: string;
  items: (f: Flock) => RxItem[];
}
const weight = (f: Flock) => ({avgWeightKg: f.avgWeightKg});
const water = (f: Flock) => ({waterLitresPerDay: Math.round((f.count * 0.2) / 10) * 10});
const CASES: Case[] = [
  {diagnosis: 'Coccidiosis', question: 'Loose brown droppings with some blood since yesterday. Birds are sitting together and eating less.', observations: 'Bloody droppings, ruffled feathers, wet litter near the drinkers.', differentials: ['Necrotic enteritis'], advice: 'Change the wet litter, raise the drinkers, and keep the shed well aired.', items: f => [item('m3', water(f)), item('m4', water(f))]},
  {diagnosis: 'Chronic respiratory disease', question: 'Birds are sneezing at night and a few have swollen eyes.', observations: 'Tracheal rales, frothy eyes, mild airsacculitis in two dead birds.', differentials: ['Infectious bronchitis', 'Infectious coryza'], advice: 'Reduce ammonia in the shed and avoid cold draughts at night.', items: f => [item('m2', weight(f)), item('m4', water(f))]},
  {diagnosis: 'Colibacillosis', question: '25 birds died in two days. Dead birds have white layer on the liver.', observations: 'Fibrinous pericarditis and perihepatitis on post-mortem pictures.', differentials: ['Fowl cholera'], advice: 'Clean the water line with a sanitiser. Remove dead birds at once.', items: f => [f.birdType === 'LAYER' ? item('m2', weight(f)) : item('m1', {...weight(f), eggDays: 14}), item('m5', water(f))]},
  {diagnosis: 'Heat stress', question: 'Birds are panting after noon and drinking a lot of water. Egg size is down.', observations: 'Open-mouth breathing, wings held away from the body, normal droppings.', differentials: [], advice: 'Run foggers from 11 am to 4 pm. Feed in the cool hours.', items: f => [item('m4', water(f))]},
  {diagnosis: 'Calcium deficiency', question: 'Eggs have thin shells and many break in the tray.', observations: 'Thin and soft shells, two birds with leg weakness.', differentials: ['Infectious bronchitis'], advice: 'Offer shell grit in the evening and check the feed calcium level.', items: f => [item('m10', water(f))]},
  {diagnosis: 'Vaccination review', question: 'Please check my vaccination plan for the new batch.', observations: 'Flock active, normal feed intake, no respiratory signs.', differentials: [], advice: 'Vaccinate in the cool hours and keep the cold chain below 8 °C.', items: () => [item('m6')]},
];

const FEEDBACK = [
  'Explained everything in simple words.',
  'Deaths stopped in three days. Thank you doctor.',
  'Good advice, but the call was short.',
  'Very helpful. The medicine list was clear.',
  'Answered all my questions patiently.',
];
export const REVIEW_TAGS = ['clear', 'patient', 'onTime', 'effective'] as const;

export const emptyNotes = (): Notes => ({history: '', observations: '', provisionalDiagnosis: '', differentials: [], advice: '', addenda: []});

export const emptyDb = (now: number): Db => ({...buildDb(now), farms: [], flocks: [], consults: [], conversations: [], prescriptions: [], outside: [], labs: [], notices: [], timeOff: []});

export const buildDb = (now: number): Db => {
  const rnd = random(618);
  const iso = (t: number) => new Date(t).toISOString();
  const today = startOfDay(now);
  const year = new Date(now).getFullYear();
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

  const farms: Farm[] = FARMS.map(([name, farmerName, village, district, state, productionTypes], i) => ({
    id: `f${i + 1}`,
    code: `FX-${String(1041 + i * 7)}`,
    name,
    farmerName,
    village,
    district,
    state,
    productionTypes,
  }));

  // 20 flocks: every farm one, the first eight a second shed.
  const flocks: Flock[] = [];
  for (let i = 0; i < 20; i++) {
    const farm = farms[i % farms.length];
    const birdType = farm.productionTypes[i < farms.length ? 0 : farm.productionTypes.length - 1];
    const startCount = birdType === 'BROILER' || birdType === 'COCKEREL' ? 2000 + Math.floor(rnd() * 8) * 500 : 4000 + Math.floor(rnd() * 12) * 500;
    const ageDays = birdType === 'BROILER' ? 14 + Math.floor(rnd() * 24) : birdType === 'PULLET' || birdType === 'COCKEREL' ? 60 + Math.floor(rnd() * 40) : 190 + Math.floor(rnd() * 200);
    const sick = i === 1 || i === 6; // two farms with rising deaths, for "critical farms"
    let birds = Math.round(startCount * 0.985);
    const trend = Array.from({length: 14}, (_, d) => {
      const deaths = sick && d >= 11 ? 9 + (d - 11) * 8 : Math.floor(rnd() * 4);
      const day = {
        date: iso(today - (13 - d) * DAY),
        deaths,
        birds,
        ...(birdType === 'LAYER' || birdType === 'BREEDER' ? {eggs: Math.round(birds * ((birdType === 'LAYER' ? 0.88 : 0.72) - (sick && d >= 10 ? (d - 9) * 0.02 : 0) + rnd() * 0.02))} : {}),
      };
      birds -= deaths;
      return day;
    });
    flocks.push({
      id: `k${i + 1}`,
      farmId: farm.id,
      shed: `Shed ${i < farms.length ? 1 : 2}`,
      birdType,
      ageDays,
      startCount,
      count: birds,
      avgWeightKg: birdType === 'BROILER' ? Math.round((0.35 + (ageDays - 14) * 0.07) * 10) / 10 : birdType === 'LAYER' ? 1.6 : birdType === 'BREEDER' ? 3.2 : 1,
      trend,
    });
  }
  const flockOf = (farmId: string) => flocks.find(f => f.farmId === farmId) ?? flocks[0];

  const consults: Consult[] = [];
  const prescriptions: Prescription[] = [];
  const counters = {VC: 0, RX: 0, LT: 0};
  const meds = new Map(MEDICINES.map(m => [m.id, m]));
  const fees: Record<ConsultMode, number> = {CHAT: 199, VOICE: 299, VIDEO: 399};

  const addConsult = (c: Partial<Consult> & Pick<Consult, 'status' | 'mode' | 'farmId' | 'createdAt' | 'question'>): Consult => {
    const n = ++counters.VC;
    const full: Consult = {
      id: `c${n}`,
      no: docNo('VC', year, n),
      booking: 'SCHEDULED',
      flockId: flockOf(c.farmId).id,
      fee: fees[c.mode],
      attachments: [],
      share: {purchases: rnd() > 0.35, rxHistory: rnd() > 0.25},
      events: [{type: 'CREATED', at: c.createdAt}],
      notes: emptyNotes(),
      followUps: [],
      calls: [],
      ...c,
    };
    if (full.share.purchases) {
      full.purchases = [
        {name: 'CoolFlock Electrolyte + Vitamin C', qty: '2 × 1 kg', on: iso(Date.parse(c.createdAt) - 12 * DAY)},
        {name: 'Broiler Starter Crumble', qty: '20 bags', on: iso(Date.parse(c.createdAt) - 20 * DAY)},
      ];
    }
    consults.push(full);
    return full;
  };

  const addRx = (c: Consult, k: Case, status: RxStatus) => {
    const flock = flocks.find(f => f.id === c.flockId) ?? flocks[0];
    const n = ++counters.RX;
    const items = k.items(flock).map(i => (flock.birdType !== 'BROILER' && meds.get(i.medicineId)?.eggDays === null ? {...i, eggDays: 14} : i)).map(i => (meds.get(i.medicineId)?.eggDays === null && i.eggDays === undefined ? {...i, eggDays: 14} : i));
    const issuedAt = iso(Date.parse(c.endedAt ?? c.createdAt));
    const rx: Prescription = {
      id: `rx${n}`,
      no: docNo('RX', year, n),
      status,
      farmId: c.farmId,
      consultId: c.id,
      diagnosis: k.diagnosis,
      flocks: [{flockId: flock.id, affected: flock.count}],
      validDays: 30,
      items,
      reasons: {},
      antimicrobial: isAntimicrobial(items, meds),
      source: 'PANEL',
      createdAt: issuedAt,
      ...(status === 'DRAFT' ? {} : {issuedAt, validTill: iso(Date.parse(issuedAt) + 30 * DAY)}),
      ...(status === 'CANCELLED' ? {cancelReason: 'Lab result showed resistance'} : {}),
      ...(status === 'FULLY_DISPENSED' && rnd() > 0.4
        ? {outcome: {recoveryPct: 92 + Math.floor(rnd() * 7), mortalityStoppedDay: 3 + Math.floor(rnd() * 3), waterIntakePct: 96, notes: 'Feed intake back to normal.', clearedOn: safeDates(items, meds, new Date(issuedAt)).meat}}
        : {}),
    };
    prescriptions.push(rx);
    return rx;
  };

  // ── 60 past consults over 89 days, oldest first ──
  const OTHER: ConsultStatus[] = ['CANCELLED_BY_FARMER', 'NO_SHOW_FARMER', 'CANCELLED_BY_VET', 'NO_SHOW_VET', 'CANCELLED_BY_FARMER', 'NO_SHOW_FARMER'];
  for (let i = 0; i < 60; i++) {
    const daysAgo = Math.max(1, Math.round(89 - (i / 59) * 88));
    const hour = pick([9, 10, 10, 11, 11, 12, 16, 17, 17, 18, 19]);
    const start = today - daysAgo * DAY + hour * HOUR + pick([0, 20, 40]) * MIN;
    const farm = farms[i < 12 ? i : Math.floor(rnd() * farms.length)];
    const mode: ConsultMode = pick(['CHAT', 'CHAT', 'VOICE', 'VOICE', 'VIDEO']);
    const k = pick(CASES);
    const failed = i % 10 === 4 ? OTHER[(i - 4) / 10] : null;
    const createdAt = iso(start - 20 * HOUR);
    if (failed) {
      addConsult({status: failed, mode, farmId: farm.id, createdAt, question: k.question, slotStart: iso(start), slotEnd: iso(start + 20 * MIN), events: [{type: 'CREATED', at: createdAt}, {type: failed.startsWith('NO_SHOW') ? 'MISSED' : 'CANCELLED', at: iso(start)}]});
      continue;
    }
    const minutes = 9 + Math.floor(rnd() * 14);
    const endedAt = iso(start + minutes * MIN);
    // The two newest keep open notes, so "To finish" has something real to show.
    const open = i >= 58;
    const c = addConsult({
      status: 'COMPLETED',
      mode,
      booking: rnd() > 0.7 ? 'INSTANT' : 'SCHEDULED',
      farmId: farm.id,
      createdAt,
      question: k.question,
      slotStart: iso(start),
      slotEnd: iso(start + 20 * MIN),
      startedAt: iso(start + MIN),
      endedAt,
      events: [
        {type: 'CREATED', at: createdAt},
        {type: 'STARTED', at: iso(start + MIN)},
        {type: 'COMPLETED', at: endedAt},
        ...(open ? [] : [{type: 'NOTES_FINAL' as const, at: iso(start + 2 * HOUR)}]),
      ],
      notes: open
        ? {...emptyNotes(), history: k.question, observations: i === 58 ? k.observations : '', savedAt: endedAt}
        : {history: k.question, observations: k.observations, provisionalDiagnosis: k.diagnosis, differentials: k.differentials, advice: k.advice, savedAt: iso(start + 2 * HOUR), finalizedAt: iso(start + 2 * HOUR), addenda: []},
      calls: mode === 'CHAT' ? [] : [{id: `call${i}`, mode, at: iso(start + 2 * MIN), seconds: (minutes - 3) * 60 + Math.floor(rnd() * 59), outcome: 'COMPLETED'}],
      followUps: rnd() > 0.6 ? [{id: `fu${i}`, type: 'REVIEW_CONSULT', status: daysAgo > 10 ? 'DONE' : 'CONDITIONAL', dueDate: iso(start + 7 * DAY), condition: 'If deaths do not stop in 3 days'}] : [],
      ...(i % 5 < 3 && !open ? {review: {stars: pick([5, 5, 5, 4, 4, 3]), tags: [pick(REVIEW_TAGS)], ...(rnd() > 0.4 ? {text: pick(FEEDBACK)} : {}), at: iso(start + 5 * HOUR)}} : {}),
    });
    if (!open && i % 5 !== 1 && prescriptions.length < 22) {
      const st: RxStatus = daysAgo > 32 ? (i % 7 === 0 ? 'CANCELLED' : i % 7 === 3 ? 'EXPIRED' : 'FULLY_DISPENSED') : daysAgo > 12 ? (i % 2 ? 'PARTLY_DISPENSED' : 'FULLY_DISPENSED') : 'ACTIVE';
      addRx(c, k, st);
      c.events.push({type: 'RX_ISSUED', at: endedAt});
    }
  }
  // A replaced prescription and two drafts complete the set of statuses.
  const last = consults.filter(c => c.status === 'COMPLETED');
  const old = addRx(last[last.length - 5], CASES[2], 'SUPERSEDED');
  const fresh = addRx(last[last.length - 5], CASES[1], 'ACTIVE');
  old.supersededById = fresh.id;
  fresh.supersedesId = old.id;
  addRx(last[last.length - 1], CASES[0], 'DRAFT');

  // ── today ──
  const book = (t: number, farmIndex: number, mode: ConsultMode, k: Case, extra: Partial<Consult> = {}) =>
    addConsult({status: 'BOOKED', mode, farmId: farms[farmIndex].id, createdAt: iso(t - 16 * HOUR), question: k.question, slotStart: iso(t), slotEnd: iso(t + 20 * MIN), ...extra});
  const round = Math.ceil(now / (10 * MIN)) * 10 * MIN;
  const doneToday = (t: number, farmIndex: number, mode: ConsultMode, k: Case) =>
    book(t, farmIndex, mode, k, {
      status: 'COMPLETED',
      startedAt: iso(t),
      endedAt: iso(t + 14 * MIN),
      events: [{type: 'CREATED', at: iso(t - 16 * HOUR)}, {type: 'STARTED', at: iso(t)}, {type: 'COMPLETED', at: iso(t + 14 * MIN)}],
      notes: {history: k.question, observations: k.observations, provisionalDiagnosis: k.diagnosis, differentials: k.differentials, advice: k.advice, savedAt: iso(t + 16 * MIN), finalizedAt: iso(t + 16 * MIN), addenda: []},
      calls: mode === 'CHAT' ? [] : [{id: `callT${farmIndex}`, mode, at: iso(t + MIN), seconds: 612, outcome: 'COMPLETED'}],
      review: {stars: 5, tags: ['clear'], at: iso(t + HOUR)},
    });
  // Earlier ones only when the day is old enough to hold them.
  [2.5, 4].forEach((h, i) => {
    const t = round - h * HOUR;
    if (t > today) {
      doneToday(t, [8, 10][i], i ? 'VOICE' : 'CHAT', CASES[i + 3]);
    }
  });
  // Far enough ahead to accept a waiting farmer first.
  const next = book(round + 30 * MIN, 1, 'VIDEO', CASES[2], {
    attachments: [
      {id: 'a1', kind: 'IMAGE', name: 'shed.jpg', sample: 'farm'},
      {id: 'a2', kind: 'IMAGE', name: 'birds.jpg', sample: 'birds'},
      {id: 'a3', kind: 'PDF', name: 'feed-bill.pdf'},
    ],
    share: {purchases: true, rxHistory: true},
    orderNo: 'ORD-26-0000002',
    purchases: [{name: 'Broiler Finisher Pellet', qty: '30 bags', on: iso(now - 6 * DAY)}, {name: 'Enrocare 10% Oral', qty: '1 × 500 ml', on: iso(now - 40 * DAY)}],
  });
  book(round + 50 * MIN, 0, 'VOICE', CASES[4], {share: {purchases: false, rxHistory: true}, purchases: undefined});
  book(round + 95 * MIN, 2, 'CHAT', CASES[5]);
  book(round + 150 * MIN, 6, 'VOICE', CASES[3]);
  book(today + DAY + 10 * HOUR, 3, 'VIDEO', CASES[1]);
  book(today + DAY + 11 * HOUR + 20 * MIN, 9, 'CHAT', CASES[0]);
  book(today + 2 * DAY + 17 * HOUR, 7, 'VOICE', CASES[2]);

  const wait = (minutes: number, farmIndex: number, mode: ConsultMode, k: Case, orderNo?: string) =>
    addConsult({status: 'WAITING', booking: 'INSTANT', mode, farmId: farms[farmIndex].id, createdAt: iso(now - minutes * MIN), queuedAt: iso(now - minutes * MIN), question: k.question, fee: 299, orderNo});
  wait(9, 4, 'CHAT', CASES[0]);
  wait(5, 5, 'VOICE', CASES[1], 'ORD-26-0000019');
  wait(2, 11, 'VIDEO', CASES[4]);

  // ── 10 chats, one per consulted farm ──
  const conversations: Conversation[] = farms.slice(0, 10).map((farm, i) => {
    const past = consults.filter(c => c.farmId === farm.id && c.status === 'COMPLETED');
    const c = past[past.length - 1];
    const t0 = Date.parse(c?.startedAt ?? iso(now - 5 * DAY));
    const list: Omit<ChatMessage, 'seq' | 'id'>[] = [
      {from: 'SYSTEM', at: iso(t0 - 30 * MIN), card: {type: 'CONSULT_BOOKED', refId: c?.id, no: c?.no}},
      {from: 'FARMER', at: iso(t0), text: c?.question},
      {from: 'VET', at: iso(t0 + 2 * MIN), text: 'Namaste. Please send a photo of the droppings and the dead birds.', state: 'sent'},
      {from: 'FARMER', at: iso(t0 + 4 * MIN), attachment: {id: `ca${i}`, kind: 'IMAGE', name: 'photo.jpg', sample: i % 2 ? 'birds' : 'shed'}},
      {from: 'VET', at: iso(t0 + 6 * MIN), text: 'Thank you. How many birds died today, and are they drinking normally?', state: 'sent'},
      {from: 'FARMER', at: iso(t0 + 7 * MIN), text: '12 birds. They are drinking less than before.'},
    ];
    if (c?.calls[0]) {
      list.push({from: 'SYSTEM', at: iso(t0 + 9 * MIN), card: {type: 'CALL_ENDED', refId: c.id, seconds: c.calls[0].seconds, mode: c.calls[0].mode}});
    }
    const rx = prescriptions.find(p => p.consultId === c?.id && p.status !== 'DRAFT');
    if (rx) {
      list.push({from: 'SYSTEM', at: iso(t0 + 12 * MIN), card: {type: 'RX_ISSUED', refId: rx.id, no: rx.no}});
    }
    list.push({from: 'FARMER', at: iso(t0 + 13 * MIN), text: 'Thank you doctor. I will start the medicine today.'});
    if (i === 1) {
      list.push({from: 'FARMER', at: iso(now - 24 * MIN), text: 'Doctor, deaths went up again: 25 today.'}, {from: 'FARMER', at: iso(now - 22 * MIN), text: 'I am sending photos with the booking.'});
    }
    if (i === 6) {
      list.push({from: 'FARMER', at: iso(now - 3 * HOUR), text: 'क्या यह दवा अंडे देने वाली मुर्गियों को दे सकते हैं?'});
    }
    const messages = list.map((m, s) => ({...m, id: `ms${i}-${s}`, seq: s + 1}));
    const unread = i === 1 ? 2 : i === 6 ? 1 : 0;
    return {id: `cv${i + 1}`, farmId: farm.id, messages, vetReadSeq: messages.length - unread, farmerReadSeq: messages.length, farmerTyping: false};
  });

  // ── labs ──
  const LAB: [LabStatus, number, string, number][] = [
    ['RESULT_READY', 0, 't1', 4],
    ['RESULT_READY', 1, 't2', 3],
    ['RESULT_READY', 8, 't4', 12],
    ['TESTING', 6, 't5', 2],
    ['AT_LAB', 2, 't3', 1],
    ['PICKUP_SCHEDULED', 9, 't2', 1],
    ['AWAITING_FARMER_CONSENT', 3, 't1', 0.4],
    ['DECLINED', 7, 't3', 20],
  ];
  const labs: LabBooking[] = LAB.map(([status, farmIndex, testId, daysAgo]) => {
    const n = ++counters.LT;
    const at = now - daysAgo * DAY;
    return {
      id: `l${n}`,
      no: docNo('LT', year, n),
      farmId: farms[farmIndex].id,
      flockId: flockOf(farms[farmIndex].id).id,
      testId,
      status,
      requestedAt: iso(at),
      consentBy: iso(at + 48 * HOUR),
      pickupAt: iso(startOfDay(at) + DAY + 9 * HOUR),
      seen: !(status === 'RESULT_READY' && daysAgo < 4),
      ...(status === 'RESULT_READY' ? {result: resultFor(testId)} : {}),
    };
  });

  const outside: OutsideRx[] = [
    {id: 'o1', farmId: farms[5].id, flockId: flockOf(farms[5].id).id, status: 'UNDER_REVIEW', uploadedAt: iso(now - 5 * HOUR), issuedBy: 'Dr. R. Kulkarni, Malegaon', note: 'Can I buy this medicine from FarmX?', medicines: ['Doxycycline 20% powder, 5 days', 'Electrolytes, 5 days']},
    {id: 'o2', farmId: farms[9].id, flockId: flockOf(farms[9].id).id, status: 'REJECTED', uploadedAt: iso(now - 9 * DAY), issuedBy: 'Not readable', medicines: [], rejectReason: 'The photo is not readable. Please send a clear one.'},
  ];

  const hours: HoursRule[] = [1, 2, 3, 4, 5, 6].flatMap(weekday => [
    {id: `h${weekday}a`, weekday, start: '09:00', end: '13:00', slotMinutes: 20, modes: ['CHAT', 'VOICE', 'VIDEO'] as ConsultMode[]},
    ...(weekday < 6 ? [{id: `h${weekday}b`, weekday, start: '16:00', end: '20:00', slotMinutes: 20, modes: ['CHAT', 'VOICE', 'VIDEO'] as ConsultMode[]}] : []),
  ]);

  const openNotes = consults.filter(c => c.status === 'COMPLETED' && !c.notes.finalizedAt);
  const notices: Notice[] = [
    {id: 'n1', type: 'REMINDER', at: iso(now - 2 * MIN), read: false, farmId: next.farmId, refId: next.id},
    {id: 'n2', type: 'CHAT', at: iso(now - 22 * MIN), read: false, farmId: farms[1].id, refId: farms[1].id},
    {id: 'n3', type: 'OUTSIDE_RX', at: iso(now - 5 * HOUR), read: false, farmId: farms[5].id, refId: 'o1'},
    {id: 'n4', type: 'LAB', at: iso(now - 7 * HOUR), read: false, farmId: farms[1].id, refId: 'l2'},
    {id: 'n5', type: 'BOOKING', at: next.createdAt, read: true, farmId: next.farmId, refId: next.id},
    ...openNotes.map((c, i): Notice => ({id: `n6${i}`, type: 'NOTES', at: iso(Date.parse(c.endedAt ?? '') + 12 * HOUR), read: true, farmId: c.farmId, refId: c.id})),
  ]
    .filter(x => Date.parse(x.at) <= now)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) as Notice[];

  return {
    vet: {
      id: 'v1',
      name: 'Dr. Ananya Sharma',
      degrees: ['B.V.Sc & A.H.', 'M.V.Sc'],
      title: 'Poultry health consultant',
      about: 'I help broiler and layer farmers with disease control, vaccination plans and better shed management.',
      languages: ['hi', 'en', 'mr'],
      specialities: ['broiler', 'layer', 'vaccination'],
      clinicName: 'Sanjeevani Poultry Clinic',
      clinicAddress: 'Near Bus Stand, Hoshangabad Road, Bhopal',
      registrationNo: 'MPVC/2016/4471',
      council: 'Madhya Pradesh State Veterinary Council',
      registrationValidTill: iso(today + 46 * DAY),
      practiceSince: year - 10,
      modes: ['CHAT', 'VOICE', 'VIDEO'],
      fees: {tele: 299, visit: 1500, retainer: 25000},
      online: false,
      status: 'ACTIVE',
      documents: [
        {id: 'd1', title: 'Council registration certificate', kind: 'CERTIFICATE'},
        {id: 'd2', title: 'M.V.Sc, Veterinary Pathology', kind: 'EDUCATION'},
        {id: 'd3', title: 'B.V.Sc & A.H.', kind: 'EDUCATION'},
      ],
    },
    farms,
    flocks,
    consults,
    conversations,
    prescriptions,
    outside,
    labs,
    hours,
    timeOff: [{id: 'to1', startsAt: iso(today + 5 * DAY), endsAt: iso(today + 6 * DAY), reason: 'Family function'}],
    quickReplies: [
      {id: 'q1', en: 'Please send a photo of the droppings.', hi: 'कृपया बीट की फोटो भेजें।'},
      {id: 'q2', en: 'How many birds died today?', hi: 'आज कितने पक्षी मरे?'},
      {id: 'q3', en: 'Are the birds drinking water normally?', hi: 'क्या पक्षी ठीक से पानी पी रहे हैं?'},
      {id: 'q4', en: 'Please keep the dead birds for examination.', hi: 'मरे हुए पक्षी जाँच के लिए रख लें।'},
    ],
    notices,
    hiddenRequests: [],
    counters,
  };
};

export const RX_TEMPLATES: RxTemplate[] = [
  {id: 'tp1', name: 'Coccidiosis, 5 days', diagnosis: 'Coccidiosis', items: [item('m3'), item('m4')]},
  {id: 'tp2', name: 'Respiratory, 5 days', diagnosis: 'Chronic respiratory disease', items: [item('m2'), item('m4')]},
  {id: 'tp3', name: 'Heat stress support', diagnosis: 'Heat stress', items: [item('m4')]},
];
