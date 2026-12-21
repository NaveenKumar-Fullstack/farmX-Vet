import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {clearLock} from '@/core/lock';
import {fakeCalls} from '@/modules/calls/callService';
import {demo} from '@/repositories/demo';
import {AppText} from '@/shared/components/AppText';
import {Screen} from '@/shared/components/Screen';
import {toast} from '@/shared/components/toast/toast';
import {Button, Card, ListRow, Note, SectionTitle, Toggle} from '@/shared/components/ui';
import {useDemoStore} from '@/store/demoStore';
import {useSession} from '@/store/sessionStore';

/** Hidden helper for demos: plays the farmer, the lab and a bad network on the sample data. */
export const DemoScreen: React.FC = () => {
  const {t} = useTranslation();
  const d = useDemoStore();
  const done = () => toast.success(t('demo.done'));
  // Delayed, so there is time to open the screen on which it should arrive.
  const soon = (fn: () => void) => {
    toast.info(t('demo.soon'));
    setTimeout(fn, 4000);
  };
  // Signs out and forgets the first-run choices, so language, welcome and lock setup show again.
  const welcome = async () => {
    await clearLock();
    useSession.getState().set({signedIn: false, language: null, introSeen: false, lockOffered: false, lockEnabled: false, biometrics: false});
  };
  const call = (mode: 'VOICE' | 'VIDEO') => soon(() => demo.call(mode) || toast.warning(t('demo.needLive')));
  const groups: [string, [string, () => void][]][] = [
    [
      'farmer',
      [
        ['requestChat', () => soon(() => demo.request('CHAT'))],
        ['requestVideo', () => soon(() => demo.request('VIDEO'))],
        ['message', () => soon(() => demo.message(false))],
        ['photo', () => soon(() => demo.message(true))],
        ['voice', () => call('VOICE')],
        ['video', () => call('VIDEO')],
      ],
    ],
    [
      'calls',
      [
        ['noAnswer', () => (fakeCalls.next('NO_ANSWER'), done())],
        ['busy', () => (fakeCalls.next('BUSY'), done())],
        ['failed', () => (fakeCalls.next('FAILED'), done())],
        ['drop', () => soon(fakeCalls.drop)],
      ],
    ],
    [
      'server',
      [
        ['expire', () => (demo.expireTimers(), done())],
        ['labs', () => (demo.advanceLabs(), done())],
        ['inactive', () => (demo.setProfileActive(false), done())],
        ['active', () => (demo.setProfileActive(true), done())],
        ['empty', () => (demo.reset(true), done())],
        ['reset', () => (demo.reset(false), done())],
        ['welcome', welcome],
      ],
    ],
  ];
  return (
    <Screen title={t('demo.title')}>
      <Note text={t('demo.text')} />
      <Card style={styles.list}>
        <ListRow title={t('demo.offline')} right={<Toggle label={t('demo.offline')} value={d.offline} onChange={offline => d.set({offline})} />} />
        <ListRow title={t('demo.failNext')} divider right={<Toggle label={t('demo.failNext')} value={d.failNext} onChange={failNext => d.set({failNext})} />} />
      </Card>
      {groups.map(([g, rows]) => (
        <View key={g}>
          <SectionTitle title={t(`demo.${g}`)} />
          <View style={styles.grid}>
            {rows.map(([k, go]) => (
              <Button key={k} small kind="outline" title={t(`demo.act.${k}`)} onPress={go} style={styles.button} testID={`demo-${k}`} />
            ))}
          </View>
        </View>
      ))}
      <AppText variant="caption" color="textSecondary" style={styles.foot}>
        {t('demo.foot')}
      </AppText>
    </Screen>
  );
};

const styles = StyleSheet.create({
  list: {paddingVertical: 4},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  button: {paddingHorizontal: 14},
  foot: {marginTop: 20},
});
