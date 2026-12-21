import type {DoseUnit, Flock, Medicine, Prescription, RxDraft, RxFrequency, RxItem, RxWarning} from './types';

/**
 * Prescription arithmetic, the same formulas as the backend (prescriptions.rules.ts). It only
 * multiplies what the vet entered; it never suggests a dose.
 */
export const timesPerDay = (f: RxFrequency): number => (f === 'TWICE_DAILY' ? 2 : f === 'THRICE_DAILY' ? 3 : 1);

export const dosingDays = (f: RxFrequency, days: number): number =>
  f === 'ONCE' ? 1 : f === 'ALTERNATE_DAYS' ? Math.ceil(days / 2) : f === 'WEEKLY' ? Math.ceil(days / 7) : days;

export type DoseNeed = 'avgWeightKg' | 'waterLitresPerDay' | 'feedKgPerDay';
/** Which extra figure a dose unit needs. */
export const needsOf = (u: DoseUnit): DoseNeed | null =>
  u === 'MG_PER_KG_PER_DAY' || u === 'MG_PER_KG_PER_DOSE'
    ? 'avgWeightKg'
    : u === 'ML_PER_L_WATER' || u === 'G_PER_L_WATER'
    ? 'waterLitresPerDay'
    : u === 'G_PER_KG_FEED'
    ? 'feedKgPerDay'
    : null;

/** Dose units that can be turned into this medicine's pack unit. */
export const unitsFor = (m: Medicine): DoseUnit[] => {
  if (m.pack.unit === 'DOSE') {
    return ['DOSE_PER_BIRD'];
  }
  const byWeight: DoseUnit[] = m.strength ? ['MG_PER_KG_PER_DAY', 'MG_PER_KG_PER_DOSE'] : [];
  return m.pack.unit === 'ML' ? [...byWeight, 'ML_PER_L_WATER'] : [...byWeight, 'G_PER_L_WATER', 'G_PER_KG_FEED'];
};

export type Quantity =
  | {ok: true; qty: number; packs: number; formula: string}
  | {ok: false; missing: 'dose' | 'unit' | DoseNeed};

const n = (x: number, d = 3) => x.toLocaleString('en-IN', {maximumFractionDigits: d});
/** Round up to 3 decimals: never less than computed. */
const ceil3 = (x: number) => Math.ceil(x * 1000 - 1e-6) / 1000;

export const quantityOf = (item: RxItem, m: Medicine, birds: number): Quantity => {
  if (!(item.dose > 0) || !(item.days > 0)) {
    return {ok: false, missing: 'dose'};
  }
  if (!unitsFor(m).includes(item.doseUnit)) {
    return {ok: false, missing: 'unit'};
  }
  const need = needsOf(item.doseUnit);
  if (need && !((item[need] ?? 0) > 0)) {
    return {ok: false, missing: need};
  }
  const days = dosingDays(item.frequency, item.days);
  const times = timesPerDay(item.frequency);
  const unit = m.pack.unit.toLowerCase();
  let raw: number;
  let left: string;
  if (need === 'avgWeightKg') {
    const per = item.doseUnit === 'MG_PER_KG_PER_DOSE' ? times : 1;
    const weight = item.avgWeightKg ?? 0;
    const mg = item.dose * weight * birds * per * days;
    const conc = m.strength?.mg ?? 1;
    raw = mg / conc;
    left = `${n(item.dose)} mg/kg × ${n(weight)} kg × ${n(birds, 0)}${per > 1 ? ` × ${per}` : ''} × ${days} d = ${n(mg, 0)} mg ÷ ${n(conc)} mg/${unit}`;
  } else if (need === 'waterLitresPerDay') {
    const litres = item.waterLitresPerDay ?? 0;
    raw = item.dose * litres * days;
    left = `${n(item.dose)} ${unit}/L × ${n(litres)} L × ${days} d`;
  } else if (need === 'feedKgPerDay') {
    const feed = item.feedKgPerDay ?? 0;
    raw = item.dose * feed * days;
    left = `${n(item.dose)} g/kg × ${n(feed)} kg × ${days} d`;
  } else {
    raw = item.dose * birds * times * days;
    left = `${n(item.dose)} × ${n(birds, 0)}${times > 1 ? ` × ${times}` : ''} × ${days}`;
  }
  const qty = ceil3(raw);
  return {ok: true, qty, packs: Math.ceil(qty / m.pack.size - 1e-9), formula: `${left} = ${n(qty, 1)} ${unit}`};
};

export type Withdrawal = {ok: true; days: number} | {ok: false; reason: 'missing' | 'below'};
/** The label value or above it; a label that does not state one needs the vet's value. */
export const withdrawalOf = (label: number | null, given: number | undefined): Withdrawal => {
  if (given === undefined) {
    return label === null ? {ok: false, reason: 'missing'} : {ok: true, days: label};
  }
  return label !== null && given < label ? {ok: false, reason: 'below'} : {ok: true, days: given};
};

/** Pullets count too: they come into lay after the treatment. */
export const givesEggs = (flocks: Flock[]) => flocks.some(f => f.birdType === 'LAYER' || f.birdType === 'BREEDER' || f.birdType === 'PULLET');

