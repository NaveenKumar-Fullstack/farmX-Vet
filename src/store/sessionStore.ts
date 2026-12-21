import {create} from 'zustand';
import {persist} from 'zustand/middleware';
import {zustandStorage} from '@/core/storage/appStorage';
import type {VetApplication} from '@/domain/types';

export type Language = 'en' | 'hi';

interface SessionState {
  hydrated: boolean;
  language: Language | null;
  introSeen: boolean;
  signedIn: boolean;
  lockEnabled: boolean;
  biometrics: boolean;
  /** The app lock was offered once after signing in. */
  lockOffered: boolean;
  requestSound: boolean;
  notifications: boolean;
  /** "Apply as a vet", kept until it is sent. */
  applicationDraft: VetApplication | null;
  applicationSent: boolean;
  set: (p: Partial<Omit<SessionState, 'set' | 'hydrated'>>) => void;
}

/** Choices that survive a restart. No farm or farmer data is ever stored here. */
export const useSession = create<SessionState>()(
  persist(
    set => ({
      hydrated: false,
      language: null,
      introSeen: false,
      signedIn: false,
      lockEnabled: false,
      biometrics: false,
      lockOffered: false,
      requestSound: true,
      notifications: true,
      applicationDraft: null,
      applicationSent: false,
      set: p => set(p),
    }),
    {
      name: 'farmx-vet-session',
      storage: zustandStorage,
      partialize: ({hydrated: _h, set: _s, ...rest}) => rest,
      onRehydrateStorage: () => () => ready(),
    },
  ),
);

function ready() {
  useSession.setState({hydrated: true});
}

/** The launch animation still covers the app. */
export const useSplash = create<{done: boolean}>(() => ({done: false}));

/** The app lock: asked on cold start and after a while in the background. */
export const useLock = create<{locked: boolean; setLocked: (locked: boolean) => void}>(set => ({
  locked: true,
  setLocked: locked => set({locked}),
}));
