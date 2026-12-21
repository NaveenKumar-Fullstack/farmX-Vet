import 'intl-pluralrules';
import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import {useSession} from '@/store/sessionStore';
import {base} from './strings/base';
import {clinical} from './strings/clinical';
import {screens} from './strings/screens';

/** One text in every language, in the order of LANGUAGES. A new language adds one more entry. */
type Text = readonly [en: string, hi: string];
export interface Texts {
  [key: string]: Text | Texts;
}
export const LANGUAGES = ['en', 'hi'] as const;

export const texts: Texts = {...base, ...clinical, ...screens};

interface Tree {
  [key: string]: string | Tree;
}
const isText = (x: Text | Texts): x is Text => Array.isArray(x);
const only = (all: Texts, index: 0 | 1): Tree =>
  Object.fromEntries(
    Object.entries(all).map(([k, v]) => {
      const value: string | Tree = isText(v) ? v[index] : only(v, index);
      return [k, value];
    }),
  );

i18n.use(initReactI18next).init({
  resources: {en: {translation: only(texts, 0)}, hi: {translation: only(texts, 1)}},
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {escapeValue: false},
  returnNull: false,
  react: {useSuspense: false},
});

useSession.subscribe(s => {
  if (s.language && s.language !== i18n.language) {
    i18n.changeLanguage(s.language);
  }
});

export default i18n;
