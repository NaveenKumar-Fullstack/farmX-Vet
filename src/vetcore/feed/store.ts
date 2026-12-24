import * as E from '../engine/feed';
import type {Bound, Diagnosis, FlockAdjust, FlockData, Form, Formula, FormulaRead, Ing, Result, Sensitivity, Sp, Spec, Values, Warn} from '../engine/feed';
import {live} from '../live';
import {dropFolder, ensureFolder, type Folder, freeName, NO_FARM, pathText, type Place, sameName} from './folders';
import {addSampleIng, sampleFormulas} from './sample';
import {say} from '../../vetkit/platform';

export const TABS = [
  ['setup', 'Setup'],
  ['flock', 'Flock data'],
  ['ingredients', 'Ingredients'],
  ['specs', 'Specs'],
  ['enzymes', 'Enzymes'],
  ['additives', 'Additives'],
  ['result', 'Result'],
  ['quick', 'Quick formulation'],
  ['library', 'Diet library'],
] as const;
export type FeedTab = (typeof TABS)[number][0];

export interface ManRow {
  id: string;
  pct: number;
  lock: boolean;
}
export interface Saved {
  id: string;
  name: string;
  /** The folder it lies in; `sub` is blank for the farm folder itself. */
  farm: string;
  sub: string;
  f: Formula;
  man?: ManRow[];
  date: string;
  cost: number | null;
}
/** The card that asks for the name and the folder. `id` is set when a saved formula is moved. */
export interface SaveCard extends Place {
  id: string | null;
  hand: boolean;
  name: string;
}
export interface LabReview {
  file: string;
  values: Values;
  sel: Record<string, boolean>;
  sample: string;
  lab: string;
  report: string;
  date: string;
  target: string;
  mode: 'lot' | 'update';
  scaleAA: boolean;
  estME: boolean;
  price: Bound;
  lotName: string;
}
export interface DecisionCard {
  d: Diagnosis | null;
  lim: Record<string, {ch: 'raise' | 'keep' | 'custom'; v: Bound}>;
  nut: Record<string, string>;
  pick: string[];
  srcK: string | null;
  note: string;
  price: Bound;
}
export interface NewIng {
  name: string;
  grp: string;
  price: Bound;
  max: Bound;
  v: Values;
}
export interface FeedState {
  lib: Ing[];
  f: Formula;
  tab: FeedTab;
  res: Result;
  warn: Warn[];
  mixer: number;
  flock: number;
  fintake: number;
  fd: FlockData;
  fdNotes: string[];
  fdFiles: {name: string; n: number}[];
  customSpecs: {name: string; spec: Spec; ratios: Formula['ratios']; stage: string}[];
  my: Saved[];
  dirs: Folder[];
  /** The folder that is open in the diet library: a farm, or the ready-made ones. */
  at: (Place & {ready?: boolean}) | null;
  save: SaveCard | null;
  man: {rows: ManRow[]; fill: string; auto: boolean; imp: (FormulaRead & {file: string}) | null};
  sens: Sensitivity | null;
  feasible: Result | null;
  dec: DecisionCard | null;
  lab: LabReview | null;
  labErr: string;
  manual: {text: string; file: string; col: number; spec: Spec} | null;
  manualErr: string;
  nir: {dev: string; on: boolean; target: string; prev: Values | null};
  newIng: NewIng | null;
  customPhase: {name: string; from: Bound; to: Bound; start: 'blend' | 'copy' | 'current'; copy: string} | null;
}

const ensure = (f: Formula, lib: Ing[]) => lib.forEach(g => (f.ing[g.id] ??= {on: false, min: 0, max: E.defaultMax(f, g)}));
const solveInto = (s: FeedState) => {
  s.res = E.solveFormula(s.f, s.lib);
  s.warn = s.res.status === 'optimal' ? E.warningsFor(s.f, s.res, s.lib).concat(E.formWarnings(s.f, s.res)) : [];
  s.sens = null;
};
const addSamples = (s: FeedState) => {
  s.my.push(...sampleFormulas(s.lib));
  s.my.forEach(m => Object.assign(m, place(s, m.farm ?? m.f.farm, m.sub)));
};
/** The folder with its stored spelling, made when it is new. */
const place = (s: FeedState, farm: string, sub = ''): Place => {
  const at = ensureFolder(s, farm, sub);
  return {farm: at.farm, sub: at.sub};
};
const fresh = (): FeedState => {
  const lib = E.mkLib();
  addSampleIng(lib);
  const f = E.newFormula(lib, 'broiler', 'cobb500', 'starter');
  const s: FeedState = {
    lib, f, tab: 'setup', res: E.solveFormula(f, lib), warn: [], mixer: 1000, flock: 10000, fintake: 100, fd: {}, fdNotes: [], fdFiles: [], customSpecs: [], my: [], dirs: [], at: null, save: null,
    man: {rows: [], fill: 'maize', auto: true, imp: null}, sens: null, feasible: null, dec: null, lab: null, labErr: '', manual: null, manualErr: '',
    nir: {dev: E.NIR_DEVICES[0].id, on: false, target: 'maize', prev: null}, newIng: null, customPhase: null,
  };
  addSamples(s);
  solveInto(s);
  return s;
};

