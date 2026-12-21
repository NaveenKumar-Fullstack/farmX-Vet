import {colors, darkColors, lightColors} from './colors';
import {dimensions} from './dimensions';
import {shadows} from './shadows';
import {radius, spacing} from './spacing';
import {typography} from './typography';

export * from './colors';
export * from './dimensions';
export * from './shadows';
export * from './spacing';
export * from './typography';
export * from './ThemeContext';

export const theme = {
  colors,
  lightColors,
  darkColors,
  spacing,
  radius,
  typography,
  shadows,
  dimensions,
} as const;
export type Theme = typeof theme;
