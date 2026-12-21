import React, {useEffect, useState} from 'react';
import {Keyboard, StyleSheet, useWindowDimensions, View} from 'react-native';
import {createNavigatorFactory, TabRouter, useNavigationBuilder} from '@react-navigation/native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  runOnUI,
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {useTheme} from '@/core/theme/ThemeContext';
import {isRTL} from '@/shared/utils/rtl';
import {TabBar, VISIBLE_TABS} from './TabBar';
import {swipeTarget} from './swipeTarget';

const TAB_COUNT = VISIBLE_TABS.length;
const SLIDE = {duration: 300, easing: Easing.bezier(0.22, 0.8, 0.24, 1)};

interface Motion {
  /** Scene at rest, and the one coming in (-1 when nothing moves). */
  from: SharedValue<number>;
  to: SharedValue<number>;
  /** 0 → 1: how far `to` has come in. Slightly negative while pulling at the first / last tab. */
  progress: SharedValue<number>;
}

/** +1 when `to` comes in from the end side, -1 from the start side. */
const sideOf = (from: number, to: number) => {
  'worklet';
  return to > from ? 1 : -1;
};

/**
 * One tab. Only the resting scene and the incoming one are ever on screen, so jumping Home → Profile
 * slides straight there without the tabs in between flying past. Helper routes fade instead.
 */
const Scene: React.FC<{index: number; focused: boolean; motion: Motion; edge: SharedValue<number>; width: number; children: React.ReactNode}> = ({
  index,
  focused,
  motion,
  edge,
  width,
  children,
}) => {
  const dir = isRTL() ? -1 : 1;
  const {from, to, progress} = motion;
  const style = useAnimatedStyle(() => {
    const isFrom = index === from.value;
    const isTo = index === to.value;
    if (!isFrom && !isTo) {
      return {opacity: 0, transform: [{translateX: width * 2}]};
    }
    if (to.value < 0) {
      return {opacity: 1, transform: [{translateX: edge.value * dir}]};
    }
    if (from.value >= TAB_COUNT || to.value >= TAB_COUNT) {
      // Helper routes are drawn above the tabs, so fading the helper is enough.
      const opacity = index < TAB_COUNT ? 1 : isTo ? progress.value : 1 - progress.value;
      return {opacity, transform: [{translateX: 0}]};
    }
    const side = sideOf(from.value, to.value);
    const x = isTo ? side * (1 - progress.value) : -side * progress.value;
    return {opacity: 1, transform: [{translateX: x * width * dir}]};
  }, [index, width, dir]);
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents={focused ? 'auto' : 'none'}
      accessibilityElementsHidden={!focused}
      importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}>
      {children}
    </Animated.View>
  );
};

/** Bottom tabs whose screens follow the finger sideways and slide on a tab press. */
const SwipeTabs: React.FC<any> = ({id, initialRouteName, backBehavior, children, screenOptions, screenListeners}) => {
  const {state, navigation, descriptors, NavigationContent} = useNavigationBuilder(TabRouter, {
    id,
    initialRouteName,
    backBehavior,
    children,
    screenOptions,
    screenListeners,
  } as any);
  const {colors} = useTheme();
  const {width} = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const index = state.index;

  // Screens are built on first visit (or first peek) and then keep their place.
  const [opened, setOpened] = useState<number[]>([index]);
  const open = (i: number) => setOpened(prev => (prev.includes(i) ? prev : [...prev, i]));

  const from = useSharedValue(index);
  const to = useSharedValue(-1);
  const progress = useSharedValue(0);
  const edge = useSharedValue(0);
  const motion: Motion = {from, to, progress};
  const position = useDerivedValue(() =>
    to.value < 0 ? from.value : from.value + (to.value - from.value) * progress.value,
  );

  useEffect(() => {
    setOpened(prev => (prev.includes(index) ? prev : [...prev, index]));
    runOnUI(() => {
      'worklet';
      const finish = (done?: boolean) => {
        if (done) {
          from.value = index;
          to.value = -1;
          progress.value = 0;
        }
      };
      const timing = reducedMotion ? {duration: 0} : SLIDE;
      if (to.value === index) {
        // A swipe already brought it part of the way: carry on from there.
        progress.value = withTiming(1, timing, finish);
        return;
      }
      // A new tab was chosen while another was still sliding in.
      const start = to.value >= 0 && progress.value > 0.5 ? to.value : from.value;
      from.value = start;
      edge.value = 0;
      progress.value = 0;
      to.value = start === index ? -1 : index;
      if (start !== index) {
        progress.value = withTiming(1, timing, finish);
      }
    })();
  }, [index, from, to, progress, edge, reducedMotion]);

  const commit = (i: number) => {
    Keyboard.dismiss();
    navigation.navigate(state.routes[i].name, state.routes[i].params);
  };

  const dir = isRTL() ? -1 : 1;
  const pan = Gesture.Pan()
    .enabled(index < TAB_COUNT)
    // Wider than the 18 of the swipers inside screens, so those always win.
    .activeOffsetX([-24, 24])
    .failOffsetY([-14, 14])
    .onUpdate(e => {
      // A tab press still sliding: let it land first.
      if (from.value !== index) {
        return;
      }
      const moved = (-e.translationX / width) * dir;
      const next = index + (moved > 0 ? 1 : -1);
      if (next < 0 || next >= TAB_COUNT) {
        to.value = -1;
        progress.value = 0;
        edge.value = e.translationX * dir * 0.18;
        return;
      }
      edge.value = 0;
      if (to.value !== next) {
        to.value = next;
        runOnJS(open)(next);
      }
      progress.value = Math.min(Math.abs(moved), 1);
    })
    .onFinalize((e, success) => {
      edge.value = withTiming(0, SLIDE);
      if (from.value !== index || to.value < 0) {
        return;
      }
      const target = success
        ? swipeTarget(index, (-e.translationX / width) * dir, (-e.velocityX / width) * dir, TAB_COUNT)
        : index;
      if (target === to.value) {
        runOnJS(commit)(target);
        return;
      }
      progress.value = withTiming(0, SLIDE, done => {
        if (done) {
          to.value = -1;
        }
      });
    });

  return (
    <NavigationContent>
      <View style={[styles.root, {backgroundColor: colors.background}]}>
        <GestureDetector gesture={pan}>
          <View style={styles.scenes} collapsable={false}>
            {state.routes.map((route, i) =>
              i === index || opened.includes(i) ? (
                <Scene key={route.key} index={i} focused={i === index} motion={motion} edge={edge} width={width}>
                  {descriptors[route.key].render()}
                </Scene>
              ) : null,
            )}
          </View>
        </GestureDetector>
        <TabBar state={state} navigation={navigation} position={position} />
      </View>
    </NavigationContent>
  );
};

export const createSwipeTabNavigator = createNavigatorFactory(SwipeTabs);

const styles = StyleSheet.create({
  root: {flex: 1},
  scenes: {flex: 1, overflow: 'hidden'},
});
