import {useEffect, useSyncExternalStore} from 'react';
import {readJson, writeJson} from '../vetkit/platform';

/**
 * One small store per tool, shared by the vet app and the vet panel. The state object is edited in
 * place and every change redraws the screens that use it; `keep` decides what survives a restart.
 */
export interface Live<S> {
  s: S;
  use: () => S;
  set: (fn: (s: S) => void) => void;
}

export function live<S extends object, K>(key: string, init: () => S, keep: (s: S) => K, restore: (s: S, saved: K) => void): Live<S> {
  const s = init();
  let version = 0;
  let asked = false;
  let touched = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const tell = () => {
    version += 1;
    listeners.forEach(l => l());
  };
  const load = () => {
    if (asked) {
      return;
    }
    asked = true;
    readJson<K>(key)
      .then(saved => {
        // Work started before the saved copy arrived wins over it.
        if (saved && !touched) {
          restore(s, saved);
          tell();
        }
      })
      .catch(() => undefined);
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  const useStore = () => {
    useSyncExternalStore(subscribe, () => version, () => version);
    useEffect(load, []);
    return s;
  };
  return {
    s,
    use: useStore,
    set: fn => {
      touched = true;
      fn(s);
      clearTimeout(timer);
      timer = setTimeout(() => writeJson(key, keep(s)), 400);
      tell();
    },
  };
}
