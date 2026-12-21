import {describe, expect, test} from '@jest/globals';
import {analyse, change, startOfDay} from '@/domain/analytics';
import {assignLeft, bookingsDuring, bookingsOutside, canMarkNoShow, canStart, chatOpen, freeSlots, hoursProblem, notesDueHours, weekdayOf} from '@/domain/consult';
import {basicsProblem, dosingDays, itemsProblem, quantityOf, safeDates, warningsOf, withdrawalOf} from '@/domain/rx';
import type {Consult, HoursRule, Prescription, RxDraft} from '@/domain/types';
import {buildDb, item, MEDICINES} from '@/mocks/seed';

const MIN = 60_000;
const DAY = 86_400_000;
const meds = new Map(MEDICINES.map(m => [m.id, m]));
const med = (id: string) => MEDICINES.find(m => m.id === id) ?? MEDICINES[0];
const now = new Date(2026, 5, 10, 12, 0).getTime();
const db = buildDb(now);
const consult = (p: Partial<Consult>): Consult => ({...db.consults[0], slotStart: undefined, slotEnd: undefined, acceptedAt: undefined, ...p});
const iso = (t: number) => new Date(t).toISOString();

describe('quantity', () => {
  test('mg per kg per day: 10 mg x 1.5 kg x 1000 birds x 5 days at 100 mg/ml', () => {
    expect(quantityOf(item('m1', {avgWeightKg: 1.5}), med('m1'), 1000)).toMatchObject({ok: true, qty: 750, packs: 2});
  });
  test('per dose counts the times a day', () => {
    expect(quantityOf(item('m1', {avgWeightKg: 1.5, doseUnit: 'MG_PER_KG_PER_DOSE', frequency: 'TWICE_DAILY'}), med('m1'), 1000)).toMatchObject({qty: 1500, packs: 3});
  });
  test('water, feed and vaccine doses', () => {
    expect(quantityOf(item('m3', {waterLitresPerDay: 250}), med('m3'), 1)).toMatchObject({qty: 1500, packs: 15});
    expect(quantityOf(item('m8', {feedKgPerDay: 400}), med('m8'), 1)).toMatchObject({qty: 1400, packs: 2});
    expect(quantityOf(item('m6'), med('m6'), 4200)).toMatchObject({qty: 4200, packs: 5});
  });
  test('an exact pack is not rounded up to one more', () => {
    expect(quantityOf(item('m6'), med('m6'), 3000)).toMatchObject({packs: 3});
  });
  test('says what is missing instead of guessing', () => {
    expect(quantityOf(item('m1'), med('m1'), 1000)).toEqual({ok: false, missing: 'avgWeightKg'});
    expect(quantityOf(item('m3', {dose: 0}), med('m3'), 1000)).toEqual({ok: false, missing: 'dose'});
    expect(quantityOf(item('m6', {doseUnit: 'G_PER_KG_FEED'}), med('m6'), 1000)).toEqual({ok: false, missing: 'unit'});
  });
  test('dosing days', () => {
    expect([dosingDays('ONCE', 5), dosingDays('ALTERNATE_DAYS', 5), dosingDays('WEEKLY', 8), dosingDays('DAILY', 5)]).toEqual([1, 3, 2, 5]);
  });
});

describe('withdrawal', () => {
  test('may be raised above the label, never lowered', () => {
    expect(withdrawalOf(7, undefined)).toEqual({ok: true, days: 7});
    expect(withdrawalOf(7, 10)).toEqual({ok: true, days: 10});
    expect(withdrawalOf(7, 6)).toEqual({ok: false, reason: 'below'});
    expect(withdrawalOf(null, undefined)).toEqual({ok: false, reason: 'missing'});
    expect(withdrawalOf(null, 0)).toEqual({ok: true, days: 0});
  });
  test('the longest medicine decides the safe date', () => {
    const d = safeDates([item('m3'), item('m2')], meds, new Date(now));
    expect((Date.parse(d.eggs) - now) / DAY).toBe(12);
    expect((Date.parse(d.meat) - now) / DAY).toBe(10);
  });
});

describe('prescription checks', () => {
  const flock = db.flocks.find(f => f.birdType === 'BROILER') ?? db.flocks[0];
  const layer = db.flocks.find(f => f.birdType === 'LAYER') ?? db.flocks[0];
  const draft = (p: Partial<RxDraft> = {}): RxDraft => ({farmId: flock.farmId, diagnosis: 'Coccidiosis', flocks: [{flockId: flock.id, affected: 100}], validDays: 30, items: [item('m3', {waterLitresPerDay: 100})], reasons: {}, ...p});
  test('steps', () => {
    expect(basicsProblem(draft(), db.flocks)).toBeNull();
    expect(basicsProblem(draft({diagnosis: ' '}), db.flocks)).toBe('diagnosis');
    expect(basicsProblem(draft({flocks: []}), db.flocks)).toBe('flocks');
    expect(basicsProblem(draft({flocks: [{flockId: flock.id, affected: flock.count + 1}]}), db.flocks)).toBe('affected');
    expect(basicsProblem(draft({validDays: 91}), db.flocks)).toBe('validity');
    expect(itemsProblem(draft(), meds, db.flocks)).toBeNull();
    expect(itemsProblem(draft({items: []}), meds, db.flocks)).toBe('items');
    // The label of m1 gives no egg days: the vet must, but only for birds that lay.
    const noEggDays = [item('m1', {avgWeightKg: 1})];
    expect(itemsProblem(draft({items: noEggDays, flocks: [{flockId: layer.id, affected: 1}]}), meds, db.flocks)).toBe('withdrawal');
    expect(itemsProblem(draft({items: noEggDays}), meds, db.flocks)).toBeNull();
  });
  test('warnings: same salt, sample clash, label birds, earlier prescription', () => {
    const types = (d: RxDraft, inForce: Prescription[] = []) => warningsOf(d, meds, db.flocks, inForce).map(w => w.type);
    expect(types(draft())).toEqual([]);
    expect(types(draft({items: [item('m3'), item('m3')]}))).toEqual(['DUPLICATE_THERAPY']);
    expect(types(draft({items: [item('m7'), item('m8')]}))).toEqual(['INTERACTION']);
    expect(types(draft({flocks: [{flockId: layer.id, affected: 1}], items: [item('m8')]}))).toEqual(['OFF_LABEL']);
    const old: Prescription = {...db.prescriptions[0], id: 'old', status: 'ACTIVE', flocks: [{flockId: flock.id, affected: 1}], items: [item('m3')]};
    expect(types(draft(), [old])).toEqual(['DUPLICATE_THERAPY']);
    expect(types(draft(), [{...old, status: 'CANCELLED'}])).toEqual([]);
    expect(types(draft({supersedesId: 'old'}), [old])).toEqual([]);
  });
});

