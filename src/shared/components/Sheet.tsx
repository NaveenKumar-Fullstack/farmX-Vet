import React, {useEffect, useState} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View} from 'react-native';
import {Gesture, GestureDetector, GestureHandlerRootView} from 'react-native-gesture-handler';
import Animated, {Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {AppText} from './AppText';
import {useKeyboardPad} from './Screen';
import {Button, type ButtonKind} from './ui';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/** Bottom sheet: springs up, scrolls when long, closes by the backdrop, back key or a pull on its top. */
export const Sheet: React.FC<SheetProps> = ({open, onClose, title, children, footer}) => {
  const {colors} = useTheme();
  const {t} = useTranslation();
  const {height} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const {pad, onLayout} = useKeyboardPad();
  const [mounted, setMounted] = useState(open);
  const shown = useSharedValue(0);
  const drag = useSharedValue(0);

  useEffect(() => {
    if (open && !mounted) {
      // Move only what is there: on a busy first open the spring ended before the sheet existed, and it stayed out of sight.
      setMounted(true);
    } else if (open) {
      drag.value = 0;
      shown.value = reduced ? 1 : withSpring(1, {damping: 24, stiffness: 230});
    } else {
      shown.value = withTiming(0, {duration: reduced ? 0 : 180, easing: Easing.in(Easing.quad)}, done => {
        if (done) {
          runOnJS(setMounted)(false);
        }
      });
    }
  }, [open, mounted, shown, drag, reduced]);

  const pan = Gesture.Pan()
    .onUpdate(e => {
      drag.value = Math.max(0, e.translationY);
    })
    .onEnd(e => {
      if (e.translationY > 90 || e.velocityY > 900) {
        runOnJS(onClose)();
      } else {
        drag.value = withSpring(0, {damping: 20, stiffness: 240});
      }
    });
  const dim = useAnimatedStyle(() => ({opacity: Math.min(1, shown.value)}));
  const card = useAnimatedStyle(() => ({transform: [{translateY: (1 - shown.value) * height + drag.value}]}));

  const below = insets.bottom + 24;
  const end = (pad ? 0 : insets.bottom) + 16;

  if (!mounted) {
    return null;
  }
  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.flex}>
        <View style={styles.root} onLayout={onLayout}>
          {/* A modal can be laid out a little shorter than the screen: both layers run on below it. */}
          <Animated.View style={[StyleSheet.absoluteFill, {backgroundColor: colors.overlay, bottom: -below}, dim]}>
            <Pressable style={styles.flex} onPress={onClose} accessibilityLabel={t('common.close')} accessibilityRole="button" />
          </Animated.View>
          <Animated.View style={[styles.under, {backgroundColor: colors.modalBackground, height: below, bottom: -below}, card]} pointerEvents="none" />
          <Animated.View style={[styles.card, {backgroundColor: colors.modalBackground, maxHeight: height * 0.88 - pad}, card]} accessibilityViewIsModal>
            <GestureDetector gesture={pan}>
              <View style={styles.top} collapsable={false}>
                <View style={[styles.handle, {backgroundColor: colors.borderStrong}]} />
                {title ? (
                  <AppText variant="title" weight="700" accessibilityRole="header">
                    {title}
                  </AppText>
                ) : null}
              </View>
            </GestureDetector>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.body, footer ? null : {paddingBottom: end}]} style={styles.shrink}>
              {children}
            </ScrollView>
            {footer ? <View style={[styles.footer, {paddingBottom: end}]}>{footer}</View> : null}
          </Animated.View>
          {pad ? <View style={{height: pad, backgroundColor: colors.modalBackground}} /> : null}
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
};

/** "Are you sure?" */
export const Confirm: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  text?: string;
  action: string;
  kind?: ButtonKind;
  busy?: boolean;
  onConfirm: () => void;
}> = ({open, onClose, title, text, action, kind = 'primary', busy, onConfirm}) => {
  const {t} = useTranslation();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <View style={styles.buttons}>
          <Button title={action} kind={kind} onPress={onConfirm} loading={busy} testID="confirm" />
          <Button title={t('common.cancel')} kind="outline" onPress={onClose} />
        </View>
      }>
      {text ? (
        <AppText color="textSecondary" style={styles.text}>
          {text}
        </AppText>
      ) : null}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  root: {flex: 1, justifyContent: 'flex-end'},
  under: {position: 'absolute', width: '100%', maxWidth: 600, alignSelf: 'center'},
  card: {width: '100%', maxWidth: 600, alignSelf: 'center', borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden'},
  top: {paddingHorizontal: 20, paddingBottom: 10},
  handle: {width: 44, height: 5, borderRadius: 3, alignSelf: 'center', marginTop: 10, marginBottom: 14},
  shrink: {flexGrow: 0, flexShrink: 1},
  body: {paddingHorizontal: 20, paddingBottom: 8},
  footer: {paddingHorizontal: 20, paddingTop: 8},
  buttons: {gap: 10},
  text: {marginBottom: 8},
});
