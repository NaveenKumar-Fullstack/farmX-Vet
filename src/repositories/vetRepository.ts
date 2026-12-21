import type {Analysis, Period} from '@/domain/analytics';
import type {
  ApplicationState,
  Attachment,
  CallLog,
  Consult,
  Conversation,
  ConversationRow,
  Farm,
  Flock,
  FollowUp,
  FollowUpStatus,
  HoursRule,
  LabBooking,
  LabTest,
  Medicine,
  Notice,
  NotesInput,
  Outcome,
  OutsideRx,
  Prescription,
  QueueItem,
  QuickReply,
  RxDraft,
  RxTemplate,
  TimeOff,
  Vet,
  VetApplication,
  VetEdit,
} from '@/domain/types';

/** Every failure a screen may meet; the text is `errors.<code>`. */
export type ErrorCode =
  | 'NETWORK'
  | 'SERVER'
  | 'WRONG_OTP'
  | 'NOT_FOUND'
  | 'ALREADY_TAKEN'
  | 'VET_BUSY'
  | 'VET_SLOT_CONFLICT'
  | 'VET_NOT_ACTIVE'
  | 'TOO_EARLY'
  | 'INVALID_TRANSITION'
  | 'BOOKINGS_AFFECTED'
  | 'NOTES_FINAL'
  | 'DM_WINDOW_CLOSED'
  | 'RX_INVALID'
  | 'PATIENT_WINDOW';

export class AppError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
    this.name = 'AppError';
  }
}

export interface ConsultRow {
  consult: Consult;
  farm: Farm;
  flock: Flock;
}
/** Everything the consultation room shows. */
export interface Workspace extends ConsultRow {
  past: Consult[];
  prescriptions: Prescription[];
  labs: LabBooking[];
  attemptsLeft: number;
}
export interface PatientRow {
  farm: Farm;
  flocks: Flock[];
  lastConsultAt: string;
  rising: boolean;
  /** Highest 3-day daily mortality of its flocks, %. */
  mortality: number;
}
export interface PatientRecord extends PatientRow {
  consults: Consult[];
  prescriptions: Prescription[];
  labs: LabBooking[];
  chatOpen: boolean;
}
export interface RxRow {
  rx: Prescription;
  farm: Farm;
  flocks: Flock[];
}
export interface LabRow {
  lab: LabBooking;
  test: LabTest;
  farm: Farm;
  flock: Flock;
}
export interface OutsideRow {
  outside: OutsideRx;
  farm: Farm;
  flock: Flock;
}
export interface NoticeRow {
  notice: Notice;
  farm?: Farm;
}
export interface Todo {
  notes: {row: ConsultRow; hours: number}[];
  drafts: RxRow[];
  outside: OutsideRow[];
  chats: ConversationRow[];
  labs: LabRow[];
}
export interface Dashboard {
  vet: Vet;
  live: ConsultRow | null;
  next: ConsultRow | null;
  queue: QueueItem[];
  today: {done: number; left: number; waiting: number; rating: number | null};
  todo: Todo;
  week: Analysis;
  critical: PatientRow[];
  unreadNotices: number;
}
export interface Availability {
  hours: HoursRule[];
  timeOff: TimeOff[];
}
export interface ChatView {
  conversation: Conversation;
  farm: Farm;
  flock: Flock;
  open: boolean;
  live: Consult | null;
}

export type VetEvent =
  | {type: 'request'; item: QueueItem}
  | {type: 'incomingCall'; consultId: string; mode: 'VOICE' | 'VIDEO'}
  | {type: 'requeued'};

/**
 * The only door between screens and data. The UI phase uses `mockVetRepository`; the API phase adds
 * another implementation of this interface and switches it in `repositories/index.ts`.
 */
export interface VetRepository {
  /** Something changed on the "server": mounted screens load again quietly. */
  subscribe(listener: () => void): () => void;
  onEvent(listener: (e: VetEvent) => void): () => void;

  requestOtp(phone: string): Promise<void>;
  verifyOtp(phone: string, otp: string): Promise<void>;
  submitApplication(a: VetApplication): Promise<void>;
  application(): Promise<ApplicationState | null>;

  me(): Promise<Vet>;
  updateMe(edit: VetEdit): Promise<void>;
  setOnline(online: boolean): Promise<void>;
  dashboard(): Promise<Dashboard>;

  /** For the tab bar: the consult that is running or just accepted, and unread chats. */
  badges(): Promise<{live: ConsultRow | null; unread: number}>;

  queue(): Promise<QueueItem[]>;
  accept(consultId: string): Promise<void>;
  hideRequest(consultId: string): Promise<void>;

  consults(): Promise<ConsultRow[]>;
  consult(id: string): Promise<ConsultRow>;
  workspace(id: string): Promise<Workspace>;
  start(id: string): Promise<void>;
  complete(id: string): Promise<void>;
  markNoShow(id: string): Promise<void>;
  saveNotes(id: string, notes: NotesInput): Promise<void>;
  finalizeNotes(id: string): Promise<void>;
  addAddendum(id: string, text: string): Promise<void>;
  addFollowUp(id: string, f: Omit<FollowUp, 'id'>): Promise<void>;
  setFollowUp(id: string, followUpId: string, to: FollowUpStatus): Promise<void>;
  addCaseFile(id: string, file: Omit<Attachment, 'id'>): Promise<void>;
  logCall(id: string, call: Omit<CallLog, 'id' | 'at'>): Promise<void>;

  conversations(): Promise<ConversationRow[]>;
  chat(farmId: string): Promise<ChatView>;
  send(farmId: string, m: {text?: string; attachment?: Omit<Attachment, 'id'>}): Promise<void>;
  retry(farmId: string, messageId: string): Promise<void>;
  markRead(farmId: string): Promise<void>;
  quickReplies(): Promise<QuickReply[]>;
  saveQuickReplies(list: QuickReply[]): Promise<void>;

  medicines(): Promise<Medicine[]>;
  templates(): Promise<RxTemplate[]>;
  prescriptions(): Promise<RxRow[]>;
  prescription(id: string): Promise<RxRow>;
  saveDraft(d: RxDraft): Promise<string>;
  /** Signs the draft. Returns the prescription id. */
  issue(d: RxDraft): Promise<string>;
  cancelRx(id: string, reason: string): Promise<void>;
  saveOutcome(id: string, o: Outcome): Promise<void>;
  outside(): Promise<OutsideRow[]>;
  rejectOutside(id: string, reason: string): Promise<void>;

  labTests(): Promise<LabTest[]>;
  labs(): Promise<LabRow[]>;
  requestLab(r: {farmId: string; flockId: string; consultId?: string; testIds: string[]; pickupAt: string; note?: string}): Promise<void>;
  markLabSeen(id: string): Promise<void>;

  patients(): Promise<PatientRow[]>;
  patient(farmId: string): Promise<PatientRecord>;

  availability(): Promise<Availability>;
  /** Rejects with BOOKINGS_AFFECTED when booked consults would be left outside. */
  saveHours(hours: HoursRule[]): Promise<void>;
  addTimeOff(t: Omit<TimeOff, 'id'>): Promise<void>;
  removeTimeOff(id: string): Promise<void>;

  analytics(period: Period): Promise<Analysis>;
  notices(): Promise<NoticeRow[]>;
  markNoticesRead(ids?: string[]): Promise<void>;
}