/** Egg days are asked, and needed, only for birds that lay. */
export const holdsOk = (m: Medicine, i: Pick<RxItem, 'eggDays' | 'meatDays'>, eggs: boolean) => withdrawalOf(m.meatDays, i.meatDays).ok && (!eggs || withdrawalOf(m.eggDays, i.eggDays).ok);

/** SAMPLE pair for the demo, not clinical guidance. The real list comes from the backend settings. */
const SAMPLE_INTERACTIONS: [string, string][] = [['tiamulin', 'salinomycin']];

export const warningKey = (w: RxWarning) => `${w.type}:${w.medicine}:${w.other ?? ''}`;

const LIVE: Prescription['status'][] = ['ACTIVE', 'PARTLY_DISPENSED', 'FULLY_DISPENSED'];
export const isLiveRx = (p: Prescription) => LIVE.includes(p.status);

/** Duplicate therapy (here or with a prescription in force), interaction and off-label warnings. */
export const warningsOf = (draft: RxDraft, meds: Map<string, Medicine>, flocks: Flock[], inForce: Prescription[]): RxWarning[] => {
  const out: RxWarning[] = [];
  const flockIds = new Set(draft.flocks.map(f => f.flockId));
  const birdTypes = new Set(flocks.filter(f => flockIds.has(f.id)).map(f => f.birdType));
  const running = inForce
    .filter(p => isLiveRx(p) && p.id !== draft.supersedesId && p.flocks.some(f => flockIds.has(f.flockId)))
    .flatMap(p => p.items.map(i => ({molecule: meds.get(i.medicineId)?.molecule, label: p.no})));
  draft.items.forEach((item, i) => {
    const m = meds.get(item.medicineId);
    if (!m) {
      return;
    }
    const line = i + 1;
    const here = draft.items.slice(0, i).map(o => ({molecule: meds.get(o.medicineId)?.molecule, label: meds.get(o.medicineId)?.name ?? ''}));
    const seen = new Set<string>();
    for (const o of [...here, ...running]) {
      const type =
        o.molecule === m.molecule
          ? 'DUPLICATE_THERAPY'
          : SAMPLE_INTERACTIONS.some(([a, b]) => (a === m.molecule && b === o.molecule) || (b === m.molecule && a === o.molecule))
          ? 'INTERACTION'
          : null;
      if (type && !seen.has(type + o.label)) {
        seen.add(type + o.label);
        out.push({type, line, medicine: m.name, other: o.label});
      }
    }
    if ([...birdTypes].some(b => !m.birdTypes.includes(b))) {
      out.push({type: 'OFF_LABEL', line, medicine: m.name});
    }
  });
  return out;
};

export const isAntimicrobial = (items: RxItem[], meds: Map<string, Medicine>) => items.some(i => meds.get(i.medicineId)?.antimicrobial === true);

const DAY = 86_400_000;
/** Last treatment day, and the first days eggs and meat are safe (the longest line decides). */
export const safeDates = (items: RxItem[], meds: Map<string, Medicine>, start: Date) => {
  let egg = 0;
  let meat = 0;
  let last = 0;
  for (const i of items) {
    const m = meds.get(i.medicineId);
    const e = withdrawalOf(m?.eggDays ?? null, i.eggDays);
    const t = withdrawalOf(m?.meatDays ?? null, i.meatDays);
    last = Math.max(last, i.days - 1);
    egg = Math.max(egg, i.days + (e.ok ? e.days : 0));
    meat = Math.max(meat, i.days + (t.ok ? t.days : 0));
  }
  const at = (d: number) => new Date(start.getTime() + d * DAY).toISOString();
  return {lastDose: at(last), eggs: at(egg), meat: at(meat)};
};

export const birdsOf = (draft: Pick<RxDraft, 'flocks'>) => draft.flocks.reduce((s, f) => s + f.affected, 0);

export type DraftProblem = 'diagnosis' | 'flocks' | 'affected' | 'validity' | 'items' | 'quantity' | 'withdrawal' | 'repeat';

export const basicsProblem = (d: RxDraft, flocks: Flock[]): DraftProblem | null => {
  if (d.diagnosis.trim().length < 3) {
    return 'diagnosis';
  }
  if (!d.flocks.length) {
    return 'flocks';
  }
  if (d.flocks.some(f => !(f.affected >= 1) || f.affected > (flocks.find(x => x.id === f.flockId)?.count ?? 0))) {
    return 'affected';
  }
  return d.validDays >= 1 && d.validDays <= 90 ? null : 'validity';
};

export const itemsProblem = (d: RxDraft, meds: Map<string, Medicine>, flocks: Flock[]): DraftProblem | null => {
  if (!d.items.length || d.items.length > 12) {
    return 'items';
  }
  const eggs = givesEggs(flocks.filter(f => d.flocks.some(x => x.flockId === f.id)));
  for (const i of d.items) {
    const m = meds.get(i.medicineId);
    if (!m || !quantityOf(i, m, birdsOf(d)).ok) {
      return 'quantity';
    }
    if (!holdsOk(m, i, eggs)) {
      return 'withdrawal';
    }
  }
  if (d.repeat && !(d.repeat.everyDays >= 1 && d.repeat.everyDays <= 90 && d.repeat.cycles >= 2 && d.repeat.cycles <= 12)) {
    return 'repeat';
  }
  return null;
};