type Kept = Pick<FeedState, 'lib' | 'f' | 'tab' | 'mixer' | 'flock' | 'fintake' | 'fd' | 'customSpecs' | 'my'> & {dirs?: Folder[]; rows: ManRow[]; fill: string; auto: boolean};
export const feed = live<FeedState, Kept>(
  'farmx-vet-feedlab-1',
  fresh,
  ({lib, f, tab, mixer, flock, fintake, fd, customSpecs, my, dirs, man}) => ({lib, f, tab, mixer, flock, fintake, fd, customSpecs, my, dirs, rows: man.rows, fill: man.fill, auto: man.auto}),
  (s, {rows, fill, auto, ...k}) => {
    Object.assign(s, k);
    s.man = {rows, fill, auto, imp: null};
    // Work saved before there were folders: each formula goes to the folder of its farm.
    if (!k.dirs) {
      s.dirs = [];
      addSampleIng(s.lib);
      addSamples(s);
    }
    ensure(s.f, s.lib);
    solveInto(s);
  },
);

const S = feed.s;
/** Edits the formula or its inputs, then solves again. */
export const edit = (fn: (f: Formula, s: FeedState) => void) =>
  feed.set(s => {
    fn(s.f, s);
    solveInto(s);
  });
export const change = feed.set;

export const ing = (id: string) => S.lib.find(g => g.id === id);
export const ingName = (id: string) => ing(id)?.name ?? id;
export const solved = () => S.res.status === 'optimal';
export const phaseLabel = (f: Formula) => (f.phase === 'custom' ? f.customLabel || 'Custom spec' : E.PHASES[f.phase].label);
const breedName = (f: Formula) => E.findBreed(f.breed)?.n ?? '';

export const specSource = (f: Formula): string => {
  const b = breedName(f);
  if (f.specSrc) {
    return f.specSrc;
  }
  if (f.phase === 'custom') {
    return (b ? `${b}, ` : '') + (f.customLabel || 'custom spec');
  }
  const src = E.breedSrc(f.breed, f.phase);
  const p = E.PHASES[f.phase];
  const base = src.manual ? `${b} manual: ${src.man}` : src.stand ? `${b} (Cobb 500 manual values): ${src.man}` : `${b || 'Generic'} generic table, ${p.label} (${p.age})`;
  return base + (f.intakeAdj ? `, adjusted to ${f.intake} g/day intake` : '');
};

export const sections = (): {id: FeedTab; name: string; value: string; tone: 'ok' | 'amb' | 'red' | 'blu' | 'gry'}[] => {
  const {f, fd} = S;
  const n = Object.values(fd).filter(v => v !== '' && v != null).length;
  const manual = f.phase !== 'custom' && E.breedSrc(f.breed, f.phase).manual;
  return [
    {id: 'setup', name: 'Setup', value: f.range.mode === 'phase' ? phaseLabel(f) : E.rangeLabel(f) || 'Not set', tone: 'gry'},
    {id: 'flock', name: 'Flock data', value: f.specBase ? 'Applied' : n ? `${n} values` : 'Optional', tone: f.specBase ? 'ok' : n ? 'amb' : 'gry'},
    {id: 'ingredients', name: 'Ingredients', value: `${Object.values(f.ing).filter(o => o.on).length} on`, tone: 'gry'},
    {id: 'specs', name: 'Specs', value: f.phase === 'custom' ? 'Custom' : manual ? 'Manual' : 'Generic', tone: f.phase === 'custom' ? 'blu' : manual ? 'ok' : 'amb'},
    {id: 'enzymes', name: 'Enzymes', value: String(f.enz.filter(e => e.on).length), tone: 'gry'},
    {id: 'additives', name: 'Additives', value: String(f.add.length), tone: 'gry'},
    {id: 'result', name: 'Result', value: solved() ? 'Optimal' : 'Not feasible', tone: solved() ? 'ok' : 'red'},
  ];
};

/** A farm named on Setup gets its folder when the vet moves on, not at every letter typed. */
const farmFolder = (s: FeedState) => {
  if (s.tab === 'setup' && s.f.farm.trim()) {
    const at = ensureFolder(s, s.f.farm);
    s.f.farm = at.farm;
    if (at.made) {
      say(`Folder made: ${at.farm}`);
    }
  }
};
export const goTab = (tab: FeedTab) =>
  change(s => {
    farmFolder(s);
    s.tab = tab;
  });

/* ── Setup ── */
export const setSpecies = (sp: Sp) =>
  edit((o, s) => {
    if (o.sp !== sp) {
      s.f = Object.assign(E.newFormula(s.lib, sp, E.BREEDS[sp][0].id, E.PHASE_ORDER[sp][0]), {farm: o.farm, shed: o.shed, batch: o.batch});
      s.fd = {};
      s.customPhase = null;
    }
  });

