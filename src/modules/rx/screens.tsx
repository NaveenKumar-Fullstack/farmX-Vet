import React, {useState} from 'react';
import {FlatList, Image, StyleSheet, View} from 'react-native';
import Animated, {FadeIn} from 'react-native-reanimated';
import {CheckCircle2, FilePlus2, FileText, HeartPulse, RefreshCcw, ScrollText, ShieldCheck, XCircle} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {isLiveRx, safeDates} from '@/domain/rx';
import type {Outcome, RxStatus} from '@/domain/types';
import {useNav, useParams} from '@/navigation/navigationRef';
import {type RxRow, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {OutsidePill, PhotoViewer, RxPill, sourceOf} from '@/shared/components/clinical';
import {Screen} from '@/shared/components/Screen';
import {Sheet} from '@/shared/components/Sheet';
import {SuccessTick} from '@/shared/components/SuccessTick';
import {toast} from '@/shared/components/toast/toast';
import {Button, Card, CardSkeletons, Chip, Empty, Field, IconButton, KeyValue, ListRow, Loaded, Note, Press, SectionTitle} from '@/shared/components/ui';
import {useAction, useData} from '@/shared/hooks/useData';
import {ago, date, dayTime, num, toNumber} from '@/shared/utils/format';
import {RxDocument} from './RxDocument';

const STATUSES: RxStatus[] = ['DRAFT', 'ACTIVE', 'PARTLY_DISPENSED', 'FULLY_DISPENSED', 'EXPIRED', 'CANCELLED', 'SUPERSEDED'];

export const RxListScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const params = useParams<'RxList'>();
  const [filter, setFilter] = useState<RxStatus | null>(params?.filter === 'drafts' ? 'DRAFT' : null);
  const res = useData(() => vetRepository.prescriptions(), 'rxlist');
  const open = (r: RxRow) => (r.rx.status === 'DRAFT' ? nav.navigate('RxBuilder', {draftId: r.rx.id}) : nav.navigate('RxDetail', {id: r.rx.id}));
  return (
    <Screen title={t('rx.listTitle')} scroll={false} right={<IconButton icon={FilePlus2} label={t('rx.newTitle')} onPress={() => nav.navigate('RxBuilder', {})} />}>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.noGrow}
        contentContainerStyle={styles.filters}
        data={[null, ...STATUSES]}
        keyExtractor={s => s ?? 'all'}
        renderItem={({item: s}) => <Chip label={s ? t(`rxStatus.${s}`) : t('common.all')} selected={filter === s} onPress={() => setFilter(s)} />}
      />
      <Loaded of={res} skeleton={<View style={styles.pad}><CardSkeletons /></View>}>
        {all => (
          <FlatList
            data={all.filter(r => !filter || r.rx.status === filter)}
            keyExtractor={r => r.rx.id}
            contentContainerStyle={styles.listPad}
            refreshing={res.refreshing}
            onRefresh={res.reload}
            renderItem={({item: r}) => (
              <Card onPress={() => open(r)} label={`${r.rx.no}, ${r.farm.name}`}>
                <AppText variant="bodyMedium" weight="700">
                  {r.rx.diagnosis || t('rx.noDiagnosis')}
                </AppText>
                <AppText variant="caption" color="textSecondary" style={styles.sub}>
                  {r.farm.name} · {r.rx.no} · {date(r.rx.issuedAt ?? r.rx.createdAt)}
                </AppText>
                <View style={styles.pills}>
                  <RxPill status={r.rx.status} />
                  {r.rx.antimicrobial ? <AntimicrobialPill /> : null}
                </View>
              </Card>
            )}
            ListEmptyComponent={<Empty icon={FileText} title={t(all.length ? 'states.noResults' : 'rx.none')} text={t('rx.noneText')} action={t('rx.newTitle')} onAction={() => nav.navigate('RxBuilder', {})} />}
          />
        )}
      </Loaded>
    </Screen>
  );
};

const AntimicrobialPill: React.FC = () => {
  const {t} = useTranslation();
  return <RxLabel text={t('rx.amShort')} />;
};
const RxLabel: React.FC<{text: string}> = ({text}) => (
  <View style={styles.am}>
    <AppText variant="caption" weight="700" style={styles.amText}>
      {text}
    </AppText>
  </View>
);

const ReasonSheet: React.FC<{open: boolean; onClose: () => void; title: string; text: string; action: string; quick: string[]; onDone: (reason: string) => Promise<unknown>}> = ({open, onClose, title, text, action, quick, onDone}) => {
  const {t} = useTranslation();
  const {busy, run} = useAction();
  const [reason, setReason] = useState('');
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <Button
          title={action}
          kind="danger"
          loading={busy}
          disabled={reason.trim().length < 5}
          onPress={async () => {
            if (await run(() => onDone(reason.trim()))) {
              onClose();
            }
          }}
        />
      }>
      <AppText color="textSecondary" style={styles.gap}>
        {text}
      </AppText>
      <View style={[styles.pills, styles.gap]}>
        {quick.map(q => (
          <Chip key={q} role="button" label={q} onPress={() => setReason(q)} selected={reason === q} />
        ))}
      </View>
      <Field label={t('rx.reason')} value={reason} onChangeText={setReason} multiline maxLength={300} />
    </Sheet>
  );
};

