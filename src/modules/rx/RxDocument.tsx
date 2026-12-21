import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Beef, Egg, ShieldAlert} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {birdsOf, givesEggs, isAntimicrobial, quantityOf, safeDates, withdrawalOf} from '@/domain/rx';
import type {Farm, Flock, Medicine, RxDraft, Vet} from '@/domain/types';
import {AppText} from '@/shared/components/AppText';
import {FarmXLogo} from '@/shared/components/brand/FarmXLogo';
import {KeyValue, Note, Pill, useTone} from '@/shared/components/ui';
import {date, num} from '@/shared/utils/format';

export interface RxDocumentProps {
  rx: RxDraft & {no?: string; issuedAt?: string; validTill?: string};
  farm: Farm;
  flocks: Flock[];
  meds: Map<string, Medicine>;
  vet: Vet;
}

/** The prescription as the farmer gets it. */
export const RxDocument: React.FC<RxDocumentProps> = ({rx, farm, flocks, meds, vet}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const tone = useTone();
  const start = new Date(rx.issuedAt ?? Date.now());
  const safe = safeDates(rx.items, meds, start);
  const laying = givesEggs(flocks.filter(f => rx.flocks.some(x => x.flockId === f.id)));
  const birds = birdsOf(rx);
  const line = {borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth};
  return (
    <View style={[styles.paper, {backgroundColor: colors.surface, borderColor: colors.border}]}>
      <View style={styles.top}>
        <View style={styles.flex}>
          <AppText variant="subtitle" weight="700">
            {vet.name}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {vet.degrees.join(', ')}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {t('rx.regNo', {no: vet.registrationNo})}
          </AppText>
        </View>
        <FarmXLogo size={18} />
      </View>
      <View style={[styles.section, line]}>
        <KeyValue k={t('rx.number')} v={rx.no ?? t('rx.afterSigning')} />
        <KeyValue k={t('rx.date')} v={date(start.getTime())} />
        <KeyValue k={t('rx.farm')} v={`${farm.farmerName}\n${farm.name}, ${farm.district}`} />
        <KeyValue k={t('rx.diagnosis')} v={rx.diagnosis} />
        <KeyValue k={t('rx.flocks')} v={rx.flocks.map(f => `${flocks.find(x => x.id === f.flockId)?.shed ?? ''}: ${t('common.birds', {n: num(f.affected)})}`).join('\n')} />
        <KeyValue k={t('rx.validTill')} v={date(rx.validTill ?? start.getTime() + rx.validDays * 86_400_000)} />
      </View>
      {isAntimicrobial(rx.items, meds) ? <Pill tone="warning" icon={ShieldAlert} label={t('rx.antimicrobial')} style={styles.amr} /> : null}
      {rx.items.map((i, n) => {
        const m = meds.get(i.medicineId);
        if (!m) {
          return null;
        }
        const q = quantityOf(i, m, birds);
        const egg = withdrawalOf(m.eggDays, i.eggDays);
        const meat = withdrawalOf(m.meatDays, i.meatDays);
        return (
          <View key={`${i.medicineId}${n}`} style={[styles.section, line]}>
            <AppText variant="bodyMedium" weight="700">
              {n + 1}. {m.name}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {m.strengthLabel}
            </AppText>
            <AppText variant="label" style={styles.dose}>
              {num(i.dose, 3)} {t(`unit.${i.doseUnit}`)} · {t(`route.${i.route}`)} · {t(`freq.${i.frequency}`)} · {t('time.days', {count: i.days})}
            </AppText>
            {i.instructions ? (
              <AppText variant="label" weight="400" style={styles.dose}>
                {i.instructions}
              </AppText>
            ) : null}
            <AppText variant="caption" color="textSecondary" style={styles.dose}>
              {q.ok ? t('rx.quantityLine', {qty: num(q.qty, 1), unit: t(`pack.${m.pack.unit}`), packs: q.packs, size: num(m.pack.size)}) : t('rx.quantityMissing')}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {t('rx.withdrawalLine', {egg: egg.ok ? egg.days : '–', meat: meat.ok ? meat.days : '–'})}
            </AppText>
          </View>
        );
      })}
      <View style={[styles.safe, {backgroundColor: tone('warning').bg}]}>
        <AppText variant="label" weight="700" style={{color: tone('warning').fg}}>
          {t('rx.safeTitle', {date: date(start.getTime())})}
        </AppText>
        {laying ? (
          <View style={styles.safeRow}>
            <Egg size={16} color={tone('warning').fg} />
            <AppText variant="label" style={[styles.flex, {color: tone('warning').fg}]}>
              {t('rx.safeEggs', {date: date(safe.eggs)})}
            </AppText>
          </View>
        ) : null}
        <View style={styles.safeRow}>
          <Beef size={16} color={tone('warning').fg} />
          <AppText variant="label" style={[styles.flex, {color: tone('warning').fg}]}>
            {t('rx.safeMeat', {date: date(safe.meat)})}
          </AppText>
        </View>
      </View>
      {rx.repeat ? <Note text={t('rx.repeatLine', {days: rx.repeat.everyDays, count: rx.repeat.cycles})} style={styles.repeat} /> : null}
      {rx.notes ? (
        <View style={[styles.section, line]}>
          <AppText variant="caption" color="textSecondary">
            {t('rx.notes')}
          </AppText>
          <AppText>{rx.notes}</AppText>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  paper: {borderRadius: 18, borderWidth: 1, padding: 18, marginBottom: 14},
  top: {flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 12},
  section: {paddingVertical: 10},
  amr: {marginBottom: 10},
  dose: {marginTop: 5},
  safe: {borderRadius: 14, padding: 14, marginTop: 8, gap: 8},
  safeRow: {flexDirection: 'row', gap: 8},
  repeat: {marginTop: 12, marginBottom: 0},
});
