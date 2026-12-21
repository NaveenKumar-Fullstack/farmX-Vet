import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {AlertCircle, ArrowLeft, CalendarPlus, CheckCircle2, ClipboardList, FileText, FlaskConical, type LucideIcon, MessageCircle, Phone, PhoneOff, Video} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {FEATURES} from '@/core/config/features';
import {useTheme} from '@/core/theme/ThemeContext';
import {notesComplete, whenOf} from '@/domain/consult';
import type {Medicine} from '@/domain/types';
import {LiveDot} from '@/modules/home/LiveBar';
import {ChatPanel} from '@/modules/chat/ChatPanel';
import {type CallMode, useCall} from '@/modules/calls/callService';
import {type RoomTab, useNav, useParams} from '@/navigation/navigationRef';
import {vetRepository, type Workspace} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {ModePill, RxPill, Stars, StatusPill} from '@/shared/components/clinical';
import {Screen} from '@/shared/components/Screen';
import {Sheet} from '@/shared/components/Sheet';
import {SuccessTick} from '@/shared/components/SuccessTick';
import {toast} from '@/shared/components/toast/toast';
import {Avatar, Button, Card, Empty, IconButton, KeyValue, ListRow, Loaded, Note, Pill, Press, SectionTitle, Segmented, useTone} from '@/shared/components/ui';
import {type Resource, useAction, useData, useNow} from '@/shared/hooks/useData';
import {clock, dayTime, money, num} from '@/shared/utils/format';
import {CasePanel} from './CasePanel';
import {NotesPanel, NotesView} from './NotesPanel';

export interface RoomData {
  w: Workspace;
  meds: Map<string, Medicine>;
}
export const useRoom = (id: string): Resource<RoomData> =>
  useData(async () => {
    const [w, meds] = await Promise.all([vetRepository.workspace(id), vetRepository.medicines()]);
    return {w, meds: new Map(meds.map(m => [m.id, m]))};
  }, id);

const Timer: React.FC<{from: string}> = ({from}) => {
  const now = useNow();
  return <>{clock((now - Date.parse(from)) / 1000)}</>;
};

const Action: React.FC<{icon: LucideIcon; label: string; onPress: () => void; danger?: boolean; testID?: string}> = ({icon: Icon, label, onPress, danger, testID}) => {
  const {colors} = useTheme();
  const tone = useTone()(danger ? 'error' : 'neutral');
  return (
    <View style={styles.flex}>
      <Press onPress={onPress} label={label} testID={testID} style={styles.action}>
        <View style={[styles.actionIcon, {backgroundColor: tone.bg}]}>
          <Icon size={19} color={danger ? tone.fg : colors.textPrimary} />
        </View>
        <AppText variant="caption" weight="600" align="center" numberOfLines={2} maxFontSizeMultiplier={1.15} style={{color: danger ? tone.fg : colors.textPrimary}}>
          {label}
        </AppText>
      </Press>
    </View>
  );
};

const EndSheet: React.FC<{w: Workspace; open: boolean; onClose: () => void; go: (to: 'notes' | 'rx' | 'followUp') => void}> = ({w, open, onClose, go}) => {
  const {t} = useTranslation();
  const nav = useNav();
  const {busy, run} = useAction();
  const c = w.consult;
  const [noRx, setNoRx] = useState(false);
  const rx = w.prescriptions.some(p => p.consultId === c.id && p.status !== 'DRAFT' && p.status !== 'CANCELLED');
  const list = [
    {key: 'notes' as const, ok: notesComplete(c.notes), icon: ClipboardList},
    {key: 'rx' as const, ok: rx || noRx, icon: FileText},
    {key: 'followUp' as const, ok: c.followUps.length > 0, icon: CalendarPlus},
  ];
  const missing = list.filter(x => !x.ok).length;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('end.title')}
      footer={
        <Button
          title={t(missing ? 'end.anyway' : 'end.end')}
          kind="danger"
          loading={busy}
          testID="end-confirm"
          onPress={async () => {
            if (await run(() => vetRepository.complete(c.id))) {
              useCall.getState().close();
              nav.replace('ConsultDone', {id: c.id});
            }
          }}
        />
      }>
      <AppText color="textSecondary" style={styles.gap}>
        {t(missing ? 'end.missing' : 'end.ready', {count: missing})}
      </AppText>
      {list.map((x, i) => (
        <ListRow key={x.key} icon={x.ok ? CheckCircle2 : AlertCircle} tone={x.ok ? 'success' : 'warning'} title={t(`end.${x.key}.${x.ok ? 'ok' : 'todo'}`)} divider={i > 0} onPress={x.ok ? undefined : () => go(x.key)} />
      ))}
      {!rx ? (
        <Press onPress={() => setNoRx(!noRx)} role="checkbox" selected={noRx} label={t('end.noRx')} style={styles.noRx}>
          <CheckCircle2 size={20} color={noRx ? '#16A34A' : '#A1A1AA'} />
          <AppText variant="label" style={styles.flex}>
            {t('end.noRx')}
          </AppText>
        </Press>
      ) : null}
    </Sheet>
  );
};

