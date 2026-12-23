export type Sp = 'broiler' | 'layer' | 'breeder';
export type Bound = number | null;
export type Spec = Record<string, [Bound, Bound]>;
export type Values = Record<string, number>;
export interface Nut {k: string; n: string; u: string; d: number; g: string; derived?: boolean; tox?: boolean}
export interface Ing {id: string; name: string; grp: string; price: number; stock: number; v: Values; src: string; refOf?: string; updated?: string; maxDefault?: number}
export interface IngUse {on: boolean; min: number; max: number; lock?: Bound}
export interface Ratio {num: string; den: string; min: Bound; max: Bound; on: boolean}
export interface Enz {id: string; sku: string; n: string; kind: string; ref: number; dose: number; price: number; cons: number; on: boolean; m: Values; m0: Values; read: string | null; readNote: string; custom?: boolean}
export interface Add {uid: string; sku: string; n: string; cat: string; dose: number; unit: string; days: number; wd: Bound; price: number; binder?: boolean; read: string | null; readNote: string}
export interface Range {mode: 'phase' | 'age' | 'date'; from: Bound; to: Bound; placed: string; dFrom: string; dTo: string}
export interface Decision {date: string; what: string; from: Bound; to: Bound; note: string}
export type Form = 'mash' | 'crumble';
export interface Formula {
  id: string; name: string; sp: Sp; breed: string; phase: string; stage: string; basePhase?: string; customLabel?: string;
  intake: Bound; intakeAdj?: boolean; ing: Record<string, IngUse>; spec: Spec; specBase?: Spec; specSrc?: string | null; ratios: Ratio[];
  groups: Record<string, [Bound, Bound]>; enz: Enz[]; add: Add[]; tons: number; note: string; form: Form; range: Range;
  farm: string; shed: string; batch: string; priceSpec: [Bound, Bound]; noRaise: Record<string, boolean>; decisions: Decision[];
}
export interface Item {id: string; name: string; grp: string; kind: 'ing' | 'enz' | 'add'; pct: number; price: number}
export interface ModelVar {id: string; name: string; grp: string; price: number; min: number; max: number; v: Values; kind: 'ing' | 'enz' | 'add'}
export interface Break {label: string; k?: string; id?: string; g?: string; ing?: boolean; price?: boolean; ratio?: Ratio; t: 'min' | 'max'; unit: string; from: number; to: number}
export interface Result {
  status: 'optimal' | 'infeasible' | 'manual' | 'unbounded'; vars: ModelVar[]; x: Values; nut: Values; cost: number; items: Item[];
  binding: Record<string, 'min' | 'max'>; atLim: Record<string, 'min' | 'max'>; priceBind: 'min' | 'max' | null; relax?: Break[]; hard?: boolean; total: number;
}
export interface Warn {lvl: 'red' | 'amber'; type: string; text: string}
export interface Unmet extends Break {k: string; at: number; best: number}
export interface Source {id: string; name: string; grp: string; price: number; content: number; incl: number; impact: number; feed: number; fixes: boolean; fixesAll: boolean; rest: string[]}
export interface Diagnosis {limOnly: boolean; specOnly: boolean; lim: Break[]; unmet: Unmet[]; best: {cost: number; breaks: Break[]} | null; price: {need: number; ceiling: number} | null; sources: Record<string, Source[]>}
export interface Relax {keep?: boolean; bad?: boolean; to?: Bound; how?: string}
export interface Product {sku: string; cat: string; kind?: string; n: string; seller: string; pack: string; price: number; desc: string; rx?: boolean; mdose?: number}
export interface FlockData {[k: string]: number | string | null | undefined}
export interface FlockAdjust {spec: Spec; changes: {k: string; j: 0 | 1; from: Bound; to: number; why: string}[]; advice: {t: string; d: string; ing?: string}[]; suggest: string[]; thi: number | null; heat: {lvl: number; n: string} | null; stdIntake: number | null; stdBw: number | null; age: number | null}
export interface LabRead {values: Values; sample: string; lab: string; report: string; date: string}
export interface FormulaRead {rows: {raw: string; v: number; id: string | null; pct: number}[]; basis: string; total: number}
export interface Sensitivity {nut: {k: string; t: 'min' | 'max'; val: number; step: number; d: number | null}[]; lim: {id: string; name: string; t: 'min' | 'max'; val: number; rec: number | null; d: number | null}[]; ing: {id: string; name: string; used: boolean; pct: number; price: number; lo?: number; hi?: number | null; enterAt?: number | null}[]}
export interface Gallery {name: string; sp: Sp; breed: string; phase: string; tag: string; mod: {on?: string[]; off?: string[]; min?: Values; max?: Values; enz?: string[]}}
export type Curve = [number, number][];

