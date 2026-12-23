import {afterEach, beforeEach, describe, expect, jest, test} from '@jest/globals';
import {act, cleanup, configure, fireEvent, render, screen, waitFor} from '@testing-library/react-native';
import React from 'react';
import App from '@/App';
import i18n from '@/i18n';
import {navigationRef, type RootParams} from '@/navigation/navigationRef';
import {vetRepository} from '@/repositories';
import {demo} from '@/repositories/demo';
import {setInstantMock, useDemoStore} from '@/store/demoStore';
import {caseFor} from '@/vetcore/cases/store';
import {vaxStore} from '@/vetcore/vaccine/store';
import {useLock, useSession, useSplash} from '@/store/sessionStore';

jest.setTimeout(30000);
configure({defaultDebugOptions: {mapProps: () => ({})}});

const settle = async () => {
  for (let i = 0; i < 60; i++) {
    await act(async () => {
      await new Promise<void>(r => setTimeout(r, 4));
    });
    if (i > 3 && !screen.queryAllByLabelText(i18n.t('common.loading')).length) {
      return;
    }
  }
  throw new Error('still loading');
};
const open = async (name: string, params?: object) => {
  await act(async () => (navigationRef.navigate as (n: string, p?: object) => void)(name, params));
  await settle();
};
/** Text left as a key, or a value that was never filled in. */
const broken = () => {
  const out: string[] = [];
  const walk = (n: unknown): void => {
    if (typeof n === 'string') {
      if (/^[a-z]+(\.[A-Za-z0-9_]+)+$/.test(n) || /\{\{|undefined|NaN|Invalid Date|\[object/.test(n)) {
        out.push(n);
      }
    } else if (Array.isArray(n)) {
      n.forEach(walk);
    } else if (n && typeof n === 'object') {
      const x = n as {children?: unknown; props?: {accessibilityLabel?: string}};
      walk(x.props?.accessibilityLabel);
      walk(x.children);
    }
  };
  walk(screen.toJSON());
  return out;
};

let errors: ReturnType<typeof jest.spyOn>;
beforeEach(async () => {
  setInstantMock(true);
  demo.reset(false);
  useDemoStore.setState({offline: false, failNext: false});
  errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  useLock.setState({locked: false});
  useSplash.setState({done: true});
  useSession.setState({hydrated: true, signedIn: true, language: 'en', introSeen: true, lockEnabled: false, lockOffered: true});
  await i18n.changeLanguage('en');
});
afterEach(() => {
  cleanup();
  errors.mockRestore();
});

const start = async () => {
  render(<App />);
  act(() => navigationRef.resetRoot({index: 0, routes: [{name: useSession.getState().signedIn ? 'Main' : 'SignIn'}]}));
  await settle();
};
const ids = async () => {
  const [consults, rx, labs, outside, patients] = await Promise.all([vetRepository.consults(), vetRepository.prescriptions(), vetRepository.labs(), vetRepository.outside(), vetRepository.patients()]);
  const id = (status: string) => consults.find(c => c.consult.status === status)?.consult.id ?? '';
  return {booked: id('BOOKED'), done: id('COMPLETED'), draft: rx.find(r => r.rx.status === 'DRAFT')?.rx.id, rx: rx.find(r => r.rx.status === 'ACTIVE')?.rx.id ?? '', lab: labs[0].lab.id, labs, outside: outside[0].outside.id, farm: patients[0].farm.id};
};

describe.each(['en', 'hi'] as const)('every screen opens (%s)', lang => {
  test('signed in', async () => {
    useSession.setState({language: lang});
    await i18n.changeLanguage(lang);
    await start();
    const x = await ids();
    const all: [keyof RootParams, object?][] = [
      ['Queue'],
      ['Appointment', {id: x.booked}],
      ['Appointment', {id: x.done}],
      ['Availability'],
      ['Room', {id: x.done, tab: 'case'}],
      ['Room', {id: x.done, tab: 'notes'}],
      ['Room', {id: x.done, tab: 'chat'}],
      ['ConsultDone', {id: x.done}],
      ['Chat', {farmId: x.farm}],
      ['Summary', {id: x.done}],
      ['RxBuilder', {}],
      ['RxList'],
      ['RxDetail', {id: x.rx}],
      ['Outcome', {id: x.rx}],
      ['OutsideList'],
      ['OutsideReview', {id: x.outside}],
      ['LabList'],
      ...x.labs.map((l): [keyof RootParams, object] => ['LabDetail', {id: l.lab.id}]),
      ['LabRequest', {farmId: x.farm}],
      ['Patient', {farmId: x.farm}],
      ['History'],
      ['Earnings'],
      ['Analytics'],
      ['Notices'],
      ['EditProfile'],
      ['FarmerView'],
      ['Reviews'],
      ['Settings'],
      ['QuickReplies'],
      ['LockSetup'],
      ['Help'],
      ['Demo'],
      ['FeedLab'],
      ['CaseReports'],
      ['CaseRequest', {req: 'god-2'}],
      ['CaseReport', {id: caseFor('god-2')?.id}],
      ['Vaccination'],
      ...vaxStore.s.list.map((s): [keyof RootParams, object] => ['VaccineSchedule', {id: s.id}]),
    ];
    expect(broken()).toEqual([]);
    for (const tab of ['Schedule', 'Chats', 'Patients', 'Profile', 'Home']) {
      await open('Main', {screen: tab});
      expect([tab, broken()]).toEqual([tab, []]);
    }
    for (const [name, params] of all) {
      await open(name, params);
      expect([name, broken()]).toEqual([name, []]);
      expect(screen.queryByText(i18n.t('states.errorTitle'))).toBeNull();
    }
  });
  test('signed out', async () => {
    useSession.setState({language: lang, signedIn: false});
    await i18n.changeLanguage(lang);
    await start();
    for (const name of ['Language', 'Intro', 'SignIn', 'Apply', 'ApplicationStatus']) {
      await open(name);
      expect([name, broken()]).toEqual([name, []]);
    }
  });
});

test('an empty account shows calm empty screens', async () => {
  demo.reset(true);
  await start();
  for (const name of ['Queue', 'RxList', 'OutsideList', 'LabList', 'History', 'Earnings', 'Analytics', 'Notices', 'Reviews', 'FarmerView']) {
    await open(name);
    expect([name, broken(), screen.queryByText('Something went wrong')]).toEqual([name, [], null]);
  }
});

test('a failed load offers to try again', async () => {
  await start();
  useDemoStore.setState({failNext: true});
  await open('LabList');
  fireEvent.press(await screen.findByText('Try again'));
  await waitFor(() => expect(screen.queryByText('Something went wrong')).toBeNull());
});

test('accepting a request opens the farmer and starts the consult', async () => {
  await start();
  const before = await vetRepository.queue();
  await vetRepository.setOnline(true);
  await open('Queue');
  await act(async () => fireEvent.press(screen.getAllByTestId(`accept-${before[0].consultId}`)[0]));
  await settle();
  const {consult} = await vetRepository.consult(before[0].consultId);
  expect(consult.status).toBe('ASSIGNED');
  expect((await vetRepository.queue()).map(q => q.consultId)).not.toContain(before[0].consultId);
});

test('notes save themselves, then finalise and lock', async () => {
  const live = (await vetRepository.consults()).find(c => c.consult.status === 'COMPLETED' && !c.consult.notes.finalizedAt)?.consult.id ?? '';
  await start();
  await open('Room', {id: live, tab: 'notes'});
  fireEvent.changeText(screen.getByTestId('notes-observations'), 'Bloody droppings in shed 2');
  fireEvent.changeText(screen.getByTestId('notes-diagnosis'), 'Coccidiosis');
  fireEvent.changeText(screen.getByTestId('notes-advice'), 'Keep litter dry');
  await act(async () => new Promise<void>(r => setTimeout(r, 1100)));
  expect((await vetRepository.consult(live)).consult.notes.advice).toBe('Keep litter dry');
  fireEvent.press(screen.getByTestId('finalise'));
  await settle();
  await act(async () => fireEvent.press(screen.getByTestId('confirm')));
  await settle();
  expect((await vetRepository.consult(live)).consult.notes.finalizedAt).toBeTruthy();
  expect(screen.queryByTestId('notes-advice')).toBeNull();
  expect(screen.getByTestId('add-addendum')).toBeTruthy();
});

test('a draft prescription goes through the four steps and is signed', async () => {
  const x = await ids();
  const before = (await vetRepository.prescriptions()).filter(r => r.rx.status === 'ACTIVE').length;
  await start();
  await open('RxBuilder', {farmId: x.farm});
  fireEvent.changeText(screen.getByTestId('rx-diagnosis'), 'Heat stress');
  fireEvent.press(screen.getByTestId('rx-next'));
  await settle();
  // Nothing added yet: the step does not let the vet pass.
  fireEvent.press(screen.getByTestId('rx-next'));
  await settle();
  expect(screen.getByTestId('add-medicine')).toBeTruthy();
  fireEvent.press(screen.getByTestId('add-medicine'));
  await settle();
  fireEvent.press(screen.getByText('CoolFlock Electrolyte + Vitamin C'));
  await act(async () => new Promise<void>(r => setTimeout(r, 400)));
  fireEvent.changeText(screen.getByLabelText('Medicated water per day'), '500');
  fireEvent.press(screen.getByTestId('save-item'));
  await settle();
  fireEvent.press(screen.getByTestId('rx-next'));
  await settle();
  // An active prescription already has this salt, so the vet must give a reason first.
  expect(screen.queryByTestId('rx-sign')).toBeNull();
  screen.getAllByLabelText('Reason').forEach(f => fireEvent.changeText(f, 'Heat wave goes on'));
  fireEvent.press(screen.getByTestId('rx-next'));
  await settle();
  fireEvent.press(screen.getByTestId('rx-sign'));
  await settle();
  await act(async () => fireEvent.press(screen.getByTestId('confirm')));
  await settle();
  expect((await vetRepository.prescriptions()).filter(r => r.rx.status === 'ACTIVE').length).toBe(before + 1);
  expect(screen.getByText('Prescription signed')).toBeTruthy();
});
