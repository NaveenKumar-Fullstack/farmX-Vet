import {create} from 'zustand';

interface DemoState {
  /** Plays a lost connection. */
  offline: boolean;
  /** The next request fails once. */
  failNext: boolean;
  set: (p: Partial<Pick<DemoState, 'offline' | 'failNext'>>) => void;
}

/** Switches of the hidden demo panel (mock builds only). */
export const useDemoStore = create<DemoState>(set => ({
  offline: false,
  failNext: false,
  set: p => set(p),
}));

let instant = false;
/** Tests answer at once instead of waiting like a network. */
export const setInstantMock = (on: boolean) => {
  instant = on;
};

export const demoFlags = () => ({
  instant,
  offline: useDemoStore.getState().offline,
  takeFailure: () => {
    const {failNext} = useDemoStore.getState();
    if (failNext) {
      useDemoStore.setState({failNext: false});
    }
    return failNext;
  },
});
