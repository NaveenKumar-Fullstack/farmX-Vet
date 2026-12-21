import React, {useEffect, useRef, useState} from 'react';
import {ScrollView, type StyleProp, StyleSheet, useWindowDimensions, View, type ViewStyle} from 'react-native';
import Animated, {Easing, interpolate, type SharedValue, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming} from 'react-native-reanimated';
import {CalendarCheck, Check, FileText, FlaskConical, type LucideIcon, Mic, PhoneOff, Star, Video, Wallet} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTheme} from '@/core/theme/ThemeContext';
import {useNav} from '@/navigation/navigationRef';
import {AppText} from '@/shared/components/AppText';
import {Screen} from '@/shared/components/Screen';
import {Button, Press} from '@/shared/components/ui';
import {useSession} from '@/store/sessionStore';
import {HeroArt, HeroLogo} from './BrandHero';

const PAGES = ['one', 'two', 'three'] as const;
const STAGE_W = 320;
const STAGE_H = 290;

const Dot: React.FC<{index: number; x: SharedValue<number>; width: number}> = ({index, x, width}) => {
  const {colors} = useTheme();
  const style = useAnimatedStyle(() => {
    const p = interpolate(Math.abs(x.value / width - index), [0, 1], [1, 0], 'clamp');
    return {width: 8 + p * 20, opacity: 0.3 + p * 0.7};
  });
  return <Animated.View style={[styles.dot, {backgroundColor: colors.primary}, style]} />;
};

/** One card of a picture. Cards further in front travel faster while swiping and bob a little. */
const Layer: React.FC<{offset: SharedValue<number>; depth: number; delay?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode}> = ({offset, depth, delay = 0, style, children}) => {
  const still = useReducedMotion();
  const bob = useSharedValue(0);
  useEffect(() => {
    if (!still && depth > 0) {
      bob.value = withDelay(delay, withRepeat(withTiming(1, {duration: 2200, easing: Easing.inOut(Easing.sin)}), -1, true));
    }
  }, [still, depth, delay, bob]);
  const moved = useAnimatedStyle(() => ({transform: [{translateX: -offset.value * depth * 130}, {translateY: bob.value * -7}]}));
  return <Animated.View style={[styles.layer, style, moved]}>{children}</Animated.View>;
};

const Tile: React.FC<{children: React.ReactNode; style?: StyleProp<ViewStyle>}> = ({children, style}) => {
  const {colors} = useTheme();
  return <View style={[styles.tile, {backgroundColor: colors.surface}, style]}>{children}</View>;
};
const Copy: React.FC<{text: string; strong?: boolean}> = ({text, strong}) => (
  <AppText allowFontScaling={false} numberOfLines={1} color={strong ? 'textPrimary' : 'textSecondary'} style={strong ? styles.strong : styles.small}>
    {text}
  </AppText>
);
const Badge: React.FC<{icon: LucideIcon; color: string}> = ({icon: Icon, color}) => (
  <View style={[styles.badge, {backgroundColor: color}]}>
    <Icon size={17} color="#FFFFFF" strokeWidth={2.3} />
  </View>
);
const Fact: React.FC<{icon: LucideIcon; color: string; title: string; text: string}> = ({icon, color, title, text}) => (
  <Tile style={styles.fact}>
    <Badge icon={icon} color={color} />
    <View>
      <Copy text={title} strong />
      <Copy text={text} />
    </View>
  </Tile>
);

const WAVE = [10, 18, 28, 16, 34, 22, 40, 26, 14, 30, 20, 36, 18, 26, 12, 22, 10];
const DEATHS = [9, 12, 10, 8, 6, 5, 3, 2];
const WEEK = ['M', 'T', 'W', 'T', 'F', 'S'];

