import React from 'react';
import {StyleSheet, TextInput, View} from 'react-native';
import {Search, X} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {IconButton} from './ui';

export const SearchBox: React.FC<{value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean}> = ({value, onChange, placeholder, autoFocus}) => {
  const {colors} = useTheme();
  const {t} = useTranslation();
  return (
    <View style={[styles.box, {backgroundColor: colors.surface, borderColor: value ? colors.primary : colors.border}]}>
      <Search size={19} color={colors.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        placeholderTextColor={colors.textTertiary}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        maxFontSizeMultiplier={1.3}
        style={[styles.input, {color: colors.textPrimary}]}
      />
      {value ? <IconButton icon={X} size={40} label={t('common.clear')} color={colors.textSecondary} onPress={() => onChange('')} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, borderWidth: 1, borderRadius: 16, paddingLeft: 14, paddingRight: 4},
  input: {flex: 1, fontSize: 15, paddingVertical: 8},
});
