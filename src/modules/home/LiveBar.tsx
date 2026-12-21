import React, {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {cancelAnimation, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming} from 'react-native-reanimated';
import {useTranslation} from 'react-i18next';
import {assignLeft} from '@/domain/consult';
import {useNav} from '@/navigation/navigationRef';
import type {ConsultRow} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {GradientFill} from '@/shared/components/GradientFill';
import {Press} from '@/shared/components/ui';
import {useNow} from '@/shared/hooks/useData';
import {clock} from '@/shared/utils/format';

export const LiveDot: React.FC<{color?: string}> = ({color = '#FFFFFF'}) => {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, {duration: 1400}), -1);
    return () => cancelAnimation(p);
  }, [p]);
  const ring = useAnimatedStyle(() => ({opacity: 0.7 * (1 - p.value), transform: [{scale: 1 + p.value * 1.8}]}));
  return (
    <View style={styles.dotBox}>
      <Animated.View style={[styles.dot, {backgroundColor: color}, ring]} />
      <View style={[styles.dot, {backgroundColor: color}]} />
    </View>
  );
};

/** The running (or just accepted) consult, on every tab. */
export const LiveBar: React.FC<{row: ConsultRow}> = ({row: {consult: c, farm}}) => {
  const {t} = useTranslation();
  const nav = useNav();
  const now = useNow();
  const live = c.status === 'IN_PROGRESS';
  const time = clock(live ? (now - Date.parse(c.startedAt ?? '')) / 1000 : assignLeft(c, now) / 1000);
  const action = t(live ? 'home.return' : 'home.open');
  return (
    <Animated.View entering={FadeInDown.duration(220)}>
      <Press label={`${t(live ? 'home.liveNow' : 'home.startIn')} ${time}, ${farm.farmerName}, ${action}`} onPress={() => (live ? nav.navigate('Room', {id: c.id}) : nav.navigate('Appointment', {id: c.id}))} style={styles.bar}>
        <GradientFill id="liveBar" direction="horizontal" stops={live ? [{offset: 0, color: '#C22A00'}, {offset: 1, color: '#E83200'}] : [{offset: 0, color: '#92400E'}, {offset: 1, color: '#B45309'}]} />
        <LiveDot />
        <View style={styles.flex}>
          <AppText variant="label" weight="700" numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.white}>
            {farm.farmerName}
          </AppText>
          <AppText variant="caption" numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.white}>
            {t(live ? 'home.liveNow' : 'home.startIn')} {time}
          </AppText>
        </View>
        <View style={styles.action}>
          <AppText variant="label" weight="700" maxFontSizeMultiplier={1.2} style={styles.white}>
            {action}
          </AppText>
        </View>
      </Press>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  white: {color: '#FFFFFF'},
  bar: {flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, overflow: 'hidden', paddingHorizontal: 14, minHeight: 54, marginBottom: 8},
  action: {backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7},
  dotBox: {width: 12, height: 12, alignItems: 'center', justifyContent: 'center'},
  dot: {position: 'absolute', width: 9, height: 9, borderRadius: 5},
});
