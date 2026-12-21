import React from 'react';
import {StyleSheet, Text, TextProps, TextStyle} from 'react-native';
import {ColorToken, typography, TypographyVariant} from '@/core/theme';
import {useTheme} from '@/core/theme/ThemeContext';
import {useSession} from '@/store/sessionStore';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorToken;
  align?: TextStyle['textAlign'];
  weight?: TextStyle['fontWeight'];
}

/** Theme-driven text. Scales with the OS font setting, capped to keep layouts intact. */
export const AppText: React.FC<AppTextProps> = ({
  variant = 'body',
  color = 'textPrimary',
  align,
  weight,
  style,
  maxFontSizeMultiplier = 1.4,
  ...rest
}) => {
  const {colors} = useTheme();
  const hindi = useSession(s => s.language === 'hi');

  return (
    <Text
      // The default strategy can measure a line narrower than it draws it, which drops the last word.
      textBreakStrategy="simple"
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        typography[variant],
        // Letter spacing breaks up Devanagari, and the tight headings lost their last word.
        hindi ? styles.noSpacing : null,
        {color: colors[color] || colors.textPrimary},
        align ? {textAlign: align} : null,
        weight ? {fontWeight: weight} : null,
        styles.base,
        style,
      ]}
      {...rest}
    />
  );
};

const styles = StyleSheet.create({
  base: {includeFontPadding: false},
  noSpacing: {letterSpacing: 0},
});

export default AppText;
