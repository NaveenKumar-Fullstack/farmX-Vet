import React, {useEffect, useRef} from 'react';
import {StatusBar, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import Animated, {Easing, interpolate, runOnJS, type SharedValue, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming} from 'react-native-reanimated';
import Svg, {Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop} from 'react-native-svg';
import {useTranslation} from 'react-i18next';
import {useSession, useSplash} from '@/store/sessionStore';

/** Same colour as the native launch window, so the hand-over has no flash. */
const BASE = '#FF3B0B';
const FONT = 80;
const MIN_MS = 1900;
const EXIT_MS = 340;
const out = Easing.out(Easing.cubic);

const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);

/** A heartbeat that draws itself under the name: the farmer app has a swoosh there, the vet app a pulse. */
const PULSE = 'M4 22 H72 L82 22 L90 10 L102 36 L114 3 L124 27 L131 22 H196';
const PULSE_LENGTH = 256;
const Pulse: React.FC<{draw: SharedValue<number>; spark: SharedValue<number>}> = ({draw, spark}) => {
  const line = useAnimatedProps(() => ({strokeDashoffset: PULSE_LENGTH * (1 - draw.value)}));
  const dot = useAnimatedProps(() => ({r: 5 * spark.value, opacity: Math.min(1, spark.value * 1.4)}));
  return (
    <Svg width={253} height={46} viewBox="-12 0 224 40">
      <APath d={PULSE} stroke="#FFFFFF" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray={[PULSE_LENGTH, PULSE_LENGTH]} animatedProps={line} />
      <ACircle cx={196} cy={22} fill="#FFE3C2" animatedProps={dot} />
    </Svg>
  );
};

const Ring: React.FC<{p: SharedValue<number>; size: number}> = ({p, size}) => {
  const style = useAnimatedStyle(() => ({opacity: interpolate(p.value, [0, 0.12, 1], [0, 0.5, 0]), transform: [{scale: interpolate(p.value, [0, 1], [0.35, 1.9])}]}));
  return <Animated.View style={[styles.ring, {width: size, height: size, borderRadius: size / 2}, style]} />;
};

/** Covers the cold start. The app is built underneath, so it is ready when the logo zooms away. */
export const Splash: React.FC = () => {
  const done = useSplash(s => s.done);
  return done ? null : <Stage />;
};

