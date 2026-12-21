import {create} from 'zustand';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: number;
  type: ToastType;
  title: string;
  message?: string;
  /** ms; 0 keeps it until dismissed. */
  duration: number;
}

interface ToastState {
  current: ToastItem | null;
  queue: ToastItem[];
  show: (t: Omit<ToastItem, 'id' | 'duration'> & {duration?: number}) => number;
  dismiss: (id?: number) => void;
}

const DEFAULT_DURATION: Record<ToastType, number> = {success: 3200, info: 3200, warning: 4200, error: 4800};
let seq = 0;

export const useToastStore = create<ToastState>((set, get) => ({
  current: null,
  queue: [],
  show: t => {
    const item: ToastItem = {...t, id: ++seq, duration: t.duration ?? DEFAULT_DURATION[t.type]};
    const {current, queue} = get();
    // Same message already on screen → don't stack duplicates.
    if (current && current.title === item.title && current.message === item.message) {
      return current.id;
    }
    current ? set({queue: [...queue, item].slice(-3)}) : set({current: item});
    return item.id;
  },
  dismiss: id => {
    const {current, queue} = get();
    if (id !== undefined && current?.id !== id) {
      set({queue: queue.filter(q => q.id !== id)});
      return;
    }
    set({current: queue[0] ?? null, queue: queue.slice(1)});
  },
}));

type Msg = {title: string; message?: string} | string;
const norm = (m: Msg, message?: string) => (typeof m === 'string' ? {title: m, message} : m);

/**
 * Global top toast. Usable anywhere (screens, services, stores):
 *   toast.success('Money added', '₹500 added to your wallet')
 *   toast.error(PAYMENT_MESSAGES.failed)  // getters translate when read
 */
export const toast = {
  success: (m: Msg, message?: string) => useToastStore.getState().show({type: 'success', ...norm(m, message)}),
  error: (m: Msg, message?: string) => useToastStore.getState().show({type: 'error', ...norm(m, message)}),
  info: (m: Msg, message?: string) => useToastStore.getState().show({type: 'info', ...norm(m, message)}),
  warning: (m: Msg, message?: string) => useToastStore.getState().show({type: 'warning', ...norm(m, message)}),
  dismiss: (id?: number) => useToastStore.getState().dismiss(id),
};
