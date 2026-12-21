import React, {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Check, CheckCircle2, FlaskConical, Plus, XCircle} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {startOfDay} from '@/domain/analytics';
import type {LabResult, LabStatus} from '@/domain/types';
import {useNav, useParams} from '@/navigation/navigationRef';
import {vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {BarChart, useSeriesColors} from '@/shared/components/charts';
import {LabPill} from '@/shared/components/clinical';
import {DatePicker} from '@/shared/components/DatePicker';
import {Screen} from '@/shared/components/Screen';
import {toast} from '@/shared/components/toast/toast';
import {Button, Card, Chip, Empty, Field, KeyValue, ListRow, Loaded, Note, Pill, Press, SectionTitle, useTone, Wrap} from '@/shared/components/ui';
import {useAction, useData} from '@/shared/hooks/useData';
import {date, dayTime, money, num} from '@/shared/utils/format';

const HOUR = 3_600_000;

export const LabListScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const res = useData(() => vetRepository.labs(), 'labs');
  return (
    <Screen title={t('labs.title')} refreshing={res.refreshing} onRefresh={res.reload}>
      <Loaded of={res}>
        {list =>
          list.length ? (
            list.map(({lab, test, farm}) => (
              <Card key={lab.id} onPress={() => nav.navigate('LabDetail', {id: lab.id})} label={`${test.name}, ${farm.name}, ${t(`labStatus.${lab.status}`)}`}>
                <AppText variant="bodyMedium" weight="700">
                  {test.name}
                </AppText>
                <AppText variant="caption" color="textSecondary" style={styles.sub}>
                  {farm.name} · {lab.no} · {date(lab.requestedAt, false)}
                </AppText>
                <View style={styles.pills}>
                  <LabPill status={lab.status} />
                  {!lab.seen ? <Pill tone="primary" label={t('labs.new')} /> : null}
                </View>
              </Card>
            ))
          ) : (
            <Empty icon={FlaskConical} title={t('labs.none')} text={t('labs.noneText')} />
          )
        }
      </Loaded>
    </Screen>
  );
};

const FLOW: LabStatus[] = ['AWAITING_FARMER_CONSENT', 'PENDING_PAYMENT', 'PICKUP_SCHEDULED', 'AT_LAB', 'TESTING', 'RESULT_READY'];

const Track: React.FC<{status: LabStatus}> = ({status}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const green = useTone()('success').fg;
  const at = FLOW.indexOf(status);
  return (
    <Card>
      {FLOW.map((s, i) => {
        const done = i < at || status === 'RESULT_READY';
        const now = i === at && !done;
        return (
          <View key={s} style={styles.trackRow}>
            <View style={styles.rail}>
              <View style={[styles.node, {borderColor: done ? green : now ? colors.primary : colors.borderStrong, backgroundColor: done ? green : 'transparent'}]}>{done ? <Check size={12} color={colors.surface} strokeWidth={3} /> : now ? <View style={[styles.nodeDot, {backgroundColor: colors.primary}]} /> : null}</View>
              {i < FLOW.length - 1 ? <View style={[styles.railLine, {backgroundColor: i < at ? green : colors.border}]} /> : null}
            </View>
            <AppText variant="label" weight={now ? '700' : '500'} color={done || now ? 'textPrimary' : 'textSecondary'} style={styles.trackText}>
              {t(`labStatus.${s}`)}
            </AppText>
          </View>
        );
      })}
    </Card>
  );
};

const AST_TONE = {S: 'success', I: 'warning', R: 'error'} as const;

