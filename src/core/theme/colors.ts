/**
 * FarmX colour system.
 *
 * - `palette`      raw brand values (never use directly in screens).
 * - `lightColors`  semantic tokens for Light Mode (matches the Figma design).
 * - `darkColors`   semantic tokens for Dark Mode (hand-tuned, not inverted).
 * - `colors`       the LIVE palette. It is mutated in place by the ThemeProvider
 *                  whenever the resolved theme changes, so `colors.x` read during
 *                  render (or inside `createThemedStyles`) always returns the value
 *                  for the active theme.
 */
const palette = {
  orange50: '#FFF3EF',
  orange100: '#FFE3D9',
  orange200: '#FFC2AD',
  orange500: '#FF3B0B',
  orange600: '#E83200',
  orange700: '#C22A00',
  amber500: '#FF8A00',
  white: '#FFFFFF',
  grey50: '#FAFAFA',
  grey100: '#F4F4F5',
  grey200: '#E8E8EA',
  grey300: '#D4D4D8',
  grey400: '#A1A1AA',
  grey500: '#71717A',
  grey800: '#27272A',
  grey900: '#1C1C1E',
  grey950: '#121214',
  green500: '#16A34A',
  green50: '#ECFDF3',
  green900: '#052E16',
  red500: '#DC2626',
  red50: '#FEF2F2',
  red900: '#450A0A',
  amber600: '#D97706',
  blue600: '#2563EB',
  black: '#000000',
} as const;

export type ColorToken =
  // brand
  | 'primary'
  | 'primaryDark'
  | 'primaryPressed'
  | 'primaryLight'
  | 'primarySoft'
  | 'primaryBorder'
  | 'secondary'
  | 'accent'
  // surfaces
  | 'background'
  | 'surface'
  | 'surfaceSecondary'
  | 'surfaceMuted'
  | 'card'
  | 'inputBackground'
  | 'bottomTabBackground'
  | 'modalBackground'
  | 'skeleton'
  | 'skeletonHighlight'
  // text
  | 'textPrimary'
  | 'textSecondary'
  | 'textTertiary'
  | 'textDisabled'
  | 'textOnPrimary'
  | 'textLink'
  | 'tabInactive'
  // lines
  | 'border'
  | 'borderStrong'
  | 'divider'
  // status
  | 'success'
  | 'successSoft'
  | 'successSurface'
  | 'successTint'
  | 'successBorder'
  | 'warning'
  | 'warningSoft'
  | 'warningSurface'
  | 'warningTint'
  | 'warningBorder'
  | 'warningBorderSoft'
  | 'orangeSurface'
  | 'orangeTint'
  | 'orangeBorder'
  | 'error'
  | 'errorSoft'
  | 'errorTint'
  | 'errorBorder'
  | 'info'
  | 'infoSoft'
  | 'neutralSurface'
  | 'neutralBorder'
  // misc
  | 'disabled'
  | 'disabledText'
  | 'overlay'
  | 'shadow'
  | 'white'
  | 'transparent'
  | 'gradientStart'
  | 'gradientEnd'
  // FarmX chick mascot (character art: same hues in both themes, tuned shadow/glow)
  | 'mascotBody'
  | 'mascotBodyShade'
  | 'mascotBelly'
  | 'mascotTuft'
  | 'mascotBeak'
  | 'mascotBeakShade'
  | 'mascotFeet'
  | 'mascotEye'
  | 'mascotEyeShine'
  | 'mascotCheek'
  | 'mascotShadow'
  | 'mascotGlow';

export type ThemeColors = Record<ColorToken, string>;