const dropFlock = (f: Formula) => {
  delete f.specBase;
  delete f.specSrc;
};
/** Specs for the ages or dates typed on Setup. Returns why it could not, or null. */
const rangeSpecs = (f: Formula): string | null => {
  const a = E.rangeAges(f);
  if (!a) {
    return f.range.mode === 'date' ? 'Enter the placement date and both feeding dates' : 'Enter the from and to ages';
  }
  if (a.a < 0 || a.b > E.AGE_MAX[f.sp]) {
    return `Ages run from 0 to ${E.AGE_MAX[f.sp]} ${E.AGE_UNIT[f.sp]}`;
  }
  const mid = E.phaseAt(f.sp, (a.a + a.b) / 2);
  f.spec = E.specForRange(f.sp, f.breed, a.a, a.b);
  f.basePhase = mid;
  f.stage = E.PHASES[mid].stage;
  f.phase = 'custom';
  dropFlock(f);
  const label = E.rangeLabel(f);
  f.customLabel = `${label}${f.range.mode === 'date' ? ` (${E.dLabel(f.range.dFrom)} – ${E.dLabel(f.range.dTo)})` : ''}, intake-weighted`;
  f.name = `${breedName(f)} ${label[0].toUpperCase()}${label.slice(1)}`.trim();
  return null;
};
export const takeRange = () =>
  edit(f => {
    const why = rangeSpecs(f);
    say(why ?? `Specs set for ${E.rangeLabel(f)}`, why ? 'error' : 'ok');
  });

export const setBreed = (breed: string) =>
  edit(f => {
    f.breed = breed;
    if (f.range.mode !== 'phase' && E.rangeAges(f)) {
      rangeSpecs(f);
    } else if (f.phase !== 'custom') {
      f.spec = E.breedSpec(f.phase, breed);
      f.intakeAdj = false;
      dropFlock(f);
      f.name = `${breedName(f)} ${phaseLabel(f)}`.trim();
    }
    say('Breed specs loaded');
  });

export const setPhase = (phase: string) =>
  edit((o, s) => {
    const n = E.newFormula(s.lib, o.sp, o.breed, phase);
    const {enz, add, note, tons, farm, shed, batch, priceSpec, noRaise, id} = o;
    Object.assign(n, {enz, add, note, tons, farm, shed, batch, priceSpec, noRaise, id});
    E.applyForm(n, o.form);
    n.range = {...o.range, mode: 'phase'};
    ensure(n, s.lib);
    s.f = n;
    s.customPhase = null;
  });

export const setRangeMode = (mode: Formula['range']['mode']) => {
  if (mode === 'phase' && S.f.phase === 'custom' && S.f.basePhase) {
    setPhase(S.f.basePhase);
  } else {
    change(s => (s.f.range.mode = mode));
  }
};
export const takeNeed = () =>
  edit((f, s) => {
    const a = E.rangeAges(f);
    if (a) {
      f.tons = +E.feedNeedT(f.sp, a.a, a.b, s.flock).toFixed(2);
    }
  });
export const setForm = (form: Form) => edit(f => E.applyForm(f, form));
export const adjustIntake = (g: Bound) =>
  edit(f => {
    const ref = f.phase === 'custom' ? undefined : E.PHASES[f.phase].intake;
    if (!g || g <= 20 || !ref) {
      say('Enter intake in g/bird/day', 'error');
      return;
    }
    f.spec = E.scaleForIntake(E.breedSpec(f.phase, f.breed), ref, g);
    f.intake = g;
    f.intakeAdj = true;
    say(`Specs adjusted to ${g} g/day`);
  });

export const openCustomPhase = () =>
  change(s => {
    const a = E.rangeAges(s.f);
    s.customPhase = s.customPhase ? null : {name: 'Custom phase', from: a?.a ?? null, to: a?.b ?? null, start: 'blend', copy: E.PHASE_ORDER[s.f.sp][0]};
  });
export const takeCustomPhase = () =>
  edit((f, s) => {
    const c = s.customPhase;
    if (!c) {
      return;
    }
    if (!c.name.trim()) {
      say('Name the phase', 'error');
      return;
    }
    if (c.start === 'blend') {
      if (!E.isNum(c.from) || !E.isNum(c.to)) {
        say('Enter the from and to ages', 'error');
        return;
      }
      const a = Math.min(c.from, c.to);
      const b = Math.max(c.from, c.to);
      if (a < 0 || b > E.AGE_MAX[f.sp]) {
        say(`Ages run from 0 to ${E.AGE_MAX[f.sp]} ${E.AGE_UNIT[f.sp]}`, 'error');
        return;
      }
      f.spec = E.specForRange(f.sp, f.breed, a, b);
      f.basePhase = E.phaseAt(f.sp, (a + b) / 2);
    } else if (c.start === 'copy') {
      f.spec = E.breedSpec(c.copy, f.breed);
      f.basePhase = c.copy;
    } else if (f.phase !== 'custom') {
      f.basePhase = f.phase;
    }
    f.stage = E.PHASES[f.basePhase ?? E.PHASE_ORDER[f.sp][0]].stage;
    f.phase = 'custom';
    f.customLabel = c.name.trim();
    dropFlock(f);
    f.name = `${breedName(f)} ${c.name.trim()}`.trim();
    s.customPhase = null;
    say('Custom phase set: edit its specs on the Specs tab');
  });

