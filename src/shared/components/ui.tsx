import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  type StyleProp,
  StyleSheet,
  TextInput,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {useAnimatedStyle, useSharedValue, withSpring} from 'react-native-reanimated';
import {AlertTriangle, ChevronRight, Info, type LucideIcon, RefreshCw, WifiOff} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {colors, radius, spacing} from '@/core/theme';
import {useTheme} from '@/core/theme/ThemeContext';
import {createThemedStyles} from '@/core/theme/themedStyles';
import type {Tone} from '@/domain/consult';
import type {AppError} from '@/repositories';
import {AppText} from './AppText';
import {GradientFill} from './GradientFill';
import {Skeleton} from './states/Skeleton';

/** Text, background and line of a status colour; text passes 4.5:1 on its background. */
export const useTone = () => {
  const {colors: c, isDarkMode: d} = useTheme();
  return (tone: Tone) =>
    ({
      success: {fg: d ? '#4ADE80' : '#15803D', bg: c.successSoft, line: c.successBorder},
      warning: {fg: d ? '#FBBF24' : '#92400E', bg: c.warningSoft, line: c.warningBorder},
      error: {fg: d ? '#F87171' : '#B91C1C', bg: c.errorTint, line: c.errorBorder},
      info: {fg: d ? '#93C5FD' : '#1D4ED8', bg: c.infoSoft, line: d ? '#1E3A6E' : '#BFDBFE'},
      primary: {fg: d ? '#FF8A66' : '#C22A00', bg: c.primarySoft, line: c.primaryBorder},
      neutral: {fg: d ? '#D4D4D8' : '#52525B', bg: c.surfaceMuted, line: c.border},
    }[tone]);
};

export interface PressProps {
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  label?: string;
  role?: 'button' | 'tab' | 'switch' | 'checkbox' | 'radio' | 'link';
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  testID?: string;
}

/** Everything tappable: gives a little under the finger. */
export const Press: React.FC<PressProps> = ({onPress, onLongPress, disabled, label, role = 'button', selected, style, children, testID}) => {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({transform: [{scale: s.value}]}));
  // A share of the row belongs to the outer view; inside it the pressable only fills that share.
  const {flex, ...inner} = StyleSheet.flatten(style) ?? {};
  return (
    <Animated.View style={flex ? [{flex}, a] : a}>
      <Pressable
        testID={testID}
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={disabled}
        accessibilityRole={role}
        accessibilityLabel={label}
        accessibilityState={{disabled: !!disabled, selected, checked: role === 'switch' || role === 'checkbox' ? selected : undefined}}
        onPressIn={() => {
          s.value = withSpring(0.975, {damping: 18, stiffness: 420});
        }}
        onPressOut={() => {
          s.value = withSpring(1, {damping: 16, stiffness: 300});
        }}
        style={flex ? [inner, styles.grow] : inner}>
        {children}
      </Pressable>
    </Animated.View>
  );
};

export const Card: React.FC<{children: React.ReactNode; onPress?: () => void; label?: string; style?: StyleProp<ViewStyle>; testID?: string}> = ({children, onPress, label, style, testID}) =>
  onPress ? (
    <Press onPress={onPress} label={label} style={[styles.card, style]} testID={testID}>
      {children}
    </Press>
  ) : (
    <View style={[styles.card, style]} testID={testID}>
      {children}
    </View>
  );