export const lightColors: ThemeColors = {
  primary: palette.orange500,
  primaryDark: palette.orange600,
  primaryPressed: palette.orange700,
  primaryLight: palette.orange100,
  primarySoft: palette.orange50,
  primaryBorder: palette.orange200,
  secondary: palette.amber500,
  accent: palette.amber500,

  background: palette.grey50,
  surface: palette.white,
  surfaceSecondary: palette.grey50,
  surfaceMuted: palette.grey100,
  card: palette.white,
  inputBackground: palette.white,
  bottomTabBackground: palette.white,
  modalBackground: palette.white,
  skeleton: palette.grey200,
  skeletonHighlight: palette.grey100,

  textPrimary: palette.grey900,
  // Darker than the farmer app's: small clinical text must reach 4.5:1.
  textSecondary: '#52525B',
  textTertiary: palette.grey500,
  textDisabled: palette.grey400,
  textOnPrimary: palette.white,
  textLink: palette.orange500,
  tabInactive: palette.grey500,

  border: palette.grey200,
  borderStrong: palette.grey300,
  divider: palette.grey100,

  success: palette.green500,
  successSoft: '#DCFCE7',
  successSurface: '#F0FDF4',
  successTint: palette.green50,
  successBorder: '#BBF7D0',
  warning: palette.amber600,
  warningSoft: '#FEF3C7',
  warningSurface: '#FFFBEB',
  warningTint: '#FFF7ED',
  warningBorder: '#FED7AA',
  warningBorderSoft: '#FDE68A',
  orangeSurface: '#FFEDD5',
  orangeTint: '#FFF8F5',
  orangeBorder: '#FFE3D9',
  error: palette.red500,
  errorSoft: palette.red50,
  errorTint: '#FEE2E2',
  errorBorder: '#FCA5A5',
  info: palette.blue600,
  infoSoft: '#EFF6FF',
  neutralSurface: '#F8FAFC',
  neutralBorder: '#E2E8F0',

  disabled: palette.grey300,
  disabledText: palette.grey500,
  overlay: 'rgba(17, 17, 19, 0.55)',
  shadow: palette.black,
  white: palette.white,
  transparent: 'transparent',

  gradientStart: palette.orange500,
  gradientEnd: palette.amber500,
  mascotBody: '#FFD84D',
  mascotBodyShade: '#F5B820',
  mascotBelly: '#FFF1B8',
  mascotTuft: '#FFC928',
  mascotBeak: '#FF8A1F',
  mascotBeakShade: '#E8650A',
  mascotFeet: '#FF8A1F',
  mascotEye: '#2B1D14',
  mascotEyeShine: '#FFFFFF',
  mascotCheek: '#FF9C8A',
  mascotShadow: 'rgba(60, 35, 10, 0.16)',
  mascotGlow: palette.orange50,
};

export const darkColors: ThemeColors = {
  primary: palette.orange500,
  primaryDark: palette.orange600,
  primaryPressed: palette.orange700,
  primaryLight: '#2C1B17',
  primarySoft: '#241410',
  primaryBorder: '#4A2318',
  secondary: palette.amber500,
  accent: palette.amber500,

  background: palette.grey950,
  surface: palette.grey900,
  surfaceSecondary: '#18181B',
  surfaceMuted: palette.grey800,
  card: palette.grey900,
  inputBackground: '#202023',
  bottomTabBackground: '#18181B',
  modalBackground: '#1F1F22',
  skeleton: '#2A2A2E',
  skeletonHighlight: '#35353A',

  textPrimary: palette.grey100,
  textSecondary: '#B4B4BC',
  textTertiary: '#9A9AA3',
  textDisabled: '#52525B',
  textOnPrimary: palette.white,
  textLink: '#FF6A3D',
  tabInactive: palette.grey400,

  border: '#2E2E33',
  borderStrong: '#3F3F46',
  divider: palette.grey800,

  success: '#22C55E',
  successSoft: '#0B3B1E',
  successSurface: '#0A2A17',
  successTint: palette.green900,
  successBorder: '#14532D',
  warning: '#F59E0B',
  warningSoft: '#3A2A08',
  warningSurface: '#2A1F08',
  warningTint: '#2A1A0E',
  warningBorder: '#5A3A14',
  warningBorderSoft: '#57430F',
  orangeSurface: '#33200F',
  orangeTint: '#231511',
  orangeBorder: '#4A2318',
  error: '#EF4444',
  errorSoft: '#2A1010',
  errorTint: palette.red900,
  errorBorder: '#7F1D1D',
  info: '#60A5FA',
  infoSoft: '#0F1E3A',
  neutralSurface: '#1A1A1E',
  neutralBorder: '#2E2E33',

  disabled: '#3F3F46',
  disabledText: palette.grey500,
  overlay: 'rgba(0, 0, 0, 0.75)',
  shadow: palette.black,
  white: palette.white,
  transparent: 'transparent',

  gradientStart: palette.orange500,
  gradientEnd: palette.amber500,
  mascotBody: '#FFD84D',
  mascotBodyShade: '#EDB01A',
  mascotBelly: '#FFF1B8',
  mascotTuft: '#FFC928',
  mascotBeak: '#FF8A1F',
  mascotBeakShade: '#E8650A',
  mascotFeet: '#FF8A1F',
  mascotEye: '#2B1D14',
  mascotEyeShine: '#FFFFFF',
  mascotCheek: '#FF9C8A',
  mascotShadow: 'rgba(0, 0, 0, 0.32)',
  mascotGlow: '#2A1A0E',
};

/**
 * Live palette. Mutated in place by `applyPalette` (called by ThemeProvider).
 * Read it during render or inside `createThemedStyles`, never cache it in
 * module-level constants.
 */
export const colors: ThemeColors = {...lightColors};

let paletteVersion = 0;

/** Current palette version; bumps every time the palette is swapped. */
export const getPaletteVersion = (): number => paletteVersion;

export const applyPalette = (isDark: boolean): void => {
  const next = isDark ? darkColors : lightColors;
  if (colors.background === next.background && colors.surface === next.surface) {
    return;
  }
  Object.assign(colors, next);
  paletteVersion += 1;
};
