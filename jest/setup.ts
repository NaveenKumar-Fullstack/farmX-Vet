import {jest} from '@jest/globals';
import 'react-native-gesture-handler/jestSetup';
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';
import mockSafeArea from 'react-native-safe-area-context/jest/mock';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);
jest.mock('react-native-safe-area-context', () => mockSafeArea);
jest.mock('react-native-reanimated', () => {
  const mock = require('react-native-reanimated/mock');
  return {...mock, useReducedMotion: () => true, cancelAnimation: () => undefined};
});
jest.mock('react-native-image-crop-picker', () => ({openCamera: jest.fn(), openPicker: jest.fn()}));
jest.mock('react-native-keychain', () => {
  const store = new Map<string, string>();
  return {
    ACCESSIBLE: {},
    ACCESS_CONTROL: {},
    setGenericPassword: async (_user: string, password: string, o: {service: string}) => store.set(o.service, password),
    getGenericPassword: async (o: {service: string}) => (store.has(o.service) ? {password: store.get(o.service)} : false),
    resetGenericPassword: async (o: {service: string}) => store.delete(o.service),
    getSupportedBiometryType: async () => null,
  };
});