/* ── Flock data ── */
export const flockAdjust = (): FlockAdjust => {
  const fd = {...S.fd};
  if (!E.isNum(fd.formCp) && solved()) {
    fd.formCp = S.res.nut.cp;
  }
  return E.adjustForFlock(S.f, S.f.specBase ?? S.f.spec, fd);
};
export const readFlock = (name: string, text: string) => {
  const p = E.parseFlockText(text);
  const n = Object.keys(p.fields).length;
  if (!n) {
    say(`No flock values found in ${name}`, 'error');
    return;
  }
  change(s => {
    Object.assign(s.fd, p.fields);
    s.fdNotes = p.notes.concat(s.fdNotes).slice(0, 6);
    s.fdFiles.unshift({name, n});
  });
  say(`${n} values read`);
};
export const applyFlock = () => {
  const a = flockAdjust();
  edit(f => {
    f.specBase ??= E.clone(f.spec);
    f.spec = a.spec;
    f.specSrc = null;
    f.specSrc = `${specSource(f)}, adjusted for flock data`;
  });
  say(`${a.changes.length} spec changes applied`);
};
export const undoFlock = () =>
  edit(f => {
    if (f.specBase) {
      f.spec = f.specBase;
      dropFlock(f);
    }
  });
export const addSuggested = () => {
  const a = flockAdjust();
  let n = 0;
  edit(f => {
    a.suggest.forEach(sku => {
      const p = E.mkt(sku);
      if (p?.cat === 'Enzyme' && !f.enz.some(e => e.sku === sku)) {
        f.enz.push(E.enzFromProduct(p));
        n++;
      } else if (p && p.cat !== 'Enzyme' && !f.add.some(x => x.sku === sku)) {
        f.add.push(E.addFromProduct(p));
        n++;
      }
    });
    a.advice.forEach(x => {
      if (x.ing && f.ing[x.ing] && !f.ing[x.ing].on) {
        f.ing[x.ing].on = true;
        n++;
      }
    });
  });
  say(n ? `${n} suggestions added` : 'Suggestions are already in the formula');
};

/* ── Ingredients ── */
export const setIng = (id: string, p: Partial<Formula['ing'][string]>) => edit(f => Object.assign(f.ing[id], p, p.on === false ? {lock: null} : null));
export const setPrice = (id: string, v: Bound) => edit(() => Object.assign(ing(id) ?? {}, {price: v ?? 0}));
export const toggleLock = (id: string) => {
  const o = S.f.ing[id];
  if (E.isNum(o.lock)) {
    setIng(id, {lock: null});
    say(`${ingName(id)} unlocked`);
  } else {
    const at = +(solved() ? S.res.x[id] ?? 0 : o.min).toFixed(3);
    setIng(id, {lock: at, on: true});
    say(`${ingName(id)} locked at ${E.fx(at, 3)}%`);
  }
};
export const setValue = (id: string, k: string, v: Bound) =>
  edit(() => {
    const g = ing(id);
    if (g) {
      g.v[k] = v ?? 0;
      g.v.deb = E.debOf(g.v);
      g.src = g.src === 'FarmX reference' ? 'Edited' : g.src;
      g.updated = E.today();
    }
  });
/** A reference ingredient goes back to its table values; an added lot is removed. */
export const resetIng = (id: string) =>
  edit((f, s) => {
    const g = ing(id);
    if (g && E.baseIng(id)) {
      Object.assign(g, {v: E.baseIng(id).v, src: 'FarmX reference'});
      say('Reference values restored');
    } else {
      s.lib = s.lib.filter(x => x.id !== id);
      s.man.rows = s.man.rows.filter(r => r.id !== id);
      delete f.ing[id];
    }
  });
const addLot = (s: FeedState, base: Ing, v: Values, name: string, price: Bound, src: string) => {
  const parent = base.refOf ?? E.refId(base.id);
  const id = `${parent}_${E.uid()}`;
  s.lib.splice(s.lib.indexOf(base) + 1, 0, {id, name, grp: base.grp, price: price ?? base.price, stock: 0, v, src, refOf: parent, updated: E.today()});
  s.f.ing[id] = {on: true, min: 0, max: s.f.ing[base.id]?.max ?? 100};
  if (s.f.ing[base.id]) {
    s.f.ing[base.id].on = false;
  }
};
export const openNewIng = () =>
  change(s => (s.newIng = s.newIng ? null : {name: '', grp: 'Plant protein', price: null, max: 10, v: Object.fromEntries(E.NUT.filter(n => !n.derived).map(n => [n.k, 0]))}));
export const saveNewIng = () =>
  edit((f, s) => {
    const n = s.newIng;
    if (!n?.name.trim()) {
      say('Enter a name', 'error');
      return;
    }
    const id = `c_${E.uid()}`;
    s.lib.push({id, name: n.name.trim(), grp: n.grp, price: n.price ?? 0, stock: 0, v: {...n.v, deb: E.debOf(n.v)}, src: 'Custom', updated: E.today(), maxDefault: n.max ?? 100});
    f.ing[id] = {on: true, min: 0, max: n.max ?? 100};
    s.newIng = null;
    say(`${n.name} added and switched on`);
  });

