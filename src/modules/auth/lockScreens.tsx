import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AppState, BackHandler, Pressable, StatusBar, StyleSheet, useWindowDimensions, View} from 'react-native';
import Animated, {FadeIn, FadeInDown, FadeOut} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Check, Fingerprint, KeyRound, type LucideIcon} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {askBiometrics, canUseBiometrics, checkPin, clearLock, enableBiometrics, hasPin, savePin} from '@/core/lock';
import {useTheme} from '@/core/theme/ThemeContext';
import {useCall} from '@/modules/calls/callService';
import {useNav} from '@/navigation/navigationRef';
import {AppText} from '@/shared/components/AppText';
import {Screen} from '@/shared/components/Screen';
import {Confirm, Sheet} from '@/shared/components/Sheet';
import {SuccessTick} from '@/shared/components/SuccessTick';
import {toast} from '@/shared/components/toast/toast';
import {Button, useTone} from '@/shared/components/ui';
import {useNow} from '@/shared/hooks/useData';
import {clock} from '@/shared/utils/format';
import {useLock, useSession, useSplash} from '@/store/sessionStore';
import {type BadgeState, BiometricBadge, SecurityGlow} from './BiometricBadge';
import {PIN_LENGTH, PinPad} from './PinPad';

const MAX_TRIES = 5;
const PAUSE = 30_000;
const LOCK_AFTER = 60_000;

/** Wrong PINs are counted for the whole app, so a second screen gives no extra tries. */
const guard = {misses: 0, until: 0};

/**
 * PIN entry with a pause after five wrong ones, and the fingerprint as a shortcut.
 * `hold` keeps the green state on screen for a moment before carrying on.
 */
export const useIdentity = (onOk: () => void, hold = 0) => {
  const {t} = useTranslation();
  const biometrics = useSession(s => s.biometrics);
  const [pin, setPin] = useState('');
  const [wrong, setWrong] = useState(false);
  const [state, setState] = useState<BadgeState>('idle');
  const now = useNow();
  const paused = guard.until > now;
  const ok = useRef(onOk);
  ok.current = onOk;
  const pass = useCallback(() => {
    guard.misses = 0;
    if (!hold) {
      setPin('');
      setState('idle');
      ok.current();
      return;
    }
    setState('success');
    setTimeout(() => ok.current(), hold);
  }, [hold]);

  const change = async (v: string) => {
    setWrong(false);
    setPin(v);
    if (v.length < PIN_LENGTH) {
      return;
    }
    if (await checkPin(v).catch(() => false)) {
      pass();
      return;
    }
    guard.misses++;
    if (guard.misses >= MAX_TRIES) {
      guard.misses = 0;
      guard.until = Date.now() + PAUSE;
    }
    setWrong(true);
    setPin('');
  };
  const ask = useCallback(async () => {
    setState('scanning');
    if (await askBiometrics({title: t('lock.promptTitle'), subtitle: t('lock.promptText'), cancel: t('lock.usePin')})) {
      pass();
    } else {
      setState('idle');
    }
  }, [t, pass]);
  const message = paused ? t('lock.paused', {time: clock((guard.until - now) / 1000 + 1)}) : wrong ? t('lock.wrong', {count: MAX_TRIES - guard.misses}) : null;
  return {pad: {value: pin, onChange: change, wrong, ok: state === 'success', disabled: paused, onBiometric: biometrics ? ask : undefined}, message, ask, biometrics, state};
};

/** Confirms the vet before something important, such as signing a prescription. */
export const IdentitySheet: React.FC<{open: boolean; onClose: () => void; title: string; onOk: () => void}> = ({open, onClose, title, onOk}) => {
  const id = useIdentity(onOk);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <Message text={id.message} />
      <PinPad {...id.pad} />
    </Sheet>
  );
};

const Message: React.FC<{text: string | null}> = ({text}) => {
  const tone = useTone()('error');
  return (
    <AppText variant="label" align="center" style={[styles.message, {color: tone.fg}]} accessibilityLiveRegion="polite">
      {text ?? ' '}
    </AppText>
  );
};