export const NUT: Nut[];
export const NUTMAP: Record<string, Nut>;
export const TOX: string[];
export const AA: string[];
export const MYCO: Record<string, Values>;
export const MYCO_NOTE: string;
export const PHASES: Record<string, {label: string; sp: Sp; stage: string; age: string; mid: number; intake?: number; spec: Spec}>;
export const PHASE_ORDER: Record<Sp, string[]>;
export const EXTRA_PHASES: Record<Sp, string[]>;
export const AGE_UNIT: Record<Sp, string>;
export const AGE_MAX: Record<Sp, number>;
export const BREEDS: Record<Sp, {id: string; n: string}[]>;
export const BANNED: RegExp[];
export const GALLERY: Gallery[];
export const EQUATIONS: Record<string, {n: string; f: (v: Values) => number; txt: string}>;
export const MARKET: Product[];
export const ENZ_KINDS: Record<string, string>;
export const ENZ_SKU: Record<string, string>;
export const FORMS: Record<Form, {label: string; oilMax: number; notes: string[]}>;
export const NIR_DEVICES: {id: string; n: string; link: string}[];
export const SAMPLES: Record<'lab' | 'manual' | 'bw' | 'climate' | 'perf' | 'formula', string>;
export const CURVES: Record<Sp, {intake: Curve; bw: Curve; fcr?: Curve; ep?: Curve; ew?: Curve}>;
export function breedSrc(breed: string, phase: string): {manual: boolean; stand?: boolean; src: string; man: string};
export function clone<T>(o: T): T;
export function isNum(v: unknown): v is number;
export function uid(): string;
export function baseIng(id: string): Ing;
export function mkLib(): Ing[];
export function findBreed(id: string): {id: string; n: string} | null;
export function stageOf(f: Formula): string;
export function refId(id: string): string;
export function recFor(f: Formula, id: string): number | null;
export function recWhy(id: string): string;
export function breedSpec(phase: string, breed: string): Spec;
export function defaultMax(f: Formula, g: Ing): number;
export function scaleForIntake(spec: Spec, ref: number, intake: number): Spec;
export function newFormula(lib: Ing[], sp: Sp, breed: string, phase: string): Formula;
export function modelVars(f: Formula, lib: Ing[]): ModelVar[];
export function solveFormula(f: Formula, lib: Ing[], opts?: {noElastic?: boolean}): Result;
export function warningsFor(f: Formula, r: Result, lib: Ing[]): Warn[];
export function mycoReport(f: Formula, r: Result, lib: Ing[]): {rows: {k: string; name: string; level: number; limit: number; ratio: number; contrib: {name: string; ppb: number}[]}[]; index: number; max: number; binder: boolean};
export function sensitivity(f: Formula, lib: Ing[]): Sensitivity | null;
export function lotFromReport(base: Ing, rep: Values, eq: string): Values;
export function simulateReading(base: Ing): Values;
export function manualResult(f: Formula, lib: Ing[], rows: {id: string; pct: number}[]): Result;
export function specStatus(f: Formula, r: Result): {k: string; n: Nut; v: number; min: Bound; max: Bound; st: 'ok' | 'lo' | 'hi'; gap: number}[];
export function contribution(r: Result, k: string): {id: string; name: string; pct: number; c: number; share: number}[];
export function cDec(k: string): number;
export function diagnose(f: Formula, lib: Ing[]): Diagnosis;
export function parseRelax(text: string, u: Unmet): Relax;
export function roundOut(v: number, t: string, d: number): number;
export function mkt(sku: string): Product | undefined;
export function parseDose(desc: string, name?: string): {gpt: number; read: string; note?: string} | null;
export function enzFromProduct(p: Product): Enz;
export function addFromProduct(p: Product): Add;
export function searchMarket(q: string, cats?: string[]): Product[];
export function fx(v: unknown, d?: number): string;
export function inr(v: unknown): string;
export function nfmt(k: string, v: Bound | undefined): string;
export function kgFmt(kg: number): string;
export function localISO(d?: Date): string;
export function parseISO(s: string): Date | null;
export function today(): string;
export function dLabel(s: string): string;
export function curveAt(t: Curve | undefined, x: number): number | null;
export function phaseAt(sp: Sp, age: number): string;
export function phasesInRange(sp: Sp, a: number, b: number): string[];
export function ageOn(sp: Sp, placed: string, date: string): number | null;
export function rangeAges(f: Formula): {a: number; b: number} | null;
export function specForRange(sp: Sp, breed: string, a: number, b: number): Spec;
export function feedNeedT(sp: Sp, a: number, b: number, birds: number): number;
export function rangeLabel(f: Formula): string;
export function applyForm(f: Formula, form: Form): void;
export function formWarnings(f: Formula, r: Result): Warn[];
export function isCostIng(f: Formula, g: Ing): boolean;
export function unitCost(g: Ing, k: string): number | null;
export function unitLabel(k: string): string;
export function unmetList(f: Formula, lib: Ing[]): {ok: boolean; list: Break[]; issues?: {text: string}[]};
export function adjustForFlock(f: Formula, base: Spec, fd: FlockData): FlockAdjust;
export function parseLabText(t: string): LabRead;
export function parseManualText(t: string, col: number): Spec;
export function parseFlockText(t: string): {fields: FlockData; notes: string[]};
export function matchIng(name: string, lib: Ing[]): string | null;
export function parseFormulaText(t: string, lib: Ing[]): FormulaRead;
export function debOf(v: Values): number;
export function fmtN(k: string, v: number): string;
