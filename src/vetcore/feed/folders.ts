import type {Saved} from './store';

/** The diet library: a folder for each farm, and folders inside it. A blank `sub` is the farm folder itself. */
export interface Folder {
  farm: string;
  subs: string[];
}
export interface Place {
  farm: string;
  sub: string;
}
interface Shelf {
  dirs: Folder[];
  my: Saved[];
}
export const NO_FARM = 'No farm name';
const clean = (t: string) => t.trim().replace(/\s+/g, ' ');
export const sameName = (a: string, b: string) => clean(a).toLowerCase() === clean(b).toLowerCase();

/** Finds the folder, or makes it. "abc poultech" and "ABC  Poultech" are the same farm. */
export const ensureFolder = (s: Shelf, farm: string, sub = ''): Place & {made: boolean} => {
  const name = clean(farm) || NO_FARM;
  let dir = s.dirs.find(d => sameName(d.farm, name));
  const made = !dir;
  if (!dir) {
    dir = {farm: name, subs: []};
    s.dirs.push(dir);
    s.dirs.sort((a, b) => a.farm.localeCompare(b.farm));
  }
  const inner = clean(sub);
  const old = dir.subs.find(x => sameName(x, inner));
  if (inner && !old) {
    dir.subs.push(inner);
  }
  return {farm: dir.farm, sub: old ?? inner, made};
};
/** Everything in a farm, or with `sub` only what lies in that folder ('' is the farm folder itself). */
export const inFolder = (my: Saved[], farm: string, sub?: string) => my.filter(m => m.farm === farm && (sub === undefined || m.sub === sub));
/** A second "38 weeks" in the same folder becomes "38 weeks (2)", so nothing is overwritten. */
export const freeName = (my: Saved[], p: Place, name: string, but?: string) => {
  const taken = (n: string) => inFolder(my, p.farm, p.sub).some(m => m.id !== but && sameName(m.name, n));
  const base = clean(name);
  let n = base;
  for (let i = 2; taken(n); i++) {
    n = `${base} (${i})`;
  }
  return n;
};
/** Only an empty folder can go. */
export const dropFolder = (s: Shelf, farm: string, sub = ''): boolean => {
  if (inFolder(s.my, farm, sub || undefined).length) {
    return false;
  }
  const dir = s.dirs.find(d => d.farm === farm);
  if (sub && dir) {
    dir.subs = dir.subs.filter(x => x !== sub);
  } else {
    s.dirs = s.dirs.filter(d => d.farm !== farm);
  }
  return true;
};
export const pathText = (p: Place) => [p.farm, p.sub].filter(Boolean).join(' › ');
