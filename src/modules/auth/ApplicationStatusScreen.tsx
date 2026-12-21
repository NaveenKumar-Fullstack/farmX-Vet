import React from 'react';
import {StyleSheet, View} from 'react-native';
import {CheckCircle2, Clock, XCircle} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {IS_MOCK} from '@/core/config/features';
import {useNav} from '@/navigation/navigationRef';
import {vetRepository} from '@/repositories';
import {demo} from '@/repositories/demo';
import {AppText} from '@/shared/components/AppText';
import {Screen} from '@/shared/components/Screen';
import {Button, Card, KeyValue, Loaded, Note, useTone} from '@/shared/components/ui';
import {useData} from '@/shared/hooks/useData';
import {dayTime} from '@/shared/utils/format';
import {useSession} from '@/store/sessionStore';

const LOOK = {SUBMITTED: ['warning', Clock], APPROVED: ['success', CheckCircle2], REJECTED: ['error', XCircle]} as const;

export const ApplicationStatusScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const tone = useTone();
  const set = useSession(s => s.set);
  const res = useData(() => vetRepository.application(), 'application');
  // The sample server forgets after a restart; the phone still knows that it was sent.
  const state = res.data ?? {status: 'SUBMITTED' as const, at: new Date().toISOString(), reason: undefined};
  const [k, Icon] = LOOK[state.status];
  return (
    <Screen title={t('auth.applicationStatus')} refreshing={res.refreshing} onRefresh={res.reload}>
      <Loaded of={{...res, data: res.data ?? (res.error ? null : state)}}>
        {() => (
          <>
            <View style={styles.hero}>
              <View style={[styles.icon, {backgroundColor: tone(k).bg}]}>
                <Icon size={44} color={tone(k).fg} strokeWidth={1.8} />
              </View>
              <AppText variant="heading" align="center">
                {t(`application.${state.status}.title`)}
              </AppText>
              <AppText color="textSecondary" align="center" style={styles.text}>
                {t(`application.${state.status}.text`)}
              </AppText>
            </View>
            <Card>
              <KeyValue k={t('application.updated')} v={dayTime(state.at)} />
              {state.reason ? <KeyValue k={t('application.reason')} v={state.reason} divider /> : null}
            </Card>
            {state.status === 'APPROVED' ? (
              <Button title={t('auth.signInTitle')} onPress={() => nav.navigate('SignIn')} />
            ) : state.status === 'REJECTED' ? (
              <Button
                title={t('application.again')}
                onPress={() => {
                  set({applicationSent: false});
                  nav.replace('Apply');
                }}
              />
            ) : null}
            {IS_MOCK && state.status === 'SUBMITTED' ? (
              <>
                <Note text={t('application.mock')} style={styles.mock} />
                <View style={styles.row}>
                  <Button small kind="outline" title={t('application.mockApprove')} onPress={() => demo.decideApplication(true)} style={styles.flex} />
                  <Button small kind="outline" title={t('application.mockReject')} onPress={() => demo.decideApplication(false)} style={styles.flex} />
                </View>
              </>
            ) : null}
          </>
        )}
      </Loaded>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  hero: {alignItems: 'center', paddingVertical: 28},
  icon: {width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center', marginBottom: 20},
  text: {marginTop: 8, maxWidth: 320},
  mock: {marginTop: 20},
  row: {flexDirection: 'row', gap: 12},
});
