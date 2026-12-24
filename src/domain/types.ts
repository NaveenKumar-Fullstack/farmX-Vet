/**
 * FarmX Vet domain model. Names and values follow the backend (vet-service, `/vet/doctor`),
 * so the API phase maps fields instead of changing screens.
 */
export type ISO = string;
export type ConsultMode = 'CHAT' | 'VOICE' | 'VIDEO';
export type BookingType = 'SCHEDULED' | 'INSTANT';
/** The backend statuses a vet can meet (HOLD, EXPIRED and PAYMENT_FAILED never reach a vet). */
export type ConsultStatus =
  | 'BOOKED'
  | 'WAITING'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'TIMED_OUT'
  | 'CANCELLED_BY_FARMER'
  | 'CANCELLED_BY_VET'
  | 'NO_SHOW_FARMER'
  | 'NO_SHOW_VET';

export type BirdType = 'LAYER' | 'BROILER' | 'BREEDER' | 'PULLET' | 'COCKEREL';

export interface Farm {
  id: string;
  code: string;
  name: string;
  farmerName: string;
  village: string;
  district: string;
  state: string;
  productionTypes: BirdType[];
}

export interface DayStat {
  date: string;
  deaths: number;
  /** Birds alive at the start of the day. */
  birds: number;
  eggs?: number;
}

export interface Flock {
  id: string;
  farmId: string;
  shed: string;
  birdType: BirdType;
  ageDays: number;
  startCount: number;
  count: number;
  avgWeightKg: number;
  /** Last 14 days, oldest first. */
  trend: DayStat[];
}

export type AttachmentKind = 'IMAGE' | 'VIDEO' | 'PDF';
export interface Attachment {
  id: string;
  kind: AttachmentKind;
  name: string;
  /** Local file. */
  uri?: string;
  /** Bundled sample picture (mock data only). */
  sample?: 'farm' | 'birds' | 'shed';
}

export interface Notes {
  history: string;
  observations: string;
  provisionalDiagnosis: string;
  differentials: string[];
  advice: string;
  savedAt?: ISO;
  finalizedAt?: ISO;
  addenda: {id: string; text: string; at: ISO}[];
}
export type NotesInput = Pick<Notes, 'history' | 'observations' | 'provisionalDiagnosis' | 'differentials' | 'advice'>;

export type FollowUpType = 'FIELD_VISIT' | 'REVIEW_CONSULT' | 'LAB';
export type FollowUpStatus = 'CONDITIONAL' | 'CONFIRMED' | 'NOT_NEEDED' | 'DONE';
export interface FollowUp {
  id: string;
  type: FollowUpType;
  status: FollowUpStatus;
  dueDate?: ISO;
  condition?: string;
  note?: string;
}

export interface CallLog {
  id: string;
  mode: 'VOICE' | 'VIDEO';
  at: ISO;
  seconds: number;
  outcome: 'COMPLETED' | 'NO_ANSWER' | 'BUSY' | 'FAILED';
}

export type ConsultEventType =
  | 'CREATED'
  | 'ASSIGNED'
  | 'STARTED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'MISSED'
  | 'RX_ISSUED'
  | 'NOTES_FINAL'
  | 'LAB_REQUESTED';
export interface Review {
  stars: number;
  tags: string[];
  text?: string;
  at: ISO;
}

export interface Consult {
  id: string;
  no: string;
  status: ConsultStatus;
  booking: BookingType;
  mode: ConsultMode;
  farmId: string;
  flockId: string;
  slotStart?: ISO;
  slotEnd?: ISO;
  queuedAt?: ISO;
  acceptedAt?: ISO;
  startedAt?: ISO;
  endedAt?: ISO;
  createdAt: ISO;
  fee: number;
  question: string;
  attachments: Attachment[];
  share: {purchases: boolean; rxHistory: boolean};
  purchases?: {name: string; qty: string; on: ISO}[];
  orderNo?: string;
  events: {type: ConsultEventType; at: ISO}[];
  notes: Notes;
  followUps: FollowUp[];
  calls: CallLog[];
  review?: Review;
}