export const readLab = (file: string, text: string) =>
  change(s => {
    const p = E.parseLabText(text);
    if (!Object.keys(p.values).length) {
      s.lab = null;
      s.labErr = 'No ingredient results were found. Check that it is a feed or ingredient analysis report.';
      return;
    }
    const target = E.matchIng(p.sample, s.lib) ?? 'maize';
    const g = ing(target);
    s.labErr = '';
    s.lab = {...p, file, sel: Object.fromEntries(Object.keys(p.values).map(k => [k, true])), target, mode: 'lot', scaleAA: true, estME: true, price: g?.price ?? null, lotName: `${g?.name} (lot ${p.report || p.date || E.localISO()})`};
  });
export const applyLab = () =>
  edit((_f, s) => {
    const l = s.lab;
    const base = l && ing(l.target);
    if (!l || !base) {
      return;
    }
    const got = Object.fromEntries(Object.entries(l.values).filter(([k]) => l.sel[k]));
    if (!Object.keys(got).length) {
      say('Tick at least one value', 'error');
      return;
    }
    const v: Values = {...base.v, ...got};
    if (l.scaleAA && 'cp' in got && !E.AA.some(k => k in got) && base.v.cp) {
      E.AA.forEach(k => (v[k] = +((base.v[k] * got.cp) / base.v.cp).toFixed(3)));
    }
    if (l.estME && !('me' in got) && ['cp', 'ee', 'starch', 'sugar'].some(k => k in got)) {
      const was = E.EQUATIONS.wpsa.f(base.v);
      v.me = base.v.me && was > 0 ? Math.round((base.v.me * E.EQUATIONS.wpsa.f(v)) / was) : v.me;
    }
    v.deb = E.debOf(v);
    const src = ['Lab report', l.lab, l.report, l.date].filter(Boolean).join(', ');
    if (l.mode === 'update') {
      Object.assign(base, {v, src, updated: E.today()});
      say(`${base.name} updated from the report`);
    } else {
      addLot(s, base, v, l.lotName.trim() || `${base.name} lot`, l.price, src);
      say(`${l.lotName} added and used in place of ${base.name}`);
    }
    s.lab = null;
  });
export const scanNir = () =>
  change(s => {
    const g = ing(s.nir.target);
    if (g) {
      s.nir.prev = E.lotFromReport(g, E.simulateReading(g), 'wpsa');
    }
  });
export const applyNir = (how: 'lot' | 'update') =>
  edit((_f, s) => {
    const g = ing(s.nir.target);
    if (!g || !s.nir.prev) {
      return;
    }
    if (how === 'update') {
      Object.assign(g, {v: s.nir.prev, src: 'NIR scan (demo)', updated: E.today()});
    } else {
      addLot(s, g, s.nir.prev, `${g.name} (NIR demo ${E.localISO()})`, g.price, 'NIR scan (demo)');
    }
    s.nir.prev = null;
    say('NIR reading added (demo)');
  });

/* ── Specs ── */
export const setSpec = (k: string, j: 0 | 1, v: Bound) => edit(f => ((f.spec[k] ??= [null, null])[j] = v));
export const reloadSpecs = () =>
  edit(f => {
    if (f.range.mode !== 'phase' && E.rangeAges(f)) {
      rangeSpecs(f);
    } else if (f.phase === 'custom') {
      say('Pick a phase on Setup first', 'error');
      return;
    } else {
      f.spec = E.breedSpec(f.phase, f.breed);
      f.intakeAdj = false;
      dropFlock(f);
    }
    say('Breed specs reloaded');
  });
export const saveSpecs = () =>
  edit((f, s) => {
    const name = `${f.name} (custom ${s.customSpecs.length + 1})`;
    const stage = E.stageOf(f);
    s.customSpecs.push({name, spec: E.clone(f.spec), ratios: E.clone(f.ratios), stage});
    Object.assign(f, {basePhase: f.phase === 'custom' ? f.basePhase : f.phase, phase: 'custom', stage, customLabel: name});
    say(`Spec saved as ${name}`);
  });
export const takeSaved = (i: number) =>
  edit((f, s) => {
    const c = s.customSpecs[i];
    Object.assign(f, {spec: E.clone(c.spec), ratios: E.clone(c.ratios), phase: 'custom', stage: c.stage, customLabel: c.name});
    dropFlock(f);
  });
export const readManual = (file: string, text: string, col = 1) =>
  change(s => {
    const spec = E.parseManualText(text, col);
    const ok = Object.keys(spec).length > 0;
    s.manual = ok ? {file, text, col, spec} : null;
    s.manualErr = ok ? '' : 'No nutrient rows were found. Try another page of the manual, or enter the values on the table below.';
  });
export const applyManual = () =>
  edit((f, s) => {
    const m = s.manual;
    if (!m) {
      return;
    }
    Object.entries(m.spec).forEach(([k, v]) => (f.spec[k] = [v[0], v[1]]));
    f.stage = E.stageOf(f);
    f.basePhase = f.phase === 'custom' ? f.basePhase : f.phase;
    dropFlock(f);
    Object.assign(f, {phase: 'custom', customLabel: `breed manual import (${m.file})`, specSrc: `${breedName(f) || 'Generic'}, imported from breed manual: ${m.file}`});
    s.manual = null;
    say(`${Object.keys(m.spec).length} specs imported`);
  });

