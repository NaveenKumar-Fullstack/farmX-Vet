import {ViewStyle} from 'react-native';
import {colors} from './colors';

const make = (
  height: number,
  blur: number,
  opacity: number,
  elevation: number,
): ViewStyle => ({
  shadowColor: colors.shadow,
  shadowOffset: {width: 0, height},
  shadowOpacity: opacity,
  shadowRadius: blur,
  elevation,
});

export const shadows = {
  none: make(0, 0, 0, 0),
  sm: make(1, 3, 0.06, 1),
  md: make(4, 12, 0.08, 4),
  lg: make(10, 24, 0.12, 10),
  /** Coloured glow used under primary buttons. */
  primary: {
    shadowColor: colors.primary,
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 5,
  } satisfies ViewStyle,
} as const;
