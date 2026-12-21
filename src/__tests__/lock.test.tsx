import {afterEach, beforeEach, expect, jest, test} from '@jest/globals';
import {act, cleanup, configure, fireEvent, render, screen} from '@testing-library/react-native';
import React from 'react';
import App from '@/App';
import {checkPin, clearLock, savePin} from '@/core/lock';
import i18n from '@/i18n';
import {navigationRef} from '@/navigation/navigationRef';
import {demo} from '@/repositories/demo';
import {setInstantMock} from '@/store/demoStore';
import {useLock, useSession, useSplash} from '@/store/sessionStore';

jest.setTimeout(30000);
configure({defaultDebugOptions: {mapProps: () => ({})}});

const wait = (ms = 250) => act(async () => new Promise<void>(r => setTimeout(r, ms)));
const type = async (pin: string) => {
  for (const d of pin) {
    await act(async () => fireEvent.press(screen.getAllByTestId(`key-${d}`).at(-1)!));
  }
  await wait();
};

beforeEach(async () => {
  setInstantMock(true);
  demo.reset(false);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  await clearLock();
  await i18n.changeLanguage('en');
  useLock.setState({locked: false});
  useSplash.setState({done: true});
  useSession.setState({hydrated: true, signedIn: true, language: 'en', introSeen: true, lockEnabled: false, biometrics: false, lockOffered: true});
});
afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

test('the lock is offered once after signing in, and a PIN is entered twice', async () => {
  useSession.setState({lockOffered: false});
  render(<App />);
  await wait();
  expect(navigationRef.getCurrentRoute()?.name).toBe('LockSetup');
  expect(useSession.getState().lockOffered).toBe(true);
  await type('1234');
  await type('9999');
  expect(screen.getByText('The PINs did not match. Start again.')).toBeTruthy();
  expect(useSession.getState().lockEnabled).toBe(false);
  await type('1234');
  await type('1234');
  expect(await checkPin('1234')).toBe(true);
  expect(useSession.getState().lockEnabled).toBe(true);
  expect(screen.getByText('The app is protected')).toBeTruthy();
});

test('changing the PIN asks for the current one first', async () => {
  await savePin('1234');
  useSession.setState({lockEnabled: true});
  render(<App />);
  act(() => navigationRef.resetRoot({index: 1, routes: [{name: 'Main'}, {name: 'LockSetup'}]}));
  await wait();
  await type('1111');
  expect(screen.getByText('Enter your current PIN')).toBeTruthy();
  await type('1234');
  expect(screen.getByText('Choose a 4-digit PIN')).toBeTruthy();
});

test('the lock only goes off with the PIN', async () => {
  await savePin('1234');
  useSession.setState({lockEnabled: true});
  render(<App />);
  act(() => navigationRef.resetRoot({index: 1, routes: [{name: 'Main'}, {name: 'Settings'}]}));
  await wait();
  await act(async () => fireEvent(screen.getByLabelText('App lock'), 'press'));
  await wait();
  expect(useSession.getState().lockEnabled).toBe(true);
  await type('1234');
  expect(useSession.getState().lockEnabled).toBe(false);
  expect(await checkPin('1234')).toBe(false);
});

test('a locked start opens with the right PIN only', async () => {
  await savePin('1234');
  useSession.setState({lockEnabled: true});
  useLock.setState({locked: true});
  render(<App />);
  await wait();
  await type('0000');
  expect(useLock.getState().locked).toBe(true);
  await type('1234');
  await wait(600);
  expect(useLock.getState().locked).toBe(false);
});

test('the splash leaves once the settings are read', async () => {
  useSplash.setState({done: false});
  render(<App />);
  expect(screen.getByTestId('splash')).toBeTruthy();
  await wait(2200);
  expect(screen.queryByTestId('splash')).toBeNull();
});