/* ── Enzymes and additives ── */
export const addProduct = (sku: string) =>
  edit(f => {
    const p = E.mkt(sku);
    if (!p) {
      return;
    }
    if (p.cat === 'Enzyme') {
      f.enz.push(E.enzFromProduct(p));
    } else {
      f.add.push(E.addFromProduct(p));
    }
    say(`${p.n} added with the dose from its description`);
  });

/* ── Solve, check, decide ── */
export const openCheck = () => {
  const r = E.solveFormula(S.f, S.lib, {noElastic: true});
  if (r.status === 'optimal') {
    change(s => (s.feasible = r));
    return;
  }
  change(s => {
    s.feasible = null;
    s.dec = {d: null, lim: {}, nut: {}, pick: [], srcK: null, note: '', price: null};
  });
  // The search tries every ingredient: let the "working" card draw first.
  setTimeout(
    () =>
      change(s => {
        if (!s.dec) {
          return;
        }
        const d = E.diagnose(s.f, s.lib);
        s.dec.d = d;
        s.dec.srcK = d.unmet[0]?.k ?? null;
        d.lim.forEach(x => ((s.dec as DecisionCard).lim[limKey(x)] = {ch: d.limOnly ? 'raise' : 'keep', v: E.roundOut(x.to, x.t, 1)}));
      }),
    60,
  );
};
export const limKey = (x: {id?: string; g?: string; t: string}) => `${x.id ?? x.g}${x.t}`;
export const optimise = () => {
  edit(() => undefined);
  if (!solved()) {
    openCheck();
    return;
  }
  goTab('result');
  say(`Optimised: ${E.inr(S.res.cost / 1000)}/kg`);
};
const log = (f: Formula, what: string, from: Bound, to: Bound, note: string) => f.decisions.push({date: E.today(), what, from, to, note});
const setLimit = (f: Formula, x: {id?: string; g?: string; t: 'min' | 'max'; label: string; from: number}, v: number, note: string) => {
  if (x.id) {
    f.ing[x.id][x.t] = Math.max(0, v);
  } else if (x.g) {
    f.groups[x.g][x.t === 'min' ? 0 : 1] = v;
  }
  log(f, x.label, x.from, v, note);
};
const settle = () => {
  if (solved()) {
    change(s => {
      s.dec = null;
      s.tab = 'result';
    });
    say(`Optimised: ${E.inr(S.res.cost / 1000)}/kg`);
  } else {
    openCheck();
    say('Still not feasible: decide the remaining items', 'error');
  }
};
export const applyDecisions = () => {
  const c = S.dec;
  const d = c?.d;
  if (!c || !d) {
    return;
  }
  edit((f, s) => {
    d.lim.forEach(x => {
      const pick = c.lim[limKey(x)];
      if (pick && pick.ch !== 'keep' && E.isNum(pick.v)) {
        setLimit(f, x, pick.v, c.note);
      }
    });
    d.unmet.forEach(u => {
      const text = c.nut[u.k + u.t] ?? '';
      const p = E.parseRelax(text, u);
      if (!p.keep) {
        f.spec[u.k][u.t === 'min' ? 0 : 1] = p.to ?? null;
        log(f, u.label, u.from, p.to ?? null, [text, c.note].filter(Boolean).join(' · '));
      }
    });
    c.pick.forEach(id => {
      const g = s.lib.find(x => x.id === id);
      const incl = Object.values(d.sources).flat().find(x => x.id === id)?.incl ?? 0;
      if (g) {
        f.ing[id] = {on: true, min: 0, max: Math.max(E.defaultMax(f, g), Math.ceil(incl * 100) / 100), lock: null};
        log(f, `Added source ${g.name}`, null, null, c.note);
      }
    });
    if (E.isNum(c.price) && c.price > 0) {
      log(f, 'Price ceiling (₹/kg)', f.priceSpec[1], c.price, c.note);
      f.priceSpec[1] = c.price;
    }
  });
  settle();
};
export const applyBest = () => {
  const best = S.dec?.d?.best;
  if (!best) {
    say('Set a higher price ceiling first', 'error');
    return;
  }
  edit(f =>
    best.breaks.forEach(x => {
      if (x.id || x.g) {
        setLimit(f, x, E.roundOut(x.to, x.t, 2), 'best possible');
      } else if (x.k) {
        const v = E.roundOut(x.to, x.t, E.NUTMAP[x.k].d);
        f.spec[x.k][x.t === 'min' ? 0 : 1] = v;
        log(f, x.label, x.from, v, 'best possible');
      } else if (x.ratio) {
        const {num, den} = x.ratio;
        f.ratios.filter(q => q.num === num && q.den === den).forEach(q => (q.on = false));
        log(f, x.label, x.from, null, 'best possible: ratio switched off');
      }
    }),
  );
  settle();
};
export const runSensitivity = () => change(s => (s.sens = E.sensitivity(s.f, s.lib)));

