import * as E from '../engine/feed';
import type {Ing} from '../engine/feed';
import type {Saved} from './store';

/** SG 50 Gold as the client's ABC Poultech sheet of 23 Dec 2026 counts it: 5% of the feed gives these figures ÷ 20. */
const SG50 = {me: 1560, cp: 20, cf: 6.2, lys: 2.02, met: 3.02, mc: 3.46, thr: 1.14, trp: 0.3, arg: 1.06, ile: 0.66, val: 0.82, ca: 5.8, avp: 1.8, na: 2.68, cl: 4.06, k: 0.8};
export const addSampleIng = (lib: Ing[]) => {
  if (!lib.some(g => g.id === 'sg50')) {
    const v = {...Object.fromEntries(E.NUT.map(n => [n.k, 0])), ...SG50};
    lib.push({id: 'sg50', name: 'SG 50 Gold', grp: 'Supplement', price: 73, stock: 0, v: {...v, deb: E.debOf(v)}, src: 'ABC Poultech feed sheet', refOf: 'sg50', updated: E.today(), maxDefault: 10});
  }
};
/** The client's own three formulas, in % of 1,000 kg: how a farm folder looks when it is filled. */
const WEEKS: [number, number, Record<string, number>][] = [
  [38, 37.67, {maize: 53.5, sbm46: 21, dorb: 8.5, lime: 12, sg50: 5, met: 0.02, soda: 0.055}],
  [64, 36.18, {maize: 54.5, sbm46: 18, dorb: 10.5, lime: 12, sg50: 5, soda: 0.045}],
  [100, 34.74, {maize: 55.5, sbm46: 15, dorb: 12.5, lime: 12, sg50: 5, soda: 0.04}],
];
export const sampleFormulas = (lib: Ing[]): Saved[] =>
  WEEKS.map(([wk, cost, mix]) => {
    const f = E.newFormula(lib, 'layer', 'bovansw', E.phaseAt('layer', wk));
    const name = `${wk} weeks`;
    Object.assign(f, {name, farm: 'ABC Poultech', shed: '', batch: '', enz: [], add: []});
    Object.entries(f.ing).forEach(([id, o]) => (o.on = id in mix));
    return {id: `abc${wk}`, name, farm: 'ABC Poultech', sub: 'Layer · Bovans White', f, man: Object.entries(mix).map(([id, pct]) => ({id, pct, lock: false})), date: '23/12/2026', cost};
  });