const Stage: React.FC = () => {
  const {t} = useTranslation();
  const {width} = useWindowDimensions();
  const still = useReducedMotion();
  const hydrated = useSession(s => s.hydrated);
  const born = useRef(Date.now());
  const farm = useSharedValue(still ? 1 : 0);
  const x = useSharedValue(still ? 1 : 0);
  const ring1 = useSharedValue(0);
  const ring2 = useSharedValue(0);
  const glow = useSharedValue(still ? 1 : 0);
  const draw = useSharedValue(still ? 1 : 0);
  const spark = useSharedValue(still ? 1 : 0);
  const rest = useSharedValue(still ? 1 : 0);
  const sweep = useSharedValue(0);
  const exit = useSharedValue(0);

  useEffect(() => {
    if (still) {
      return;
    }
    glow.value = withTiming(1, {duration: 900, easing: out});
    farm.value = withDelay(80, withTiming(1, {duration: 560, easing: out}));
    x.value = withDelay(360, withSpring(1, {damping: 11, stiffness: 150, mass: 0.9}));
    ring1.value = withDelay(420, withTiming(1, {duration: 1300, easing: out}));
    ring2.value = withDelay(640, withTiming(1, {duration: 1500, easing: out}));
    draw.value = withDelay(600, withTiming(1, {duration: 760, easing: Easing.inOut(Easing.cubic)}));
    spark.value = withDelay(1320, withSequence(withSpring(1.5, {damping: 6, stiffness: 260}), withSpring(1, {damping: 10})));
    rest.value = withDelay(700, withTiming(1, {duration: 520, easing: out}));
    sweep.value = withDelay(800, withRepeat(withSequence(withTiming(1, {duration: 900, easing: Easing.inOut(Easing.quad)}), withTiming(0, {duration: 0})), -1));
  }, [still, glow, farm, x, ring1, ring2, draw, spark, rest, sweep]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    const finish = () => useSplash.setState({done: true});
    const id = setTimeout(() => {
      exit.value = withTiming(1, {duration: still ? 0 : EXIT_MS, easing: Easing.in(Easing.cubic)}, () => runOnJS(finish)());
    }, Math.max(0, MIN_MS - (Date.now() - born.current)));
    return () => clearTimeout(id);
  }, [hydrated, still, exit]);

  const all = useAnimatedStyle(() => ({opacity: 1 - exit.value}));
  const stage = useAnimatedStyle(() => ({transform: [{scale: 1 + exit.value * 0.35}]}));
  const glowing = useAnimatedStyle(() => ({opacity: glow.value, transform: [{scale: 0.7 + glow.value * 0.3}]}));
  const farmStyle = useAnimatedStyle(() => ({opacity: farm.value, transform: [{translateY: (1 - farm.value) * 18}]}));
  const xStyle = useAnimatedStyle(() => ({opacity: Math.min(1, x.value * 1.6), transform: [{scale: 0.2 + x.value * 0.8}, {rotate: `${(1 - x.value) * -120}deg`}]}));
  const late = useAnimatedStyle(() => ({opacity: rest.value, transform: [{translateY: (1 - rest.value) * 10}]}));
  const bar = useAnimatedStyle(() => ({transform: [{translateX: interpolate(sweep.value, [0, 1], [-28, 84])}]}));
  const glowSize = Math.min(width * 1.25, 520);
  const ringSize = Math.min(width * 0.62, 260);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, all]} testID="splash" accessibilityViewIsModal>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 200">
        <Defs>
          <LinearGradient id="splashBg" x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor="#FF5A1F" />
            <Stop offset="0.55" stopColor={BASE} />
            <Stop offset="1" stopColor="#E42A06" />
          </LinearGradient>
          <RadialGradient id="splashEdge" cx="50%" cy="46%" r="75%">
            <Stop offset="0.55" stopColor="#7A1400" stopOpacity={0} />
            <Stop offset="1" stopColor="#7A1400" stopOpacity={0.32} />
          </RadialGradient>
        </Defs>
        <Rect width="100" height="200" fill="url(#splashBg)" />
        <Rect width="100" height="200" fill="url(#splashEdge)" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, stage]}>
        <Animated.View style={[styles.floating, glowing]}>
          <Svg width={glowSize} height={glowSize}>
            <Defs>
              <RadialGradient id="splashGlow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.34} />
                <Stop offset="0.45" stopColor="#FFD2B8" stopOpacity={0.14} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width={glowSize} height={glowSize} fill="url(#splashGlow)" />
          </Svg>
        </Animated.View>
        <Ring p={ring1} size={ringSize} />
        <Ring p={ring2} size={ringSize} />
        <View style={styles.logo} accessible accessibilityRole="image" accessibilityLabel="FarmX Vet">
          <View style={styles.word}>
            <Animated.Text allowFontScaling={false} style={[styles.letters, farmStyle]}>
              Farm
            </Animated.Text>
            <Animated.Text allowFontScaling={false} style={[styles.letters, xStyle]}>
              X
            </Animated.Text>
          </View>
          <Pulse draw={draw} spark={spark} />
          <Animated.Text allowFontScaling={false} style={[styles.vet, late]}>
            VET
          </Animated.Text>
        </View>
      </Animated.View>
      <Animated.View style={[styles.foot, late]}>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, bar]} />
        </View>
        <Text allowFontScaling={false} style={styles.tagline}>
          {t('auth.tagline')}
        </Text>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {backgroundColor: BASE, zIndex: 200, elevation: 200},
  center: {alignItems: 'center', justifyContent: 'center'},
  floating: {position: 'absolute'},
  ring: {position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.75)'},
  logo: {alignItems: 'center'},
  word: {flexDirection: 'row'},
  letters: {color: '#FFFFFF', fontSize: FONT, lineHeight: FONT * 1.1, letterSpacing: -FONT * 0.055, fontWeight: '900', includeFontPadding: false, textShadowColor: 'rgba(122,20,0,0.28)', textShadowOffset: {width: 0, height: 6}, textShadowRadius: 18},
  vet: {color: '#FFFFFF', fontSize: 20, letterSpacing: 14, marginRight: -14, marginTop: 6, fontWeight: '800', includeFontPadding: false},
  foot: {position: 'absolute', bottom: 76, left: 32, right: 32, alignItems: 'center'},
  track: {width: 84, height: 3, borderRadius: 2, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.22)'},
  fill: {width: 28, height: 3, borderRadius: 2, backgroundColor: '#FFFFFF'},
  tagline: {marginTop: 16, color: 'rgba(255,255,255,0.92)', fontSize: 14, letterSpacing: 0.4, fontWeight: '600', textAlign: 'center'},
});