/* ── Saved and ready-made formulas ── */
export const fromGallery = (i: number): Formula => {
  const g = E.GALLERY[i];
  const f = E.newFormula(S.lib, g.sp, g.breed, g.phase);
  // The mix is ready-made; the farm it is for stays.
  Object.assign(f, {name: g.name, farm: S.f.farm, shed: S.f.shed, batch: S.f.batch});
  g.mod.on?.forEach(id => f.ing[id] && (f.ing[id].on = true));
  g.mod.off?.forEach(id => f.ing[id] && (f.ing[id].on = false));
  Object.entries(g.mod.max ?? {}).forEach(([id, v]) => f.ing[id] && (f.ing[id].max = v));
  Object.entries(g.mod.min ?? {}).forEach(([id, v]) => f.ing[id] && Object.assign(f.ing[id], {min: v, on: true, max: Math.max(f.ing[id].max, v)}));
  g.mod.enz?.forEach(id => {
    const p = E.mkt(E.ENZ_SKU[id]);
    if (p && !f.enz.some(e => e.sku === p.sku)) {
      f.enz.push(E.enzFromProduct(p));
    }
  });
  return f;
};
export const takeFormula = (f: Formula, tab: FeedTab = 'result') =>
  edit((_o, s) => {
    s.f = {...E.clone(f), id: E.uid()};
    ensure(s.f, s.lib);
    s.tab = tab;
  });
export const openSave = (hand = false) => change(s => (s.save = {id: null, hand, name: s.f.name, farm: s.f.farm, sub: s.f.shed}));
export const openMove = (m: Saved) => change(s => (s.save = {id: m.id, hand: !!m.man, name: m.name, farm: m.farm, sub: m.sub}));
export const applySave = () => {
  const c = S.save;
  if (!c?.name.trim() || !c.farm.trim()) {
    say(c?.name.trim() ? 'Enter the farm name' : 'Name the formula', 'error');
    return;
  }
  const hand = c.hand && !c.id ? manResult() : null;
  change(s => {
    const at = place(s, c.farm, c.sub);
    const name = freeName(s.my, at, c.name, c.id ?? undefined);
    const old = s.my.find(m => m.id === c.id);
    if (old) {
      Object.assign(old, {...at, name});
      Object.assign(old.f, {farm: at.farm, name});
    } else {
      Object.assign(s.f, {farm: at.farm, name});
      s.my.unshift({id: E.uid(), name, ...at, f: E.clone(s.f), ...(hand ? {man: E.clone(s.man.rows)} : null), date: E.today(), cost: hand ? hand.cost / 1000 : solved() ? s.res.cost / 1000 : null});
    }
    s.at = at;
    s.save = null;
    say(`${old ? 'Moved to' : 'Saved in'} ${pathText(at)}`);
  });
};
export const openFolder = (at: FeedState['at']) => change(s => (s.at = at));
/** Makes the folder and opens it. */
export const addFolder = (farm: string, sub = '') => change(s => (s.at = place(s, farm, sub)));
export const removeFolder = (p: Place) =>
  change(s => {
    if (dropFolder(s, p.farm, p.sub)) {
      s.at = p.sub ? {farm: p.farm, sub: ''} : null;
    } else {
      say('Move or delete the formulas in it first', 'error');
    }
  });
/** A new formula for this farm, from Setup on. */
export const startFor = (p: Place) =>
  change(s => {
    Object.assign(s.f, {farm: p.farm === NO_FARM ? '' : p.farm, shed: p.sub});
    s.tab = 'setup';
  });
export const openSaved = (m: Saved) => (m.man ? manLoad(m.f, m.man) : takeFormula(m.f));
/** Where a formula with this farm and shed will be saved. */
export const willSaveIn = (p: Place) => {
  const dir = S.dirs.find(d => sameName(d.farm, p.farm));
  return pathText({farm: dir?.farm ?? (p.farm.trim() || NO_FARM), sub: dir?.subs.find(x => sameName(x, p.sub)) ?? p.sub.trim()});
};

/* ── Quick formulation ── */
const fixedPct = () => E.modelVars(S.f, S.lib).filter(v => v.kind !== 'ing').reduce((n, v) => n + v.min, 0);
const balance = (s: FeedState) => {
  const {rows, auto, fill} = s.man;
  const row = auto ? rows.find(r => r.id === fill && !r.lock) : undefined;
  if (row) {
    row.pct = +Math.max(0, 100 - fixedPct() - rows.reduce((n, r) => n + (r === row ? 0 : r.pct), 0)).toFixed(4);
  }
};
export const editMan = (fn: (m: FeedState['man'], s: FeedState) => void) =>
  change(s => {
    fn(s.man, s);
    balance(s);
  });
