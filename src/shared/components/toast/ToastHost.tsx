import React, {useEffect} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Animated, {Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming} from 'react-native-reanimated';
import {AlertTriangle, CheckCircle2, Info, X, XCircle} from 'lucide-react-native';
import {useTheme} from '@/core/theme/ThemeContext';
import {AppText} from '@/shared/components/AppText';
import {ToastType, useToastStore} from './toast';

const TONE: Record<ToastType, {fg: string; bg: string; Icon: typeof CheckCircle2}> = {
  success: {fg: '#16A34A', bg: '#DCFCE7', Icon: CheckCircle2},
  error: {fg: '#DC2626', bg: '#FEE2E2', Icon: XCircle},
  warning: {fg: '#D97706', bg: '#FEF3C7', Icon: AlertTriangle},
  info: {fg: '#2563EB', bg: '#DBEAFE', Icon: Info},
};

/**
 * Premium top toast: slides down under the status bar, coloured accent and
 * icon, auto-dismiss progress line, tap to dismiss. Mount once at the app root.
 */
export const ToastHost: React.FC = () => {
  const insets = useSafeAreaInsets();
  const {colors, isDarkMode} = useTheme();
  const current = useToastStore(s => s.current);
  const dismiss = useToastStore(s => s.dismiss);

  const y = useSharedValue(-160);
  const progress = useSharedValue(1);

  useEffect(() => {
    if (!current) {
      return undefined;
    }
    y.value = -160;
    y.value = withSpring(0, {damping: 16, stiffness: 180});
    progress.value = 1;
    if (!current.duration) {
      return undefined;
    }
    progress.value = withTiming(0, {duration: current.duration, easing: Easing.linear});
    const id = current.id;
    const timer = setTimeout(() => {
      y.value = withTiming(-160, {duration: 220}, done => {
        if (done) {
          runOnJS(dismiss)(id);
        }
      });
    }, current.duration);
    return () => clearTimeout(timer);
  }, [current, dismiss, progress, y]);

  const slide = useAnimatedStyle(() => ({transform: [{translateY: y.value}]}));
  const bar = useAnimatedStyle(() => ({transform: [{scaleX: progress.value}]}));

  if (!current) {
    return null;
  }
  const tone = TONE[current.type];
  const close = () => {
    const id = current.id;
    y.value = withTiming(-160, {duration: 200}, done => {
      if (done) {
        runOnJS(dismiss)(id);
      }
    });
  };

  return (
    <Animated.View pointerEvents="box-none" style={[styles.host, {top: insets.top + 8}, slide]}>
      <Pressable
        onPress={close}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.card,
          {
            backgroundColor: isDarkMode ? '#232327' : colors.surface,
            borderColor: isDarkMode ? '#34343A' : colors.border,
          },
        ]}>
        <View style={[styles.accent, {backgroundColor: tone.fg}]} />
                  <View style={[styles.icon, {backgroundColor: isDarkMode ? `${tone.fg}33` : tone.bg}]}>
            <tone.Icon size={20} color={tone.fg} strokeWidth={2.2} />
          </View>
        <View style={styles.body}>
          <AppText style={[styles.title, {color: colors.textPrimary}]} numberOfLines={1}>
            {current.title}
          </AppText>
          {current.message ? (
            <AppText style={[styles.message, {color: colors.textSecondary}]} numberOfLines={3}>
              {current.message}
            </AppText>
          ) : null}
        </View>
        <X size={16} color={colors.textTertiary} />
        {current.duration ? (
          <Animated.View style={[styles.progress, {backgroundColor: tone.fg}, bar]} />
        ) : null}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  host: {position: 'absolute', left: 12, right: 12, zIndex: 1000, elevation: 1000},
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 12,
    paddingLeft: 16,
    paddingRight: 14,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: {width: 0, height: 8},
    elevation: 12,
  },
  accent: {position: 'absolute', left: 0, top: 0, bottom: 0, width: 4},
  icon: {width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center'},
  body: {flex: 1},
  title: {fontSize: 14.5, fontWeight: '700'},
  message: {fontSize: 12.5, lineHeight: 17, marginTop: 2},
  progress: {position: 'absolute', left: 0, right: 0, bottom: 0, height: 2.5, opacity: 0.55, transformOrigin: 'left'},
});
