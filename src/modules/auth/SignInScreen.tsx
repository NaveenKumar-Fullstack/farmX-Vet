import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, TextInput, View} from 'react-native';
import Animated, {FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withTiming} from 'react-native-reanimated';
import {ChevronRight, Stethoscope} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {IS_MOCK} from '@/core/config/features';
import {useTheme} from '@/core/theme/ThemeContext';
import {useNav} from '@/navigation/navigationRef';
import {AppError, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {Screen} from '@/shared/components/Screen';
import {Button, Card, ListRow, Note, Press, useTone} from '@/shared/components/ui';
import {useAction, useNow} from '@/shared/hooks/useData';
import {clock} from '@/shared/utils/format';
import {useLock, useSession} from '@/store/sessionStore';
import {BrandHero} from './BrandHero';

const RESEND_SECONDS = 30;

/** Six boxes drawn over one hidden input, so paste and SMS autofill work. */
const OtpInput: React.FC<{value: string; onChange: (v: string) => void; wrong: boolean}> = ({value, onChange, wrong}) => {
  const {colors} = useTheme();
  const {t} = useTranslation();
  const input = useRef<TextInput>(null);
  const shake = useSharedValue(0);
  useEffect(() => {
    if (wrong) {
      shake.value = withSequence(...[10, -10, 7, -7, 0].map(x => withTiming(x, {duration: 60})));
    }
  }, [wrong, shake]);
  const style = useAnimatedStyle(() => ({transform: [{translateX: shake.value}]}));
  return (
    <Press onPress={() => input.current?.focus()} label={t('auth.otpLabel')}>
      <Animated.View style={[styles.boxes, style]} pointerEvents="none">
        {Array.from({length: 6}, (_, i) => (
          <View
            key={i}
            style={[styles.box, {backgroundColor: colors.inputBackground, borderColor: wrong ? colors.error : i === value.length ? colors.primary : value[i] ? colors.borderStrong : colors.border}]}>
            <AppText variant="otp" allowFontScaling={false}>
              {value[i] ?? ''}
            </AppText>
          </View>
        ))}
      </Animated.View>
      <TextInput
        ref={input}
        testID="otp"
        accessibilityLabel={t('auth.otpLabel')}
        value={value}
        onChangeText={v => onChange(v.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        maxLength={6}
        autoFocus
        caretHidden
        style={styles.hidden}
      />
    </Press>
  );
};

export const SignInScreen: React.FC = () => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const tone = useTone()('error');
  const nav = useNav();
  const set = useSession(s => s.set);
  const applied = useSession(s => s.applicationSent);
  const [phone, setPhone] = useState('');
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [otp, setOtp] = useState('');
  const [wrong, setWrong] = useState(false);
  const {busy, run} = useAction();
  const now = useNow();
  const wait = sentAt ? RESEND_SECONDS - (now - sentAt) / 1000 : 0;
  const valid = /^[6-9]\d{9}$/.test(phone);

  const sendCode = () =>
    run(async () => {
      await vetRepository.requestOtp(phone);
      setOtp('');
      setWrong(false);
      setSentAt(Date.now());
    });
  const verify = (code: string) =>
    run(async () => {
      try {
        await vetRepository.verifyOtp(phone, code);
        useLock.getState().setLocked(false);
        set({signedIn: true});
      } catch (e) {
        if (e instanceof AppError && e.code === 'WRONG_OTP') {
          setWrong(true);
          setOtp('');
        }
        throw e;
      }
    });

  return (
    <Screen hero={<BrandHero />}>
      {sentAt === null ? (
        <Animated.View key="phone" entering={FadeInDown.duration(260)}>
          <AppText variant="heading">{t('auth.signInTitle')}</AppText>
          <AppText color="textSecondary" style={styles.sub}>
            {t('auth.signInText')}
          </AppText>
          <View style={[styles.phone, {backgroundColor: colors.inputBackground, borderColor: valid ? colors.primary : colors.border}]}>
            <AppText variant="subtitle">+91</AppText>
            <View style={[styles.line, {backgroundColor: colors.border}]} />
            <TextInput
              testID="phone"
              accessibilityLabel={t('auth.phone')}
              placeholder={t('auth.phone')}
              placeholderTextColor={colors.textTertiary}
              value={phone}
              onChangeText={v => setPhone(v.replace(/\D/g, '').slice(-10))}
              keyboardType="phone-pad"
              autoComplete="tel"
              maxLength={13}
              maxFontSizeMultiplier={1.2}
              style={[styles.phoneInput, {color: colors.textPrimary}]}
            />
          </View>
          <Button title={t('auth.getCode')} onPress={sendCode} loading={busy} disabled={!valid} style={styles.button} testID="get-code" />
        </Animated.View>
      ) : (
        <Animated.View key="otp" entering={FadeInDown.duration(260)}>
          <AppText variant="heading">{t('auth.otpTitle')}</AppText>
          <View style={styles.sentTo}>
            <AppText color="textSecondary">{t('auth.otpText', {phone: `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`})}</AppText>
            <Press onPress={() => setSentAt(null)} label={t('auth.changeNumber')} role="link" style={styles.link}>
              <AppText variant="label" color="primary" weight="700">
                {t('common.edit')}
              </AppText>
            </Press>
          </View>
          <OtpInput
            value={otp}
            wrong={wrong}
            onChange={v => {
              setWrong(false);
              setOtp(v);
              if (v.length === 6) {
                verify(v);
              }
            }}
          />
          {wrong ? (
            <AppText variant="label" style={[styles.wrong, {color: tone.fg}]} accessibilityLiveRegion="polite">
              {t('errors.WRONG_OTP')}
            </AppText>
          ) : null}
          <Button title={t('auth.verify')} onPress={() => verify(otp)} loading={busy} disabled={otp.length < 6} style={styles.button} />
          <Button title={wait > 0 ? t('auth.resendIn', {time: clock(wait + 1)}) : t('auth.resend')} kind="ghost" disabled={wait > 0 || busy} onPress={sendCode} />
        </Animated.View>
      )}
      {IS_MOCK ? <Note text={t('auth.mockHint')} style={styles.hint} /> : null}
      <View style={styles.grow} />
      <Card onPress={() => nav.navigate(applied ? 'ApplicationStatus' : 'Apply')} label={t('auth.applyTitle')} style={styles.apply}>
        <ListRow icon={Stethoscope} tone="primary" title={t(applied ? 'auth.applicationStatus' : 'auth.applyTitle')} subtitle={t(applied ? 'auth.applicationStatusText' : 'auth.applyText')} lines={2} right={<ChevronRight size={20} color={colors.textTertiary} />} />
      </Card>
    </Screen>
  );
};

const styles = StyleSheet.create({
  grow: {flexGrow: 1, minHeight: 24},
  sub: {marginTop: 6, marginBottom: 22},
  phone: {flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 16, minHeight: 58},
  line: {width: 1, height: 24},
  phoneInput: {flex: 1, fontSize: 18, letterSpacing: 1, paddingVertical: 10},
  button: {marginTop: 20, marginBottom: 6},
  sentTo: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 6, marginBottom: 14},
  link: {minHeight: 44, justifyContent: 'center', paddingHorizontal: 10},
  boxes: {flexDirection: 'row', gap: 8},
  box: {flex: 1, aspectRatio: 0.86, maxHeight: 60, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center'},
  hidden: {...StyleSheet.absoluteFillObject, opacity: 0.02, color: 'transparent'},
  wrong: {marginTop: 10},
  hint: {marginTop: 12},
  apply: {paddingVertical: 4, marginBottom: 0},
});