/** Small pieces of the real app instead of stock art: a call, a case and a working week. */
const Art: React.FC<{page: (typeof PAGES)[number]; offset: SharedValue<number>}> = ({page, offset}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  if (page === 'one') {
    return (
      <>
        <Layer offset={offset} depth={0} style={styles.main}>
          <Tile style={styles.mainTile}>
            <View style={styles.row}>
              <View style={styles.face}>
                <AppText allowFontScaling={false} style={styles.faceText}>
                  RY
                </AppText>
              </View>
              <View style={styles.flex}>
                <Copy text="Ramesh Yadav" strong />
                <Copy text={t('auth.sample.live')} />
              </View>
              <View style={styles.live}>
                <View style={styles.liveDot} />
                <AppText allowFontScaling={false} style={styles.liveText}>
                  04:32
                </AppText>
              </View>
            </View>
            <View style={styles.wave}>
              {WAVE.map((h, i) => (
                <View key={i} style={[styles.waveBar, {height: h, backgroundColor: i < 10 ? colors.primary : colors.borderStrong}]} />
              ))}
            </View>
            <View style={styles.controls}>
              <View style={[styles.control, {backgroundColor: colors.surfaceMuted}]}>
                <Mic size={19} color={colors.textPrimary} />
              </View>
              <View style={[styles.control, {backgroundColor: colors.surfaceMuted}]}>
                <Video size={19} color={colors.textPrimary} />
              </View>
              <View style={[styles.control, styles.end]}>
                <PhoneOff size={19} color="#FFFFFF" />
              </View>
            </View>
          </Tile>
        </Layer>
        <Layer offset={offset} depth={1} style={styles.topRight}>
          <Tile style={styles.bubble}>
            <Copy text={t('auth.sample.bubble')} strong />
          </Tile>
        </Layer>
        <Layer offset={offset} depth={1.6} delay={500} style={styles.bottomLeft}>
          <Fact icon={Check} color="#16A34A" title={t('auth.sample.photo')} text="Shri Ganesh Broilers" />
        </Layer>
      </>
    );
  }
  if (page === 'two') {
    return (
      <>
        <Layer offset={offset} depth={0} style={styles.main}>
          <Tile style={styles.mainTile}>
            <Copy text={t('auth.sample.flock')} strong />
            <Copy text={t('auth.sample.deaths')} />
            <View style={styles.chart}>
              {DEATHS.map((n, i) => (
                <View key={i} style={[styles.bar, {height: n * 8, backgroundColor: i > 4 ? '#16A34A' : colors.primary}]} />
              ))}
            </View>
          </Tile>
        </Layer>
        <Layer offset={offset} depth={1} style={styles.topRight}>
          <Fact icon={FlaskConical} color="#2563EB" title={t('auth.sample.lab')} text="Maa Durga Farm" />
        </Layer>
        <Layer offset={offset} depth={1.6} delay={500} style={styles.bottomLeft}>
          <Fact icon={FileText} color="#16A34A" title={t('auth.sample.signed')} text="RX-26-0025" />
        </Layer>
      </>
    );
  }
  return (
    <>
      <Layer offset={offset} depth={0} style={styles.main}>
        <Tile style={styles.mainTile}>
          <View style={styles.row}>
            <Badge icon={CalendarCheck} color="#FF4A14" />
            <Copy text={t('auth.sample.hours')} strong />
          </View>
          <View style={styles.week}>
            {WEEK.map((d, i) => (
              <View key={i} style={[styles.day, {backgroundColor: i === 2 ? colors.primary : colors.surfaceMuted}]}>
                <AppText allowFontScaling={false} style={[styles.dayText, {color: i === 2 ? '#FFFFFF' : colors.textSecondary}]}>
                  {d}
                </AppText>
                <View style={[styles.dayDot, {backgroundColor: i === 2 ? '#FFFFFF' : i % 2 ? 'transparent' : colors.primary}]} />
              </View>
            ))}
          </View>
          {['10:00 – 1:00', '4:00 – 7:30'].map(h => (
            <View key={h} style={[styles.slot, {backgroundColor: colors.primarySoft}]}>
              <Copy text={h} strong />
              <Check size={16} color={colors.primary} strokeWidth={2.6} />
            </View>
          ))}
        </Tile>
      </Layer>
      <Layer offset={offset} depth={1} style={styles.topRight}>
        <Fact icon={Wallet} color="#16A34A" title="₹8,970" text={t('auth.sample.earned')} />
      </Layer>
      <Layer offset={offset} depth={1.6} delay={500} style={styles.bottomLeft}>
        <Fact icon={Star} color="#F59E0B" title="4.8 / 5" text={t('auth.sample.rating')} />
      </Layer>
    </>
  );
};