const Result: React.FC<{r: LabResult}> = ({r}) => {
  const {t} = useTranslation();
  const series = useSeriesColors();
  const {colors} = useTheme();
  return (
    <>
      {r.titre ? (
        <Card>
          <View style={styles.titre}>
            {(
              [
                ['mean', num(r.titre.mean, 1)],
                ['target', num(r.titre.target, 1)],
                ['cv', `${r.titre.cv}%`],
              ] as const
            ).map(([k, v]) => (
              <View key={k} style={styles.flex}>
                <AppText variant="title" weight="700">
                  {v}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  {t(`labs.${k}`)}
                </AppText>
              </View>
            ))}
          </View>
          <AppText variant="label" color="textSecondary" style={styles.chartTitle}>
            {t('labs.histogram')}
          </AppText>
          <BarChart height={110} data={r.titre.buckets.map((v, i) => ({key: String(i), label: String((r.titre?.firstLog2 ?? 0) + i), detail: t('labs.bucket', {titre: (r.titre?.firstLog2 ?? 0) + i, n: v}), parts: [{value: v, color: series.CHAT}]}))} />
          <Note tone={r.titre.mean >= r.titre.target ? 'success' : 'warning'} text={t(r.titre.mean >= r.titre.target ? 'labs.titreOk' : 'labs.titreLow', {mean: r.titre.mean, target: r.titre.target})} style={styles.take} />
        </Card>
      ) : null}
      {r.ast ? (
        <Card>
          <AppText variant="label" color="textSecondary">
            {t('labs.organism')}
          </AppText>
          <AppText variant="subtitle" weight="700" style={styles.organism}>
            {r.ast.organism}
          </AppText>
          {r.ast.rows.map((x, i) => (
            <View key={x.drug} style={[styles.line, i > 0 && {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border}]}>
              <AppText style={styles.flex}>{x.drug}</AppText>
              <Pill tone={AST_TONE[x.result]} icon={x.result === 'S' ? CheckCircle2 : x.result === 'R' ? XCircle : undefined} label={t(`labs.ast.${x.result}`)} />
            </View>
          ))}
        </Card>
      ) : null}
      {r.table ? (
        <Card>
          {r.table.map((x, i) => (
            <View key={x.label} style={[styles.line, i > 0 && {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border}]}>
              <View style={styles.flex}>
                <AppText weight="600">{x.label}</AppText>
                <AppText variant="caption" color="textSecondary">
                  {t('labs.normal', {range: x.range})}
                </AppText>
              </View>
              <View style={styles.value}>
                <AppText weight="700">{x.value}</AppText>
                <Pill tone={x.ok ? 'success' : 'error'} icon={x.ok ? CheckCircle2 : XCircle} label={t(x.ok ? 'labs.inRange' : 'labs.outRange')} />
              </View>
            </View>
          ))}
        </Card>
      ) : null}
      <AppText variant="caption" color="textSecondary">
        {t('labs.sample')}
      </AppText>
    </>
  );
};

export const LabDetailScreen: React.FC = () => {
  const {id} = useParams<'LabDetail'>();
  const {t} = useTranslation();
  const nav = useNav();
  const res = useData(async () => (await vetRepository.labs()).find(l => l.lab.id === id) ?? null, id);
  const ready = res.data?.lab.status === 'RESULT_READY';
  useEffect(() => {
    if (ready) {
      vetRepository.markLabSeen(id);
    }
  }, [ready, id]);
  return (
    <Screen title={t('labs.detail')} subtitle={res.data?.lab.no} refreshing={res.refreshing} onRefresh={res.reload}>
      <Loaded of={res}>
        {r =>
          r ? (
            <>
              <Card>
                <AppText variant="subtitle" weight="700">
                  {r.test.name}
                </AppText>
                <View style={styles.pills}>
                  <LabPill status={r.lab.status} />
                </View>
                <View style={styles.facts}>
                  <KeyValue k={t('rx.farm')} v={r.farm.name} />
                  <KeyValue k={t('appointment.flock')} v={`${r.flock.shed}, ${t(`bird.${r.flock.birdType}`)}`} divider />
                  <KeyValue k={t('labs.sampleType')} v={r.test.sample} divider />
                  <KeyValue k={t('labs.pickup')} v={dayTime(r.lab.pickupAt)} divider />
                  {r.lab.note ? <KeyValue k={t('labs.note')} v={r.lab.note} divider /> : null}
                </View>
              </Card>
              {r.lab.status === 'AWAITING_FARMER_CONSENT' ? <Note tone="warning" text={t('labs.consentBy', {time: dayTime(r.lab.consentBy)})} /> : null}
              {r.lab.result ? (
                <>
                  <SectionTitle title={t('labs.result')} />
                  <Result r={r.lab.result} />
                  <Button title={t('room.prescription')} kind="soft" onPress={() => nav.navigate('RxBuilder', {farmId: r.farm.id})} style={styles.take} />
                </>
              ) : r.lab.status === 'DECLINED' || r.lab.status === 'SAMPLE_REJECTED' ? (
                <Note tone="error" text={t(`labs.stopped.${r.lab.status}`)} />
              ) : (
                <>
                  <SectionTitle title={t('labs.progress')} />
                  <Track status={r.lab.status} />
                </>
              )}
            </>
          ) : (
            <Empty icon={FlaskConical} title={t('errors.NOT_FOUND')} />
          )
        }
      </Loaded>
    </Screen>
  );
};

const SLOTS = [9, 11, 14, 16];