export const RxDetailScreen: React.FC = () => {
  const {id, justSigned} = useParams<'RxDetail'>();
  const {t} = useTranslation();
  const nav = useNav();
  const [cancel, setCancel] = useState(false);
  const res = useData(async () => {
    const [row, vet, meds] = await Promise.all([vetRepository.prescription(id), vetRepository.me(), vetRepository.medicines()]);
    return {...row, vet, meds: new Map(meds.map(m => [m.id, m]))};
  }, id);
  const rx = res.data?.rx;
  const live = rx && isLiveRx(rx);
  return (
    <Screen title={t('rx.detailTitle')} subtitle={rx?.no} refreshing={res.refreshing} onRefresh={res.reload}>
      <Loaded of={res}>
        {d => (
          <>
            {justSigned ? (
              <Animated.View entering={FadeIn} style={styles.signed}>
                <SuccessTick play />
                <AppText variant="title" weight="700" align="center">
                  {t('rx.signed')}
                </AppText>
                <AppText color="textSecondary" align="center">
                  {t('rx.signedText', {name: d.farm.farmerName})}
                </AppText>
              </Animated.View>
            ) : (
              <View style={[styles.pills, styles.gap]}>
                <RxPill status={d.rx.status} />
                {d.rx.antimicrobial ? <AntimicrobialPill /> : null}
              </View>
            )}
            {d.rx.status === 'CANCELLED' ? <Note tone="error" icon={XCircle} text={t('rx.cancelledBecause', {reason: d.rx.cancelReason})} /> : null}
            {d.rx.supersededById ? <Note text={t('rx.replacedText')} action={t('rx.openNew')} onAction={() => nav.push('RxDetail', {id: d.rx.supersededById ?? ''})} /> : null}
            {d.rx.supersedesId ? <Note text={t('rx.replacesText')} action={t('rx.openOld')} onAction={() => nav.push('RxDetail', {id: d.rx.supersedesId ?? ''})} /> : null}
            {d.rx.source === 'OUTSIDE_COUNTERSIGNED' ? <Note icon={ScrollText} text={t('rx.countersigned')} /> : null}
            <RxDocument rx={d.rx} farm={d.farm} flocks={d.flocks} meds={d.meds} vet={d.vet} />
            {Object.values(d.rx.reasons).some(Boolean) ? (
              <Card>
                <AppText variant="label" color="textSecondary">
                  {t('rx.yourReasons')}
                </AppText>
                {Object.entries(d.rx.reasons).map(([k, v]) => (
                  <AppText key={k} style={styles.sub}>
                    {v}
                  </AppText>
                ))}
              </Card>
            ) : null}
            {d.rx.status !== 'DRAFT' ? (
              <>
                <SectionTitle title={t('outcome.title')} />
                <Card onPress={() => nav.navigate('Outcome', {id})} label={t('outcome.title')} style={styles.listCard}>
                  <ListRow icon={HeartPulse} tone={d.rx.outcome ? 'success' : 'neutral'} title={t(d.rx.outcome ? 'outcome.recorded' : 'outcome.record')} subtitle={d.rx.outcome?.recoveryPct !== undefined ? t('outcome.recoveryLine', {pct: d.rx.outcome.recoveryPct}) : t('outcome.recordText')} lines={2} />
                </Card>
              </>
            ) : null}
            {live ? (
              <View style={styles.buttons}>
                <Button title={t('rx.replace')} icon={RefreshCcw} kind="soft" onPress={() => nav.navigate('RxBuilder', {supersedesId: id})} />
                <Button title={t('rx.cancel')} icon={XCircle} kind="outline" onPress={() => setCancel(true)} />
                <AppText variant="caption" color="textSecondary" align="center">
                  {t('rx.neverEdited')}
                </AppText>
              </View>
            ) : null}
            <ReasonSheet
              open={cancel}
              onClose={() => setCancel(false)}
              title={t('rx.cancelTitle')}
              text={t('rx.cancelText')}
              action={t('rx.cancel')}
              quick={[t('rx.cancelReasons.diagnosis'), t('rx.cancelReasons.lab'), t('rx.cancelReasons.mistake')]}
              onDone={reason => vetRepository.cancelRx(id, reason)}
            />
          </>
        )}
      </Loaded>
    </Screen>
  );
};

