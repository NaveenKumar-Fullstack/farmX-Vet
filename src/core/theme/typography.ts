import {Platform, TextStyle} from 'react-native';
import {moderateScale} from './dimensions';

/**
 * System fonts are used (SF Pro on iOS, Roboto on Android). To adopt a brand font,
 * add files under src/assets/fonts, link them, and change `fontFamily` here only.
 */
const fontFamily = Platform.select({ios: 'System', default: undefined});

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const satisfies Record<string, TextStyle['fontWeight']>;

const make = (
  size: number,
  lineHeight: number,
  fontWeight: TextStyle['fontWeight'],
  letterSpacing = 0,
): TextStyle => ({
  fontFamily,
  fontSize: moderateScale(size, 0.3),
  lineHeight: moderateScale(lineHeight, 0.3),
  fontWeight,
  letterSpacing,
});

export const typography = {
  display: make(28, 36, fontWeights.bold, -0.4),
  heading: make(24, 32, fontWeights.bold, -0.2),
  title: make(20, 28, fontWeights.semibold),
  subtitle: make(16, 24, fontWeights.semibold),
  body: make(15, 22, fontWeights.regular),
  bodyMedium: make(15, 22, fontWeights.medium),
  label: make(14, 20, fontWeights.medium),
  caption: make(12, 17, fontWeights.regular),
  overline: make(11, 14, fontWeights.semibold, 0.8),
  button: make(16, 22, fontWeights.semibold, 0.2),
  otp: make(22, 28, fontWeights.semibold),
} as const;

export type TypographyVariant = keyof typeof typography;
