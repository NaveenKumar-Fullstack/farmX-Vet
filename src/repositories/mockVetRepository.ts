import {analyse, startOfDay} from '@/domain/analytics';
import {
  assignLeft,
  bookingsDuring,
  bookingsOutside,
  canMarkNoShow,
  canStart,
  chatOpen,
  isPast,
  LIMITS,
  mortality,
  notesComplete,
  notesDueHours,
  whenOf,
} from '@/domain/consult';
import {docNo} from '@/domain/docNo';
import {basicsProblem, isAntimicrobial, itemsProblem, warningKey, warningsOf} from '@/domain/rx';
import type {
  ApplicationState,
  ChatMessage,
  Consult,
  ConsultMode,
  Conversation,
  ConversationRow,
  NoticeType,
  OutsideRx,
  Prescription,
  QueueItem,
  RxDraft,
} from '@/domain/types';
import {buildDb, type Db, emptyDb, emptyNotes, LAB_TESTS, MEDICINES, resultFor, RX_TEMPLATES} from '@/mocks/seed';
import {demoFlags} from '@/store/demoStore';
import {AppError, type ConsultRow, type PatientRow, type VetEvent, type VetRepository} from './vetRepository';

/**
 * In-memory stand-in for the backend. It keeps the backend's rules (who may start, what may be
 * signed, time limits), so screens meet the same refusals they will get from the real API.
 */
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

