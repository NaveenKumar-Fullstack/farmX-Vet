import {expect, test} from '@jest/globals';
import path from 'path';
import {type Texts, texts} from '@/i18n';

const scan: (root: string) => {keys: string[]; prefixes: string[]} = require('../../jest/i18nKeys');
const find = (key: string) => key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Texts)[k] : undefined), texts);
const used = scan(path.resolve(__dirname, '..'));

const all: [string, readonly string[]][] = [];
const walk = (o: Texts, at: string): void =>
  Object.entries(o).forEach(([k, v]) => (Array.isArray(v) ? all.push([at + k, v]) : walk(v as Texts, `${at}${k}.`)));
walk(texts, '');

test('every text used on a screen exists', () => {
  const notText = /\.(jpg|png|pdf|vet)$|^com\.|^prescription\.jpg/;
  expect(used.keys.filter(k => !notText.test(k) && !k.includes('.biometric') && !k.startsWith('com.') && find(k) === undefined)).toEqual([]);
  expect(used.prefixes.filter(p => typeof find(p.replace(/\.$/, '')) !== 'object')).toEqual([]);
});

test('English and Hindi both exist and use the same values', () => {
  const vars = (s: string) => [...new Set(s.match(/\{\{\w+\}\}/g) ?? [])].sort().join();
  for (const [key, [en, hi]] of all) {
    expect([key, en.length > 0, hi.length > 0]).toEqual([key, true, true]);
    // "1 consult" may spell the number out in English.
    if (!key.endsWith('_one')) {
      expect([key, vars(hi)]).toEqual([key, vars(en)]);
    }
  }
});

test('no dashes between clauses and no shouting', () => {
  expect(all.filter(([, v]) => v.some(s => /—|!$/.test(s))).map(([k]) => k)).toEqual([]);
});