/** Covers the whole app until the vet is confirmed. */
const LockScreen: React.FC = () => {
  const {t} = useTranslation();
  const {colors, isDarkMode} = useTheme();
  const insets = useSafeAreaInsets();
  const {height} = useWindowDimensions();
  const set = useSession(s => s.set);
  const shown = useSplash(s => s.done);
  const [forgot, setForgot] = useState(false);
  const id = useIdentity(() => useLock.getState().setLocked(false), 520);
  const {ask, biometrics, state} = id;
  useEffect(() => {
    if (biometrics && shown) {
      ask();
    }
  }, [ask, biometrics, shown]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => sub.remove();
  }, []);
  return (
    <Animated.View exiting={FadeOut.duration(180)} style={[StyleSheet.absoluteFill, styles.lock, {backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom + 12}]} accessibilityViewIsModal>
      {shown ? <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent /> : null}
      <SecurityGlow />
      <View style={styles.center}>
        <Pressable onPress={ask} disabled={!biometrics || state !== 'idle'} accessibilityRole={biometrics ? 'button' : undefined} accessibilityLabel={biometrics ? t('lock.useFingerprint') : undefined}>
          <BiometricBadge size={height < 720 ? 72 : 116} state={state} finger={biometrics} />
        </Pressable>
        <AppText variant="heading" align="center" style={styles.heading}>
          {t('lock.title')}
        </AppText>
        <AppText color="textSecondary" align="center" style={styles.text}>
          {t(state === 'scanning' ? 'lock.checking' : biometrics ? 'lock.touch' : 'lock.text')}
        </AppText>
        <Message text={id.message} />
        <PinPad {...id.pad} />
      </View>
      <Button title={t('lock.forgot')} kind="ghost" small onPress={() => setForgot(true)} />
      <Confirm
        open={forgot}
        onClose={() => setForgot(false)}
        title={t('lock.forgot')}
        text={t('lock.forgotText')}
        action={t('settings.signOut')}
        kind="danger"
        onConfirm={async () => {
          await clearLock();
          set({signedIn: false, lockEnabled: false, biometrics: false});
        }}
      />
    </Animated.View>
  );
};

/** Locks on a cold start and after a minute away, but never in the middle of a call. */
export const LockHost: React.FC = () => {
  const {signedIn, lockEnabled, set} = useSession();
  const {locked, setLocked} = useLock();
  useEffect(() => {
    let left = 0;
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') {
        const call = useCall.getState().call;
        if (left && Date.now() - left > LOCK_AFTER && !(call && call.phase !== 'ended')) {
          setLocked(true);
        }
        left = 0;
      } else if (!left) {
        left = Date.now();
      }
    });
    return () => sub.remove();
  }, [setLocked]);
  useEffect(() => {
    // A restored phone has the setting but not the PIN; nobody must be locked out by that.
    if (signedIn && lockEnabled) {
      hasPin().then(yes => yes || set({lockEnabled: false, biometrics: false}));
    }
  }, [signedIn, lockEnabled, set]);
  return signedIn && lockEnabled && locked ? <LockScreen /> : null;
};

const Step: React.FC<{icon: LucideIcon; label: string; done: boolean; delay: number; divider?: boolean}> = ({icon: Icon, label, done, delay, divider}) => {
  const {colors} = useTheme();
  const {t} = useTranslation();
  const tone = useTone()('success');
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(320)} style={[styles.step, divider && {borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border}]}>
      <View style={[styles.stepIcon, {backgroundColor: done ? tone.bg : colors.surfaceMuted}]}>
        <Icon size={20} color={done ? tone.fg : colors.textTertiary} />
      </View>
      <AppText variant="label" weight="600" style={styles.flex}>
        {label}
      </AppText>
      {done ? (
        <View style={styles.stepCheck}>
          <Check size={14} color="#FFFFFF" strokeWidth={3} />
        </View>
      ) : (
        <AppText variant="caption" color="textSecondary">
          {t('lock.later')}
        </AppText>
      )}
    </Animated.View>
  );
};

