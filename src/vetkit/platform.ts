import {Share} from 'react-native';
import {appStorage} from '@/core/storage/appStorage';
import {toast} from '@/shared/components/toast/toast';
import {tr} from './tr';

/** What the shared vet tools need from the device. The vet panel has its own copy of this file. */
export const readJson = <K>(key: string): Promise<K | null> => appStorage.getItem<K>(key);
export const writeJson = (key: string, value: unknown) => {
  appStorage.setItem(key, value).catch(() => undefined);
};
export const say = (text: string, kind: 'ok' | 'error' = 'ok') => (kind === 'error' ? toast.error(tr(text)) : toast.success(tr(text)));
/** The phone's own share sheet: WhatsApp, mail, copy. */
export const shareText = (title: string, text: string) => {
  Share.share({title, message: text}).catch(() => undefined);
};
/** Reading files from the phone needs a document picker, which the app does not have yet. */
export const pickText: null | ((accept: string) => Promise<{name: string; text: string} | null>) = null;
export const printPage: null | (() => void) = null;
export const phone = true;