const FIELDS = [
  ['recoveryPct', 100],
  ['mortalityStoppedDay', 60],
  ['waterIntakePct', 150],
] as const;

const OutcomeForm: React.FC<{row: RxRow; meat: string}> = ({row: {rx}, meat}) => {
  const {t} = useTranslation();
  const nav = useNav();
  const {busy, run} = useAction();
  const o = rx.outcome;
  const [v, setV] = useState<Record<(typeof FIELDS)[number][0], string>>({recoveryPct: o?.recoveryPct?.toString() ?? '', mortalityStoppedDay: o?.mortalityStoppedDay?.toString() ?? '', waterIntakePct: o?.waterIntakePct?.toString() ?? ''});
  const [notes, setNotes] = useState(o?.notes ?? '');
  const over = FIELDS.filter(([k, max]) => v[k] && toNumber(v[k]) > max).map(([k]) => k);
  const clearable = Date.now() >= Date.parse(meat);
  const build = (clearedOn?: string): Outcome => {
    const n = (k: (typeof FIELDS)[number][0]) => (v[k] ? Math.floor(toNumber(v[k])) : undefined);
    return {recoveryPct: n('recoveryPct'), mortalityStoppedDay: n('mortalityStoppedDay'), waterIntakePct: n('waterIntakePct'), notes: notes.trim() || undefined, clearedOn: clearedOn ?? o?.clearedOn};
  };
  return (
    <>
      <Card>
        <KeyValue k={t('rx.number')} v={rx.no} />
        <KeyValue k={t('rx.diagnosis')} v={rx.diagnosis} divider />
        <KeyValue k={t('rx.date')} v={date(rx.issuedAt ?? rx.createdAt)} divider />
      </Card>
      {FIELDS.map(([k, max]) => (
        <Field key={k} label={t(`outcome.${k}`)} value={v[k]} onChangeText={x => setV({...v, [k]: x.replace(/\D/g, '')})} keyboardType="number-pad" suffix={k === 'mortalityStoppedDay' ? t('outcome.day') : '%'} error={over.includes(k) ? t('outcome.tooHigh', {max}) : null} style={styles.gap} />
      ))}
      <Field label={t('outcome.notes')} optional value={notes} onChangeText={setNotes} multiline style={styles.gap} />
      <Button
        title={t('common.save')}
        loading={busy}
        disabled={over.length > 0 || (!notes.trim() && !FIELDS.some(([k]) => v[k]))}
        onPress={async () => {
          if (await run(() => vetRepository.saveOutcome(rx.id, build()))) {
            toast.success(t('outcome.saved'));
            nav.goBack();
          }
        }}
      />
      <SectionTitle title={t('outcome.certificate')} />
      <Card>
        {o?.clearedOn ? (
          <View style={styles.cert}>
            <CheckCircle2 size={34} color="#16A34A" />
            <AppText variant="subtitle" weight="700" align="center">
              {t('outcome.cleared')}
            </AppText>
            <AppText color="textSecondary" align="center">
              {t('outcome.clearedText', {date: date(o.clearedOn), no: rx.no})}
            </AppText>
          </View>
        ) : (
          <>
            <AppText color="textSecondary" style={styles.gap}>
              {t(clearable ? 'outcome.canClear' : 'outcome.waitClear', {date: date(meat)})}
            </AppText>
            <Button title={t('outcome.issue')} icon={ShieldCheck} kind="soft" disabled={!clearable || busy} onPress={() => run(() => vetRepository.saveOutcome(rx.id, build(new Date().toISOString())))} />
          </>
        )}
      </Card>
    </>
  );
};

export const OutcomeScreen: React.FC = () => {
  const {id} = useParams<'Outcome'>();
  const {t} = useTranslation();
  const res = useData(async () => {
    const [row, meds] = await Promise.all([vetRepository.prescription(id), vetRepository.medicines()]);
    return {row, meat: safeDates(row.rx.items, new Map(meds.map(m => [m.id, m])), new Date(row.rx.issuedAt ?? row.rx.createdAt)).meat};
  }, id);
  return (
    <Screen title={t('outcome.title')} subtitle={res.data?.row.farm.name}>
      <Loaded of={res}>{d => <OutcomeForm row={d.row} meat={d.meat} />}</Loaded>
    </Screen>
  );
};

export const OutsideListScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const res = useData(() => vetRepository.outside(), 'outside');
  return (
    <Screen title={t('outside.title')} refreshing={res.refreshing} onRefresh={res.reload}>
      <Loaded of={res}>
        {list =>
          list.length ? (
            list.map(({outside: o, farm}) => (
              <Card key={o.id} onPress={() => nav.navigate('OutsideReview', {id: o.id})} label={farm.name}>
                <AppText variant="bodyMedium" weight="700">
                  {farm.name}
                </AppText>
                <AppText variant="caption" color="textSecondary" style={styles.sub}>
                  {o.issuedBy} · {ago(o.uploadedAt)}
                </AppText>
                <View style={styles.pills}>
                  <OutsidePill status={o.status} />
                </View>
              </Card>
            ))
          ) : (
            <Empty icon={ScrollText} title={t('outside.none')} text={t('outside.noneText')} />
          )
        }
      </Loaded>
    </Screen>
  );
};

