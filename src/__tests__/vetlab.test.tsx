import {beforeEach, describe, expect, test} from '@jest/globals';
import * as C from '@/vetcore/cases/store';
import {addDays, todayIso} from '@/vetcore/dates';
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

describe('feed lab', () => {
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