describe('consult rules', () => {
  const slot = now + 60 * MIN;
  const booked = consult({id: 'b', status: 'BOOKED', slotStart: iso(slot), slotEnd: iso(slot + 30 * MIN)});
  test('start only from 10 minutes before, and one at a time', () => {
    expect(canStart(booked, [], slot - 11 * MIN)).toEqual({ok: false, why: 'tooEarly'});
    expect(canStart(booked, [], slot - 10 * MIN)).toEqual({ok: true});
    expect(canStart(booked, [consult({id: 'x', status: 'IN_PROGRESS'})], slot)).toEqual({ok: false, why: 'busy'});
    expect(canStart(consult({status: 'COMPLETED'}), [], now)).toEqual({ok: false, why: 'state'});
  });
  test('farmer absent after 15 minutes', () => {
    expect(canMarkNoShow(booked, slot + 14 * MIN)).toBe(false);
    expect(canMarkNoShow(booked, slot + 15 * MIN)).toBe(true);
  });
  test('five minutes to start an accepted request', () => {
    expect(assignLeft(consult({status: 'ASSIGNED', acceptedAt: iso(now)}), now + 2 * MIN)).toBe(3 * MIN);
  });
  test('messages close after 90 days', () => {
    expect(chatOpen(iso(now - 89 * DAY), now)).toBe(true);
    expect(chatOpen(iso(now - 91 * DAY), now)).toBe(false);
    expect(chatOpen(undefined, now)).toBe(false);
  });
  test('notes are due until final', () => {
    const c = consult({status: 'COMPLETED', endedAt: iso(now - 25 * 60 * MIN), notes: {...booked.notes, finalizedAt: undefined}});
    expect(notesDueHours(c, now)).toBe(25);
    expect(notesDueHours({...c, notes: {...c.notes, finalizedAt: iso(now)}}, now)).toBeNull();
  });
  test('working hours', () => {
    const r: HoursRule = {id: 'r', weekday: weekdayOf(new Date(slot)), start: '09:00', end: '12:00', slotMinutes: 30, modes: ['CHAT']};
    expect(hoursProblem([r])).toBeNull();
    expect(hoursProblem([{...r, end: '09:10'}])).toBe('order');
    expect(hoursProblem([{...r, modes: []}])).toBe('modes');
    expect(hoursProblem([r, {...r, id: 'r2', start: '11:30', end: '13:00'}])).toBe('overlap');
    expect(hoursProblem([r, {...r, id: 'r2', start: '12:00', end: '13:00'}])).toBeNull();
    expect(bookingsOutside([r], [booked], now)).toEqual([booked]);
    expect(bookingsOutside([{...r, end: '14:00', modes: [booked.mode]}], [booked], now)).toEqual([]);
    expect(bookingsDuring({startsAt: iso(slot + 10 * MIN), endsAt: iso(slot + DAY)}, [booked], now)).toEqual([booked]);
    expect(freeSlots(new Date(slot), [{...r, end: '14:00'}], [], [booked], now).map(s => s.start)).toEqual([now + 30 * MIN, now + 90 * MIN]);
  });
});

describe('analytics', () => {
  test.each([7, 30, 90] as const)('%i days: charts add up to the totals', days => {
    const a = analyse(db.consults, db.prescriptions, days, now);
    const modes = a.byMode.CHAT + a.byMode.VOICE + a.byMode.VIDEO;
    expect(a.cur.completed).toBeGreaterThan(0);
    expect(modes).toBe(a.cur.completed);
    expect(a.buckets.reduce((s, b) => s + b.CHAT + b.VOICE + b.VIDEO, 0)).toBe(a.cur.completed);
    expect(a.hours.reduce((x, y) => x + y, 0)).toBe(a.cur.completed);
    const from = startOfDay(now) - (days - 1) * DAY;
    const fees = db.consults.filter(c => c.status === 'COMPLETED' && Date.parse(c.slotStart ?? c.startedAt ?? '') >= from && Date.parse(c.slotStart ?? c.startedAt ?? '') < startOfDay(now) + DAY).reduce((s, c) => s + c.fee, 0);
    expect(a.cur.fees).toBe(fees);
  });
  test('change needs something to compare with', () => {
    expect(change(12, 10)).toBe(20);
    expect(change(5, 0)).toBeNull();
  });
});