/** A waiting request. The farmer stays anonymous until a vet accepts. */
export interface QueueItem {
  consultId: string;
  no: string;
  mode: ConsultMode;
  queuedAt: ISO;
  birdType: BirdType;
  birds: number;
  ageDays: number;
  question: string;
  hasOrder: boolean;
}

export type CardType = 'RX_ISSUED' | 'CALL_ENDED' | 'LAB_UPDATE' | 'CONSULT_BOOKED';
export interface ChatMessage {
  id: string;
  seq: number;
  from: 'VET' | 'FARMER' | 'SYSTEM';
  at: ISO;
  text?: string;
  attachment?: Attachment;
  card?: {type: CardType; refId?: string; no?: string; seconds?: number; mode?: ConsultMode};
  /** Only for the vet's own messages. */
  state?: 'sending' | 'waiting' | 'sent' | 'failed';
}
export interface Conversation {
  id: string;
  farmId: string;
  messages: ChatMessage[];
  vetReadSeq: number;
  farmerReadSeq: number;
  farmerTyping: boolean;
}
export interface ConversationRow {
  id: string;
  farm: Farm;
  last?: ChatMessage;
  unread: number;
  live: boolean;
}

export type DoseUnit =
  | 'MG_PER_KG_PER_DAY'
  | 'MG_PER_KG_PER_DOSE'
  | 'ML_PER_L_WATER'
  | 'G_PER_L_WATER'
  | 'G_PER_KG_FEED'
  | 'DOSE_PER_BIRD';
export type RxRoute = 'WATER' | 'FEED' | 'ORAL' | 'INJECTION' | 'SPRAY' | 'EYE_DROP' | 'TOPICAL';
export type RxFrequency = 'ONCE' | 'DAILY' | 'TWICE_DAILY' | 'THRICE_DAILY' | 'ALTERNATE_DAYS' | 'WEEKLY';

export interface Medicine {
  id: string;
  name: string;
  molecule: string;
  /** Active per ml or g. Absent when there is no mass concentration (vaccines). */
  strength?: {mg: number; per: 'ML' | 'G'};
  strengthLabel: string;
  pack: {size: number; unit: 'ML' | 'G' | 'DOSE'};
  inStock: boolean;
  antimicrobial: boolean;
  birdTypes: BirdType[];
  /** null = not stated on the label, the vet must enter it. */
  eggDays: number | null;
  meatDays: number | null;
  defaults: {dose: number; doseUnit: DoseUnit; route: RxRoute; frequency: RxFrequency; days: number};
}

export interface RxItem {
  medicineId: string;
  dose: number;
  doseUnit: DoseUnit;
  route: RxRoute;
  frequency: RxFrequency;
  days: number;
  avgWeightKg?: number;
  waterLitresPerDay?: number;
  feedKgPerDay?: number;
  eggDays?: number;
  meatDays?: number;
  instructions?: string;
}
export type RxStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'PARTLY_DISPENSED'
  | 'FULLY_DISPENSED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'SUPERSEDED';
export type RxWarningType = 'DUPLICATE_THERAPY' | 'INTERACTION' | 'OFF_LABEL';
export interface RxWarning {
  type: RxWarningType;
  line: number;
  medicine: string;
  other?: string;
}
export interface RxDraft {
  id?: string;
  farmId: string;
  consultId?: string;
  outsideId?: string;
  supersedesId?: string;
  diagnosis: string;
  flocks: {flockId: string; affected: number}[];
  validDays: number;
  items: RxItem[];
  notes?: string;
  repeat?: {everyDays: number; cycles: number};
  /** Written reason per warning key. */
  reasons: Record<string, string>;
}
export interface Outcome {
  recoveryPct?: number;
  mortalityStoppedDay?: number;
  waterIntakePct?: number;
  notes?: string;
  clearedOn?: ISO;
}
export interface Prescription extends RxDraft {
  id: string;
  no: string;
  status: RxStatus;
  antimicrobial: boolean;
  createdAt: ISO;
  issuedAt?: ISO;
  validTill?: ISO;
  cancelReason?: string;
  supersededById?: string;
  source: 'PANEL' | 'OUTSIDE_COUNTERSIGNED';
  outcome?: Outcome;
}
export interface RxTemplate {
  id: string;
  name: string;
  diagnosis: string;
  items: RxItem[];
}

