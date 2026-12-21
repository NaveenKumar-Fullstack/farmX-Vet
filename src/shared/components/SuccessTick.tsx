import React, {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import Svg, {Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop} from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {useTheme} from '@/core/theme/ThemeContext';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SEAL = 124;
const GLOW = 270;
const FACE = 84;
const TICK = 58;

/** Scalloped edge of a certificate seal, centred in a 124 box. */
const SEAL_PATH = (() => {
  const points = Array.from({length: 180}, (_, i) => {
    const a = (i / 180) * Math.PI * 2;
    const r = 54 + 2.8 * Math.cos(a * 14);
    return `${(62 + r * Math.cos(a)).toFixed(2)} ${(62 + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${points.join('L')}Z`;
})();

const SPARKS = Array.from({length: 16}, (_, i) => ({
  angle: (i / 16) * Math.PI * 2 + 0.2,
  reach: i % 2 ? 1 : 0.76,
  long: i % 4 === 0,
  color: ['#FF6A2B', '#34D36F', '#FFC23D', '#8BE8AE'][i % 4],
}));

/** Confetti that flies out of the seal once it lands. */
const Spark: React.FC<{burst: SharedValue<number>} & (typeof SPARKS)[number]> = ({burst, angle, reach, long, color}) => {
  const style = useAnimatedStyle(() => {
    const d = interpolate(burst.value, [0, 1], [44, 122 * reach]);
    return {
      opacity: burst.value === 0 ? 0 : 1 - Math.pow(burst.value, 3),
      transform: [
        {translateX: Math.cos(angle) * d},
        {translateY: Math.sin(angle) * d + burst.value * burst.value * 16},
        {rotate: `${angle + burst.value * 2.4}rad`},
        {scale: 1 - burst.value * 0.35},
      ],
    };
  });
  return <Animated.View style={[styles.spark, long && styles.sparkLong, {backgroundColor: color}, style]} />;
};

/**
 * "Done" seal: it spins in and lands, the tick is drawn, confetti flies and a gleam crosses the
 * face now and then, over a soft green light.
 */
export const SuccessTick: React.FC<{play: boolean}> = ({play}) => {
  const {isDarkMode} = useTheme();
  const seal = useSharedValue(0);
  const tick = useSharedValue(0);
  const burst = useSharedValue(0);
  const glow = useSharedValue(0);
  const gleam = useSharedValue(0);

  useEffect(() => {
    if (!play) {
      seal.value = tick.value = burst.value = glow.value = gleam.value = 0;
      return;
    }
    seal.value = withDelay(160, withSpring(1, {damping: 11, stiffness: 130}));
    tick.value = withDelay(520, withTiming(1, {duration: 340, easing: Easing.out(Easing.cubic)}));
    burst.value = withDelay(480, withTiming(1, {duration: 900, easing: Easing.out(Easing.cubic)}));
    glow.value = withDelay(
      300,
      withSequence(
        withTiming(1, {duration: 500}),
        withRepeat(withTiming(0.72, {duration: 1900, easing: Easing.inOut(Easing.ease)}), -1, true),
      ),
    );
    gleam.value = withDelay(
      1000,
      withRepeat(
        withSequence(
          withTiming(1, {duration: 850, easing: Easing.inOut(Easing.quad)}),
          withTiming(1, {duration: 2200}),
          withTiming(0, {duration: 0}),
        ),
        -1,
      ),
    );
    return () => {
      cancelAnimation(glow);
      cancelAnimation(gleam);
    };
  }, [play, seal, tick, burst, glow, gleam]);

  const sealStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, seal.value * 2),
    transform: [{scale: 0.3 + seal.value * 0.7}, {rotate: `${(1 - seal.value) * -110}deg`}],
  }));
  const faceStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, seal.value * 2),
    transform: [{scale: 0.3 + seal.value * 0.7}],
  }));
  const glowStyle = useAnimatedStyle(() => ({opacity: glow.value, transform: [{scale: 0.85 + glow.value * 0.15}]}));
  const gleamStyle = useAnimatedStyle(() => ({
    transform: [{translateX: interpolate(gleam.value, [0, 1], [-FACE, FACE])}, {rotate: '24deg'}],
  }));
  const tickProps = useAnimatedProps(() => ({strokeDashoffset: TICK * (1 - tick.value)}));
  const tickStyle = useAnimatedStyle(() => ({opacity: tick.value > 0.02 ? 1 : 0}));

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.glow, glowStyle]} pointerEvents="none">
        <Svg width={GLOW} height={GLOW}>
          <Defs>
            <RadialGradient id="tickGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0.2" stopColor="#22C55E" stopOpacity={isDarkMode ? 0.42 : 0.3} />
              <Stop offset="0.6" stopColor="#22C55E" stopOpacity={0.1} />
              <Stop offset="1" stopColor="#22C55E" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={GLOW / 2} cy={GLOW / 2} r={GLOW / 2} fill="url(#tickGlow)" />
        </Svg>
      </Animated.View>
      {SPARKS.map(s => (
        <Spark key={s.angle} burst={burst} {...s} />
      ))}

      <Animated.View style={[styles.layer, sealStyle]}>
        <Svg width={SEAL} height={SEAL}>
          <Defs>
            <LinearGradient id="tickSeal" x1="0.15" y1="0" x2="0.85" y2="1">
              <Stop offset="0" stopColor="#7BF0A6" />
              <Stop offset="0.45" stopColor="#22B858" />
              <Stop offset="1" stopColor="#0A6B30" />
            </LinearGradient>
          </Defs>
          <Path d={SEAL_PATH} fill="url(#tickSeal)" />
        </Svg>
      </Animated.View>

      <Animated.View style={[styles.face, faceStyle]}>
        <Svg width={FACE} height={FACE} style={styles.faceArt}>
          <Defs>
            <LinearGradient id="tickFace" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#1FB155" />
              <Stop offset="1" stopColor="#0E8A40" />
            </LinearGradient>
            <LinearGradient id="tickRim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#0A6B30" />
              <Stop offset="1" stopColor="#A6F7C3" />
            </LinearGradient>
            <LinearGradient id="tickShine" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.34} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Circle cx={42} cy={42} r={40.8} fill="url(#tickFace)" stroke="url(#tickRim)" strokeWidth={2} />
          <Ellipse cx={42} cy={22} rx={28} ry={17} fill="url(#tickShine)" />
        </Svg>
        <Animated.View style={[styles.gleam, gleamStyle]} />
      </Animated.View>

      <Animated.View style={[styles.layer, tickStyle]}>
        <Svg width={SEAL} height={SEAL}>
          {/* Soft shadow under the tick, then the tick. */}
          <AnimatedPath
            d="M45 65.5 L57.5 77.5 L81 51.5"
            fill="none"
            stroke="#064D21"
            strokeOpacity={0.35}
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[TICK, TICK]}
            animatedProps={tickProps}
          />
          <AnimatedPath
            d="M45 62.5 L57.5 74.5 L81 48.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={8.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[TICK, TICK]}
            animatedProps={tickProps}
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {width: SEAL, height: SEAL, alignItems: 'center', justifyContent: 'center', marginTop: 14, marginBottom: 20},
  glow: {position: 'absolute', width: GLOW, height: GLOW},
  layer: {position: 'absolute', width: SEAL, height: SEAL},
  face: {position: 'absolute', width: FACE, height: FACE, borderRadius: FACE / 2, overflow: 'hidden'},
  faceArt: {position: 'absolute'},
  gleam: {position: 'absolute', top: -20, bottom: -20, left: FACE / 2 - 9, width: 18, backgroundColor: 'rgba(255,255,255,0.3)'},
  spark: {position: 'absolute', width: 7, height: 7, borderRadius: 4},
  sparkLong: {width: 12, height: 5, borderRadius: 2},
});
