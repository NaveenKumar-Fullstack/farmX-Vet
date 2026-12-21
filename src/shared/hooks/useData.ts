import {useCallback, useEffect, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {AppError, vetRepository} from '@/repositories';
import {toast} from '@/shared/components/toast/toast';

export interface Resource<T> {
  data: T | null;
  error: AppError | null;
  refreshing: boolean;
  reload: () => void;
}

export const toAppError = (e: unknown) => (e instanceof AppError ? e : new AppError('SERVER'));

/**
 * Loads once, then again quietly whenever the repository reports a change. Data already on screen
 * stays there when a later load fails.
 */
export const useData = <T>(load: () => Promise<T>, key = ''): Resource<T> => {
  const [state, setState] = useState<{key: string; data: T | null; error: AppError | null}>({key, data: null, error: null});
  const [refreshing, setRefreshing] = useState(false);
  const loader = useRef(load);
  loader.current = load;
  const run = useRef(0);

  const fetch = useCallback(
    async (manual: boolean) => {
      const id = ++run.current;
      if (manual) {
        setRefreshing(true);
      }
      try {
        const data = await loader.current();
        if (id === run.current) {
          setState({key, data, error: null});
        }
      } catch (e) {
        if (id === run.current) {
          setState(s => ({key, data: s.key === key ? s.data : null, error: toAppError(e)}));
        }
      } finally {
        if (id === run.current) {
          setRefreshing(false);
        }
      }
    },
    [key],
  );

  useEffect(() => {
    const runs = run;
    fetch(false);
    const stop = vetRepository.subscribe(() => fetch(false));
    return () => {
      stop();
      runs.current++;
    };
  }, [fetch]);

  const current = state.key === key;
  return {data: current ? state.data : null, error: current ? state.error : null, refreshing, reload: () => fetch(true)};
};

/** Runs an action with a busy flag; a refusal becomes a toast. Resolves to false when it failed. */
export const useAction = () => {
  const {t} = useTranslation();
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const run = useCallback(
    async (fn: () => Promise<unknown>): Promise<boolean> => {
      setBusy(true);
      try {
        await fn();
        return true;
      } catch (e) {
        toast.error(t(`errors.${toAppError(e).code}`));
        return false;
      } finally {
        if (alive.current) {
          setBusy(false);
        }
      }
    },
    [t],
  );
  return {busy, run};
};

/** The current time, refreshed every `ms` (timers, countdowns, "2 min ago"). */
export const useNow = (ms = 1000): number => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
};
