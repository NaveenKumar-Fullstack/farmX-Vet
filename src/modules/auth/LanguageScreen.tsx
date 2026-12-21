import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {CheckCircle2, Circle} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import i18n from 'i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {useNav} from '@/navigation/navigationRef';
import {AppText} from '@/shared/components/AppText';
import {Screen} from '@/shared/components/Screen';
import {Button, Press} from '@/shared/components/ui';
import {type Language, useSession} from '@/store/sessionStore';
import {BrandHero} from './BrandHero';

const OPTIONS: {code: Language; name: string; sub: string; glyph: string}[] = [
  {code: 'hi', name: 'हिन्दी', sub: 'Hindi', glyph: 'अ'},
  {code: 'en', name: 'English', sub: 'अंग्रेज़ी', glyph: 'A'},
];

export const LanguageList: React.FC<{value: Language; onChange: (l: Language) => void}> = ({value, onChange}) => {
  const {colors} = useTheme();
  return (
    <View style={styles.list}>
      {OPTIONS.map((o, i) => {
        const on = value === o.code;
        return (
          <Animated.View key={o.code} entering={FadeInDown.delay(60 * i).duration(260)}>
            <Press
              role="radio"
              selected={on}
              label={o.name}
              onPress={() => onChange(o.code)}
              style={[styles.option, {backgroundColor: on ? colors.primarySoft : colors.surface, borderColor: on ? colors.primary : colors.border}]}>
              <View style={[styles.glyph, {backgroundColor: on ? colors.primary : colors.surfaceMuted}]}>
                <AppText allowFontScaling={false} style={[styles.glyphText, {color: on ? '#FFFFFF' : colors.textPrimary}]}>
                  {o.glyph}
                </AppText>
              </View>
              <View style={styles.flex}>
                <AppText variant="subtitle" weight="700">
                  {o.name}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  {o.sub}
                </AppText>
              </View>
              {on ? <CheckCircle2 size={24} color={colors.primary} /> : <Circle size={24} color={colors.borderStrong} />}
            </Press>
          </Animated.View>
        );
      })}
    </View>
  );
};

export const LanguageScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const set = useSession(s => s.set);
  const [value, setValue] = useState<Language>(useSession.getState().language ?? (i18n.language === 'hi' ? 'hi' : 'en'));
  const choose = (l: Language) => {
    setValue(l);
    set({language: l});
  };
  return (
    <Screen
      hero={<BrandHero text={t('auth.tagline')} />}
      footer={
        <Button
          title={t('common.continue')}
          testID="language-continue"
          onPress={() => {
            set({language: value});
            nav.navigate('Intro');
          }}
        />
      }>
      <AppText variant="heading" style={styles.title}>
        {t('auth.chooseLanguage')}
      </AppText>
      <AppText color="textSecondary" style={styles.sub}>
        {t('auth.chooseLanguageText')}
      </AppText>
      <LanguageList value={value} onChange={choose} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  title: {marginTop: 8, marginBottom: 6},
  sub: {marginBottom: 24},
  list: {gap: 12},
  option: {flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1.5, borderRadius: 18, padding: 16},
  glyph: {width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
  glyphText: {fontSize: 22, lineHeight: 32, fontWeight: '700'},
});