export const RoomScreen: React.FC = () => {
  const {id, tab: asked} = useParams<'Room'>();
  const {t} = useTranslation();
  const {colors} = useTheme();
  const nav = useNav();
  const res = useRoom(id);
  const openCall = useCall(s => s.open);
  const [tab, setTab] = useState<RoomTab>(asked ?? 'chat');
  const [lastAsked, setLastAsked] = useState(asked);
  if (asked && asked !== lastAsked) {
    setLastAsked(asked);
    setTab(asked);
  }
  const [ending, setEnding] = useState(false);
  const [followUp, setFollowUp] = useState(false);
  const w = res.data?.w;
  const live = w?.consult.status === 'IN_PROGRESS';
  const call = (mode: CallMode) => {
    if (!w) {
      return;
    }
    if (mode === 'VOICE' && w.attemptsLeft <= 0) {
      toast.warning(t('call.noAttempts'));
      return;
    }
    openCall({consultId: id, farmId: w.farm.id, farmerName: w.farm.farmerName, farmName: w.farm.name, attemptsLeft: w.attemptsLeft}, mode);
  };
  const go = (to: 'notes' | 'rx' | 'followUp') => {
    setEnding(false);
    if (to === 'rx') {
      nav.navigate('RxBuilder', {consultId: id, farmId: w?.farm.id});
      return;
    }
    setTab('notes');
    setFollowUp(to === 'followUp');
  };
  return (
    <Screen
      scroll={tab !== 'chat'}
      slimFooter
      footer={w ? <ActionRow live={!!live} go={go} onEnd={() => setEnding(true)} onLab={() => nav.navigate('LabRequest', {farmId: w.farm.id, consultId: id, flockId: w.flock.id})} /> : undefined}
      refreshing={res.refreshing}
      onRefresh={res.reload}
      contentStyle={tab !== 'chat' ? styles.body : undefined}
      header={
        <View>
          <View style={styles.header}>
            <IconButton icon={ArrowLeft} label={t('common.back')} onPress={nav.goBack} />
            {w ? <Avatar name={w.farm.farmerName} size={42} /> : null}
            <View style={styles.flex}>
              <AppText variant="bodyMedium" weight="700" numberOfLines={1} accessibilityRole="header">
                {w?.farm.farmerName ?? ' '}
              </AppText>
              {w && live ? (
                <View style={styles.liveRow}>
                  <LiveDot color={colors.primary} />
                  <AppText variant="caption" color="primary" weight="700">
                    {w.consult.startedAt ? <Timer from={w.consult.startedAt} /> : null}
                  </AppText>
                  <AppText variant="caption" color="textSecondary" numberOfLines={1} style={styles.flex}>
                    · {w.farm.name}
                  </AppText>
                </View>
              ) : (
                <AppText variant="caption" color="textSecondary" numberOfLines={1}>
                  {w?.farm.name ?? ' '}
                </AppText>
              )}
            </View>
            {live ? (
              <>
                <IconButton icon={Phone} label={t('room.voiceCall')} bg={colors.surfaceMuted} onPress={() => call('VOICE')} />
                {FEATURES.video ? <IconButton icon={Video} label={t('room.videoCall')} bg={colors.surfaceMuted} onPress={() => call('VIDEO')} /> : null}
              </>
            ) : w ? (
              <View style={styles.status}>
                <StatusPill status={w.consult.status} />
              </View>
            ) : null}
          </View>
          <Segmented
            value={tab}
            onChange={setTab}
            style={styles.tabs}
            options={[
              {value: 'chat', label: t('room.chat')},
              {value: 'case', label: t('room.case')},
              {value: 'notes', label: t('room.notes')},
            ]}
          />
        </View>
      }>
      {tab === 'chat' ? (
        <View style={styles.flex}>{w ? <ChatPanel farmId={w.farm.id} footerInset={false} /> : null}</View>
      ) : (
        <Loaded of={res}>{d => (tab === 'case' ? <CasePanel w={d.w} meds={d.meds} /> : <NotesPanel row={d.w} addFollowUp={followUp} setAddFollowUp={setFollowUp} />)}</Loaded>
      )}
      {w ? <EndSheet w={w} open={ending} onClose={() => setEnding(false)} go={go} /> : null}
    </Screen>
  );
};

