import React from 'react';
import {StyleSheet, View} from 'react-native';
import {EyeOff, FileText, FlaskConical, ShieldAlert} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {isLiveRx, safeDates} from '@/domain/rx';
import type {Medicine} from '@/domain/types';
import {useNav} from '@/navigation/navigationRef';
import {type Workspace} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {Attachments, FlockCard, LabPill, RxPill} from '@/shared/components/clinical';
import {Card, KeyValue, ListRow, Note, SectionTitle} from '@/shared/components/ui';
import {date} from '@/shared/utils/format';

/** What the vet needs to know before advising: complaint, birds, past care, lab results, purchases. */
export const CasePanel: React.FC<{w: Workspace; meds: Map<string, Medicine>}> = ({w, meds}) => {
  const {t} = useTranslation();
  const nav = useNav();
  const c = w.consult;
  const now = Date.now();
  const inForce = w.prescriptions.filter(isLiveRx);
  const holds = inForce
    .filter(p => p.issuedAt)
    .map(p => ({p, d: safeDates(p.items, meds, new Date(p.issuedAt ?? ''))}))
    .filter(x => Date.parse(x.d.eggs) > now || Date.parse(x.d.meat) > now);
  return (
    <>
      <SectionTitle title={t('room.complaint')} style={styles.first} />
      <Card>
        <AppText>{c.question}</AppText>
        {c.attachments.length ? (
          <View style={styles.files}>
            <Attachments files={c.attachments} />
          </View>
        ) : null}
      </Card>

      <SectionTitle title={t('room.flock')} />
      <FlockCard flock={w.flock} />

      <SectionTitle title={t('room.withdrawal')} />
      {holds.length ? (
        holds.map(({p, d}) => (
          <Note
            key={p.id}
            tone="warning"
            icon={ShieldAlert}
            text={[
              Date.parse(d.eggs) > now && w.flock.birdType !== 'BROILER' ? t('room.eggsFrom', {date: date(d.eggs, false)}) : '',
              Date.parse(d.meat) > now ? t('room.meatFrom', {date: date(d.meat, false)}) : '',
              p.no,
            ]
              .filter(Boolean)
              .join(' · ')}
          />
        ))
      ) : (
        <Card>
          <AppText color="textSecondary">{t(c.share.rxHistory ? 'room.noWithdrawal' : 'room.notShared')}</AppText>
        </Card>
      )}

      <SectionTitle title={t('room.rxInForce')} />
      <Card style={styles.list}>
        {inForce.length ? (
          inForce.map((p, i) => <ListRow key={p.id} icon={FileText} tone="info" title={p.diagnosis} subtitle={`${p.no} · ${p.items.map(x => meds.get(x.medicineId)?.name).join(', ')}`} lines={2} divider={i > 0} right={<RxPill status={p.status} />} onPress={() => nav.navigate('RxDetail', {id: p.id})} />)
        ) : (
          <ListRow icon={c.share.rxHistory ? FileText : EyeOff} title={t(c.share.rxHistory ? 'room.noRx' : 'room.notShared')} />
        )}
      </Card>

      <SectionTitle title={t('room.labs')} />
      <Card style={styles.list}>
        {w.labs.length ? w.labs.map((l, i) => <ListRow key={l.id} icon={FlaskConical} tone="info" title={l.no} subtitle={date(l.requestedAt)} divider={i > 0} right={<LabPill status={l.status} />} onPress={() => nav.navigate('LabDetail', {id: l.id})} />) : <ListRow icon={FlaskConical} title={t('room.noLabs')} />}
      </Card>

      <SectionTitle title={t('room.past')} />
      <Card style={styles.list}>
        {w.past.length ? (
          w.past.slice(0, 5).map((x, i) => <ListRow key={x.id} title={x.notes.provisionalDiagnosis || t(`status.${x.status}`)} subtitle={`${date(x.createdAt)} · ${t(`mode.${x.mode}`)} · ${x.no}`} divider={i > 0} onPress={() => nav.navigate('Summary', {id: x.id})} />)
        ) : (
          <ListRow title={t('room.firstConsult')} />
        )}
      </Card>

      <SectionTitle title={t('room.purchases')} />
      <Card style={styles.list}>
        {!c.share.purchases ? (
          <ListRow icon={EyeOff} title={t('room.notShared')} />
        ) : c.purchases?.length ? (
          c.purchases.map((p, i) => <KeyValue key={i} k={p.name} v={`${p.qty}\n${date(p.on)}`} divider={i > 0} />)
        ) : (
          <ListRow title={t('room.noPurchases')} />
        )}
      </Card>
    </>
  );
};

const styles = StyleSheet.create({
  first: {marginTop: 0},
  files: {marginTop: 12},
  list: {paddingVertical: 4},
});
