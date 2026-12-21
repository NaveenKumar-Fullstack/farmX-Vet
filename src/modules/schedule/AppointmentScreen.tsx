import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Check, EyeOff, Headset, MessageCircle, Play, ShoppingBag, Timer, UserX} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {assignLeft, canMarkNoShow, canStart, isPast, LIMITS, whenOf} from '@/domain/consult';
import {useNav, useParams} from '@/navigation/navigationRef';
import {type ConsultRow, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {Attachments, ModePill, StatusPill} from '@/shared/components/clinical';
import {Screen} from '@/shared/components/Screen';
import {Confirm} from '@/shared/components/Sheet';
import {Avatar, Button, Card, KeyValue, ListRow, Loaded, Note, SectionTitle, useTone} from '@/shared/components/ui';
import {useAction, useData, useNow} from '@/shared/hooks/useData';
import {useStart} from '@/shared/hooks/useStart';
import {age, clock, dayTime, money, num, time} from '@/shared/utils/format';

const Timeline: React.FC<{row: ConsultRow}> = ({row: {consult: c}}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const tone = useTone()('success');
  return (
    <Card>
      {c.events.map((e, i) => (
        <View key={`${e.type}${i}`} style={styles.event}>
          <View style={styles.rail}>
            <View style={[styles.node, {backgroundColor: tone.bg}]}>
              <Check size={12} color={tone.fg} strokeWidth={3} />
            </View>
            {i < c.events.length - 1 ? <View style={[styles.railLine, {backgroundColor: colors.border}]} /> : null}
          </View>
          <View style={styles.eventText}>
            <AppText variant="label" weight="600">
              {t(`event.${e.type}`)}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {dayTime(e.at)}
            </AppText>
          </View>
        </View>
      ))}
    </Card>
  );
};

const Footer: React.FC<{row: ConsultRow}> = ({row: {consult: c}}) => {
  const {t} = useTranslation();
  const nav = useNav();
  const now = useNow();
  const {busy, start} = useStart();
  const act = useAction();
  const [ask, setAsk] = useState(false);
  const check = canStart(c, [], now);
  const absent = canMarkNoShow(c, now);
  return (
    <View style={styles.buttons}>
      {c.status === 'IN_PROGRESS' ? (
        <Button title={t('home.return')} icon={Play} onPress={() => nav.navigate('Room', {id: c.id})} />
      ) : c.status === 'BOOKED' || c.status === 'ASSIGNED' ? (
        <>
          <Button title={t('appointment.start')} icon={Play} loading={busy} disabled={!check.ok} onPress={() => start(c.id)} testID="start-consult" />
          {!check.ok && c.slotStart ? (
            <AppText variant="caption" color="textSecondary" align="center">
              {t('appointment.startsFrom', {time: time(Date.parse(c.slotStart) - LIMITS.startEarlyMinutes * 60_000)})}
            </AppText>
          ) : null}
        </>
      ) : (
        <Button title={t('appointment.summary')} kind="soft" onPress={() => nav.navigate('Summary', {id: c.id})} />
      )}
      {absent ? <Button title={t('appointment.absent')} icon={UserX} kind="outline" onPress={() => setAsk(true)} /> : null}
      <Confirm
        open={ask}
        onClose={() => setAsk(false)}
        title={t('appointment.absentTitle')}
        text={t('appointment.absentText')}
        action={t('appointment.absent')}
        kind="danger"
        busy={act.busy}
        onConfirm={async () => {
          await act.run(() => vetRepository.markNoShow(c.id));
          setAsk(false);
        }}
      />
    </View>
  );
};

const Countdown: React.FC<{row: ConsultRow}> = ({row: {consult: c}}) => {
  const {t} = useTranslation();
  const now = useNow();
  return c.status === 'ASSIGNED' ? <Note tone="warning" icon={Timer} text={t('appointment.countdown', {time: clock(assignLeft(c, now) / 1000)})} /> : null;
};

export const AppointmentScreen: React.FC = () => {
  const {id} = useParams<'Appointment'>();
  const {t} = useTranslation();
  const nav = useNav();
  const res = useData(() => vetRepository.consult(id), id);
  return (
    <Screen title={t('appointment.title')} subtitle={res.data?.consult.no} refreshing={res.refreshing} onRefresh={res.reload} footer={res.data && res.data.consult.status !== 'WAITING' ? <Footer row={res.data} /> : undefined}>
      <Loaded of={res}>
        {row => {
          const {consult: c, farm, flock} = row;
          return (
            <>
              <Countdown row={row} />
              <Card>
                <View style={styles.head}>
                  <Avatar name={farm.farmerName} size={54} />
                  <View style={styles.flex}>
                    <AppText variant="subtitle" weight="700">
                      {farm.farmerName}
                    </AppText>
                    <AppText variant="label" weight="400" color="textSecondary">
                      {farm.name}
                    </AppText>
                    <AppText variant="caption" color="textSecondary">
                      {farm.village}, {farm.district}
                    </AppText>
                  </View>
                </View>
                <View style={styles.pills}>
                  <StatusPill status={c.status} />
                  <ModePill mode={c.mode} />
                </View>
              </Card>
              <Card style={styles.list}>
                <KeyValue k={t('appointment.when')} v={c.slotEnd ? `${dayTime(whenOf(c))} – ${time(c.slotEnd)}` : dayTime(whenOf(c))} />
                <KeyValue k={t('appointment.type')} v={t(`booking.${c.booking}`)} divider />
                <KeyValue k={t('appointment.flock')} v={`${flock.shed}, ${t(`bird.${flock.birdType}`)}, ${t('common.birds', {n: num(flock.count)})}, ${age(flock.ageDays)}`} divider />
                <KeyValue k={t('appointment.fee')} v={money(c.fee)} divider />
                {c.orderNo ? <KeyValue k={t('appointment.order')} v={c.orderNo} divider /> : null}
              </Card>

              <SectionTitle title={t('room.complaint')} />
              <Card>
                <AppText>{c.question}</AppText>
                {c.attachments.length ? (
                  <View style={styles.files}>
                    <Attachments files={c.attachments} />
                  </View>
                ) : null}
              </Card>

              <SectionTitle title={t('appointment.shared')} />
              <Card style={styles.list}>
                <ListRow icon={c.share.rxHistory ? Check : EyeOff} tone={c.share.rxHistory ? 'success' : 'neutral'} title={t('appointment.shareRx')} subtitle={t(c.share.rxHistory ? 'appointment.yesShared' : 'room.notShared')} />
                <ListRow icon={c.share.purchases ? ShoppingBag : EyeOff} tone={c.share.purchases ? 'success' : 'neutral'} title={t('appointment.sharePurchases')} subtitle={t(c.share.purchases ? 'appointment.yesShared' : 'room.notShared')} divider />
              </Card>

              <SectionTitle title={t('appointment.history')} />
              <Timeline row={row} />
              <Button title={t('appointment.openChat')} icon={MessageCircle} kind="outline" small onPress={() => nav.navigate('Chat', {farmId: farm.id})} style={styles.chat} />
              {!isPast(c) ? <Note icon={Headset} text={t('appointment.desk')} action={t('appointment.contactDesk')} onAction={() => nav.navigate('Help')} /> : null}
            </>
          );
        }}
      </Loaded>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  head: {flexDirection: 'row', alignItems: 'center', gap: 14},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14},
  list: {paddingVertical: 4},
  files: {marginTop: 12},
  event: {flexDirection: 'row', gap: 12},
  rail: {alignItems: 'center'},
  node: {width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  railLine: {width: 2, flex: 1, minHeight: 14},
  eventText: {flex: 1, paddingBottom: 14},
  buttons: {gap: 10},
  chat: {marginBottom: 12},
});
