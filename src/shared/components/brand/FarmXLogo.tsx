import React from 'react';
import {StyleSheet, Text, View, type StyleProp, type ViewStyle} from 'react-native';
import {useTheme} from '@/core/theme/ThemeContext';

export interface FarmXLogoProps {
  /** Cap height of the wordmark in dp (the font size scales from it). */
  size?: number;
  /**
   * `light` / `white` → white wordmark (on the orange brand gradient)
   * `brand`           → FarmX orange-red (on light / dark surfaces)
   */
  tone?: 'light' | 'white' | 'brand';
  /** Wide-tracked "LABS" descriptor under the X. */
  showLabs?: boolean;
  /** @deprecated kept for older call sites; the logo is always the wordmark. */
  showWordmark?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const FARMX_RED = '#EE4722';

/**
 * FarmX wordmark: heavy grotesk "FarmX" with tight tracking and an optional,
 * wide-tracked LABS descriptor right-aligned under it. Rendered as live text, so it
 * stays pin-sharp at every size and density (no raster logo).
 */
export const FarmXLogo: React.FC<FarmXLogoProps> = ({size = 40, tone = 'brand', showLabs = false, style}) => {
  const color = tone === 'brand' ? FARMX_RED : '#FFFFFF';
  const {colors} = useTheme();
  // LABS follows the surface: ink on light, soft white on dark, white on the brand gradient.
  const labsColor = tone === 'brand' ? colors.textPrimary : '#FFFFFF';
  const fontSize = size * 1.38;
  return (
    <View style={[styles.wrap, style]} accessibilityRole="image" accessibilityLabel="FarmX">
      <Text
        allowFontScaling={false}
        style={[
          styles.word,
          {
            color,
            fontSize,
            lineHeight: fontSize * 1.06,
            letterSpacing: -fontSize * 0.055,
          },
        ]}>
        FarmX
      </Text>
      {showLabs ? (
        <Text
          allowFontScaling={false}
          style={[
            styles.labs,
            {
              color: labsColor,
              fontSize: Math.max(8, size * 0.3),
              letterSpacing: Math.max(3, size * 0.16),
              marginTop: size * 0.06,
              marginRight: -Math.max(3, size * 0.16),
            },
          ]}>
          LABS
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {alignItems: 'flex-end', alignSelf: 'center'},
  word: {fontWeight: '900', includeFontPadding: false},
  labs: {fontWeight: '700', includeFontPadding: false},
});

export default FarmXLogo;
