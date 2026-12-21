import React, {useEffect} from 'react';
import {
  DimensionValue,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/** Pulsing placeholder block. Compose these to mirror the real layout. */
export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 14,
  radius = 8,
  style,
}) => {
  const {colors} = useTheme();
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, {duration: 850, easing: Easing.inOut(Easing.ease)}),
      -1,
      true,
    );
  }, [pulse]);

  const animated = useAnimatedStyle(() => ({
    opacity: 0.55 + pulse.value * 0.45,
  }));

  return (
    <Animated.View
      style={[
        {width, height, borderRadius: radius, backgroundColor: colors.skeleton},
        animated,
        style,
      ]}
    />
  );
};

export type SkeletonVariant = 'list' | 'card' | 'grid' | 'detail';

export interface ListSkeletonProps {
  variant?: SkeletonVariant;
  count?: number;
  /** Show a thumbnail block on list rows (product/order rows). */
  withThumb?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Layout-shaped loading placeholders that roughly follow the Figma cards, so
 * content does not jump when it arrives.
 */
export const ListSkeleton: React.FC<ListSkeletonProps> = ({
  variant = 'list',
  count = 5,
  withThumb = true,
  style,
}) => {
  const {colors} = useTheme();
  const {t} = useTranslation();
  const card = [
    styles.card,
    {backgroundColor: colors.card, borderColor: colors.border},
  ];

  if (variant === 'detail') {
    return (
      <View style={[styles.wrap, style]} accessibilityLabel={t('common.loading')}>
        <Skeleton height={220} radius={16} />
        <Skeleton width="70%" height={20} style={styles.gapLg} />
        <Skeleton width="40%" height={14} style={styles.gapSm} />
        <Skeleton height={64} radius={12} style={styles.gapLg} />
        <Skeleton height={14} style={styles.gapLg} />
        <Skeleton width="90%" height={14} style={styles.gapSm} />
        <Skeleton width="80%" height={14} style={styles.gapSm} />
      </View>
    );
  }

  if (variant === 'grid') {
    return (
      <View
        style={[styles.wrap, styles.grid, style]}
        accessibilityLabel={t('common.loading')}>
        {Array.from({length: count}).map((_, i) => (
          <View key={i} style={[card, styles.gridItem]}>
            <Skeleton height={110} radius={10} />
            <Skeleton width="85%" height={12} style={styles.gapMd} />
            <Skeleton width="50%" height={12} style={styles.gapSm} />
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={[styles.wrap, style]} accessibilityLabel={t('common.loading')}>
      {Array.from({length: count}).map((_, i) => (
        <View
          key={i}
          style={[card, variant === 'card' ? styles.tallCard : styles.row]}>
          {withThumb ? <Skeleton width={56} height={56} radius={10} /> : null}
          <View style={styles.flex}>
            <Skeleton width="75%" height={14} />
            <Skeleton width="55%" height={12} style={styles.gapSm} />
            {variant === 'card' ? (
              <Skeleton height={36} radius={10} style={styles.gapMd} />
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {paddingHorizontal: 16, paddingTop: 12},
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  row: {flexDirection: 'row', alignItems: 'center', gap: 12},
  tallCard: {flexDirection: 'row', gap: 12, paddingVertical: 16},
  flex: {flex: 1},
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {width: '48%'},
  gapSm: {marginTop: 8},
  gapMd: {marginTop: 12},
  gapLg: {marginTop: 18},
});