export type ButtonKind = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger' | 'success';
export interface ButtonProps {
  title: string;
  onPress?: () => void;
  kind?: ButtonKind;
  small?: boolean;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
let gradientId = 0;
export const Button: React.FC<ButtonProps> = ({title, onPress, kind = 'primary', small, icon: Icon, loading, disabled, style, testID}) => {
  const {colors: c} = useTheme();
  const tone = useTone();
  const [id] = useState(() => `btn${++gradientId}`);
  const off = disabled || loading;
  const filled = kind === 'primary' || kind === 'danger' || kind === 'success';
  const fg = off && !loading ? c.disabledText : filled ? '#FFFFFF' : kind === 'outline' ? c.textPrimary : tone('primary').fg;
  const bg = off && !loading ? c.surfaceMuted : {primary: c.primary, danger: '#DC2626', success: '#15803D', soft: c.primarySoft, outline: c.surface, ghost: 'transparent'}[kind];
  return (
    <Press
      testID={testID}
      onPress={onPress}
      disabled={off}
      label={title}
      style={[styles.btn, small && styles.btnSmall, {backgroundColor: bg}, kind === 'outline' && {borderWidth: 1, borderColor: c.borderStrong}, style]}>
      {kind === 'primary' && !(off && !loading) ? (
        <GradientFill id={id} direction="horizontal" stops={[{offset: 0, color: '#F23305'}, {offset: 1, color: '#FF5A1F'}]} />
      ) : null}
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {Icon ? <Icon size={small ? 16 : 19} color={fg} strokeWidth={2.2} /> : null}
          <AppText numberOfLines={1} maxFontSizeMultiplier={1.25} style={[styles.btnText, small && styles.btnTextSmall, {color: fg}]}>
            {title}
          </AppText>
        </>
      )}
    </Press>
  );
};

export const IconButton: React.FC<{icon: LucideIcon; label: string; onPress?: () => void; color?: string; bg?: string; size?: number; badge?: number; disabled?: boolean}> = ({icon: Icon, label, onPress, color, bg, size = 44, badge, disabled}) => {
  const {colors: c} = useTheme();
  return (
    <Press onPress={onPress} label={label} disabled={disabled} style={[styles.iconBtn, {width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? 'transparent', opacity: disabled ? 0.4 : 1}]}>
      <Icon size={size >= 44 ? 22 : 18} color={color ?? c.textPrimary} strokeWidth={2} />
      {badge ? (
        <View style={styles.iconBadge}>
          <AppText allowFontScaling={false} style={styles.iconBadgeText}>
            {badge > 9 ? '9+' : badge}
          </AppText>
        </View>
      ) : null}
    </Press>
  );
};

export const Pill: React.FC<{label: string; tone?: Tone; icon?: LucideIcon; style?: StyleProp<ViewStyle>}> = ({label, tone: k = 'neutral', icon: Icon, style}) => {
  const t = useTone()(k);
  return (
    <View style={[styles.pill, {backgroundColor: t.bg}, style]}>
      {Icon ? <Icon size={12} color={t.fg} strokeWidth={2.4} /> : null}
      <AppText numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.pillText, {color: t.fg}]}>
        {label}
      </AppText>
    </View>
  );
};

export const Chip: React.FC<{label: string; selected?: boolean; onPress?: () => void; icon?: LucideIcon; role?: 'button' | 'checkbox' | 'radio'}> = ({label, selected, onPress, icon: Icon, role = 'radio'}) => {
  const {colors: c} = useTheme();
  const t = useTone()('primary');
  return (
    <Press
      onPress={onPress}
      label={label}
      role={role}
      selected={selected}
      style={[styles.chip, {backgroundColor: selected ? t.bg : c.surface, borderColor: selected ? c.primary : c.border}]}>
      {Icon ? <Icon size={15} color={selected ? t.fg : c.textSecondary} /> : null}
      <AppText style={[styles.chipText, {color: selected ? t.fg : c.textPrimary}]}>{label}</AppText>
    </Press>
  );
};
export const Wrap: React.FC<{children: React.ReactNode; style?: StyleProp<ViewStyle>}> = ({children, style}) => <View style={[styles.wrap, style]}>{children}</View>;

const AVATAR = [
  ['#FFE3D9', '#C22A00'],
  ['#DBEAFE', '#1D4ED8'],
  ['#DCFCE7', '#166534'],
  ['#FEF3C7', '#92400E'],
  ['#F3E8FF', '#7E22CE'],
] as const;
export const Avatar: React.FC<{name: string; uri?: string; size?: number; online?: boolean}> = ({name, uri, size = 46, online}) => {
  const {colors: c} = useTheme();
  const words = name.replace(/^Dr\.?\s+/i, '').split(/\s+/);
  const initials = ((words[0]?.[0] ?? '') + (words[1]?.[0] ?? '')).toUpperCase();
  const [bg, fg] = AVATAR[[...name].reduce((s, ch) => s + ch.charCodeAt(0), 0) % AVATAR.length];
  return (
    <View style={{width: size, height: size}} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {uri ? (
        <Image source={{uri}} style={{width: size, height: size, borderRadius: size / 2}} />
      ) : (
        <View style={[styles.center, {width: size, height: size, borderRadius: size / 2, backgroundColor: bg}]}>
          <AppText allowFontScaling={false} style={{color: fg, fontSize: size * 0.36, lineHeight: size * 0.48, fontWeight: '700'}}>
            {initials}
          </AppText>
        </View>
      )}
      {online !== undefined ? (
        <View style={[styles.presence, {borderColor: c.surface, backgroundColor: online ? '#16A34A' : '#A1A1AA'}]} />
      ) : null}
    </View>
  );
};