export const LabRequestScreen: React.FC = () => {
  const {farmId, consultId, flockId} = useParams<'LabRequest'>();
  const {t} = useTranslation();
  const {colors} = useTheme();
  const nav = useNav();
  const {busy, run} = useAction();
  const res = useData(async () => {
    const [p, tests] = await Promise.all([vetRepository.patient(farmId), vetRepository.labTests()]);
    return {p, tests};
  }, farmId);
  const [flock, setFlock] = useState(flockId);
  const [picked, setPicked] = useState<string[]>([]);
  const [day, setDay] = useState(new Date(startOfDay(Date.now()) + 24 * HOUR).toISOString());
  const [hour, setHour] = useState(9);
  const [note, setNote] = useState('');
  const chosen = flock ?? res.data?.p.flocks[0]?.id;
  const total = (res.data?.tests ?? []).filter(x => picked.includes(x.id)).reduce((s, x) => s + x.price, 0);
  const send = async () => {
    const d = new Date(day);
    const pickupAt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour).toISOString();
    if (chosen && (await run(() => vetRepository.requestLab({farmId, flockId: chosen, consultId, testIds: picked, pickupAt, note: note.trim() || undefined})))) {
      toast.success(t('labs.sent'), t('labs.sentText'));
      nav.goBack();
    }
  };
  return (
    <Screen title={t('labs.request')} subtitle={res.data?.p.farm.name} footer={<Button title={picked.length ? t('labs.send', {count: picked.length, total: money(total)}) : t('labs.chooseTests')} icon={Plus} disabled={!picked.length} loading={busy} onPress={send} />}>
      <Loaded of={res}>
        {({p, tests}) => (
          <>
            <AppText variant="label" color="textSecondary" style={styles.label}>
              {t('labs.forFlock')}
            </AppText>
            <Wrap style={styles.field}>
              {p.flocks.map(f => (
                <Chip key={f.id} label={`${f.shed} · ${t(`bird.${f.birdType}`)}`} selected={chosen === f.id} onPress={() => setFlock(f.id)} />
              ))}
            </Wrap>
            <Card style={styles.list}>
              {tests.map((x, i) => {
                const on = picked.includes(x.id);
                return (
                  <Press key={x.id} role="checkbox" selected={on} label={x.name} onPress={() => setPicked(on ? picked.filter(y => y !== x.id) : [...picked, x.id])} style={[styles.test, i > 0 && {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border}]}>
                    <CheckCircle2 size={22} color={on ? colors.primary : colors.borderStrong} />
                    <View style={styles.flex}>
                      <AppText weight="600">{x.name}</AppText>
                      <AppText variant="caption" color="textSecondary">
                        {x.sample}
                      </AppText>
                    </View>
                    <AppText variant="label" weight="700">
                      {money(x.price)}
                    </AppText>
                  </Press>
                );
              })}
            </Card>
            <DatePicker label={t('labs.pickupDay')} value={day} min={Date.now() + 24 * HOUR} onChange={setDay} style={styles.field} />
            <AppText variant="label" color="textSecondary" style={styles.label}>
              {t('labs.pickupTime')}
            </AppText>
            <Wrap style={styles.field}>
              {SLOTS.map(h => (
                <Chip key={h} label={`${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'} – ${(h + 2) % 12 || 12} ${h + 2 < 12 ? 'AM' : 'PM'}`} selected={hour === h} onPress={() => setHour(h)} />
              ))}
            </Wrap>
            <Field label={t('labs.note')} optional value={note} onChangeText={setNote} multiline placeholder={t('labs.noteHint')} style={styles.field} />
            <Note text={t('labs.consentText')} />
            <ListRow icon={FlaskConical} title={t('labs.farmerPays')} subtitle={t('labs.farmerPaysText')} lines={2} />
          </>
        )}
      </Loaded>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  sub: {marginTop: 4},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10},
  trackRow: {flexDirection: 'row', gap: 12},
  rail: {alignItems: 'center'},
  node: {width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center'},
  nodeDot: {width: 10, height: 10, borderRadius: 5},
  railLine: {width: 2, height: 18},
  trackText: {paddingTop: 2, flex: 1},
  titre: {flexDirection: 'row', gap: 10},
  chartTitle: {marginTop: 16},
  take: {marginTop: 14, marginBottom: 0},
  organism: {marginBottom: 8},
  line: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12},
  value: {alignItems: 'flex-end', gap: 5},
  facts: {marginTop: 10},
  label: {marginBottom: 8},
  field: {marginBottom: 16},
  list: {paddingVertical: 4},
  test: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10},
});