/** The old PIN first when there is one, then a new PIN twice, the fingerprint, and what is now set up. */
export const LockSetupScreen: React.FC = () => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const nav = useNav();
  const set = useSession(s => s.set);
  const added = useSession(s => s.biometrics);
  const [step, setStep] = useState<'current' | 'choose' | 'repeat' | 'finger' | 'done'>(() => (useSession.getState().lockEnabled ? 'current' : 'choose'));
  const [first, setFirst] = useState('');
  const [pin, setPin] = useState('');
  const [wrong, setWrong] = useState(false);
  const [finger, setFinger] = useState(false);
  const [scan, setScan] = useState<BadgeState>('idle');
  const id = useIdentity(() => setStep('choose'));
  useEffect(() => {
    canUseBiometrics().then(setFinger);
  }, []);
  const change = async (v: string) => {
    setWrong(false);
    setPin(v);
    if (v.length < PIN_LENGTH) {
      return;
    }
    if (step === 'choose') {
      setTimeout(() => {
        setFirst(v);
        setPin('');
        setStep('repeat');
      }, 160);
    } else if (first === v) {
      try {
        await savePin(v);
        useLock.getState().setLocked(false);
        set({lockEnabled: true});
        setStep(finger && !added ? 'finger' : 'done');
      } catch {
        toast.error(t('lock.saveFailed'));
        nav.goBack();
      }
    } else {
      setWrong(true);
      setStep('choose');
      setPin('');
    }
  };
  const addFinger = async () => {
    setScan('scanning');
    if (await enableBiometrics({title: t('lock.promptTitle'), subtitle: t('lock.promptText'), cancel: t('common.cancel')})) {
      set({biometrics: true});
      setScan('success');
      setTimeout(() => setStep('done'), 900);
    } else {
      setScan('idle');
      toast.error(t('lock.fingerprintFailed'));
    }
  };

  return (
    <View style={[styles.flex, {backgroundColor: colors.background}]}>
      <SecurityGlow center={step === 'finger' ? 0.78 : 0.42} />
      {step === 'finger' || step === 'done' ? (
        <Screen
          clear
          bare
          header={<View style={styles.noBar} />}
          contentStyle={styles.middle}
          footer={
            step === 'done' ? (
              <Button title={t('common.done')} onPress={nav.goBack} testID="lock-done" />
            ) : (
              <View style={styles.buttons}>
                <Button title={t('lock.addFingerprint')} onPress={addFinger} loading={scan === 'scanning'} disabled={scan === 'success'} />
                <Button title={t('lock.notNow')} kind="ghost" onPress={() => setStep('done')} disabled={scan !== 'idle'} testID="finger-later" />
              </View>
            )
          }>
          {step === 'finger' ? (
            <Animated.View key="finger" entering={FadeIn.duration(260)} style={styles.setup}>
              <BiometricBadge state={scan} />
              <AppText variant="heading" align="center" style={styles.big}>
                {t('lock.fingerTitle')}
              </AppText>
              <AppText color="textSecondary" align="center" style={styles.text}>
                {t('lock.fingerText')}
              </AppText>
            </Animated.View>
          ) : (
            <Animated.View key="done" entering={FadeIn.duration(260)} style={styles.setup}>
              <SuccessTick play />
              <AppText variant="heading" align="center">
                {t('lock.safe')}
              </AppText>
              <AppText color="textSecondary" align="center" style={styles.text}>
                {t('lock.createdText')}
              </AppText>
              <View style={[styles.steps, {backgroundColor: colors.surface, borderColor: colors.border}]}>
                <Step icon={KeyRound} label={t('lock.stepPin')} done delay={500} />
                {finger ? <Step icon={Fingerprint} label={t('lock.stepFinger')} done={added} delay={620} divider /> : null}
              </View>
              <AppText variant="caption" color="textSecondary" align="center" style={styles.foot}>
                {t('lock.onPhone')}
              </AppText>
            </Animated.View>
          )}
        </Screen>
      ) : (
        <Screen clear title={t('lock.setup')}>
          <Animated.View key={step} entering={FadeIn.duration(220)} style={styles.setup}>
            <BiometricBadge size={84} finger={false} state={step === 'repeat' ? 'success' : 'idle'} />
            <AppText variant="heading" align="center" style={styles.heading}>
              {t(step === 'current' ? 'lock.current' : step === 'choose' ? 'lock.choose' : 'lock.repeat')}
            </AppText>
            <AppText color="textSecondary" align="center" style={styles.text}>
              {t(step === 'current' ? 'lock.promptText' : 'lock.setupText')}
            </AppText>
            <Message text={step === 'current' ? id.message : wrong ? t('lock.mismatch') : null} />
            {step === 'current' ? <PinPad {...id.pad} /> : <PinPad value={pin} onChange={change} wrong={wrong} />}
          </Animated.View>
        </Screen>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  lock: {zIndex: 100, elevation: 100, paddingHorizontal: 20},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  flex: {flex: 1},
  noBar: {height: 8},
  heading: {alignSelf: 'stretch', marginTop: 18},
  big: {marginTop: 44},
  foot: {marginTop: 14},
  steps: {alignSelf: 'stretch', borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, marginTop: 24},
  step: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62},
  stepIcon: {width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center'},
  stepCheck: {width: 24, height: 24, borderRadius: 12, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center'},
  text: {marginTop: 6, maxWidth: 320},
  message: {marginTop: 12, marginBottom: 16},
  setup: {alignItems: 'center', paddingVertical: 8},
  middle: {justifyContent: 'center'},
  buttons: {gap: 4},
});