export const SectionTitle: React.FC<{title: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle>}> = ({title, action, onAction, style}) => {
  const t = useTone()('primary');
  return (
    <View style={[styles.section, style]}>
      <AppText variant="subtitle" weight="700" style={styles.flex} accessibilityRole="header">
        {title}
      </AppText>
      {action ? (
        <Press onPress={onAction} label={action} role="link" style={styles.sectionAction}>
          <AppText variant="label" style={{color: t.fg}} weight="600">
            {action}
          </AppText>
          <ChevronRight size={16} color={t.fg} />
        </Press>
      ) : null}
    </View>
  );
};

/** One line of a list: icon or avatar, title, subtitle, something at the end. */
export const ListRow: React.FC<{
  title: string;
  subtitle?: string;
  left?: React.ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  right?: React.ReactNode;
  onPress?: () => void;
  divider?: boolean;
  lines?: number;
}> = ({title, subtitle, left, icon: Icon, tone: k = 'neutral', right, onPress, divider, lines = 1}) => {
  const {colors: c} = useTheme();
  const t = useTone()(k);
  const body = (
    <>
      {left ??
        (Icon ? (
          <View style={[styles.rowIcon, {backgroundColor: t.bg}]}>
            <Icon size={19} color={t.fg} />
          </View>
        ) : null)}
      <View style={styles.flex}>
        <AppText variant="bodyMedium" weight="600" numberOfLines={2}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color="textSecondary" numberOfLines={lines} style={styles.rowSub}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ?? (onPress ? <ChevronRight size={18} color={c.textTertiary} /> : null)}
    </>
  );
  const style = [styles.row, divider && {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border}];
  return onPress ? (
    <Press onPress={onPress} label={subtitle ? `${title}, ${subtitle}` : title} style={style}>
      {body}
    </Press>
  ) : (
    <View style={style}>{body}</View>
  );
};

export const KeyValue: React.FC<{k: string; v: string; divider?: boolean}> = ({k, v, divider}) => {
  const {colors: c} = useTheme();
  return (
    <View style={[styles.kv, divider && {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border}]}>
      <AppText variant="label" color="textSecondary" style={styles.kvKey}>
        {k}
      </AppText>
      <AppText variant="label" weight="600" align="right" style={styles.kvValue}>
        {v}
      </AppText>
    </View>
  );
};

export const Note: React.FC<{text: string; tone?: Tone; icon?: LucideIcon; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle>}> = ({text, tone: k = 'info', icon: Icon = k === 'warning' || k === 'error' ? AlertTriangle : Info, action, onAction, style}) => {
  const t = useTone()(k);
  return (
    <View style={[styles.note, {backgroundColor: t.bg, borderColor: t.line}, style]}>
      <Icon size={17} color={t.fg} style={styles.noteIcon} />
      <View style={styles.flex}>
        <AppText variant="label" weight="400" style={{color: t.fg}}>
          {text}
        </AppText>
        {action ? (
          <Press onPress={onAction} label={action} role="link" style={styles.noteAction}>
            <AppText variant="label" weight="700" style={{color: t.fg}}>
              {action}
            </AppText>
          </Press>
        ) : null}
      </View>
    </View>
  );
};

