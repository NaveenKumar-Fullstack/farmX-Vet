import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import type {NavigationHelpers, ParamListBase, TabNavigationState} from '@react-navigation/native';
import {CalendarDays, type LucideIcon, MessageCircle, User, Users} from 'lucide-react-native';
import Animated, {type SharedValue, useAnimatedStyle, useSharedValue, withSpring, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {vetRepository} from '@/repositories';
import {LiveBar} from '@/modules/home/LiveBar';
import {AppText} from '@/shared/components/AppText';
import {HomeOutlineIcon} from '@/shared/components/HomeOutlineIcon';
import {useKeyboardOpen} from '@/shared/components/Screen';
import {useData} from '@/shared/hooks/useData';

export const VISIBLE_TABS = ['Home', 'Schedule', 'Chats', 'Patients', 'Profile'] as const;
type Tab = (typeof VISIBLE_TABS)[number];
const ICONS: Record<Tab, LucideIcon | typeof HomeOutlineIcon> = {Home: HomeOutlineIcon, Schedule: CalendarDays, Chats: MessageCircle, Patients: Users, Profile: User};

const HEIGHT = 66;
const PAD = 6;
const MARK = 28;

const Item: React.FC<{name: Tab; focused: boolean; badge: number; onPress: () => void}> = ({name, focused, badge, onPress}) => {
  const {colors} = useTheme();
  const {t} = useTranslation();
  const p = useSharedValue(focused ? 1 : 0);
  const press = useSharedValue(1);
  useEffect(() => {
    p.value = focused ? withSpring(1, {damping: 11, stiffness: 220}) : withTiming(0, {duration: 180});
  }, [focused, p]);
  const icon = useAnimatedStyle(() => ({transform: [{translateY: -p.value}, {scale: (1 + p.value * 0.08) * press.value}]}));
  const Icon = ICONS[name];
  const label = t(`tabs.${name.toLowerCase()}`);
  const tint = focused ? colors.primary : colors.tabInactive;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{selected: focused}}
      accessibilityLabel={badge ? t('tabs.unread', {label, count: badge}) : label}
      onPress={onPress}
      onPressIn={() => {
        press.value = withSpring(0.9, {damping: 15, stiffness: 320});
      }}
      onPressOut={() => {
        press.value = withSpring(1, {damping: 12, stiffness: 260});
      }}
      style={styles.item}>
      <Animated.View style={[styles.icon, icon]}>
        <Icon size={22} color={tint} strokeWidth={focused ? 2 : 1.7} />
        {badge ? (
          <View style={[styles.badge, {borderColor: colors.bottomTabBackground}]}>
            <AppText allowFontScaling={false} style={styles.badgeText}>
              {badge > 9 ? '9+' : badge}
            </AppText>
          </View>
        ) : null}
      </Animated.View>
      <AppText numberOfLines={1} allowFontScaling={false} style={[styles.label, {color: tint}, focused && styles.labelOn]}>
        {label}
      </AppText>
    </Pressable>
  );
};

/** Its own component, so it starts from the right place each time the bar returns, as after typing. */
const Mark: React.FC<{position: SharedValue<number>; width: number}> = ({position, width}) => {
  const {colors} = useTheme();
  const slot = (width - 2 * PAD) / VISIBLE_TABS.length;
  const mark = useAnimatedStyle(() => ({transform: [{translateX: position.value * slot + (slot - MARK) / 2}]}), [slot]);
  return <Animated.View pointerEvents="none" style={[styles.mark, {backgroundColor: colors.primary}, mark]} />;
};

/** Floating tab bar with the live consult above it. The orange mark follows the finger between tabs. */
export const TabBar: React.FC<{state: TabNavigationState<ParamListBase>; navigation: NavigationHelpers<ParamListBase>; position: SharedValue<number>}> = ({state, navigation, position}) => {
  const {colors, isDarkMode} = useTheme();
  const insets = useSafeAreaInsets();
  const {data} = useData(() => vetRepository.badges(), 'badges');
  const [width, setWidth] = useState(0);
  const typing = useKeyboardOpen();
  if (typing) {
    return null;
  }
  return (
    <View style={[styles.wrap, {paddingBottom: Math.max(insets.bottom, 10), backgroundColor: colors.background}]}>
      {data?.live ? <LiveBar row={data.live} /> : null}
      <View
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        style={[styles.bar, {backgroundColor: colors.bottomTabBackground, borderColor: isDarkMode ? colors.border : 'transparent', shadowOpacity: isDarkMode ? 0.5 : 0.1}]}>
        {width ? <Mark position={position} width={width} /> : null}
        {state.routes.map((route, i) => (
          <Item key={route.key} name={route.name as Tab} focused={state.index === i} badge={route.name === 'Chats' ? data?.unread ?? 0 : 0} onPress={() => state.index !== i && navigation.navigate(route.name)} />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {paddingHorizontal: 16, paddingTop: 6},
  bar: {height: HEIGHT, borderRadius: HEIGHT / 2, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', paddingHorizontal: PAD, shadowColor: '#000', shadowOffset: {width: 0, height: 6}, shadowRadius: 16, elevation: 12},
  mark: {position: 'absolute', top: 0, start: PAD, width: MARK, height: 3.5, borderBottomLeftRadius: 4, borderBottomRightRadius: 4},
  item: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  icon: {width: 44, height: 28, alignItems: 'center', justifyContent: 'center'},
  label: {fontSize: 11, lineHeight: 17, marginTop: 2, fontWeight: '500', textAlign: 'center', alignSelf: 'stretch'},
  labelOn: {fontWeight: '600'},
  badge: {position: 'absolute', top: -3, right: 3, minWidth: 19, height: 19, borderRadius: 10, borderWidth: 2, paddingHorizontal: 3, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center'},
  badgeText: {color: '#FFFFFF', fontSize: 10, lineHeight: 13, fontWeight: '700'},
});