export type OutsideStatus = 'UNDER_REVIEW' | 'COUNTERSIGNED' | 'REJECTED';
export interface OutsideRx {
  id: string;
  farmId: string;
  flockId: string;
  status: OutsideStatus;
  uploadedAt: ISO;
  note?: string;
  issuedBy: string;
  medicines: string[];
  rejectReason?: string;
  rxId?: string;
}

export type LabStatus =
  | 'AWAITING_FARMER_CONSENT'
  | 'PENDING_PAYMENT'
  | 'PICKUP_SCHEDULED'
  | 'AT_LAB'
  | 'TESTING'
  | 'RESULT_READY'
  | 'DECLINED'
  | 'SAMPLE_REJECTED';
export interface LabTest {
  id: string;
  name: string;
  sample: string;
  price: number;
}
export interface LabResult {
  titre?: {buckets: number[]; firstLog2: number; mean: number; cv: number; target: number};
  ast?: {organism: string; rows: {drug: string; result: 'S' | 'I' | 'R'}[]};
  table?: {label: string; value: string; range: string; ok: boolean}[];
}
export interface LabBooking {
  id: string;
  no: string;
  farmId: string;
  flockId: string;
  consultId?: string;
  testId: string;
  status: LabStatus;
  requestedAt: ISO;
  consentBy: ISO;
  pickupAt: ISO;
  note?: string;
  seen: boolean;
  result?: LabResult;
}

/** In rupees, set by the vet. Null: not offered. */
export interface VetFees {
  /** One consult by chat, voice or video. */
  tele: number | null;
  /** One visit to a farm. */
  visit: number | null;
  /** One farm for one year. */
  retainer: number | null;
}
export interface Vet {
  id: string;
  name: string;
  photo?: string;
  degrees: string[];
  title: string;
  about: string;
  languages: string[];
  specialities: string[];
  clinicName: string;
  clinicAddress: string;
  registrationNo: string;
  council: string;
  registrationValidTill: ISO;
  practiceSince: number;
  modes: ConsultMode[];
  fees: VetFees;
  online: boolean;
  status: 'ACTIVE' | 'ON_LEAVE' | 'BLOCKED' | 'INACTIVE';
  documents: {id: string; title: string; kind: 'CERTIFICATE' | 'EDUCATION'}[];
}
export type VetEdit = Partial<Pick<Vet, 'photo' | 'about' | 'languages' | 'clinicName' | 'clinicAddress' | 'fees'>>;

export interface HoursRule {
  id: string;
  /** 1 = Monday … 7 = Sunday */
  weekday: number;
  start: string;
  end: string;
  slotMinutes: number;
  modes: ConsultMode[];
}
export interface TimeOff {
  id: string;
  startsAt: ISO;
  endsAt: ISO;
  reason?: string;
}
export interface QuickReply {
  id: string;
  en: string;
  hi: string;
}

export type NoticeType = 'REQUEST' | 'BOOKING' | 'REMINDER' | 'CHAT' | 'NOTES' | 'LAB' | 'OUTSIDE_RX';
export interface Notice {
  id: string;
  type: NoticeType;
  at: ISO;
  read: boolean;
  farmId?: string;
  /** The item it opens. */
  refId: string;
}

export interface VetApplication {
  name: string;
  photo?: string;
  email: string;
  languages: string[];
  degrees: string;
  title: string;
  specialities: string[];
  practiceSince: string;
  about: string;
  council: string;
  registrationNo: string;
  registrationValidTill: string;
  certificate?: Attachment;
  clinicName: string;
  clinicAddress: string;
  serviceAreas: string;
  modes: ConsultMode[];
}
export interface ApplicationState {
  status: 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  at: ISO;
  reason?: string;
}
