import React, {useEffect, useId} from 'react';
import {StyleSheet, useWindowDimensions, View} from 'react-native';
import Animated, {cancelAnimation, Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming} from 'react-native-reanimated';
import {Check, LockKeyhole} from 'lucide-react-native';
import Svg, {Circle, Defs, RadialGradient, Rect, Stop} from 'react-native-svg';
import {useTheme} from '@/core/theme/ThemeContext';
import {FingerprintGlyph} from '@/shared/components/FingerprintGlyph';
import {GradientFill} from '@/shared/components/GradientFill';

export type BadgeState = 'idle' | 'scanning' | 'success';
const GREEN: [string, string] = ['#34D36F', '#12873E'];
const EMBER: [string, string] = ['#FF8A3D', '#FF2E00'];
const RATIO = 1.24;

/** Warm FarmX light with faint rings behind the PIN and fingerprint screens. */
export const SecurityGlow: React.FC<{center?: number}> = ({center = 0.42}) => {
  const {width} = useWindowDimensions();
  const {colors, isDarkMode} = useTheme();
  const cx = width / 2;
  const cy = width * center;
  const h = width * 1.6;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={h}>
        <Defs>
          <RadialGradient id="securityGlow" gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={width * 0.8}>
            <Stop offset="0" stopColor={isDarkMode ? colors.gradientStart : colors.gradientEnd} stopOpacity={0.26} />
            <Stop offset="0.5" stopColor={colors.gradientStart} stopOpacity={0.08} />
            <Stop offset="1" stopColor={colors.gradientStart} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={h} fill="url(#securityGlow)" />
        {[0.34, 0.52, 0.7].map((r, i) => (
          <Circle key={r} cx={cx} cy={cy} r={width * r} fill="none" stroke={colors.primary} strokeOpacity={0.12 - i * 0.03} />
        ))}
      </Svg>
    </View>
  );
};

const Ripple: React.FC<{p: SharedValue<number>; phase: number; size: number; color: string}> = ({p, phase, size, color}) => {
  const style = useAnimatedStyle(() => {
    const q = (p.value + phase) % 1;
    return {opacity: p.value === 0 ? 0 : 0.5 * (1 - q), transform: [{scale: 1 + q * 0.42}]};
  });
  return <Animated.View style={[styles.ripple, {width: size, height: size, borderRadius: size / 2, borderColor: color}, style]} />;
};

/**
 * Glass sensor with a print on it. The ridges fill with colour from below while the phone waits for
 * the finger and turn green when it is accepted. Without a fingerprint it shows the lock.
 */
export const BiometricBadge: React.FC<{state?: BadgeState; size?: number; finger?: boolean}> = ({state = 'idle', size = 168, finger = true}) => {
  const {colors, isDarkMode} = useTheme();
  const uid = useId().replace(/\W/g, '');
  const still = useReducedMotion();
  const ripple = useSharedValue(0);
  const fill = useSharedValue(0);
  const pop = useSharedValue(1);
  const tick = useSharedValue(0);
  const scanning = state === 'scanning';
  const success = state === 'success';

  useEffect(() => {
    ripple.value = 0;
    if (success) {
      fill.value = withTiming(1, {duration: 380, easing: Easing.out(Easing.cubic)});
      pop.value = withSequence(withTiming(0.94, {duration: 110}), withSpring(1, {damping: 9, stiffness: 200}));
      tick.value = withDelay(220, withSpring(1, {damping: 10, stiffness: 220}));
    } else {
      tick.value = 0;
      if (still) {
        fill.value = scanning ? 0.7 : 0.3;
      } else if (scanning) {
        ripple.value = withRepeat(withTiming(1, {duration: 2000, easing: Easing.linear}), -1);
        fill.value = withRepeat(withTiming(0.86, {duration: 1500, easing: Easing.inOut(Easing.cubic)}), -1, true);
      } else {
        fill.value = withRepeat(withTiming(0.34, {duration: 2400, easing: Easing.inOut(Easing.ease)}), -1, true);
      }
    }
    return () => {
      cancelAnimation(fill);
      cancelAnimation(ripple);
    };
  }, [scanning, success, still, ripple, fill, pop, tick]);

  const w = size * 0.5;
  const h = w * RATIO;
  const dry = isDarkMode ? '#5B5B62' : '#C9CBD1';
  const ink = success ? GREEN : EMBER;
  const disc = useAnimatedStyle(() => ({transform: [{scale: pop.value}]}));
  const level = useAnimatedStyle(() => ({height: fill.value * h}));
  const line = useAnimatedStyle(() => ({transform: [{translateY: -fill.value * h}]}));
  const ticked = useAnimatedStyle(() => ({opacity: Math.min(1, tick.value), transform: [{scale: tick.value}]}));
  const edge = success ? colors.success : scanning ? colors.primary : colors.border;
  return (
    <View style={[styles.wrap, {width: size, height: size}]}>
      <Ripple p={ripple} phase={0} size={size} color={colors.primary} />
      <Ripple p={ripple} phase={0.5} size={size} color={colors.primary} />
      <Animated.View style={[styles.disc, {width: size, height: size, borderRadius: size / 2, borderColor: edge, backgroundColor: colors.surface, shadowColor: ink[1]}, disc]}>
        <GradientFill
          id={`glass${uid}`}
          radius={size / 2}
          stops={[
            {offset: 0, color: isDarkMode ? '#34343A' : '#FFFFFF'},
            {offset: 1, color: isDarkMode ? '#17171A' : '#F1EFEE'},
          ]}
        />
        {finger ? (
          <View style={{width: w, height: h}}>
            <FingerprintGlyph id={`dry${uid}`} size={w} ink={[dry, dry]} />
            <Animated.View style={[styles.level, {width: w}, level]}>
              <View style={[styles.levelInner, {width: w, height: h}]}>
                <FingerprintGlyph id={`ink${success ? 'ok' : 'on'}${uid}`} size={w} ink={ink} />
              </View>
            </Animated.View>
            {scanning ? (
              <Animated.View style={[styles.line, {width: w * 1.3, start: -w * 0.15}, line]}>
                <View style={styles.lineGlow} />
                <View style={styles.lineCore} />
              </Animated.View>
            ) : null}
          </View>
        ) : (
          <LockKeyhole size={size * 0.42} color={success ? colors.success : colors.primary} strokeWidth={1.6} />
        )}
      </Animated.View>
      <Animated.View style={[styles.tick, {borderColor: colors.background, backgroundColor: colors.success}, ticked]}>
        <Check size={size > 120 ? 22 : 14} color="#FFFFFF" strokeWidth={3} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {alignItems: 'center', justifyContent: 'center', alignSelf: 'center'},
  ripple: {position: 'absolute', borderWidth: 2},
  disc: {alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, shadowOpacity: 0.28, shadowRadius: 26, shadowOffset: {width: 0, height: 14}, elevation: 12},
  level: {position: 'absolute', bottom: 0, start: 0, overflow: 'hidden'},
  // Anchored to the bottom, so growing the window uncovers the print instead of moving it.
  levelInner: {position: 'absolute', bottom: 0, start: 0},
  line: {position: 'absolute', bottom: 0, height: 2, alignItems: 'center', justifyContent: 'center'},
  lineGlow: {...StyleSheet.absoluteFillObject, top: -5, bottom: -5, borderRadius: 6, backgroundColor: EMBER[0], opacity: 0.22},
  lineCore: {width: '100%', height: 2, borderRadius: 1, backgroundColor: EMBER[1]},
  tick: {position: 'absolute', end: 0, bottom: 0, padding: 6, borderRadius: 30, borderWidth: 3, elevation: 14},
});
