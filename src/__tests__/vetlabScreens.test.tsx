import {beforeEach, expect, jest, test} from '@jest/globals';
import {act, configure, fireEvent, render, screen} from '@testing-library/react-native';
import React from 'react';
import App from '@/App';
import i18n from '@/i18n';
import {navigationRef} from '@/navigation/navigationRef';
import {setInstantMock} from '@/store/demoStore';
import {useLock, useSession, useSplash} from '@/store/sessionStore';
import * as C from '@/vetcore/cases/store';
import {vetRepository} from '@/repositories';
import {goTab, openFolder, TABS} from '@/vetcore/feed/store';

jest.setTimeout(60000);
configure({defaultDebugOptions: {mapProps: () => ({})}});
const wait = (ms = 20) => act(async () => new Promise<void>(r => setTimeout(r, ms)));
const open = async (name: string, params?: object) => {
  await act(async () => (navigationRef.navigate as (n: string, p?: object) => void)(name, params));
  await wait();
};
/** Every text on screen that shows a value nobody filled in. */
const bad = (): string[] => {
  const out: string[] = [];
  const walk = (n: unknown): void => {
    if (typeof n === 'string') {
      if (/undefined|NaN|Invalid Date|\[object/.test(n)) {
        out.push(n);
      }
    } else if (Array.isArray(n)) {
      n.forEach(walk);
    } else if (n && typeof n === 'object') {
      walk((n as {children?: unknown}).children);
    }
  };
  walk(screen.toJSON());
  return out;
};
const press = async (t: string) => {
  fireEvent.press(screen.getAllByLabelText(t).slice(-1)[0]);
  await wait();
};

beforeEach(async () => {
  setInstantMock(true);
  useLock.setState({locked: false});
  useSplash.setState({done: true});
  useSession.setState({hydrated: true, signedIn: true, language: 'en', introSeen: true, lockEnabled: false, lockOffered: true});
  await i18n.changeLanguage('en');
  render(<App />);
  act(() => navigationRef.resetRoot({index: 0, routes: [{name: 'Main'}]}));
  await wait();
});

test('every tab of the feed lab opens', async () => {
  await open('FeedLab');
  for (const [k] of TABS) {
    await act(async () => goTab(k));
    expect([k, bad()]).toEqual([k, []]);
  }
});

test('the case report walks from the first step to sending', async () => {
  const id = C.caseFor('god-2')?.id as string;
  await open('CaseReport', {id});
  const seen: string[] = [];
  for (let i = 0; i < 80 && C.findCase(id)?.step !== 'sign'; i++) {
    expect([C.findCase(id)?.step, bad()]).toEqual([C.findCase(id)?.step, []]);
    const next = ['Attach and read', 'Confirm farm KYC', 'Confirm KYC', 'Next'].find(t => screen.queryAllByLabelText(t).length) as string;
    await press(next);
    seen.push(C.findCase(id)?.step ?? '');
  }
  // 7 signs and 6 lesions are rated one by one.
  expect(seen.filter(s => s.includes('-rate-'))).toHaveLength(13);
  expect(seen.slice(-1)).toEqual(['sign']);
  await act(async () => C.editCase(id, c => Object.assign(c, {mark: 'M0 0L9 9', agreed: true})));
  await press('Sign report');
  expect(C.findCase(id)?.signed).toBeTruthy();
  await press('Next');
  await press('Send to farmer (demo)');
  expect(C.findCase(id)?.sent).toBeTruthy();
  expect(bad()).toEqual([]);
});

test('without a performance document the report goes from KYC to clinical signs', async () => {
  const id = C.openCaseFor('kri-1');
  await open('CaseReport', {id});
  await press('No performance document, Use other documents or enter the farm KYC yourself, then go to clinical signs.');
  await press('Next');
  await press('Enter farm KYC manually, Shed no., breed, age and bird numbers');
  await press('Next');
  expect(C.findCase(id)?.step).toBe('kyc');
  await act(async () => C.editCase(id, c => Object.assign(c.kyc, {shed: 'SHED-01', breed: 'Cobb 500 PS', age: '38 weeks'})));
  await press('Confirm KYC');
  expect(C.findCase(id)?.step).toBe('signs-sys');
});

test('the diet library opens a farm folder, its subfolder and the way back', async () => {
  await open('FeedLab');
  await act(async () => goTab('library'));
  await press('ABC Poultech, 3 formulas · 1 subfolder');
  await press('Layer · Bovans White, 3 formulas');
  expect(screen.getAllByText('38 weeks')).toHaveLength(1);
  expect(bad()).toEqual([]);
  await press('Diet library');
  await press('Ready-made formulas, 13 formulas · 3 subfolders');
  expect(screen.queryAllByText('Broiler').length).toBeGreaterThan(0);
  await act(async () => openFolder(null));
});

test('the vet sets the three fees, and a farmer sees only the offered ones', async () => {
  await open('EditProfile');
  fireEvent.changeText(screen.getByLabelText('Tele consultation fee (₹)'), '₹450');
  fireEvent.changeText(screen.getByLabelText('Yearly retainer fee (₹)'), '');
  await press('Save');
  expect((await vetRepository.me()).fees).toEqual({tele: 450, visit: 1500, retainer: null});
  await open('FarmerView');
  expect(screen.getAllByText('Farm visit fee').length).toBeGreaterThan(0);
  expect(screen.queryByText('Yearly retainer fee')).toBeNull();
});
