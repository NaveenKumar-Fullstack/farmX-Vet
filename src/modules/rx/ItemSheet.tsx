import React, {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Calculator, Package, PackageX, ShieldAlert} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {holdsOk, needsOf, quantityOf, unitsFor, withdrawalOf} from '@/domain/rx';
import type {DoseUnit, Medicine, RxFrequency, RxItem, RxRoute} from '@/domain/types';
import {AppText} from '@/shared/components/AppText';
import {SearchBox} from '@/shared/components/SearchBox';
import {Sheet} from '@/shared/components/Sheet';
import {Button, Chip, Empty, Field, ListRow, Note, Pill, Wrap} from '@/shared/components/ui';
import {num, toNumber} from '@/shared/utils/format';

const ROUTES: RxRoute[] = ['WATER', 'FEED', 'ORAL', 'INJECTION', 'SPRAY', 'EYE_DROP', 'TOPICAL'];
const FREQS: RxFrequency[] = ['ONCE', 'DAILY', 'TWICE_DAILY', 'THRICE_DAILY', 'ALTERNATE_DAYS', 'WEEKLY'];

/** Search in the catalogue. */
export const MedicineSheet: React.FC<{open: boolean; onClose: () => void; meds: Medicine[]; onPick: (m: Medicine) => void}> = ({open, onClose, meds, onPick}) => {
  const {t} = useTranslation();
  const [q, setQ] = useState('');
  const list = meds.filter(m => `${m.name} ${m.molecule}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Sheet open={open} onClose={onClose} title={t('rx.chooseMedicine')}>
      <SearchBox value={q} onChange={setQ} placeholder={t('rx.searchMedicine')} />
      <View style={styles.results}>
        {list.map((m, i) => (
          <ListRow
            key={m.id}
            title={m.name}
            subtitle={`${m.strengthLabel} · ${num(m.pack.size)} ${t(`pack.${m.pack.unit}`)}`}
            lines={2}
            divider={i > 0}
            right={
              <View style={styles.tags}>
                <Pill tone={m.inStock ? 'success' : 'neutral'} icon={m.inStock ? Package : PackageX} label={t(m.inStock ? 'rx.inStock' : 'rx.outOfStock')} />
                {m.antimicrobial ? <Pill tone="warning" icon={ShieldAlert} label={t('rx.amShort')} /> : null}
              </View>
            }
            onPress={() => {
              setQ('');
              onPick(m);
            }}
          />
        ))}
        {list.length ? null : <Empty icon={PackageX} title={t('states.noResults')} text={t('states.noResultsText')} />}
      </View>
    </Sheet>
  );
};

type Texts = Record<'dose' | 'days' | 'avgWeightKg' | 'waterLitresPerDay' | 'feedKgPerDay' | 'eggDays' | 'meatDays', string>;
const textsOf = (i: RxItem, m: Medicine): Texts => ({
  dose: i.dose ? String(i.dose) : '',
  days: i.days ? String(i.days) : '',
  avgWeightKg: i.avgWeightKg ? String(i.avgWeightKg) : '',
  waterLitresPerDay: i.waterLitresPerDay ? String(i.waterLitresPerDay) : '',
  feedKgPerDay: i.feedKgPerDay ? String(i.feedKgPerDay) : '',
  eggDays: i.eggDays !== undefined ? String(i.eggDays) : m.eggDays === null ? '' : String(m.eggDays),
  meatDays: i.meatDays !== undefined ? String(i.meatDays) : m.meatDays === null ? '' : String(m.meatDays),
});
const maybe = (s: string) => (s.trim() ? toNumber(s) : undefined);

/** One medicine of the prescription. The vet enters every figure; the app only multiplies. */
export const ItemSheet: React.FC<{item: RxItem | null; medicine?: Medicine; birds: number; laying: boolean; onClose: () => void; onSave: (i: RxItem) => void; onRemove?: () => void}> = ({item, medicine: m, birds, laying, onClose, onSave, onRemove}) => {
  const {t} = useTranslation();
  const [i, setI] = useState(item);
  const [s, setS] = useState<Texts | null>(null);
  useEffect(() => {
    if (item && m) {
      setI(item);
      setS(textsOf(item, m));
    }
  }, [item, m]);
  if (!i || !m || !s) {
    return null;
  }
  const now: RxItem = {...i, dose: toNumber(s.dose), days: Math.floor(toNumber(s.days)), avgWeightKg: maybe(s.avgWeightKg), waterLitresPerDay: maybe(s.waterLitresPerDay), feedKgPerDay: maybe(s.feedKgPerDay), eggDays: maybe(s.eggDays), meatDays: maybe(s.meatDays)};
  const q = quantityOf(now, m, birds);
  const egg = withdrawalOf(m.eggDays, now.eggDays);
  const meat = withdrawalOf(m.meatDays, now.meatDays);
  const need = needsOf(i.doseUnit);
  const num$ = (k: keyof Texts) => ({value: s[k], onChangeText: (v: string) => setS({...s, [k]: v.replace(/[^\d.]/g, '')}), keyboardType: 'decimal-pad' as const});
  const label = (d: number | null) => (d === null ? t('rx.labelNone') : t('rx.labelDays', {count: d}));
  // 20 mg must never turn into 20 g: a new unit needs a new number.
  const changeUnit = (u: DoseUnit) => {
    const n = needsOf(u);
    setI({...i, doseUnit: u, route: n === 'feedKgPerDay' ? 'FEED' : n === 'waterLitresPerDay' ? 'WATER' : u === m.defaults.doseUnit ? m.defaults.route : i.route});
    setS({...s, dose: u === m.defaults.doseUnit ? String(m.defaults.dose) : ''});
  };
  const held = (w: typeof egg) => (w.ok ? null : t(w.reason === 'below' ? 'rx.belowLabel' : 'rx.enterDays'));
  const ok = q.ok && holdsOk(m, now, laying);
  return (
    <Sheet
      open={!!item}
      onClose={onClose}
      title={m.name}
      footer={
        <View style={styles.row}>
          {onRemove ? <Button title={t('common.remove')} kind="outline" onPress={onRemove} style={styles.flex} /> : null}
          <Button title={t('rx.saveMedicine')} disabled={!ok} onPress={() => onSave(now)} style={styles.flex} testID="save-item" />
        </View>
      }>
      <AppText variant="caption" color="textSecondary" style={styles.field}>
        {m.strengthLabel} · {num(m.pack.size)} {t(`pack.${m.pack.unit}`)}
      </AppText>
      <Field label={t('rx.dose')} {...num$('dose')} suffix={t(`unit.${i.doseUnit}`)} style={styles.field} testID="dose" />
      <Wrap style={styles.field}>
        {unitsFor(m).map(u => (
          <Chip key={u} label={t(`unit.${u}`)} selected={i.doseUnit === u} onPress={() => i.doseUnit !== u && changeUnit(u)} />
        ))}
      </Wrap>
      {need ? <Field label={t(`rx.need.${need}`)} {...num$(need)} suffix={need === 'waterLitresPerDay' ? 'L' : 'kg'} style={styles.field} /> : null}
      <Title text={t('rx.route')} />
      <Wrap style={styles.field}>
        {ROUTES.map(r => (
          <Chip key={r} label={t(`route.${r}`)} selected={i.route === r} onPress={() => setI({...i, route: r})} />
        ))}
      </Wrap>
      <Title text={t('rx.frequency')} />
      <Wrap style={styles.field}>
        {FREQS.map(f => (
          <Chip key={f} label={t(`freq.${f}`)} selected={i.frequency === f} onPress={() => setI({...i, frequency: f})} />
        ))}
      </Wrap>
      <Field label={t('rx.days')} {...num$('days')} style={styles.field} />
      <Note
        tone={q.ok ? 'info' : 'warning'}
        icon={Calculator}
        text={q.ok ? `${t('rx.quantityLine', {qty: num(q.qty, 1), unit: t(`pack.${m.pack.unit}`), packs: q.packs, size: num(m.pack.size)})}\n${q.formula}\n${t('rx.vetDecides')}` : t(q.missing === 'dose' || q.missing === 'unit' ? 'rx.enterDose' : `rx.enterNeed.${q.missing}`)}
      />
      <Title text={t('rx.withdrawal')} />
      <View style={[styles.row, styles.field]}>
        {laying ? <Field label={t('rx.eggs')} {...num$('eggDays')} suffix={t('rx.daysShort')} error={held(egg)} hint={label(m.eggDays)} style={styles.flex} /> : null}
        <Field label={t('rx.meat')} {...num$('meatDays')} suffix={t('rx.daysShort')} error={held(meat)} hint={label(m.meatDays)} style={styles.flex} />
      </View>
      <Field label={t('rx.instructions')} optional value={i.instructions ?? ''} onChangeText={instructions => setI({...i, instructions: instructions || undefined})} multiline maxLength={300} />
    </Sheet>
  );
};

const Title: React.FC<{text: string}> = ({text}) => (
  <AppText variant="label" color="textSecondary" style={styles.title}>
    {text}
  </AppText>
);

const styles = StyleSheet.create({
  flex: {flex: 1},
  row: {flexDirection: 'row', gap: 10},
  field: {marginBottom: 16},
  title: {marginBottom: 8},
  results: {marginTop: 8, minHeight: 220},
  tags: {alignItems: 'flex-end', gap: 5},
});
