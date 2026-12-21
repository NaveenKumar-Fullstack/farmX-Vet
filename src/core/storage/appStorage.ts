import AsyncStorage from '@react-native-async-storage/async-storage';
import {createJSONStorage} from 'zustand/middleware';
import {createLogger} from '@/core/utils/logger';

const log = createLogger('appStorage');

/**
 * Non-sensitive local persistence (AsyncStorage). Never store tokens, OTPs or PINs
 * here — use `secureStorage` instead.
 */
export const appStorage = {
  async getItem<T>(key: string): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(key);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch (error) {
      log.warn(`Failed to read ${key}`, error);
      return null;
    }
  },

  async setItem<T>(key: string, value: T): Promise<boolean> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      log.warn(`Failed to write ${key}`, error);
      return false;
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      log.warn(`Failed to remove ${key}`, error);
    }
  },
};

/** Storage adapter for zustand's `persist` middleware. */
export const zustandStorage = createJSONStorage(() => AsyncStorage);