let db: Db = buildDb(Date.now());
let application: ApplicationState | null = null;
let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${++seq}`;
const nowIso = () => new Date().toISOString();

const listeners = new Set<() => void>();
const eventListeners = new Set<(e: VetEvent) => void>();
const changed = () => listeners.forEach(l => l());
const emit = (e: VetEvent) => eventListeners.forEach(l => l(e));

/** Screens get copies, like JSON from a server. */
const copy = <T>(x: T): T => (x === undefined ? x : (JSON.parse(JSON.stringify(x)) as T));
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

const read = async <T>(fn: () => T): Promise<T> => {
  await wait(demoFlags().instant ? 0 : 300 + Math.random() * 250);
  if (demoFlags().offline) {
    throw new AppError('NETWORK');
  }
  if (demoFlags().takeFailure()) {
    throw new AppError('SERVER');
  }
  return copy(fn());
};
const write = async <T>(fn: () => T): Promise<T> => {
  const out = await read(fn);
  changed();
  return out;
};

const must = <T>(x: T | undefined): T => {
  if (!x) {
    throw new AppError('NOT_FOUND');
  }
  return x;
};
const farmBy = (id: string) => must(db.farms.find(f => f.id === id));
const flockBy = (id: string) => must(db.flocks.find(f => f.id === id));
const consultBy = (id: string) => must(db.consults.find(c => c.id === id));
const rowOf = (c: Consult): ConsultRow => ({consult: c, farm: farmBy(c.farmId), flock: flockBy(c.flockId)});
const byNewest = (a: Consult, b: Consult) => Date.parse(whenOf(b)) - Date.parse(whenOf(a));
const meds = new Map(MEDICINES.map(m => [m.id, m]));

const lastConsultAt = (farmId: string) =>
  db.consults
    .filter(c => c.farmId === farmId && (c.status === 'COMPLETED' || c.status === 'IN_PROGRESS' || c.status === 'ASSIGNED' || c.status === 'BOOKED'))
    .map(c => c.endedAt ?? c.startedAt ?? c.createdAt)
    .sort()
    .pop();
const currentConsult = () => db.consults.find(c => c.status === 'IN_PROGRESS') ?? db.consults.find(c => c.status === 'ASSIGNED');
const liveOf = (farmId: string) => db.consults.find(c => c.farmId === farmId && c.status === 'IN_PROGRESS') ?? null;

const conversationOf = (farmId: string): Conversation => {
  let c = db.conversations.find(x => x.farmId === farmId);
  if (!c) {
    c = {id: uid('cv'), farmId, messages: [], vetReadSeq: 0, farmerReadSeq: 0, farmerTyping: false};
    db.conversations.push(c);
  }
  return c;
};
const post = (farmId: string, m: Omit<ChatMessage, 'id' | 'seq' | 'at'>): ChatMessage => {
  const c = conversationOf(farmId);
  const full: ChatMessage = {...m, id: uid('m'), seq: (c.messages[c.messages.length - 1]?.seq ?? 0) + 1, at: nowIso()};
  c.messages.push(full);
  if (m.from === 'FARMER') {
    c.farmerReadSeq = full.seq;
  }
  return full;
};
const notify = (type: NoticeType, refId: string, farmId?: string) => {
  db.notices.unshift({id: uid('n'), type, refId, farmId, at: nowIso(), read: false});
};

const queueItem = (c: Consult): QueueItem => {
  const f = flockBy(c.flockId);
  return {consultId: c.id, no: c.no, mode: c.mode, queuedAt: c.queuedAt ?? c.createdAt, birdType: f.birdType, birds: f.count, ageDays: f.ageDays, question: c.question, hasOrder: !!c.orderNo};
};
const queueNow = () =>
  db.consults
    .filter(c => c.status === 'WAITING' && !db.hiddenRequests.includes(c.id) && db.vet.modes.includes(c.mode))
    .sort((a, b) => Date.parse(a.queuedAt ?? '') - Date.parse(b.queuedAt ?? ''))
    .map(queueItem);

const conversationRows = (): ConversationRow[] =>
  db.conversations
    .filter(c => c.messages.length)
    .map(c => ({
      id: c.id,
      farm: farmBy(c.farmId),
      last: c.messages[c.messages.length - 1],
      unread: c.messages.filter(m => m.from === 'FARMER' && m.seq > c.vetReadSeq).length,
      live: !!liveOf(c.farmId),
    }))
    .sort((a, b) => Number(b.live) - Number(a.live) || Date.parse(b.last?.at ?? '') - Date.parse(a.last?.at ?? ''));

const rxRow = (rx: Prescription) => ({rx, farm: farmBy(rx.farmId), flocks: rx.flocks.map(f => flockBy(f.flockId))});
const outsideRow = (o: OutsideRx) => ({outside: o, farm: farmBy(o.farmId), flock: flockBy(o.flockId)});
const labRow = (id: string) => {
  const lab = must(db.labs.find(l => l.id === id));
  return {lab, test: must(LAB_TESTS.find(t => t.id === lab.testId)), farm: farmBy(lab.farmId), flock: flockBy(lab.flockId)};
};

const patientRow = (farmId: string): PatientRow | null => {
  const last = db.consults
    .filter(c => c.farmId === farmId && (c.status === 'COMPLETED' || c.status === 'IN_PROGRESS'))
    .sort(byNewest)[0];
  if (!last || Date.now() - Date.parse(whenOf(last)) > LIMITS.patientWindowDays * DAY) {
    return null;
  }
  const flocks = db.flocks.filter(f => f.farmId === farmId);
  const m = flocks.map(mortality);
  return {farm: farmBy(farmId), flocks, lastConsultAt: whenOf(last), rising: m.some(x => x.rising), mortality: Math.max(0, ...m.map(x => x.last))};
};
const patientRows = () =>
  db.farms
    .map(f => patientRow(f.id))
    .filter((p): p is PatientRow => p !== null)
    .sort((a, b) => Date.parse(b.lastConsultAt) - Date.parse(a.lastConsultAt));

/** Farmer side of the chat: reads, types, then answers while the consult is live. */
const ANSWERS = ['Ok doctor.', 'About 15 birds since morning.', 'Yes, they are drinking but eating less.', 'I will send a photo now.', 'Thank you doctor, I understood.'];
let answer = 0;
const farmerReacts = (farmId: string) => {
  setTimeout(() => {
    const c = conversationOf(farmId);
    c.farmerReadSeq = c.messages[c.messages.length - 1]?.seq ?? 0;
    const live = !!liveOf(farmId);
    c.farmerTyping = live;
    changed();
    if (live) {
      setTimeout(() => {
        c.farmerTyping = false;
        post(farmId, {from: 'FARMER', text: ANSWERS[answer++ % ANSWERS.length]});
        changed();
      }, 2200);
    }
  }, 1200);
};

const deliver = (farmId: string, m: ChatMessage) => {
  if (demoFlags().offline) {
    m.state = 'waiting';
    changed();
    return;
  }
  m.state = 'sending';
  changed();
  setTimeout(() => {
    if (demoFlags().offline) {
      m.state = 'waiting';
    } else if (demoFlags().takeFailure()) {
      m.state = 'failed';
    } else {
      m.state = 'sent';
      farmerReacts(farmId);
    }
    changed();
  }, 600);
};

const signCheck = (d: RxDraft) => {
  const flocks = db.flocks.filter(f => f.farmId === d.farmId);
  if (basicsProblem(d, flocks) || itemsProblem(d, meds, flocks)) {
    throw new AppError('RX_INVALID');
  }
  const open = warningsOf(d, meds, flocks, db.prescriptions.filter(p => p.farmId === d.farmId && p.id !== d.id));
  if (open.some(w => (d.reasons[warningKey(w)] ?? '').trim().length < 5)) {
    throw new AppError('RX_INVALID');
  }
};
const storeDraft = (d: RxDraft): Prescription => {
  const found = db.prescriptions.find(p => p.id === d.id);
  if (found && found.status !== 'DRAFT') {
    throw new AppError('INVALID_TRANSITION');
  }
  const base = {...copy(d), antimicrobial: isAntimicrobial(d.items, meds), source: d.outsideId ? ('OUTSIDE_COUNTERSIGNED' as const) : ('PANEL' as const)};
  if (found) {
    Object.assign(found, base, {id: found.id});
    return found;
  }
  const rx: Prescription = {...base, id: uid('rx'), no: docNo('RX', new Date().getFullYear(), ++db.counters.RX), status: 'DRAFT', createdAt: nowIso()};
  db.prescriptions.push(rx);
  return rx;
};

const requestItem = (mode: ConsultMode, question: string): QueueItem => {
  const farm = db.farms[Math.floor(Math.random() * db.farms.length)] ?? must(undefined);
  const flock = must(db.flocks.find(f => f.farmId === farm.id));
  const n = ++db.counters.VC;
  const at = nowIso();
  const c: Consult = {
    id: uid('c'),
    no: docNo('VC', new Date().getFullYear(), n),
    status: 'WAITING',
    booking: 'INSTANT',
    mode,
    farmId: farm.id,
    flockId: flock.id,
    queuedAt: at,
    createdAt: at,
    fee: db.vet.fees.tele ?? 0,
    question,
    attachments: [{id: uid('a'), kind: 'IMAGE', name: 'shed.jpg', sample: 'shed'}],
    share: {purchases: false, rxHistory: true},
    events: [{type: 'CREATED', at}],
    notes: emptyNotes(),
    followUps: [],
    calls: [],
  };
  db.consults.push(c);
  notify('REQUEST', c.id);
  return queueItem(c);
};

export const mockVetRepository: VetRepository = {
  subscribe: l => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  onEvent: l => {
    eventListeners.add(l);
    return () => eventListeners.delete(l);
  },

  requestOtp: () => read(() => undefined as void),
  verifyOtp: (_phone, otp) =>
    read(() => {
      if (otp !== '123456') {
        throw new AppError('WRONG_OTP');
      }
    }),
  submitApplication: () =>
    write(() => {
      application = {status: 'SUBMITTED', at: nowIso()};
    }),
  application: () => read(() => application),

  me: () => read(() => db.vet),
  updateMe: edit =>
    write(() => {
      Object.assign(db.vet, edit);
    }),
  setOnline: online =>
    write(() => {
      if (online && db.vet.status !== 'ACTIVE') {
        throw new AppError('VET_NOT_ACTIVE');
      }
      db.vet.online = online;
    }),

  dashboard: () =>
    read(() => {
      const now = Date.now();
      const today = startOfDay(now);
      const isToday = (c: Consult) => startOfDay(whenOf(c)) === today;
      const queue = queueNow();
      const live = currentConsult();
      const next = db.consults
        .filter(c => c.status === 'BOOKED' && Date.parse(c.slotEnd ?? '') > now)
        .sort((a, b) => Date.parse(a.slotStart ?? '') - Date.parse(b.slotStart ?? ''))[0];
      const rated = db.consults.flatMap(c => (c.review ? [c.review.stars] : []));
      return {
        vet: db.vet,
        live: live ? rowOf(live) : null,
        next: next ? rowOf(next) : null,
        queue,
        today: {
          done: db.consults.filter(c => c.status === 'COMPLETED' && isToday(c)).length,
          left: db.consults.filter(c => c.status === 'BOOKED' && isToday(c)).length,
          waiting: queue.length,
          rating: rated.length ? rated.reduce((s, x) => s + x, 0) / rated.length : null,
        },
        todo: {
          notes: db.consults
            .flatMap(c => {
              const hours = notesDueHours(c, now);
              return hours === null ? [] : [{row: rowOf(c), hours}];
            })
            .sort((a, b) => b.hours - a.hours),
          drafts: db.prescriptions.filter(p => p.status === 'DRAFT').map(rxRow),
          outside: db.outside.filter(o => o.status === 'UNDER_REVIEW').map(outsideRow),
          chats: conversationRows().filter(c => c.unread > 0),
          labs: db.labs.filter(l => l.status === 'RESULT_READY' && !l.seen).map(l => labRow(l.id)),
        },
        week: analyse(db.consults, db.prescriptions, 7, now),
        critical: patientRows().filter(p => p.rising),
        unreadNotices: db.notices.filter(n => !n.read).length,
      };
    }),

  badges: () =>
    read(() => {
      const live = currentConsult();
      return {live: live ? rowOf(live) : null, unread: conversationRows().reduce((s, c) => s + c.unread, 0)};
    }),

  queue: () => read(queueNow),
  accept: id =>
    write(() => {
      const c = consultBy(id);
      if (c.status !== 'WAITING') {
        throw new AppError('ALREADY_TAKEN');
      }
      if (db.vet.status !== 'ACTIVE') {
        throw new AppError('VET_NOT_ACTIVE');
      }
      if (db.consults.some(o => o.status === 'IN_PROGRESS' || o.status === 'ASSIGNED')) {
        throw new AppError('VET_BUSY');
      }
      const now = Date.now();
      const end = now + LIMITS.instantSlotMinutes * MIN;
      if (db.consults.some(o => o.status === 'BOOKED' && Date.parse(o.slotStart ?? '') < end && Date.parse(o.slotEnd ?? '') > now)) {
        throw new AppError('VET_SLOT_CONFLICT');
      }
      c.status = 'ASSIGNED';
      c.acceptedAt = nowIso();
      c.events.push({type: 'ASSIGNED', at: nowIso()});
    }),
  hideRequest: id =>
    write(() => {
      db.hiddenRequests.push(id);
    }),

  consults: () => read(() => [...db.consults].sort(byNewest).filter(c => c.status !== 'WAITING').map(rowOf)),
  consult: id => read(() => rowOf(consultBy(id))),
  workspace: id =>
    read(() => {
      const c = consultBy(id);
      return {
        ...rowOf(c),
        past: db.consults.filter(x => x.farmId === c.farmId && x.id !== id && isPast(x)).sort(byNewest),
        prescriptions: db.prescriptions.filter(p => p.farmId === c.farmId && (p.consultId === id || c.share.rxHistory)).reverse(),
        labs: db.labs.filter(l => l.farmId === c.farmId).reverse(),
        attemptsLeft: LIMITS.maxCallAttempts - c.calls.filter(x => x.mode === 'VOICE' && (x.outcome === 'NO_ANSWER' || x.outcome === 'BUSY')).length,
      };
    }),
  start: id =>
    write(() => {
      const c = consultBy(id);
      const check = canStart(c, db.consults, Date.now());
      if (!check.ok) {
        throw new AppError(check.why === 'busy' ? 'VET_BUSY' : check.why === 'tooEarly' ? 'TOO_EARLY' : 'INVALID_TRANSITION');
      }
      c.status = 'IN_PROGRESS';
      c.startedAt = nowIso();
      c.events.push({type: 'STARTED', at: c.startedAt});
      const chat = conversationOf(c.farmId);
      post(c.farmId, {from: 'SYSTEM', card: {type: 'CONSULT_BOOKED', refId: c.id, no: c.no}});
      if (!chat.messages.some(m => m.text === c.question)) {
        post(c.farmId, {from: 'FARMER', text: c.question});
        c.attachments.filter(a => a.kind === 'IMAGE').forEach(a => post(c.farmId, {from: 'FARMER', attachment: a}));
      }
    }),
  complete: id =>
    write(() => {
      const c = consultBy(id);
      if (c.status !== 'IN_PROGRESS') {
        throw new AppError('INVALID_TRANSITION');
      }
      c.status = 'COMPLETED';
      c.endedAt = nowIso();
      c.events.push({type: 'COMPLETED', at: c.endedAt});
    }),
  markNoShow: id =>
    write(() => {
      const c = consultBy(id);
      if (!canMarkNoShow(c, Date.now())) {
        throw new AppError('TOO_EARLY');
      }
      c.status = 'NO_SHOW_FARMER';
      c.events.push({type: 'MISSED', at: nowIso()});
    }),
  saveNotes: (id, n) =>
    write(() => {
      const c = consultBy(id);
      if (c.notes.finalizedAt) {
        throw new AppError('NOTES_FINAL');
      }
      Object.assign(c.notes, copy(n), {savedAt: nowIso()});
    }),
  finalizeNotes: id =>
    write(() => {
      const c = consultBy(id);
      if (c.notes.finalizedAt || !notesComplete(c.notes)) {
        throw new AppError('INVALID_TRANSITION');
      }
      c.notes.finalizedAt = nowIso();
      c.events.push({type: 'NOTES_FINAL', at: c.notes.finalizedAt});
    }),
  addAddendum: (id, text) =>
    write(() => {
      consultBy(id).notes.addenda.push({id: uid('ad'), text, at: nowIso()});
    }),
  addFollowUp: (id, f) =>
    write(() => {
      consultBy(id).followUps.push({...copy(f), id: uid('fu')});
    }),
  setFollowUp: (id, followUpId, to) =>
    write(() => {
      must(consultBy(id).followUps.find(f => f.id === followUpId)).status = to;
    }),
  addCaseFile: (id, file) =>
    write(() => {
      consultBy(id).attachments.push({...copy(file), id: uid('a')});
    }),
  logCall: (id, call) =>
    write(() => {
      const c = consultBy(id);
      c.calls.push({...call, id: uid('call'), at: nowIso()});
      if (call.outcome === 'COMPLETED') {
        post(c.farmId, {from: 'SYSTEM', card: {type: 'CALL_ENDED', refId: id, seconds: call.seconds, mode: call.mode}});
      }
    }),

  conversations: () => read(conversationRows),
  chat: farmId =>
    read(() => ({
      conversation: conversationOf(farmId),
      farm: farmBy(farmId),
      flock: flockBy(liveOf(farmId)?.flockId ?? must(db.flocks.find(f => f.farmId === farmId)).id),
      open: chatOpen(lastConsultAt(farmId), Date.now()),
      live: liveOf(farmId),
    })),
  send: async (farmId, m) => {
    if (!chatOpen(lastConsultAt(farmId), Date.now())) {
      throw new AppError('DM_WINDOW_CLOSED');
    }
    deliver(farmId, post(farmId, {from: 'VET', text: m.text, ...(m.attachment ? {attachment: {...m.attachment, id: uid('a')}} : {}), state: 'sending'}));
  },
  retry: async (farmId, messageId) => {
    const m = conversationOf(farmId).messages.find(x => x.id === messageId);
    if (m?.state === 'failed') {
      deliver(farmId, m);
    }
  },
  markRead: async farmId => {
    const c = conversationOf(farmId);
    const last = c.messages[c.messages.length - 1]?.seq ?? 0;
    if (c.vetReadSeq !== last) {
      c.vetReadSeq = last;
      db.notices.forEach(n => {
        if (n.type === 'CHAT' && n.refId === farmId) {
          n.read = true;
        }
      });
      changed();
    }
  },
  quickReplies: () => read(() => db.quickReplies),
  saveQuickReplies: list =>
    write(() => {
      db.quickReplies = copy(list);
    }),

  medicines: () => read(() => MEDICINES),
  templates: () => read(() => RX_TEMPLATES),
  prescriptions: () => read(() => [...db.prescriptions].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).map(rxRow)),
  prescription: id => read(() => rxRow(must(db.prescriptions.find(p => p.id === id)))),
  saveDraft: d => write(() => storeDraft(d).id),
  issue: d =>
    write(() => {
      signCheck(d);
      const rx = storeDraft(d);
      rx.status = 'ACTIVE';
      rx.issuedAt = nowIso();
      rx.validTill = new Date(Date.now() + d.validDays * DAY).toISOString();
      const old = db.prescriptions.find(p => p.id === d.supersedesId);
      if (old) {
        old.status = 'SUPERSEDED';
        old.supersededById = rx.id;
      }
      const out = db.outside.find(o => o.id === d.outsideId);
      if (out) {
        out.status = 'COUNTERSIGNED';
        out.rxId = rx.id;
      }
      db.consults.find(c => c.id === d.consultId)?.events.push({type: 'RX_ISSUED', at: rx.issuedAt});
      post(d.farmId, {from: 'SYSTEM', card: {type: 'RX_ISSUED', refId: rx.id, no: rx.no}});
      return rx.id;
    }),
  cancelRx: (id, reason) =>
    write(() => {
      const rx = must(db.prescriptions.find(p => p.id === id));
      if (!['DRAFT', 'ACTIVE', 'PARTLY_DISPENSED', 'FULLY_DISPENSED'].includes(rx.status)) {
        throw new AppError('INVALID_TRANSITION');
      }
      rx.status = 'CANCELLED';
      rx.cancelReason = reason;
    }),
  saveOutcome: (id, o) =>
    write(() => {
      must(db.prescriptions.find(p => p.id === id)).outcome = copy(o);
    }),
  outside: () => read(() => db.outside.map(outsideRow)),
  rejectOutside: (id, reason) =>
    write(() => {
      const o = must(db.outside.find(x => x.id === id));
      o.status = 'REJECTED';
      o.rejectReason = reason;
    }),

  labTests: () => read(() => LAB_TESTS),
  labs: () => read(() => [...db.labs].sort((a, b) => Date.parse(b.requestedAt) - Date.parse(a.requestedAt)).map(l => labRow(l.id))),
  requestLab: r =>
    write(() => {
      r.testIds.forEach(testId => {
        const n = ++db.counters.LT;
        db.labs.push({
          id: uid('l'),
          no: docNo('LT', new Date().getFullYear(), n),
          farmId: r.farmId,
          flockId: r.flockId,
          consultId: r.consultId,
          testId,
          status: 'AWAITING_FARMER_CONSENT',
          requestedAt: nowIso(),
          consentBy: new Date(Math.min(Date.now() + LIMITS.labConsentHours * HOUR, Date.parse(r.pickupAt))).toISOString(),
          pickupAt: r.pickupAt,
          note: r.note,
          seen: true,
        });
      });
      const c = db.consults.find(x => x.id === r.consultId);
      c?.events.push({type: 'LAB_REQUESTED', at: nowIso()});
      post(r.farmId, {from: 'SYSTEM', card: {type: 'LAB_UPDATE', refId: db.labs[db.labs.length - 1].id, no: db.labs[db.labs.length - 1].no}});
    }),
  markLabSeen: async id => {
    const l = db.labs.find(x => x.id === id);
    if (l && !l.seen) {
      l.seen = true;
      changed();
    }
  },

  patients: () => read(patientRows),
  patient: farmId =>
    read(() => {
      const row = patientRow(farmId);
      if (!row) {
        throw new AppError('PATIENT_WINDOW');
      }
      return {
        ...row,
        consults: db.consults.filter(c => c.farmId === farmId && c.status !== 'WAITING').sort(byNewest),
        prescriptions: db.prescriptions.filter(p => p.farmId === farmId).reverse(),
        labs: db.labs.filter(l => l.farmId === farmId).reverse(),
        chatOpen: chatOpen(lastConsultAt(farmId), Date.now()),
      };
    }),

  availability: () => read(() => ({hours: db.hours, timeOff: db.timeOff})),
  saveHours: hours =>
    write(() => {
      if (bookingsOutside(hours, db.consults, Date.now()).length) {
        throw new AppError('BOOKINGS_AFFECTED');
      }
      db.hours = copy(hours);
    }),
  addTimeOff: t =>
    write(() => {
      if (bookingsDuring(t, db.consults, Date.now()).length) {
        throw new AppError('BOOKINGS_AFFECTED');
      }
      db.timeOff.push({...t, id: uid('to')});
    }),
  removeTimeOff: id =>
    write(() => {
      db.timeOff = db.timeOff.filter(t => t.id !== id);
    }),

  analytics: period => read(() => analyse(db.consults, db.prescriptions, period, Date.now())),
  notices: () => read(() => db.notices.map(notice => ({notice, farm: db.farms.find(f => f.id === notice.farmId)}))),
  markNoticesRead: async ids => {
    db.notices.forEach(n => {
      if (!ids || ids.includes(n.id)) {
        n.read = true;
      }
    });
    changed();
  },
};

/** What the server does on its own: accepted requests go back, old ones time out, queued messages leave. */
export const tick = () => {
  const now = Date.now();
  let dirty = false;
  for (const c of db.consults) {
    if (c.status === 'ASSIGNED' && assignLeft(c, now) <= 0) {
      c.status = 'WAITING';
      c.acceptedAt = undefined;
      dirty = true;
      emit({type: 'requeued'});
    } else if (c.status === 'WAITING' && c.queuedAt && now - Date.parse(c.queuedAt) > LIMITS.instantMaxWaitMinutes * MIN) {
      c.status = 'TIMED_OUT';
      dirty = true;
    }
  }
  if (!demoFlags().offline) {
    for (const c of db.conversations) {
      for (const m of c.messages) {
        if (m.state === 'waiting') {
          deliver(c.farmId, m);
        }
      }
    }
  }
  if (dirty) {
    changed();
  }
};

/** The demo panel plays the farmer. */
export const demo = {
  request: (mode: ConsultMode) => {
    const item = requestItem(mode, 'My birds are coughing since morning and 8 died today. Please help.');
    changed();
    emit({type: 'request', item: copy(item)});
  },
  message: (withPhoto: boolean) => {
    const farmId = (db.consults.find(c => c.status === 'IN_PROGRESS') ?? must(db.consults.find(c => c.status === 'COMPLETED'))).farmId;
    post(farmId, withPhoto ? {from: 'FARMER', attachment: {id: uid('a'), kind: 'IMAGE', name: 'photo.jpg', sample: 'birds'}} : {from: 'FARMER', text: 'Doctor, please check. Two more birds are weak.'});
    notify('CHAT', farmId, farmId);
    changed();
  },
  /** Needs a live consult: farmers can only call inside one. */
  call: (mode: 'VOICE' | 'VIDEO') => {
    const c = db.consults.find(x => x.status === 'IN_PROGRESS');
    if (!c) {
      return false;
    }
    emit({type: 'incomingCall', consultId: c.id, mode});
    return true;
  },
  /** The farmer approves and the lab moves on, up to a result. */
  advanceLabs: () => {
    const ORDER = ['AWAITING_FARMER_CONSENT', 'PENDING_PAYMENT', 'PICKUP_SCHEDULED', 'AT_LAB', 'TESTING', 'RESULT_READY'] as const;
    db.labs.forEach(l => {
      const i = ORDER.indexOf(l.status as (typeof ORDER)[number]);
      if (i >= 0 && i < ORDER.length - 1) {
        l.status = ORDER[i + 1];
        if (l.status === 'RESULT_READY') {
          l.result = resultFor(l.testId);
          l.seen = false;
          notify('LAB', l.id, l.farmId);
        }
      }
    });
    changed();
  },
  expireTimers: () => {
    db.consults.forEach(c => {
      if (c.status === 'ASSIGNED') {
        c.acceptedAt = new Date(Date.now() - LIMITS.assignStartMinutes * MIN).toISOString();
      }
    });
    tick();
  },
  decideApplication: (approve: boolean) => {
    application = approve ? {status: 'APPROVED', at: nowIso()} : {status: 'REJECTED', at: nowIso(), reason: 'The certificate photo is not readable.'};
    changed();
  },
  setProfileActive: (active: boolean) => {
    db.vet.status = active ? 'ACTIVE' : 'INACTIVE';
    db.vet.online = db.vet.online && active;
    changed();
  },
  reset: (empty: boolean) => {
    const keep = {photo: db.vet.photo};
    db = empty ? emptyDb(Date.now()) : buildDb(Date.now());
    Object.assign(db.vet, keep);
    application = null;
    changed();
  },
  refresh: changed,
};