export interface FieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string | null;
  hint?: string;
  suffix?: string;
  optional?: boolean;
  inputStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
}
export const Field: React.FC<FieldProps> = ({label, error, hint, suffix, optional, multiline, inputStyle, style, onFocus, onBlur, ...rest}) => {
  const {colors: c} = useTheme();
  const {t} = useTranslation();
  const tone = useTone();
  const [focus, setFocus] = useState(false);
  return (
    <View style={style}>
      <AppText variant="label" color="textSecondary" style={styles.fieldLabel}>
        {label}
        {optional ? ` (${t('common.optional')})` : ''}
      </AppText>
      <View style={[styles.field, {backgroundColor: c.inputBackground, borderColor: error ? c.error : focus ? c.primary : c.border}]}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={c.textTertiary}
          selectionColor={c.primary}
          maxFontSizeMultiplier={1.3}
          multiline={multiline}
          onFocus={e => {
            setFocus(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocus(false);
            onBlur?.(e);
          }}
          style={[styles.input, {color: c.textPrimary}, multiline && styles.inputMulti, inputStyle]}
          {...rest}
        />
        {suffix ? (
          <AppText variant="label" color="textSecondary">
            {suffix}
          </AppText>
        ) : null}
      </View>
      {error || hint ? (
        <AppText variant="caption" style={[styles.fieldHint, {color: error ? tone('error').fg : c.textSecondary}]} accessibilityLiveRegion={error ? 'polite' : 'none'}>
          {error || hint}
        </AppText>
      ) : null}
    </View>
  );
};

export function Segmented<T extends string | number>({value, options, onChange, style}: {value: T; options: {value: T; label: string; badge?: number}[]; onChange: (v: T) => void; style?: StyleProp<ViewStyle>}) {
  const {colors: c} = useTheme();
  return (
    <View style={[styles.segmented, {backgroundColor: c.surfaceMuted}, style]} accessibilityRole="tablist">
      {options.map(o => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{selected: on}}
            accessibilityLabel={o.label}
            style={[styles.segment, on && {backgroundColor: c.surface}, on && styles.segmentOn]}>
            <AppText variant="label" weight={on ? '700' : '500'} color={on ? 'textPrimary' : 'textSecondary'} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {o.label}
            </AppText>
            {o.badge ? (
              <View style={styles.segBadge}>
                <AppText allowFontScaling={false} style={styles.iconBadgeText}>
                  {o.badge}
                </AppText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export const Toggle: React.FC<{value: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean}> = ({value, onChange, label, disabled}) => {
  const {colors: c} = useTheme();
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    x.value = withSpring(value ? 1 : 0, {damping: 18, stiffness: 260});
  }, [value, x]);
  const knob = useAnimatedStyle(() => ({transform: [{translateX: x.value * 20}]}));
  return (
    <Pressable
      onPress={() => onChange(!value)}
      disabled={disabled}
      hitSlop={10}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{checked: value, disabled: !!disabled}}
      style={[styles.toggle, {backgroundColor: value ? '#16A34A' : c.borderStrong, opacity: disabled ? 0.5 : 1}]}>
      <Animated.View style={[styles.knob, knob]} />
    </Pressable>
  );
};

export const Empty: React.FC<{icon: LucideIcon; title: string; text?: string; action?: string; onAction?: () => void}> = ({icon: Icon, title, text, action, onAction}) => {
  const t = useTone()('primary');
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, {backgroundColor: t.bg}]}>
        <Icon size={30} color={t.fg} strokeWidth={1.7} />
      </View>
      <AppText variant="subtitle" weight="700" align="center">
        {title}
      </AppText>
      {text ? (
        <AppText variant="label" weight="400" color="textSecondary" align="center" style={styles.emptyText}>
          {text}
        </AppText>
      ) : null}
      {action ? <Button title={action} onPress={onAction} kind="soft" small style={styles.emptyBtn} /> : null}
    </View>
  );
};

export const Failed: React.FC<{error: AppError; onRetry: () => void}> = ({error, onRetry}) => {
  const {t} = useTranslation();
  const offline = error.code === 'NETWORK';
  return (
    <View testID="failed">
      <Empty icon={offline ? WifiOff : AlertTriangle} title={t(offline ? 'states.offlineTitle' : 'states.errorTitle')} text={t(`errors.${error.code}`)} />
      <Button title={t('common.retry')} icon={RefreshCw} onPress={onRetry} kind="outline" small style={styles.retry} />
    </View>
  );
};

