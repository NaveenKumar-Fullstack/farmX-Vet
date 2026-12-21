import React, {useEffect} from 'react';
import {StyleSheet, Vibration, View} from 'react-native';
import Animated, {useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming} from 'react-native-reanimated';
import {Delete} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {AppText} from '@/shared/components/AppText';
import {FingerprintGlyph} from '@/shared/components/FingerprintGlyph';
import {Press} from '@/shared/components/ui';

export const PIN_LENGTH = 4;

const Dot: React.FC<{filled: boolean; wrong: boolean; ok: boolean}> = ({filled, wrong, ok}) => {
  const {colors} = useTheme();
  const s = useSharedValue(1);
  useEffect(() => {
    if (filled) {
      s.value = withSequence(withTiming(1.35, {duration: 80}), withSpring(1));
    }
  }, [filled, s]);
  const style = useAnimatedStyle(() => ({transform: [{scale: s.value}]}));
  const ink = ok ? colors.success : wrong ? colors.error : colors.primary;
  return <Animated.View style={[styles.dot, {borderColor: filled || wrong || ok ? ink : colors.borderStrong, backgroundColor: filled || ok ? ink : 'transparent'}, style]} />;
};

/** Four dots and a number pad; the last key is the fingerprint when the phone has one. */
export const PinPad: React.FC<{value: string; onChange: (v: string) => void; wrong?: boolean; ok?: boolean; disabled?: boolean; onBiometric?: () => void}> = ({value, onChange, wrong = false, ok = false, disabled, onBiometric}) => {
  const {colors} = useTheme();
  const {t} = useTranslation();
  const shake = useSharedValue(0);
  useEffect(() => {
    if (wrong) {
      Vibration.vibrate(60);
      shake.value = withSequence(...[12, -12, 8, -8, 0].map(x => withTiming(x, {duration: 55})));
    }
  }, [wrong, shake]);
  const style = useAnimatedStyle(() => ({transform: [{translateX: shake.value}]}));
  const press = (d: string) => {
    if (!ok && value.length < PIN_LENGTH) {
      Vibration.vibrate(8);
      onChange(value + d);
    }
  };
  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.dots, style]} accessible accessibilityLabel={t('lock.entered', {n: value.length})}>
        {Array.from({length: PIN_LENGTH}, (_, i) => (
          <Dot key={i} filled={i < value.length} wrong={wrong} ok={ok} />
        ))}
      </Animated.View>
      <View style={[styles.pad, disabled && styles.off]}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'].map(k => (
          <View key={k} style={styles.slot}>
            {k === 'bio' ? (
              onBiometric ? (
                <Press onPress={onBiometric} disabled={disabled} label={t('lock.useFingerprint')} style={styles.key}>
                  <FingerprintGlyph id="pad" size={30} ink={['#FF7A3D', '#F23305']} />
                </Press>
              ) : null
            ) : k === 'del' ? (
              <Press onPress={() => onChange(value.slice(0, -1))} disabled={disabled} label={t('lock.delete')} style={styles.key}>
                <Delete size={26} color={colors.textPrimary} strokeWidth={1.7} />
              </Press>
            ) : (
              <Press onPress={() => press(k)} disabled={disabled} label={k} testID={`key-${k}`} style={[styles.key, styles.raised, {backgroundColor: colors.surface, borderColor: colors.border}]}>
                <AppText allowFontScaling={false} style={styles.digit}>
                  {k}
                </AppText>
              </Press>
            )}
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {alignItems: 'center'},
  raised: {borderWidth: StyleSheet.hairlineWidth, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: {width: 0, height: 3}},
  dots: {flexDirection: 'row', gap: 20, marginBottom: 28},
  dot: {width: 16, height: 16, borderRadius: 8, borderWidth: 2},
  pad: {flexDirection: 'row', flexWrap: 'wrap', width: 288},
  off: {opacity: 0.4},
  slot: {width: 96, alignItems: 'center', marginBottom: 14},
  key: {width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center'},
  digit: {fontSize: 28, lineHeight: 36, fontWeight: '600'},
});
