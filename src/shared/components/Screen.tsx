import React from 'react';
import {Keyboard, type LayoutChangeEvent, RefreshControl, ScrollView, StatusBar, type StyleProp, StyleSheet, View, type ViewStyle} from 'react-native';
import {useEffect, useRef, useState} from 'react';
import {useIsFocused, useNavigation} from '@react-navigation/native';
import {ArrowLeft, WifiOff} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {dimensions, spacing} from '@/core/theme';
import {useTheme} from '@/core/theme/ThemeContext';
import {useDemoStore} from '@/store/demoStore';
import {AppText} from './AppText';
import {IconButton} from './ui';

/**
 * Space the keyboard still covers. With edge-to-edge (Android 15+) the window does not shrink for
 * the keyboard, on older phones it does: this pads only what the window has not given up itself.
 * React Native reports the keyboard's height without the navigation bar under it, so that is added.
 */
export const useKeyboardPad = () => {
  const inset = useSafeAreaInsets().bottom;
  const [kb, setKb] = useState(0);
  const [lost, setLost] = useState(0);
  const full = useRef(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e => setKb(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKb(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    full.current = Math.max(full.current, h);
    setLost(full.current - h);
  };
  return {pad: !kb ? 0 : lost > 0 ? Math.max(0, kb - lost) : kb + inset, open: kb > 0, onLayout};
};

export const useKeyboardOpen = () => {
  const [open, setOpen] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
};

export interface ScreenProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  /** Replaces the standard title bar. */
  header?: React.ReactNode;
  /** Coloured header that also fills the status bar; the status icons turn white. */
  hero?: React.ReactNode;
  onBack?: () => void;
  noBack?: boolean;
  /** false for screens that scroll on their own (lists, chat). */
  scroll?: boolean;
  footer?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  /** See-through, for screens with their own backdrop. */
  clear?: boolean;
  /** Full width, and a footer without the line above it. */
  bare?: boolean;
  /** Low footer that hides while the keyboard is open. */
  slimFooter?: boolean;
  /** Tab screens: the bar below already keeps the bottom inset. */
  tab?: boolean;
}

/** Scaffold of every screen: safe areas, title bar, offline line, keyboard space and a pinned footer. */
export const Screen: React.FC<ScreenProps> = ({children, title, subtitle, right, header, hero, onBack, noBack, scroll = true, footer, clear, bare, slimFooter, refreshing, onRefresh, contentStyle, tab}) => {
  const {colors, isDarkMode} = useTheme();
  const {t} = useTranslation();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const offline = useDemoStore(s => s.offline);
  const {pad, open, onLayout} = useKeyboardPad();
  const bottom = tab || open ? 0 : insets.bottom;
  return (
    <View style={[styles.flex, {backgroundColor: clear ? 'transparent' : colors.background, paddingTop: hero ? 0 : insets.top}]} onLayout={onLayout}>
      {/* All tabs stay mounted: only the one on show may set the status icons. */}
      {focused ? <StatusBar barStyle={isDarkMode || hero ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent /> : null}
      {hero}
      {header ??
        (title !== undefined ? (
          <View style={styles.bar}>
            {noBack || tab ? <View style={styles.barStart} /> : <IconButton icon={ArrowLeft} label={t('common.back')} onPress={onBack ?? navigation.goBack} />}
            <View style={styles.flex}>
              <AppText variant={tab ? 'heading' : 'subtitle'} weight="700" numberOfLines={1} accessibilityRole="header">
                {title}
              </AppText>
              {subtitle ? (
                <AppText variant="caption" color="textSecondary" numberOfLines={1}>
                  {subtitle}
                </AppText>
              ) : null}
            </View>
            {right}
          </View>
        ) : null)}
      {offline ? (
        <View style={styles.offline} accessibilityRole="alert">
          <WifiOff size={14} color="#FFFFFF" />
          <AppText variant="caption" style={styles.offlineText}>
            {t('states.offlineBanner')}
          </AppText>
        </View>
      ) : null}
      <View style={[styles.flex, !bare && styles.column]}>
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} progressBackgroundColor={colors.surface} /> : undefined}
            contentContainerStyle={[styles.content, !footer && {paddingBottom: spacing.xxl + bottom}, contentStyle]}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, contentStyle]}>{children}</View>
        )}
        {footer && !(slimFooter && open) ? (
          <View style={[styles.footer, slimFooter && styles.slim, bare && styles.bare, {backgroundColor: clear ? 'transparent' : colors.background, borderTopColor: colors.border, paddingBottom: (slimFooter ? 4 : spacing.md) + bottom}]}>{footer}</View>
        ) : null}
      </View>
      {pad ? <View style={{height: pad}} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  column: {width: '100%', maxWidth: dimensions.maxContentWidth + 80, alignSelf: 'center'},
  bar: {minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 8, paddingRight: 10},
  barStart: {width: 8},
  content: {paddingHorizontal: spacing.screen, paddingTop: 8, flexGrow: 1},
  footer: {paddingHorizontal: spacing.screen, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth},
  slim: {paddingTop: 8},
  bare: {borderTopWidth: 0},
  offline: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#3F3F46', paddingVertical: 6, paddingHorizontal: 16},
  offlineText: {color: '#FFFFFF', flexShrink: 1},
});