const ActionRow: React.FC<{live: boolean; go: (to: 'rx' | 'followUp') => void; onEnd: () => void; onLab: () => void}> = ({live, go, onEnd, onLab}) => {
  const {t} = useTranslation();
  return (
    <View style={styles.actions}>
      <Action icon={FileText} label={t('room.prescription')} onPress={() => go('rx')} testID="room-rx" />
      <Action icon={FlaskConical} label={t('room.labTest')} onPress={onLab} />
      <Action icon={CalendarPlus} label={t('room.followUp')} onPress={() => go('followUp')} />
      {live ? <Action icon={PhoneOff} label={t('room.end')} onPress={onEnd} danger testID="room-end" /> : null}
    </View>
  );
};

export const ConsultDoneScreen: React.FC = () => {
  const {id} = useParams<'ConsultDone'>();
  const {t} = useTranslation();
  const nav = useNav();
  const res = useData(() => vetRepository.consult(id), id);
  const c = res.data?.consult;
  const open = c && !c.notes.finalizedAt;
  return (
    <Screen
      title=""
      noBack
      contentStyle={styles.done}
      footer={
        <View style={styles.buttons}>
          {open ? <Button title={t('done.finishNotes')} icon={ClipboardList} onPress={() => nav.replace('Room', {id, tab: 'notes'})} testID="finish-notes" /> : null}
          <Button title={t('done.home')} kind={open ? 'outline' : 'primary'} onPress={() => nav.popToTop()} />
        </View>
      }>
      <SuccessTick play />
      <AppText variant="heading" align="center">
        {t('done.title')}
      </AppText>
      <AppText color="textSecondary" align="center" style={styles.doneText}>
        {t(open ? 'done.textOpen' : 'done.text')}
      </AppText>
      {c && res.data ? (
        <Card style={styles.doneCard}>
          <KeyValue k={t('appointment.farmer')} v={res.data.farm.farmerName} />
          <KeyValue k={t('done.duration')} v={clock((Date.parse(c.endedAt ?? '') - Date.parse(c.startedAt ?? '')) / 1000)} divider />
          <KeyValue k={t('appointment.fee')} v={money(c.fee)} divider />
        </Card>
      ) : null}
    </Screen>
  );
};

