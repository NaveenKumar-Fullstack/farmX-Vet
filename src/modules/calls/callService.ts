import {create} from 'zustand';
import type {CallLog} from '@/domain/types';
import {vetRepository} from '@/repositories';

export type CallMode = 'VOICE' | 'VIDEO';
export type CallPhase = 'precheck' | 'incoming' | 'ringing' | 'connected' | 'reconnecting' | 'ended';
export type CallEvent = 'ringing' | 'connected' | 'reconnecting' | 'ended';

/**
 * What a calling SDK (masked phone bridge for voice, a video SDK later) must offer. The UI only
 * knows this; `fakeCallService` plays it until a vendor is chosen.
 */
export interface CallService {
  dial(mode: CallMode, on: (e: CallEvent, outcome?: CallLog['outcome']) => void): void;
  answer(on: (e: CallEvent, outcome?: CallLog['outcome']) => void): void;
  hangUp(): void;
}

type Demo = 'answer' | 'NO_ANSWER' | 'BUSY' | 'FAILED';
let timers: ReturnType<typeof setTimeout>[] = [];
let handler: ((e: CallEvent, outcome?: CallLog['outcome']) => void) | null = null;
let nextResult: Demo = 'answer';
const later = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

export const fakeCallService: CallService = {
  dial: (_mode, on) => {
    handler = on;
    on('ringing');
    const result = nextResult;
    nextResult = 'answer';
    later(result === 'NO_ANSWER' ? 6000 : 2800, () => (result === 'answer' ? on('connected') : on('ended', result)));
  },
  answer: on => {
    handler = on;
    later(500, () => on('connected'));
  },
  hangUp: () => {
    timers.forEach(clearTimeout);
    timers = [];
    handler = null;
  },
};
/** Demo panel: how the next dialled call ends, and a drop in the connection. */
export const fakeCalls = {
  next: (r: Demo) => {
    nextResult = r;
  },
  drop: () => {
    handler?.('reconnecting');
    later(7000, () => handler?.('connected'));
  },
};

export interface ActiveCall {
  consultId: string;
  farmId: string;
  farmerName: string;
  farmName: string;
  mode: CallMode;
  direction: 'in' | 'out';
  phase: CallPhase;
  connectedAt: number | null;
  seconds: number;
  outcome: CallLog['outcome'] | null;
  attemptsLeft: number;
  minimized: boolean;
  muted: boolean;
  speaker: boolean;
  camera: boolean;
  front: boolean;
}
type Who = Pick<ActiveCall, 'consultId' | 'farmId' | 'farmerName' | 'farmName' | 'attemptsLeft'>;

interface CallState {
  call: ActiveCall | null;
  open: (who: Who, mode: CallMode) => void;
  incoming: (who: Who, mode: CallMode) => void;
  dial: () => void;
  accept: () => void;
  end: () => void;
  close: () => void;
  patch: (p: Partial<ActiveCall>) => void;
}

const service: CallService = fakeCallService;

/** The one call of the app. It lives above navigation, so a small window can stay while the vet works. */
export const useCall = create<CallState>((set, get) => {
  const patch = (p: Partial<ActiveCall>) => set(s => (s.call ? {call: {...s.call, ...p}} : s));
  const finish = (outcome: CallLog['outcome']) => {
    const c = get().call;
    if (!c || c.phase === 'ended') {
      return;
    }
    service.hangUp();
    const seconds = c.connectedAt ? Math.round((Date.now() - c.connectedAt) / 1000) : 0;
    const missed = outcome === 'NO_ANSWER' || outcome === 'BUSY';
    patch({phase: 'ended', outcome, seconds, minimized: false, attemptsLeft: c.attemptsLeft - (missed && c.mode === 'VOICE' ? 1 : 0)});
    if (c.connectedAt || missed || outcome === 'FAILED') {
      vetRepository.logCall(c.consultId, {mode: c.mode, seconds, outcome}).catch(() => undefined);
    }
  };
  const on = (e: CallEvent, outcome?: CallLog['outcome']) => {
    const c = get().call;
    if (!c || c.phase === 'ended') {
      return;
    }
    if (e === 'connected') {
      patch({phase: 'connected', connectedAt: c.connectedAt ?? Date.now()});
    } else if (e === 'ended') {
      finish(outcome ?? 'COMPLETED');
    } else {
      patch({phase: e});
    }
  };
  const fresh = (who: Who, mode: CallMode, direction: 'in' | 'out', phase: CallPhase): ActiveCall => ({
    ...who,
    mode,
    direction,
    phase,
    connectedAt: null,
    seconds: 0,
    outcome: null,
    minimized: false,
    muted: false,
    speaker: mode === 'VIDEO',
    camera: true,
    front: true,
  });
  const busy = () => {
    const c = get().call;
    return !!c && c.phase !== 'ended';
  };
  return {
    call: null,
    patch,
    open: (who, mode) => {
      if (busy()) {
        patch({minimized: false});
        return;
      }
      set({call: fresh(who, mode, 'out', mode === 'VIDEO' ? 'precheck' : 'ringing')});
      if (mode === 'VOICE') {
        service.dial(mode, on);
      }
    },
    incoming: (who, mode) => {
      if (!busy()) {
        set({call: fresh(who, mode, 'in', 'incoming')});
      }
    },
    dial: () => {
      const c = get().call;
      if (c) {
        patch({phase: 'ringing', connectedAt: null, seconds: 0, outcome: null});
        service.dial(c.mode, on);
      }
    },
    accept: () => {
      patch({phase: 'ringing'});
      service.answer(on);
    },
    end: () => {
      const c = get().call;
      if (c && !c.connectedAt) {
        // Nobody talked: hanging up is not an attempt.
        service.hangUp();
        set({call: null});
      } else {
        finish('COMPLETED');
      }
    },
    close: () => {
      service.hangUp();
      set({call: null});
    },
  };
});
