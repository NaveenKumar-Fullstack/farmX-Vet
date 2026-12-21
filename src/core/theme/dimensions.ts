import {Dimensions, PixelRatio} from 'react-native';

/** Design reference frame (the provided mocks are drawn on a 375pt-wide device). */
const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

const {width: SCREEN_WIDTH, height: SCREEN_HEIGHT} = Dimensions.get('window');

/** Horizontal scale, for widths and illustration sizes. */
export const scale = (size: number): number =>
  PixelRatio.roundToNearestPixel(
    (Math.min(SCREEN_WIDTH, 600) / BASE_WIDTH) * size,
  );

/** Vertical scale, for heights. */
export const verticalScale = (size: number): number =>
  PixelRatio.roundToNearestPixel((SCREEN_HEIGHT / BASE_HEIGHT) * size);

/** Damped scale, for fonts and paddings that shouldn't grow linearly on tablets. */
export const moderateScale = (size: number, factor = 0.5): number =>
  PixelRatio.roundToNearestPixel(size + (scale(size) - size) * factor);

export const dimensions = {
  screenWidth: SCREEN_WIDTH,
  screenHeight: SCREEN_HEIGHT,
  isSmallDevice: SCREEN_WIDTH < 360,
  /** Max content width so layouts stay readable on tablets. */
  maxContentWidth: 520,
  buttonHeight: moderateScale(52),
  inputHeight: moderateScale(52),
  otpBoxSize: Math.min(moderateScale(48), (SCREEN_WIDTH - 40 - 5 * 8) / 6),
  headerHeight: 56,
  iconSm: 16,
  iconMd: 20,
  iconLg: 24,
  touchTarget: 44,
} as const;
