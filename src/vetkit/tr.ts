import i18n from '@/i18n';
import {vetlabHindi} from '@/i18n/strings/vetlab';

/** The vet tools write their text in English; what has a Hindi line in the dictionary is shown in Hindi. */
export const tr = (s: string): string => (i18n.language === 'hi' ? vetlabHindi[s] ?? s : s);
