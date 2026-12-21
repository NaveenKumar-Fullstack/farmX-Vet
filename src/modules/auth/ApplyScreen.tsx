import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {FadeInRight, useAnimatedStyle, withTiming} from 'react-native-reanimated';
import {BadgeCheck, Camera, FileCheck2, Image as ImageIcon} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {z} from 'zod';
import {IS_MOCK} from '@/core/config/features';
import {useTheme} from '@/core/theme/ThemeContext';
import type {VetApplication} from '@/domain/types';
import {useNav} from '@/navigation/navigationRef';
import {vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {Thumb} from '@/shared/components/clinical';
import {DatePicker} from '@/shared/components/DatePicker';
import {Screen} from '@/shared/components/Screen';
import {Avatar, Button, Card, Chip, Field, KeyValue, Note, Press, Wrap} from '@/shared/components/ui';
import {useAction} from '@/shared/hooks/useData';
import {pickMedia, pickPortrait} from '@/shared/media';
import {date} from '@/shared/utils/format';
import {useSession} from '@/store/sessionStore';

export const LANGS = ['hi', 'en', 'mr', 'gu', 'pa', 'te', 'ta', 'bn'] as const;
export const SPECS = ['broiler', 'layer', 'breeder', 'vaccination', 'nutrition', 'hatchery', 'pathology'] as const;
const MODES = ['CHAT', 'VOICE', 'VIDEO'] as const;

const EMPTY: VetApplication = {name: '', email: '', languages: [], degrees: '', title: '', specialities: [], practiceSince: '', about: '', council: '', registrationNo: '', registrationValidTill: '', clinicName: '', clinicAddress: '', serviceAreas: '', modes: ['CHAT']};

const year = new Date().getFullYear();
const text = (min: number) => z.string().trim().min(min);
/** One schema per step; the message is the key of the hint under the field. */
export const APPLY_STEPS = [
  z.object({name: text(3), email: z.string().trim().email(), languages: z.array(z.string()).min(1)}),
  z.object({degrees: text(2), title: text(3), specialities: z.array(z.string()).min(1), practiceSince: z.string().refine(v => /^\d{4}$/.test(v) && Number(v) >= 1960 && Number(v) <= year), about: text(20)}),
  z.object({council: text(3), registrationNo: text(4), registrationValidTill: z.string().refine(v => Date.parse(v) > Date.now()), certificate: z.object({name: z.string()}).passthrough()}),
  z.object({clinicName: text(3), clinicAddress: text(8), serviceAreas: text(3), modes: z.array(z.string()).min(1)}),
] as const;

const Progress: React.FC<{step: number}> = ({step}) => {
  const {colors} = useTheme();
  const style = useAnimatedStyle(() => ({width: withTiming(`${((step + 1) / 5) * 100}%`, {duration: 280})}));
  return (
    <View style={[styles.track, {backgroundColor: colors.surfaceMuted}]}>
      <Animated.View style={[styles.fill, {backgroundColor: colors.primary}, style]} />
    </View>
  );
};

export const ApplyScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const saved = useSession(s => s.applicationDraft);
  const set = useSession(s => s.set);
  const a: VetApplication = {...EMPTY, ...saved};
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const {busy, run} = useAction();

  // Every change is the saved draft.
  const put = (p: Partial<VetApplication>) => set({applicationDraft: {...a, ...p}});
  const bad = new Set(step < 4 ? (APPLY_STEPS[step].safeParse(a).error?.issues ?? []).map(i => String(i.path[0])) : []);
  const err = (k: keyof VetApplication) => (tried && bad.has(k) ? t(`apply.error.${k}`) : null);
  const bind = (k: 'name' | 'email' | 'degrees' | 'title' | 'practiceSince' | 'about' | 'council' | 'registrationNo' | 'clinicName' | 'clinicAddress' | 'serviceAreas') => ({
    label: t(`apply.${k}`),
    value: a[k],
    onChangeText: (v: string) => put({[k]: v}),
    error: err(k),
    style: styles.field,
  });
  const flip = <T extends string>(list: T[], x: T) => (list.includes(x) ? list.filter(i => i !== x) : [...list, x]);

  const back = () => {
    setTried(false);
    step ? setStep(step - 1) : nav.goBack();
  };
  const next = async () => {
    if (step < 4) {
      setTried(bad.size > 0);
      if (!bad.size) {
        setStep(step + 1);
      }
      return;
    }
    if (await run(() => vetRepository.submitApplication(a))) {
      set({applicationSent: true, applicationDraft: null});
      nav.replace('ApplicationStatus');
    }
  };

  return (
    <Screen
      title={t('auth.applyTitle')}
      subtitle={t('apply.step', {n: step + 1})}
      onBack={back}
      footer={<Button title={t(step === 4 ? 'apply.submit' : 'common.next')} onPress={next} loading={busy} testID="apply-next" />}>
      <Progress step={step} />
      <Animated.View key={step} entering={FadeInRight.duration(240)}>
        <AppText variant="title" weight="700" style={styles.title}>
          {t(`apply.steps.${step}`)}
        </AppText>
        {step === 0 ? (
          <>
            <Press
              label={t('apply.photo')}
              style={styles.photo}
              onPress={async () => {
                const uri = await pickPortrait(t('apply.photo'));
                if (uri) {
                  put({photo: uri});
                }
              }}>
              <Avatar name={a.name || 'V'} uri={a.photo} size={84} />
              <View style={styles.photoText}>
                <AppText variant="bodyMedium" color="primary" weight="700">
                  {t('apply.photo')}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  {t('apply.photoText')}
                </AppText>
              </View>
            </Press>
            <Field {...bind('name')} autoCapitalize="words" />
            <Field {...bind('email')} keyboardType="email-address" autoCapitalize="none" />
            <AppText variant="label" color="textSecondary" style={styles.label}>
              {t('apply.languages')}
            </AppText>
            <Wrap>
              {LANGS.map(l => (
                <Chip key={l} role="checkbox" label={t(`langs.${l}`)} selected={a.languages.includes(l)} onPress={() => put({languages: flip(a.languages, l)})} />
              ))}
            </Wrap>
            <ErrorLine text={err('languages')} />
          </>
        ) : step === 1 ? (
          <>
            <Field {...bind('degrees')} placeholder="B.V.Sc & A.H." />
            <Field {...bind('title')} placeholder={t('apply.titleHint')} />
            <Field {...bind('practiceSince')} keyboardType="number-pad" maxLength={4} placeholder={String(year - 8)} />
            <AppText variant="label" color="textSecondary" style={styles.label}>
              {t('apply.specialities')}
            </AppText>
            <Wrap style={styles.field}>
              {SPECS.map(x => (
                <Chip key={x} role="checkbox" label={t(`spec.${x}`)} selected={a.specialities.includes(x)} onPress={() => put({specialities: flip(a.specialities, x)})} />
              ))}
            </Wrap>
            <ErrorLine text={err('specialities')} />
            <Field {...bind('about')} multiline placeholder={t('apply.aboutHint')} />
          </>
        ) : step === 2 ? (
          <>
            <Field {...bind('council')} placeholder={t('apply.councilHint')} />
            <Field {...bind('registrationNo')} autoCapitalize="characters" />
            <DatePicker label={t('apply.registrationValidTill')} value={a.registrationValidTill || null} onChange={v => put({registrationValidTill: v})} min={Date.now()} years error={err('registrationValidTill')} style={styles.field} />
            <AppText variant="label" color="textSecondary" style={styles.label}>
              {t('apply.certificate')}
            </AppText>
            {a.certificate ? (
              <View style={styles.cert}>
                <Thumb file={a.certificate} />
                <Button title={t('common.remove')} kind="outline" small onPress={() => put({certificate: undefined})} />
              </View>
            ) : (
              <View style={styles.cert}>
                {(['camera', 'gallery'] as const).map(from => (
                  <Button
                    key={from}
                    small
                    kind="soft"
                    icon={from === 'camera' ? Camera : ImageIcon}
                    title={t(`media.${from}`)}
                    style={styles.flex}
                    onPress={async () => {
                      const [f] = await pickMedia(from, {photosOnly: true});
                      if (f) {
                        put({certificate: {...f, id: 'certificate'}});
                      }
                    }}
                  />
                ))}
              </View>
            )}
            {IS_MOCK && !a.certificate ? <Button title={t('apply.sampleCertificate')} kind="ghost" small onPress={() => put({certificate: {id: 'certificate', kind: 'PDF', name: 'certificate.pdf'}})} /> : null}
            <ErrorLine text={err('certificate')} />
            <Note icon={FileCheck2} text={t('apply.certificateText')} style={styles.note} />
          </>
        ) : step === 3 ? (
          <>
            <Field {...bind('clinicName')} />
            <Field {...bind('clinicAddress')} multiline />
            <Field {...bind('serviceAreas')} placeholder={t('apply.serviceAreasHint')} />
            <AppText variant="label" color="textSecondary" style={styles.label}>
              {t('apply.modes')}
            </AppText>
            <Wrap>
              {MODES.map(m => (
                <Chip key={m} role="checkbox" label={t(`mode.${m}`)} selected={a.modes.includes(m)} onPress={() => put({modes: flip(a.modes, m)})} />
              ))}
            </Wrap>
            <ErrorLine text={err('modes')} />
          </>
        ) : (
          <>
            <Card>
              {(
                [
                  ['name', a.name],
                  ['email', a.email],
                  ['languages', a.languages.map(l => t(`langs.${l}`)).join(', ')],
                  ['degrees', a.degrees],
                  ['title', a.title],
                  ['specialities', a.specialities.map(x => t(`spec.${x}`)).join(', ')],
                  ['practiceSince', a.practiceSince],
                  ['council', a.council],
                  ['registrationNo', a.registrationNo],
                  ['registrationValidTill', a.registrationValidTill ? date(a.registrationValidTill) : ''],
                  ['clinicName', a.clinicName],
                  ['clinicAddress', a.clinicAddress],
                  ['serviceAreas', a.serviceAreas],
                  ['modes', a.modes.map(m => t(`mode.${m}`)).join(', ')],
                ] as const
              ).map(([k, v], i) => (
                <KeyValue key={k} k={t(`apply.${k}`)} v={v} divider={i > 0} />
              ))}
            </Card>
            <Note icon={BadgeCheck} text={t('apply.reviewText')} />
          </>
        )}
      </Animated.View>
    </Screen>
  );
};

const ErrorLine: React.FC<{text: string | null}> = ({text: line}) =>
  line ? (
    <AppText variant="caption" color="error" style={styles.error}>
      {line}
    </AppText>
  ) : null;

const styles = StyleSheet.create({
  flex: {flex: 1},
  track: {height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 4, marginBottom: 20},
  fill: {height: 6, borderRadius: 3},
  title: {marginBottom: 16},
  field: {marginBottom: 16},
  label: {marginBottom: 8},
  error: {marginTop: 6, marginBottom: 12},
  photo: {flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20},
  photoText: {flexShrink: 1},
  cert: {flexDirection: 'row', gap: 12, alignItems: 'center'},
  note: {marginTop: 16},
});