const Page: React.FC<{page: (typeof PAGES)[number]; index: number; x: SharedValue<number>; width: number; hero: number; top: number}> = ({page, index, x, width, hero, top}) => {
  const {t} = useTranslation();
  const offset = useDerivedValue(() => x.value / width - index);
  const scale = Math.min(1.12, (hero - top - 46) / STAGE_H, (width - 24) / STAGE_W);
  const stage = useAnimatedStyle(() => {
    const p = Math.min(1, Math.abs(offset.value));
    return {opacity: 1 - p * 0.6, transform: [{scale: scale * (1 - p * 0.14)}]};
  });
  const copy = useAnimatedStyle(() => {
    const p = Math.min(1, Math.abs(offset.value));
    return {opacity: interpolate(p, [0, 0.6], [1, 0], 'clamp'), transform: [{translateY: p * 16}]};
  });
  return (
    <View style={[styles.page, {width}]}>
      <View style={[styles.hero, {height: hero - top}]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Animated.View style={[styles.stage, stage]}>
          <Art page={page} offset={offset} />
        </Animated.View>
      </View>
      <Animated.View style={[styles.copy, copy]}>
        <AppText variant="display" align="center" maxFontSizeMultiplier={1.15} accessibilityRole="header" style={styles.title}>
          {t(`auth.intro.${page}.title`)}
        </AppText>
        <AppText color="textSecondary" align="center" maxFontSizeMultiplier={1.25} style={styles.text}>
          {t(`auth.intro.${page}.text`)}
        </AppText>
      </Animated.View>
    </View>
  );
};

export const IntroScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const {width, height} = useWindowDimensions();
  const set = useSession(s => s.set);
  const scroller = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(e => {
    x.value = e.contentOffset.x;
  });
  const finish = () => {
    set({introSeen: true});
    nav.reset({index: 0, routes: [{name: 'SignIn'}]});
  };
  const last = page === PAGES.length - 1;
  const hero = Math.max(300, Math.min(height * 0.55, 520));
  const top = insets.top + 52;
  return (
    <Screen
      scroll={false}
      bare
      hero={
        <View style={styles.heroArt} pointerEvents="none">
          <HeroArt height={hero} />
        </View>
      }
      header={
        <View style={[styles.top, {height: top, paddingTop: insets.top}]}>
          <HeroLogo size={22} />
          {last ? null : (
            <Press onPress={finish} label={t('auth.skip')} style={styles.skip}>
              <AppText variant="label" weight="700" style={styles.white}>
                {t('auth.skip')}
              </AppText>
            </Press>
          )}
        </View>
      }
      footer={
        <View>
          <View style={styles.dots}>
            {PAGES.map((p, i) => (
              <Dot key={p} index={i} x={x} width={width} />
            ))}
          </View>
          <Button
            title={last ? t('auth.getStarted') : t('common.next')}
            testID="intro-next"
            onPress={() => {
              if (last) {
                finish();
              } else {
                scroller.current?.scrollTo({x: (page + 1) * width, animated: true});
                setPage(page + 1);
              }
            }}
          />
        </View>
      }>
      <Animated.ScrollView
        ref={scroller as unknown as React.RefObject<Animated.ScrollView>}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={e => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
        {PAGES.map((p, i) => (
          <Page key={p} page={p} index={i} x={x} width={width} hero={hero} top={top} />
        ))}
      </Animated.ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  heroArt: {position: 'absolute', top: 0, left: 0},
  white: {color: '#FFFFFF'},
  top: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 8},
  skip: {minHeight: 48, justifyContent: 'center', paddingHorizontal: 12},
  page: {overflow: 'hidden'},
  hero: {alignItems: 'center', justifyContent: 'center', paddingBottom: 30},
  stage: {width: STAGE_W, height: STAGE_H},
  layer: {position: 'absolute'},
  main: {left: 24, top: 44},
  topRight: {right: 0, top: 4},
  bottomLeft: {left: 0, bottom: 0},
  tile: {borderRadius: 20, padding: 14, elevation: 10, shadowColor: '#5A1200', shadowOpacity: 0.28, shadowRadius: 16, shadowOffset: {width: 0, height: 8}},
  mainTile: {width: 272, height: 204, borderRadius: 26, padding: 18},
  bubble: {borderBottomRightRadius: 6, paddingVertical: 10},
  fact: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12},
  badge: {width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center'},
  row: {flexDirection: 'row', alignItems: 'center', gap: 10},
  face: {width: 42, height: 42, borderRadius: 21, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center'},
  faceText: {color: '#1D4ED8', fontSize: 15, lineHeight: 20, fontWeight: '700'},
  strong: {fontSize: 14, lineHeight: 20, fontWeight: '700'},
  small: {fontSize: 12, lineHeight: 17},
  live: {flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#DCFCE7', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4},
  liveDot: {width: 6, height: 6, borderRadius: 3, backgroundColor: '#16A34A'},
  liveText: {color: '#166534', fontSize: 12, lineHeight: 16, fontWeight: '700'},
  wave: {flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  waveBar: {width: 5, borderRadius: 3},
  controls: {flexDirection: 'row', justifyContent: 'center', gap: 16, marginBottom: 14},
  control: {width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center'},
  end: {backgroundColor: '#DC2626'},
  chart: {flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: 18, paddingTop: 10},
  bar: {width: 20, borderRadius: 6},
  week: {flexDirection: 'row', justifyContent: 'space-between', marginVertical: 12},
  day: {width: 34, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', gap: 4},
  dayText: {fontSize: 13, lineHeight: 17, fontWeight: '700'},
  dayDot: {width: 5, height: 5, borderRadius: 3},
  slot: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 10, paddingHorizontal: 12, height: 30, marginBottom: 6},
  copy: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28},
  title: {maxWidth: 360},
  text: {marginTop: 10, maxWidth: 320},
  dots: {flexDirection: 'row', justifyContent: 'center', gap: 7, marginBottom: 18},
  dot: {height: 8, borderRadius: 4},
});
