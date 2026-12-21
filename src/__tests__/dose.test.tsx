import {expect, jest, test} from '@jest/globals';
import {fireEvent, render, screen} from '@testing-library/react-native';
import React from 'react';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import type {Medicine} from '@/domain/types';
import i18n from '@/i18n';
import {ItemSheet} from '@/modules/rx/ItemSheet';

const medicine: Medicine = {id: 'x', name: 'Sample', molecule: 'x', strength: {mg: 200, per: 'G'}, strengthLabel: '200 mg/g', pack: {size: 100, unit: 'G'}, inStock: true, antimicrobial: false, birdTypes: ['BROILER'], eggDays: null, meatDays: 1, defaults: {dose: 20, doseUnit: 'MG_PER_KG_PER_DAY', route: 'WATER', frequency: 'DAILY', days: 5}};
const selected = (key: string) => screen.getByLabelText(i18n.t(key)).props.accessibilityState.selected;

test('a new dose unit never keeps the old number', async () => {
  await i18n.changeLanguage('en');
  const onSave = jest.fn();
  render(
    <SafeAreaProvider initialMetrics={{frame: {x: 0, y: 0, width: 360, height: 800}, insets: {top: 0, left: 0, right: 0, bottom: 0}}}>
      <ItemSheet item={{medicineId: 'x', ...medicine.defaults} as never} medicine={medicine} birds={100} laying={false} onClose={jest.fn()} onSave={onSave} />
    </SafeAreaProvider>,
  );
  expect(screen.getByTestId('dose').props.value).toBe('20');
  fireEvent.press(screen.getByText(i18n.t('unit.G_PER_KG_FEED')));
  expect(screen.getByTestId('dose').props.value).toBe('');
  expect(selected('route.FEED')).toBe(true);
  fireEvent.press(screen.getByText(i18n.t('unit.MG_PER_KG_PER_DAY')));
  expect(screen.getByTestId('dose').props.value).toBe('20');
  expect(selected('route.WATER')).toBe(true);
  // The label gives no egg days, but broilers lay none: nothing may block the vet.
  fireEvent.changeText(screen.getByLabelText(i18n.t('rx.need.avgWeightKg')), '1.8');
  fireEvent.press(screen.getByTestId('save-item'));
  expect(onSave).toHaveBeenCalledTimes(1);
});