export const OutsideReviewScreen: React.FC = () => {
  const {id} = useParams<'OutsideReview'>();
  const {t} = useTranslation();
  const nav = useNav();
  const [view, setView] = useState(false);
  const [reject, setReject] = useState(false);
  const res = useData(async () => (await vetRepository.outside()).find(o => o.outside.id === id) ?? null, id);
  const row = res.data;
  const open = row?.outside.status === 'UNDER_REVIEW';
  const file = {id, kind: 'IMAGE' as const, name: 'prescription.jpg', sample: 'shed' as const};
  return (
    <Screen
      title={t('outside.review')}
      subtitle={row?.farm.name}
      footer={
        open ? (
          <View style={styles.row}>
            <Button title={t('outside.reject')} kind="outline" onPress={() => setReject(true)} style={styles.flex} />
            <Button title={t('outside.countersign')} onPress={() => nav.navigate('RxBuilder', {outsideId: id})} style={styles.flex} />
          </View>
        ) : undefined
      }>
      <Loaded of={res}>
        {r =>
          r ? (
            <>
              <Press onPress={() => setView(true)} label={t('outside.openFile')} style={styles.file}>
                <Image source={sourceOf(file)} style={styles.fileImage} />
                <View style={styles.fileTag}>
                  <AppText variant="caption" weight="700" style={styles.amText}>
                    {t('outside.openFile')}
                  </AppText>
                </View>
              </Press>
              <AppText variant="caption" color="textSecondary" style={styles.gap}>
                {t('outside.samplePhoto')}
              </AppText>
              <Card style={styles.listCard}>
                <KeyValue k={t('outside.status')} v={t(`outsideStatus.${r.outside.status}`)} />
                <KeyValue k={t('appointment.farmer')} v={r.farm.farmerName} divider />
                <KeyValue k={t('appointment.flock')} v={`${r.flock.shed}, ${t(`bird.${r.flock.birdType}`)}, ${num(r.flock.count)}`} divider />
                <KeyValue k={t('outside.by')} v={r.outside.issuedBy} divider />
                <KeyValue k={t('outside.sent')} v={dayTime(r.outside.uploadedAt)} divider />
              </Card>
              {r.outside.note ? <Note text={t('outside.farmerAsks', {text: r.outside.note})} /> : null}
              {r.outside.medicines.length ? (
                <>
                  <SectionTitle title={t('outside.medicines')} />
                  <Card style={styles.listCard}>
                    {r.outside.medicines.map((m, i) => (
                      <ListRow key={m} icon={FileText} title={m} divider={i > 0} />
                    ))}
                  </Card>
                </>
              ) : null}
              {r.outside.rejectReason ? <Note tone="error" text={r.outside.rejectReason} /> : null}
              {r.outside.rxId ? <Button title={t('outside.openRx')} kind="soft" onPress={() => nav.navigate('RxDetail', {id: r.outside.rxId ?? ''})} /> : null}
              {open ? <Note text={t('outside.text')} /> : null}
            </>
          ) : (
            <Empty icon={ScrollText} title={t('outside.none')} />
          )
        }
      </Loaded>
      <PhotoViewer photo={view ? file : null} onClose={() => setView(false)} />
      <ReasonSheet
        open={reject}
        onClose={() => setReject(false)}
        title={t('outside.rejectTitle')}
        text={t('outside.rejectText')}
        action={t('outside.reject')}
        quick={[t('outside.reasons.unreadable'), t('outside.reasons.expired'), t('outside.reasons.dose')]}
        onDone={reason => vetRepository.rejectOutside(id, reason)}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  row: {flexDirection: 'row', gap: 10},
  noGrow: {flexGrow: 0},
  filters: {gap: 8, paddingHorizontal: 20, paddingVertical: 8},
  pad: {paddingHorizontal: 20},
  listPad: {paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40},
  listCard: {paddingVertical: 4},
  sub: {marginTop: 4},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10},
  am: {backgroundColor: '#92400E', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4},
  amText: {color: '#FFFFFF'},
  gap: {marginBottom: 16},
  signed: {alignItems: 'center', marginBottom: 22},
  buttons: {gap: 10, marginTop: 8},
  cert: {alignItems: 'center', gap: 8, paddingVertical: 8},
  file: {height: 220, borderRadius: 18, overflow: 'hidden', marginBottom: 8},
  fileImage: {width: '100%', height: '100%'},
  fileTag: {position: 'absolute', right: 12, bottom: 12, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7},
});