export const CardSkeletons: React.FC<{count?: number; height?: number}> = ({count = 4, height = 92}) => {
  const {t} = useTranslation();
  return (
    <View accessibilityLabel={t('common.loading')} accessible testID="loading">
      {Array.from({length: count}, (_, i) => (
        <View key={i} style={[styles.card, styles.skeleton, {height}]}>
          <Skeleton width={44} height={44} radius={22} />
          <View style={styles.flex}>
            <Skeleton width="70%" height={14} />
            <Skeleton width="45%" height={12} style={styles.skeletonLine} />
          </View>
        </View>
      ))}
    </View>
  );
};

/** Loading, failed or ready: the three things every screen can be. */
export function Loaded<T>({of, skeleton, children}: {of: {data: T | null; error: AppError | null; reload: () => void}; skeleton?: React.ReactNode; children: (data: T) => React.ReactNode}) {
  if (of.data !== null) {
    return <>{children(of.data)}</>;
  }
  if (of.error) {
    return <Failed error={of.error} onRetry={of.reload} />;
  }
  return <>{skeleton ?? <CardSkeletons />}</>;
}

const styles = createThemedStyles(() => ({
  flex: {flex: 1},
  grow: {flexGrow: 1},
  center: {alignItems: 'center', justifyContent: 'center'},
  card: {backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md, boxShadow: '0 4 14 0 rgba(24,24,27,0.06)'},
  btn: {minHeight: 52, borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: spacing.lg, overflow: 'hidden'},
  btnSmall: {minHeight: 44, borderRadius: radius.md, paddingHorizontal: 14, gap: 6},
  btnText: {fontSize: 16, lineHeight: 22, fontWeight: '700', flexShrink: 1},
  btnTextSmall: {fontSize: 14, lineHeight: 20},
  iconBtn: {alignItems: 'center', justifyContent: 'center'},
  iconBadge: {position: 'absolute', top: 4, right: 2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center'},
  iconBadgeText: {color: '#FFFFFF', fontSize: 10.5, lineHeight: 14, fontWeight: '700'},
  pill: {flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4},
  pillText: {fontSize: 12, lineHeight: 16, fontWeight: '600', flexShrink: 1},
  chip: {flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 42, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8},
  chipText: {fontSize: 14, lineHeight: 19, fontWeight: '600', flexShrink: 1},
  wrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  presence: {position: 'absolute', right: 0, bottom: 0, width: 13, height: 13, borderRadius: 7, borderWidth: 2},
  section: {flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg, marginBottom: spacing.sm, minHeight: 32},
  sectionAction: {flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingLeft: 10},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 56},
  rowIcon: {width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  rowSub: {marginTop: 2},
  kv: {flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 11},
  kvKey: {flexShrink: 1},
  kvValue: {flex: 1},
  note: {flexDirection: 'row', gap: 10, borderRadius: radius.md, borderWidth: 1, padding: 12, marginBottom: spacing.md},
  noteIcon: {marginTop: 1},
  noteAction: {paddingTop: 8, alignSelf: 'flex-start'},
  fieldLabel: {marginBottom: 6},
  field: {flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 14},
  input: {flex: 1, minHeight: 50, fontSize: 15.5, paddingVertical: 10},
  inputMulti: {minHeight: 92, textAlignVertical: 'top', paddingTop: 12},
  fieldHint: {marginTop: 5},
  segmented: {flexDirection: 'row', borderRadius: radius.md, padding: 4},
  segment: {flex: 1, minHeight: 40, borderRadius: 9, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6},
  segmentOn: {elevation: 2, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: {width: 0, height: 1}},
  segBadge: {minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center'},
  toggle: {width: 50, height: 30, borderRadius: 15, padding: 3},
  knob: {width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF', elevation: 2},
  empty: {alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24},
  emptyIcon: {width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', marginBottom: 14},
  emptyText: {marginTop: 6, maxWidth: 300},
  emptyBtn: {marginTop: 16, paddingHorizontal: 22},
  retry: {alignSelf: 'center', marginTop: -16, marginBottom: 24},
  skeleton: {flexDirection: 'row', gap: 12, alignItems: 'center'},
  skeletonLine: {marginTop: 10},
}));
