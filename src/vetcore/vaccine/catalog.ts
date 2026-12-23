/** Vaccine catalogue of the scheduler. SAMPLE listings: brands and offers are placeholders until the marketplace is connected. */
export interface Vax {
  id: string;
  n: string;
  short: string;
  dis: string[];
  live: boolean;
  route: string;
  dose: string;
  brands: string[];
  words: string;
}
const V = 'Venky’s (Ventri Biologicals)';
const H = 'Hester Biosciences';
const I = 'Indovax';
const G = 'Globion';
export const ROUTES = ['Drinking water', 'Eye drop', 'Spray', 'Subcutaneous', 'Intramuscular', 'Wing web'];
const DOSE: Record<string, string> = {'Drinking water': '1 dose per bird', 'Eye drop': '1 drop (0.03 ml)', Spray: '1 dose per bird', Subcutaneous: '0.2 ml', Intramuscular: '0.5 ml', 'Wing web': '1 prick'};
export const doseFor = (route: string, live: boolean) => (!live && (route === 'Subcutaneous' || route === 'Intramuscular') ? '0.5 ml' : DOSE[route] ?? '1 dose per bird');
const v = (id: string, n: string, short: string, dis: string, live: boolean, route: string, brands: string[], words = ''): Vax => ({id, n, short, dis: dis.split(','), live, route, dose: doseFor(route, live), brands, words});
export const CATALOG: Vax[] = [
  v('hvtibd', 'HVT-IBD vector', 'HVT-IBD', 'IBD,MD', true, 'Subcutaneous', [V, 'Boehringer Ingelheim'], 'hatchery vector gumboro marek'),
  v('mdhvt', 'Marek’s disease (HVT + CVI988)', 'Marek’s', 'MD', true, 'Subcutaneous', [V, H], 'marek mareks hatchery rispens'),
  v('ndib', 'ND + IB live (Lasota/Clone + H120)', 'ND + IB', 'ND,IB', true, 'Eye drop', [V, H, I, G], 'ranikhet rd lasota h120 bronchitis'),
  v('ndb1', 'ND live (B1 / F strain)', 'ND B1', 'ND', true, 'Eye drop', [V, H, I], 'ranikhet rd f1 b1'),
  v('lasota', 'ND live (Lasota)', 'ND Lasota', 'ND', true, 'Drinking water', [V, H, I, G], 'ranikhet rd lasota newcastle'),
  v('clone', 'ND live (Clone 30)', 'ND Clone 30', 'ND', true, 'Drinking water', [V, G], 'ranikhet rd clone newcastle'),
  v('r2b', 'ND live mesogenic (R2B / Mukteswar)', 'ND R2B', 'ND', true, 'Intramuscular', [H, I], 'ranikhet rd r2b mukteswar'),
  v('ndk', 'ND inactivated (oil emulsion)', 'ND killed', 'ND', false, 'Subcutaneous', [V, H, I, G], 'ranikhet rd killed oil'),
  v('ib', 'IB live (H120)', 'IB H120', 'IB', true, 'Drinking water', [V, H], 'bronchitis h120'),
  v('ibvar', 'IB live variant (4/91)', 'IB 4/91', 'IB', true, 'Spray', [G], 'bronchitis variant'),
  v('ibdint', 'IBD live intermediate', 'IBD intermediate', 'IBD', true, 'Drinking water', [H, V, I], 'gumboro bursal georgia'),
  v('ibdplus', 'IBD live intermediate plus', 'IBD int. plus', 'IBD', true, 'Drinking water', [H, V, I], 'gumboro bursal booster hot'),
  v('ibdk', 'IBD inactivated', 'IBD killed', 'IBD', false, 'Intramuscular', [V, H], 'gumboro killed'),
  v('pox', 'Fowl pox live', 'Fowl pox', 'POX', true, 'Wing web', [V, H, I], 'fowl pox wing'),
  v('aepox', 'AE + pox live', 'AE + pox', 'AE,POX', true, 'Wing web', [V], 'encephalomyelitis tremor'),
  v('ae', 'AE live', 'AE', 'AE', true, 'Drinking water', [V], 'encephalomyelitis tremor'),
  v('reo', 'Reovirus live', 'Reo', 'REO', true, 'Subcutaneous', [V], 'reo arthritis'),
  v('ilt', 'ILT live', 'ILT', 'ILT', true, 'Eye drop', [V, G], 'laryngotracheitis'),
  v('coryza', 'Infectious coryza inactivated', 'Coryza', 'IC', false, 'Intramuscular', [V, H, G], 'coryza'),
  v('mg', 'Mycoplasma gallisepticum', 'MG', 'MG', false, 'Subcutaneous', [G], 'mycoplasma crd'),
  v('cholera', 'Fowl cholera inactivated', 'Fowl cholera', 'FC', false, 'Subcutaneous', [I], 'cholera pasteurella'),
  v('h9', 'AI H9N2 inactivated', 'AI H9N2', 'AI', false, 'Subcutaneous', [G, V], 'influenza h9'),
  v('ndibeds', 'ND + IB + EDS inactivated', 'ND+IB+EDS', 'ND,IB,EDS', false, 'Intramuscular', [V, H, G], 'egg drop eds killed combination'),
  v('ndibibdreo', 'ND + IB + IBD + Reo inactivated', 'ND+IB+IBD+Reo', 'ND,IB,IBD,REO', false, 'Intramuscular', [V, G], 'breeder killed combination'),
  v('salm', 'Salmonella inactivated', 'Salmonella', 'SAL', false, 'Subcutaneous', [H], 'salmonella typhoid'),
  v('cav', 'CAV live', 'CAV', 'CAV', true, 'Wing web', [V], 'anaemia'),
];
export const vax = (id: string) => CATALOG.find(x => x.id === id) as Vax;
/** Paid placements always carry the word "Promoted" on screen. */
export const PROMOTED = [
  {id: 'lasota', brand: V, offer: '5% off this month'},
  {id: 'lasota', brand: H, offer: 'Free cold-chain delivery'},
  {id: 'ndib', brand: V, offer: '5% off this month'},
  {id: 'ibdint', brand: H, offer: 'Free cold-chain delivery'},
];
const typoDistance = (a: string, b: string): number => {
  const row = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = row[j];
      row[j] = Math.min(up + 1, row[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return row[b.length];
};
const near = (word: string, target: string) => target.startsWith(word) || (word.length > 3 && typoDistance(word, target) <= (word.length > 6 ? 2 : 1));
export const searchVax = (q: string): Vax[] => {
  const words = q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) {
    return CATALOG;
  }
  return CATALOG.map(x => {
    const text = `${x.n} ${x.dis.join(' ')} ${x.words} ${x.brands.join(' ')} ${x.live ? 'live' : 'killed inactivated'}`.toLowerCase().split(/[^a-z0-9]+/);
    return {x, hits: words.filter(w => text.some(t => near(w, t))).length};
  })
    .filter(r => r.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .filter((r, _, all) => r.hits === all[0].hits || r.hits >= words.length - 1)
    .map(r => r.x);
};

export type FlockKind = 'Broiler' | 'Layer' | 'Broiler breeder' | 'Layer breeder';
export const KINDS: FlockKind[] = ['Layer', 'Broiler', 'Broiler breeder', 'Layer breeder'];
export const BREEDS: Record<FlockKind, string[]> = {
  Broiler: ['Cobb 500', 'Cobb 430Y', 'Ross 308', 'Vencobb 400', 'Hubbard Flex'],
  Layer: ['BV-300', 'Hy-Line W-80', 'Hy-Line Brown', 'Lohmann LSL-Lite'],
  'Broiler breeder': ['Vencobb 400 PS', 'Cobb 500 PS', 'Ross 308 PS'],
  'Layer breeder': ['BV-300 PS', 'Hy-Line W-80 PS'],
};
export interface Template {
  id: string;
  n: string;
  t: string;
  /** Day of age and vaccine. */
  rows: [number, string][];
}
const W = 7;
const PULLET: [number, string][] = [[1, 'mdhvt'], [7, 'ndib'], [14, 'ibdint'], [21, 'lasota'], [24, 'ibdplus'], [5 * W, 'pox'], [6 * W, 'coryza'], [8 * W, 'ndib'], [10 * W, 'aepox'], [12 * W, 'coryza'], [13 * W, 'lasota'], [16 * W, 'ndibeds'], [17 * W, 'h9']];
const BREEDER: [number, string][] = [[1, 'mdhvt'], [7, 'reo'], [10, 'ndib'], [14, 'ibdint'], [24, 'ibdplus'], [28, 'lasota'], [5 * W, 'pox'], [6 * W, 'coryza'], [8 * W, 'ndib'], [9 * W, 'ilt'], [10 * W, 'ae'], [11 * W, 'cav'], [12 * W, 'coryza'], [13 * W, 'mg'], [18 * W, 'ndibibdreo'], [20 * W, 'h9']];
export const templates = (k: FlockKind): Template[] => {
  if (k === 'Broiler') {
    const core: [number, string][] = [[5, 'ndib'], [12, 'ibdint'], [18, 'lasota'], [22, 'ibdplus']];
    return [
      {id: 'std', n: 'FarmX standard', t: 'Core vaccines for typical Indian disease pressure.', rows: [...core.slice(0, 2), [15, 'ib'], ...core.slice(2)]},
      {id: 'high', n: 'FarmX high challenge', t: 'Adds HVT-IBD vector at hatch and ND Clone at day 28.', rows: [[1, 'hvtibd'], ...core, [28, 'clone']]},
      {id: 'min', n: 'Minimum core', t: 'Only the core vaccines; for low-risk, isolated farms.', rows: core},
    ];
  }
  const all = k === 'Layer' ? PULLET : BREEDER;
  return [
    {id: 'std', n: 'FarmX standard', t: 'Core vaccines up to point of lay.', rows: all},
    {id: 'high', n: 'FarmX high challenge', t: 'Adds variant IB and fowl cholera for high-pressure areas.', rows: [...all, [9 * W + 3, 'ibvar'], [14 * W, 'cholera']].sort((a, b) => (a[0] as number) - (b[0] as number)) as [number, string][]},
    {id: 'min', n: 'Minimum core', t: 'Marek’s, ND, IBD, pox and the pre-lay killed vaccine.', rows: all.filter(([, id]) => ['mdhvt', 'ndib', 'ibdint', 'lasota', 'pox', 'ndibeds', 'ndibibdreo'].includes(id))},
  ];
};

export const CARE: Record<'water' | 'other', [string, string][]> = {
  water: [
    ['Skim milk powder stabiliser, 2 g per litre', 'With the vaccine'],
    ['Stop water sanitiser / chlorine', '48 h before to 24 h after'],
    ['Multivitamin + electrolytes', '3 days after'],
  ],
  other: [['Vitamin C + electrolytes', '2 days before to 3 days after']],
};
export const careFor = (route: string) => CARE[route === 'Drinking water' ? 'water' : 'other'];

/* ── The farmer's own words ── */
export type Match = 'Matched' | 'Check' | 'Not matched';
export interface Read {
  text: string;
  age: number | null;
  id: string;
  route: string;
  match: Match;
}
const RULES: [RegExp, string, Match][] = [
  [/(rd|nd|ranikhet|lasota|newcastle).*(ib\b|h120|bronchitis).*eds/i, 'ndibeds', 'Matched'],
  [/(rd|nd|ranikhet|lasota|newcastle)\b.*(\bib\b|h ?120|bronchitis)/i, 'ndib', 'Matched'],
  [/clone/i, 'clone', 'Matched'],
  [/r2b|mukte/i, 'r2b', 'Matched'],
  [/las+ota/i, 'lasota', 'Matched'],
  [/(rd|ranikhet|newcastle).*(killed|oil|inact)/i, 'ndk', 'Matched'],
  [/\bb1\b|\bf1\b|f strain/i, 'ndb1', 'Matched'],
  [/hvt.*ibd|vector/i, 'hvtibd', 'Matched'],
  [/(gumb|ibd|bursal).*(plus|booster|second|2nd)/i, 'ibdplus', 'Matched'],
  [/(gumb|ibd|bursal)/i, 'ibdint', 'Check'],
  [/marek/i, 'mdhvt', 'Matched'],
  [/\breo/i, 'reo', 'Matched'],
  [/ae.*pox/i, 'aepox', 'Matched'],
  [/pox/i, 'pox', 'Matched'],
  [/coryza/i, 'coryza', 'Matched'],
  [/\bilt\b|laryngo/i, 'ilt', 'Matched'],
  [/h9|influenza/i, 'h9', 'Matched'],
  [/cholera/i, 'cholera', 'Matched'],
  [/\bib\b|h ?120|bronchitis/i, 'ib', 'Matched'],
  [/\brd\b|ranikhet|\bnd\b|newcastle/i, 'lasota', 'Check'],
];
const ROUTE_WORDS: [RegExp, string][] = [[/eye|ocul|drop\b/i, 'Eye drop'], [/water|\bdw\b|pani/i, 'Drinking water'], [/spray/i, 'Spray'], [/wing/i, 'Wing web'], [/\bsc\b|s\/c|subcut|neck/i, 'Subcutaneous'], [/\bim\b|i\/m|muscl|breast/i, 'Intramuscular']];
export const readLine = (text: string): Read | null => {
  const m = text.match(/(\d+)\s*(?:st|nd|rd|th)?\s*(day|week|wk)|(day|week|wk)\s*(\d+)/i);
  // "3rd" is a date ending, not Ranikhet disease, so the age is cut out before matching.
  const rest = m ? text.replace(m[0], ' ') : text;
  const rule = RULES.find(([re]) => re.test(rest));
  if (!m && !rule) {
    return null;
  }
  const week = m ? /w/i.test(m[2] ?? m[3]) : false;
  const age = m ? +(m[1] ?? m[4]) * (week ? 7 : 1) : null;
  const id = rule?.[1] ?? '';
  const said = ROUTE_WORDS.find(([re]) => re.test(rest))?.[1];
  return {text: text.trim(), age, id, route: said ?? (id ? vax(id).route : 'Drinking water'), match: !id ? 'Not matched' : age === null ? 'Check' : (rule?.[2] as Match)};
};
export const readSchedule = (text: string): Read[] =>
  text
    .split(/\n|;/)
    .filter(l => l.trim())
    .map(readLine)
    .filter((x): x is Read => !!x);