export const manResult = () => E.manualResult(S.f, S.lib, S.man.rows);
export const manWarnings = (r: Result) => E.warningsFor(S.f, r, S.lib).concat(E.formWarnings(S.f, r));
const rowsOf = (r: Result): ManRow[] => r.items.filter(i => i.kind === 'ing').map(i => ({id: i.id, pct: +i.pct.toFixed(4), lock: E.isNum(S.f.ing[i.id]?.lock)}));
export const manFromResult = () => {
  if (!solved()) {
    say('Optimise first', 'error');
    return;
  }
  editMan((m, s) => {
    m.rows = rowsOf(s.res);
    m.fill = m.rows[0]?.id ?? 'maize';
  });
};
export const manFromOn = () =>
  editMan((m, s) => {
    m.rows = s.lib.filter(g => s.f.ing[g.id]?.on && g.grp !== 'Premix').map(g => ({id: g.id, pct: 0, lock: false}));
    m.fill = m.rows.some(r => r.id === 'maize') ? 'maize' : m.rows[0]?.id ?? '';
  });
export const manLoad = (f: Formula, saved?: ManRow[]) => {
  const r = saved ? null : E.solveFormula(f, S.lib, {noElastic: true});
  if (r && r.status !== 'optimal') {
    say('That formula is not feasible at today’s prices', 'error');
    return;
  }
  takeFormula(f, 'quick');
  editMan(m => {
    m.rows = saved ? E.clone(saved) : r ? rowsOf(r).map(x => ({...x, lock: false})) : [];
    m.fill = m.rows[0]?.id ?? '';
  });
};
export const readFormula = (file: string, text: string) => {
  const p = E.parseFormulaText(text, S.lib);
  if (!p.rows.length) {
    say('No ingredient lines found', 'error');
    return;
  }
  change(s => (s.man.imp = {...p, file}));
};
export const takeImport = () =>
  editMan(m => {
    const rows = (m.imp?.rows ?? []).filter(r => r.id && ing(r.id)?.grp !== 'Premix');
    const sum: Record<string, number> = {};
    rows.forEach(r => (sum[r.id as string] = (sum[r.id as string] ?? 0) + r.pct));
    Object.assign(m, {rows: Object.entries(sum).map(([id, pct]) => ({id, pct: +pct.toFixed(4), lock: false})), auto: false, imp: null});
    m.fill = m.rows[0]?.id ?? '';
    say(`${m.rows.length} ingredients loaded`);
  });
export const optimiseMan = () => {
  const f = E.clone(S.f);
  Object.values(f.ing).forEach(o => Object.assign(o, {on: false, lock: null}));
  S.man.rows.forEach(r => (f.ing[r.id] = {...f.ing[r.id], on: true, lock: r.lock ? r.pct : null}));
  const r = E.solveFormula(f, S.lib, {noElastic: true});
  if (r.status !== 'optimal') {
    say('No mix of these rows meets every spec. Unlock rows or add ingredients.', 'error');
    return;
  }
  editMan(m => {
    m.rows.forEach(x => (x.pct = +(r.x[x.id] ?? 0).toFixed(4)));
    m.auto = false;
  });
  say(`Unlocked rows optimised: ${E.inr(r.cost / 1000)}/kg`);
};

/* ── Exports ── */
const ORDER = ['Cereal', 'Cereal by-product', 'Plant protein', 'Animal protein', 'Mineral', 'Amino acid', 'Premix', 'Enzyme', 'Additive', 'Supplement', 'Therapeutic', 'Oil & fat'];
export const mixing = (r: Result) => r.items.slice().sort((a, b) => ORDER.indexOf(a.grp) - ORDER.indexOf(b.grp) || b.pct - a.pct);
const line = (cells: (string | number | null | undefined)[]) => cells.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',');
export const batchCsv = (r: Result, warn: Warn[]): string => {
  const {f, mixer} = S;
  return [
    ['FarmX feed formula'], ['Formula', f.name], ['Farm', `${f.farm} · ${f.shed}`], ['Specification', specSource(f)], ['Feed form', E.FORMS[f.form].label], ['Batch (kg)', mixer], ['Cost (₹/kg)', (r.cost / 1000).toFixed(2)], ['Date', E.today()], [],
    ['Step', 'Ingredient', 'Group', 'Inclusion %', 'kg per batch', 'Hand-add'],
    ...mixing(r).map((i, n) => [n + 1, i.name, i.grp, i.pct.toFixed(4), ((i.pct * mixer) / 100).toFixed(3), i.pct < 1 ? 'yes' : '']),
    [], ['Nutrient', 'Unit', 'Formula', 'Min', 'Max'],
    ...E.NUT.map(n => [n.n, n.u, r.nut[n.k].toFixed(n.d), f.spec[n.k]?.[0], f.spec[n.k]?.[1]]),
    [], ['Checks'], ...warn.map(w => [w.type, w.text]),
    [], ['Decisions by the veterinarian', 'From', 'To', 'Date', 'Note'], ...f.decisions.map(x => [x.what, x.from, x.to, x.date, x.note]),
  ].map(line).join('\n');
};
export const formulaText = (r: Result) => `${S.f.name} · ${E.FORMS[S.f.form].label} · ${E.inr(r.cost / 1000)}/kg\n${r.items.map(i => `${i.name}\t${E.fx(i.pct, i.pct < 1 ? 3 : 2)}%`).join('\n')}`;
export const fileName = () => `${S.f.name.replace(/[^\w]+/g, '_')}_batch.csv`;
