import {beforeEach, describe, expect, test} from '@jest/globals';
import {LESIONS, SIGNS} from '@/vetcore/cases/library';
import {picture, pictureNames} from '@/vetcore/cases/pictures';
import * as C from '@/vetcore/cases/store';
import {addDays, todayIso} from '@/vetcore/dates';
import * as E from '@/vetcore/engine/feed';
import {inFolder, sameName} from '@/vetcore/feed/folders';
import * as F from '@/vetcore/feed/store';
import {readSchedule, searchVax} from '@/vetcore/vaccine/catalog';
import * as V from '@/vetcore/vaccine/store';

describe('case report', () => {
  const id = () => C.caseFor('god-2')?.id as string;
  const get = () => C.findCase(id()) as C.CaseDoc;
  test('the example matches the design: suggestions and lab cost', () => {
    expect(C.suggested(get()).map(x => x.pct)).toEqual([82, 71, 58, 41, 36]);
    const p = C.plan(get());
    expect([p.count, p.cost, p.days]).toEqual([47, 23700, '1 – 5 days']);
  });
  test('only one diagnosis can be primary', () => {
    C.setRole(id(), 'Egg drop syndrome (EDS-76)', 'Primary');
    expect(get().dx.filter(x => x.role === 'Primary').map(x => x.d)).toEqual(['Egg drop syndrome (EDS-76)']);
  });
  test('a signed report is locked until the signature is taken back', () => {
    C.signCase(id());
    const before = get().signs.length;
    C.toggleFinding(id(), 'signs', 'gen', 'Depression');
    expect(get().signs.length).toBe(before);
    C.unsign(id());
    C.toggleFinding(id(), 'signs', 'gen', 'Depression');
    expect(get().signs.length).toBe(before + 1);
  });
  test('an empty report says what is missing', () => {
    const c = C.findCase(C.openCaseFor('sri-3')) as C.CaseDoc;
    expect(C.blockers(c)).toHaveLength(4);
    expect(C.plan(c).cost).toBe(0);
  });
});

describe('vaccine schedule', () => {
  let id = '';
  const get = () => V.find(id) as V.Schedule;
  beforeEach(() => {
    V.vaxStore.set(s => (s.list = s.list.filter(x => x.link?.id !== V.REQUESTS[0].id)));
    id = V.start(V.REQUESTS[0].id);
  });
  test('reads the farmer’s own words', () => {
    const r = readSchedule(V.FARMER_TEXT);
    expect(r.map(x => [x.age, x.id, x.match])).toEqual([[1, '', 'Not matched'], [5, 'ndib', 'Matched'], [12, 'ibdint', 'Check'], [18, 'lasota', 'Matched'], [22, 'ibdplus', 'Matched'], [28, 'clone', 'Matched']]);
    expect(readSchedule('3rd day Lasota water\nWeek 5 fowl pox wing web\nhello').map(x => [x.age, x.id, x.route])).toEqual([[3, 'lasota', 'Drinking water'], [35, 'pox', 'Wing web']]);
  });
  test('dates, vials and what is due today', () => {
    V.applyTemplate(id, 'min');
    expect(V.ageToday(get())).toBe(12);
    expect(V.vials(11000)).toBe(12);
    expect(get().rows.map(r => V.stateOf(get(), r).k)).toEqual(['Given', 'Today', 'Upcoming', 'Upcoming']);
    expect(V.dateOf(get(), 12)).toBe(todayIso());
    expect(V.clashes(get()).map(([a, b]) => [a.age, b.age])).toEqual([[12, 18], [18, 22]]);
  });
  test('a change removes the approval, marking a dose as given does not', () => {
    V.applyTemplate(id, 'min');
    V.approve(id, 'OTP');
    V.setRow(id, get().rows[1].id, {given: todayIso()});
    expect(get().approval).toBeTruthy();
    V.edit(id, s => (s.flock.placed = addDays(s.flock.placed, 1)));
    expect(get().approval).toBeNull();
  });
  test('search forgives a spelling mistake', () => {
    expect(searchVax('gumbro').map(x => x.id)).toContain('ibdint');
    expect(searchVax('zzzzzz')).toEqual([]);
  });
});

test('every sign and lesion has its own picture', () => {
  const names = [...SIGNS, ...LESIONS].flatMap(y => y.list);
  expect(names.filter(n => !picture(n)?.length)).toEqual([]);
  expect(new Set(names.map(n => JSON.stringify(picture(n)))).size).toBe(names.length);
  expect(pictureNames).toHaveLength(names.length);
  expect(names.filter(n => /NaN|undefined/.test(JSON.stringify(picture(n))))).toEqual([]);
});

describe('feed lab', () => {
  test('protein cost is the price divided by the protein %', () => {
    const ddgs = F.feed.s.lib.find(g => g.id === 'rddgs');
    expect([ddgs?.price, ddgs?.v.cp]).toEqual([28, 45.5]);
    expect(E.unitCost(ddgs as E.Ing, 'cp')).toBeCloseTo(0.615, 3);
    expect(E.unitLabel('cp')).toBe('₹ per 1% crude protein');
  });
  test('a new farm gets a folder and its formulas go into it by name', () => {
    F.goTab('setup');
    F.change(s => Object.assign(s.f, {farm: 'Green Valley Farm', shed: 'SHED-01', name: 'Layer 30 weeks'}));
    expect(F.feed.s.dirs.some(d => d.farm === 'Green Valley Farm')).toBe(false);
    F.goTab('result');
    expect(F.feed.s.dirs.some(d => d.farm === 'Green Valley Farm')).toBe(true);
    const save = (farm: string) => {
      F.openSave();
      F.change(s => s.save && (s.save.farm = farm));
      F.applySave();
    };
    save('Green Valley Farm');
    F.change(s => (s.f.name = 'Layer 30 weeks'));
    save(' green valley  farm');
    expect(inFolder(F.feed.s.my, 'Green Valley Farm', 'SHED-01').map(m => m.name)).toEqual(['Layer 30 weeks (2)', 'Layer 30 weeks']);
    F.removeFolder({farm: 'Green Valley Farm', sub: ''});
    expect(F.feed.s.dirs.filter(d => sameName(d.farm, 'Green Valley Farm'))).toEqual([{farm: 'Green Valley Farm', subs: ['SHED-01']}]);
    F.openMove(F.feed.s.my[0]);
    F.change(s => s.save && Object.assign(s.save, {name: 'Peak', sub: 'SHED-02'}));
    F.applySave();
    expect(inFolder(F.feed.s.my, 'Green Valley Farm', 'SHED-02').map(m => m.name)).toEqual(['Peak']);
  });
  test('the ABC Poultech sample gives the figures of the client sheet', () => {
    const [a, b, c] = ['abc38', 'abc64', 'abc100'].map(id => F.feed.s.my.find(m => m.id === id) as F.Saved);
    const at = (m: F.Saved) => E.manualResult(m.f, F.feed.s.lib, m.man ?? []);
    expect([a, b, c].map(m => Math.round(at(m).nut.cp * 10) / 10)).toEqual([16.5, 15.5, 14.5]);
    expect(at(a).total).toBeCloseTo(100.075, 3);
  });
  test('the sample formula is optimal, and a low price ceiling asks for a decision', () => {
    F.optimise();
    expect(F.solved()).toBe(true);
    expect(F.feed.s.res.cost / 1000).toBeCloseTo(30.4, 1);
    F.edit(f => (f.priceSpec[1] = 20));
    F.optimise();
    expect(F.solved()).toBe(false);
    F.edit(f => (f.priceSpec[1] = null));
  });
});