/** One past consult, complete: summary, notes, prescription, calls, rating. */
export const SummaryScreen: React.FC = () => {
  const {id} = useParams<'Summary'>();
  const {t} = useTranslation();
  const nav = useNav();
  const res = useRoom(id);
  return (
    <Screen title={t('summary.title')} subtitle={res.data?.w.consult.no} refreshing={res.refreshing} onRefresh={res.reload}>
      <Loaded of={res}>
        {({w}) => {
          const {consult: c, farm, flock} = w;
          const rx = w.prescriptions.filter(p => p.consultId === c.id);
          return (
            <>
              <Card onPress={() => nav.navigate('Patient', {farmId: farm.id})} label={farm.name}>
                <View style={styles.head}>
                  <Avatar name={farm.farmerName} size={50} />
                  <View style={styles.flex}>
                    <AppText variant="subtitle" weight="700">
                      {farm.farmerName}
                    </AppText>
                    <AppText variant="caption" color="textSecondary">
                      {farm.name} · {flock.shed}, {t(`bird.${flock.birdType}`)}, {num(flock.count)}
                    </AppText>
                  </View>
                </View>
                <View style={styles.pills}>
                  <StatusPill status={c.status} />
                  <ModePill mode={c.mode} />
                  <Pill label={dayTime(whenOf(c))} />
                </View>
              </Card>
              {c.status === 'COMPLETED' && !c.notes.finalizedAt ? <Note tone="warning" text={t('summary.notesOpen')} action={t('done.finishNotes')} onAction={() => nav.navigate('Room', {id, tab: 'notes'})} /> : null}
              <SectionTitle title={t('room.complaint')} />
              <Card>
                <AppText>{c.question}</AppText>
              </Card>
              {c.status === 'COMPLETED' ? (
                <>
                  <SectionTitle title={t('room.notes')} />
                  <NotesView notes={c.notes} />
                  <SectionTitle title={t('room.prescription')} />
                  <Card style={styles.list}>
                    {rx.length ? rx.map((p, i) => <ListRow key={p.id} icon={FileText} tone="info" title={p.diagnosis} subtitle={p.no} divider={i > 0} right={<RxPill status={p.status} />} onPress={() => nav.navigate('RxDetail', {id: p.id})} />) : <ListRow icon={FileText} title={t('summary.noRx')} />}
                  </Card>
                  <SectionTitle title={t('summary.calls')} />
                  <Card style={styles.list}>
                    {c.calls.length ? c.calls.map((x, i) => <ListRow key={x.id} icon={x.mode === 'VIDEO' ? Video : Phone} title={t(`call.outcome.${x.outcome}`)} subtitle={dayTime(x.at)} divider={i > 0} right={<AppText weight="700">{clock(x.seconds)}</AppText>} />) : <ListRow icon={Phone} title={t('summary.noCalls')} />}
                  </Card>
                  <SectionTitle title={t('summary.rating')} />
                  <Card>
                    {c.review ? (
                      <>
                        <Stars value={c.review.stars} size={18} />
                        {c.review.text ? <AppText style={styles.reviewText}>{c.review.text}</AppText> : null}
                      </>
                    ) : (
                      <AppText color="textSecondary">{t('summary.noRating')}</AppText>
                    )}
                  </Card>
                </>
              ) : (
                <Empty icon={AlertCircle} title={t(`status.${c.status}`)} text={t('summary.notHeld')} />
              )}
              <Card style={styles.list}>
                <KeyValue k={t('appointment.fee')} v={money(c.fee)} />
                <KeyValue k={t('appointment.type')} v={t(`booking.${c.booking}`)} divider />
              </Card>
              <Button title={t('appointment.openChat')} icon={MessageCircle} kind="outline" onPress={() => nav.navigate('Chat', {farmId: farm.id})} />
            </>
          );
        }}
      </Loaded>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  body: {paddingTop: 12, paddingBottom: 24},
  header: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 60, paddingHorizontal: 8},
  status: {marginRight: 8},
  liveRow: {flexDirection: 'row', alignItems: 'center', gap: 6},
  tabs: {marginHorizontal: 16, marginTop: 4, marginBottom: 6},
  actions: {flexDirection: 'row', marginHorizontal: -12},
  action: {alignItems: 'center', gap: 4, minHeight: 60},
  actionIcon: {width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
  gap: {marginBottom: 6},
  noRx: {flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50},
  done: {alignItems: 'center', justifyContent: 'center'},
  doneText: {marginTop: 6, marginBottom: 24, maxWidth: 320},
  doneCard: {alignSelf: 'stretch', paddingVertical: 4},
  buttons: {gap: 10},
  head: {flexDirection: 'row', alignItems: 'center', gap: 14},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14},
  list: {paddingVertical: 4},
  reviewText: {marginTop: 10},
});
