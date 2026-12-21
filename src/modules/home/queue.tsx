import React, {useEffect, useState} from 'react';
import {StyleSheet, Vibration, View} from 'react-native';
import Animated, {FadeOut, LinearTransition, SlideInUp, SlideOutUp} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {BellRing, Inbox, ShieldQuestion, ShoppingBag} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {LIMITS} from '@/domain/consult';
import type {QueueItem} from '@/domain/types';
import {useCall} from '@/modules/calls/callService';
import {navigate, useNav} from '@/navigation/navigationRef';
import {vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {MODE_ICON} from '@/shared/components/clinical';
import {Screen} from '@/shared/components/Screen';
import {toast} from '@/shared/components/toast/toast';
import {Button, Card, Empty, Loaded, Note, Pill, useTone} from '@/shared/components/ui';
import {useAction, useData, useNow} from '@/shared/hooks/useData';
import {ring} from '@/shared/media';
import {age, clock, num} from '@/shared/utils/format';
import {useSession} from '@/store/sessionStore';

const RequestBody: React.FC<{item: QueueItem}> = ({item}) => {
  const {t} = useTranslation();
  const tone = useTone()('primary');
  const {colors} = useTheme();
  const now = useNow();
  const waited = (now - Date.parse(item.queuedAt)) / 1000;
  const Icon = MODE_ICON[item.mode];
  return (
    <>
      <View style={styles.head}>
        <View style={[styles.icon, {backgroundColor: tone.bg}]}>
          <Icon size={22} color={tone.fg} />
        </View>
        <View style={styles.flex}>
          <AppText variant="bodyMedium" weight="700">
            {t('queue.request', {mode: t(`mode.${item.mode}`)})}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {t(`bird.${item.birdType}`)} · {t('common.birds', {n: num(item.birds)})} · {age(item.ageDays)}
          </AppText>
        </View>
        <Pill tone={waited > (LIMITS.instantMaxWaitMinutes * 60) / 3 ? 'error' : 'warning'} label={t('queue.waited', {time: clock(waited)})} />
      </View>
      <View style={[styles.question, {backgroundColor: colors.surfaceMuted}]}>
        <AppText>{item.question}</AppText>
      </View>
      <View style={styles.tags}>
        <Pill icon={ShieldQuestion} label={t('queue.hidden')} />
        {item.hasOrder ? <Pill tone="info" icon={ShoppingBag} label={t('queue.hasOrder')} /> : null}
      </View>
    </>
  );
};

/** Accept moves to the appointment, where the five-minute countdown runs. */
export const useAccept = (onDone?: () => void) => {
  const {t} = useTranslation();
  const {busy, run} = useAction();
  const accept = async (id: string) => {
    const ok = await run(() => vetRepository.accept(id));
    if (ok) {
      Vibration.vibrate(25);
      toast.success(t('queue.accepted'), t('queue.acceptedText'));
      navigate('Appointment', {id});
    }
    onDone?.();
    return ok;
  };
  return {busy, accept, run};
};

export const QueueCard: React.FC<{item: QueueItem}> = ({item}) => {
  const {t} = useTranslation();
  const {busy, accept, run} = useAccept();
  return (
    <Animated.View layout={LinearTransition.duration(220)} exiting={FadeOut.duration(160)}>
      <Card testID={`request-${item.consultId}`}>
        <RequestBody item={item} />
        <View style={styles.row}>
          <Button small kind="outline" title={t('queue.notNow')} onPress={() => run(() => vetRepository.hideRequest(item.consultId))} style={styles.flex} />
          <Button small title={t('queue.accept')} loading={busy} onPress={() => accept(item.consultId)} style={styles.flex} testID={`accept-${item.consultId}`} />
        </View>
      </Card>
    </Animated.View>
  );
};

export const QueueScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const res = useData(() => vetRepository.queue(), 'queue');
  const me = useData(() => vetRepository.me(), 'me');
  const {run, busy} = useAction();
  const offline = me.data && !me.data.online;
  return (
    <Screen title={t('home.waitingNow')} refreshing={res.refreshing} onRefresh={res.reload}>
      {offline ? <Note tone="warning" text={t('home.offlineNote')} action={busy ? undefined : t('home.goOnline')} onAction={() => run(() => vetRepository.setOnline(true))} /> : null}
      <Loaded of={res}>
        {list =>
          list.length ? (
            list.map(q => (offline ? <Card key={q.consultId}><RequestBody item={q} /></Card> : <QueueCard key={q.consultId} item={q} />))
          ) : (
            <Empty icon={Inbox} title={t('queue.empty')} text={t('queue.emptyText')} action={t('queue.seeSchedule')} onAction={() => nav.navigate('Schedule')} />
          )
        }
      </Loaded>
    </Screen>
  );
};

/** A new request arriving while the app is open: slides in over any screen, rings and vibrates. */
export const IncomingRequest: React.FC = () => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const insets = useSafeAreaInsets();
  const [item, setItem] = useState<QueueItem | null>(null);
  const close = () => setItem(null);
  const {busy, accept} = useAccept(close);

  useEffect(
    () =>
      vetRepository.onEvent(e => {
        const call = useCall.getState().call;
        if (e.type === 'requeued') {
          toast.warning(t('queue.requeued'), t('queue.requeuedText'));
        } else if (e.type === 'request' && !(call && call.phase !== 'ended')) {
          setItem(e.item);
        }
      }),
    [t],
  );
  useEffect(() => {
    if (!item) {
      return;
    }
    if (useSession.getState().requestSound) {
      ring.play('request');
      Vibration.vibrate([0, 350, 200, 350]);
    }
    const id = setTimeout(close, 45_000);
    return () => {
      clearTimeout(id);
      Vibration.cancel();
      ring.stop();
    };
  }, [item]);

  if (!item) {
    return null;
  }
  return (
    <Animated.View entering={SlideInUp.springify().damping(18).stiffness(160)} exiting={SlideOutUp.duration(200)} style={[styles.incoming, {top: insets.top + 8}]}>
      <View style={[styles.incomingCard, {backgroundColor: colors.surface, borderColor: colors.primary}]} accessibilityViewIsModal accessibilityRole="alert">
        <View style={[styles.incomingHead, {backgroundColor: colors.primary}]}>
          <BellRing size={18} color="#FFFFFF" />
          <AppText variant="label" weight="700" style={styles.white}>
            {t('queue.newRequest')}
          </AppText>
        </View>
        <View style={styles.incomingBody}>
          <RequestBody item={item} />
          <View style={styles.row}>
            <Button kind="outline" title={t('queue.notNow')} onPress={close} style={styles.flex} />
            <Button title={t('queue.accept')} loading={busy} onPress={() => accept(item.consultId)} style={styles.flex} testID="incoming-accept" />
          </View>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  white: {color: '#FFFFFF'},
  head: {flexDirection: 'row', alignItems: 'center', gap: 12},
  icon: {width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center'},
  question: {marginTop: 14, borderRadius: 14, borderTopLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 11},
  tags: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10},
  row: {flexDirection: 'row', gap: 10, marginTop: 14},
  incoming: {position: 'absolute', left: 12, right: 12, zIndex: 30, elevation: 30},
  incomingCard: {borderRadius: 22, borderWidth: 1.5, overflow: 'hidden', elevation: 16, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, shadowOffset: {width: 0, height: 10}},
  incomingHead: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10},
  incomingBody: {padding: 16},
});
