import React, {useState} from 'react';
import {Linking, StyleSheet, View} from 'react-native';
import {BadgeCheck, BarChart3, Bell, CalendarClock, Camera, ClipboardList, Eye, FileBadge, FileText, Fingerprint, FlaskConical, GraduationCap, Headset, History, IndianRupee, Inbox, Languages, LifeBuoy, Lock, LogOut, type LucideIcon, MessageCircle, MessageSquareText, Moon, PenLine, Plus, ScrollText, Settings, Smartphone, Star, Sun, Trash2, Volume2} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {canUseBiometrics, clearLock, enableBiometrics} from '@/core/lock';
import {IS_MOCK} from '@/core/config/features';
import {type ThemePreference, useTheme} from '@/core/theme/ThemeContext';
import {startOfDay} from '@/domain/analytics';
import type {NoticeType, QuickReply, Vet, VetFees} from '@/domain/types';
import {LanguageList} from '@/modules/auth/LanguageScreen';
import {IdentitySheet} from '@/modules/auth/lockScreens';
import {LANGS} from '@/modules/auth/ApplyScreen';
import {useNav} from '@/navigation/navigationRef';
import {type NoticeRow, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {ModePill, Stars} from '@/shared/components/clinical';
import {Screen} from '@/shared/components/Screen';
import {Confirm, Sheet} from '@/shared/components/Sheet';
import {toast} from '@/shared/components/toast/toast';
import {Avatar, Button, Card, Chip, Empty, Field, IconButton, KeyValue, ListRow, Loaded, Note, Pill, Press, SectionTitle, Segmented, Toggle, Wrap} from '@/shared/components/ui';
import {useAction, useData} from '@/shared/hooks/useData';
import {pickPortrait, ring} from '@/shared/media';
import {date, day, money, time} from '@/shared/utils/format';
import {useSession} from '@/store/sessionStore';

const DAY = 86_400_000;
export const VERSION = '0.1.0';

const useMe = () => useData(() => vetRepository.me(), 'me');

const FEES = ['tele', 'visit', 'retainer'] as const;
/** `offered` leaves out what the vet does not offer, as a farmer sees it. */
const Fees: React.FC<{fees: VetFees; offered?: boolean}> = ({fees, offered}) => {
  const {t} = useTranslation();
  return (
    <>
      {FEES.filter(k => !offered || fees[k] !== null).map((k, i) => {
        const fee = fees[k];
        return <KeyValue key={k} k={t(`profile.fee.${k}`)} v={fee === null ? t('profile.noFee') : money(fee)} divider={i > 0} />;
      })}
    </>
  );
};

const Expiry: React.FC<{vet: Vet}> = ({vet}) => {
  const {t} = useTranslation();
  const days = Math.ceil((Date.parse(vet.registrationValidTill) - Date.now()) / DAY);
  return days <= 60 ? <Note tone={days <= 0 ? 'error' : 'warning'} text={days <= 0 ? t('profile.expired') : t('profile.expiring', {count: days, date: date(vet.registrationValidTill)})} /> : null;
};

export const ProfileScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const res = useMe();
  const menu: {title: string; rows: [LucideIcon, string, () => void][]}[] = [
    {
      title: t('profile.work'),
      rows: [
        [History, t('history.title'), () => nav.navigate('History')],
        [FileText, t('rx.listTitle'), () => nav.navigate('RxList')],
        [ScrollText, t('outside.title'), () => nav.navigate('OutsideList')],
        [FlaskConical, t('labs.title'), () => nav.navigate('LabList')],
        [CalendarClock, t('availability.title'), () => nav.navigate('Availability')],
      ],
    },
    {
      title: t('profile.results'),
      rows: [
        [BarChart3, t('analytics.title'), () => nav.navigate('Analytics')],
        [IndianRupee, t('earnings.title'), () => nav.navigate('Earnings')],
        [Star, t('reviews.title'), () => nav.navigate('Reviews')],
      ],
    },
    {
      title: t('profile.app'),
      rows: [
        [Settings, t('settings.title'), () => nav.navigate('Settings')],
        [LifeBuoy, t('help.title'), () => nav.navigate('Help')],
      ],
    },
  ];
  return (
    <Screen tab title={t('tabs.profile')} refreshing={res.refreshing} onRefresh={res.reload} right={<IconButton icon={PenLine} label={t('profile.edit')} onPress={() => nav.navigate('EditProfile')} />}>
      <Loaded of={res}>
        {v => (
          <>
            <Card>
              <View style={styles.head}>
                <Avatar name={v.name} uri={v.photo} size={72} online={v.online} />
                <View style={styles.flex}>
                  <AppText variant="title" weight="700">
                    {v.name}
                  </AppText>
                  <AppText variant="label" weight="400" color="textSecondary">
                    {v.title}
                  </AppText>
                  <AppText variant="caption" color="textSecondary">
                    {v.degrees.join(', ')}
                  </AppText>
                </View>
              </View>
              <Button small kind="soft" icon={Eye} title={t('profile.asFarmer')} onPress={() => nav.navigate('FarmerView')} style={styles.top} />
            </Card>
            <Expiry vet={v} />
            <SectionTitle title={t('profile.details')} />
            <Card style={styles.list}>
              <KeyValue k={t('apply.council')} v={v.council} />
              <KeyValue k={t('apply.registrationNo')} v={v.registrationNo} divider />
              <KeyValue k={t('apply.registrationValidTill')} v={date(v.registrationValidTill)} divider />
              <KeyValue k={t('apply.practiceSince')} v={String(v.practiceSince)} divider />
              <KeyValue k={t('apply.specialities')} v={v.specialities.map(s => t(`spec.${s}`)).join(', ')} divider />
              <KeyValue k={t('apply.languages')} v={v.languages.map(l => t(`langs.${l}`)).join(', ')} divider />
              <KeyValue k={t('apply.clinicName')} v={`${v.clinicName}\n${v.clinicAddress}`} divider />
            </Card>
            <SectionTitle title={t('profile.fees')} action={t('common.edit')} onAction={() => nav.navigate('EditProfile')} />
            <Card style={styles.list}>
              <Fees fees={v.fees} />
            </Card>
            <SectionTitle title={t('profile.documents')} />
            <Card style={styles.list}>
              {v.documents.map((d, i) => (
                <ListRow key={d.id} icon={d.kind === 'CERTIFICATE' ? FileBadge : GraduationCap} tone="info" title={d.title} divider={i > 0} right={<Pill tone="success" icon={BadgeCheck} label={t('profile.verified')} />} />
              ))}
            </Card>
            {menu.map(m => (
              <View key={m.title}>
                <SectionTitle title={m.title} />
                <Card style={styles.list}>
                  {m.rows.map(([icon, title, go], i) => (
                    <ListRow key={title} icon={icon} title={title} onPress={go} divider={i > 0} />
                  ))}
                </Card>
              </View>
            ))}
          </>
        )}
      </Loaded>
    </Screen>
  );
};

const EditForm: React.FC<{vet: Vet}> = ({vet}) => {
  const {t} = useTranslation();
  const nav = useNav();
  const {busy, run} = useAction();
  const [e, setE] = useState({photo: vet.photo, about: vet.about, languages: vet.languages, clinicName: vet.clinicName, clinicAddress: vet.clinicAddress, fees: vet.fees});
  const ok = e.about.trim().length >= 20 && e.languages.length > 0 && e.clinicName.trim().length >= 3 && e.clinicAddress.trim().length >= 8 && FEES.some(k => e.fees[k] !== null);
  return (
    <>
      <View style={styles.photo}>
        <Avatar name={vet.name} uri={e.photo} size={96} />
        <Button
          small
          kind="soft"
          icon={Camera}
          title={t('profile.changePhoto')}
          onPress={async () => {
            const uri = await pickPortrait(t('profile.changePhoto'));
            if (uri) {
              setE(x => ({...x, photo: uri}));
            }
          }}
        />
      </View>
      <Field label={t('apply.about')} value={e.about} onChangeText={about => setE({...e, about})} multiline maxLength={600} error={e.about.trim().length < 20 ? t('apply.error.about') : null} style={styles.gap} />
      <AppText variant="label" color="textSecondary" style={styles.label}>
        {t('apply.languages')}
      </AppText>
      <Wrap style={styles.gap}>
        {LANGS.map(l => (
          <Chip key={l} role="checkbox" label={t(`langs.${l}`)} selected={e.languages.includes(l)} onPress={() => setE({...e, languages: e.languages.includes(l) ? e.languages.filter(x => x !== l) : [...e.languages, l]})} />
        ))}
      </Wrap>
      <Field label={t('apply.clinicName')} value={e.clinicName} onChangeText={clinicName => setE({...e, clinicName})} style={styles.gap} />
      <Field label={t('apply.clinicAddress')} value={e.clinicAddress} onChangeText={clinicAddress => setE({...e, clinicAddress})} multiline style={styles.gap} />
      <SectionTitle title={t('profile.fees')} />
      <AppText color="textSecondary" style={styles.gap}>
        {t('profile.feesText')}
      </AppText>
      {FEES.map(k => (
        <Field
          key={k}
          label={`${t(`profile.fee.${k}`)} (₹)`}
          hint={t(`profile.feePer.${k}`)}
          value={e.fees[k] === null ? '' : String(e.fees[k])}
          onChangeText={x => setE({...e, fees: {...e.fees, [k]: Number(x.replace(/\D/g, '')) || null}})}
          keyboardType="number-pad"
          maxLength={7}
          style={styles.gap}
        />
      ))}
      {FEES.some(k => e.fees[k] !== null) ? null : <Note tone="warning" text={t('profile.needFee')} />}
      <Button
        title={t('common.save')}
        loading={busy}
        disabled={!ok}
        onPress={async () => {
          if (await run(() => vetRepository.updateMe(e))) {
            toast.success(t('common.saved'));
            nav.goBack();
          }
        }}
      />
      <SectionTitle title={t('profile.locked')} />
      <Card style={styles.list}>
        <KeyValue k={t('apply.name')} v={vet.name} />
        <KeyValue k={t('apply.degrees')} v={vet.degrees.join(', ')} divider />
        <KeyValue k={t('apply.registrationNo')} v={vet.registrationNo} divider />
        <KeyValue k={t('apply.specialities')} v={vet.specialities.map(s => t(`spec.${s}`)).join(', ')} divider />
      </Card>
      <Note icon={Lock} text={t('profile.askDesk')} action={t('appointment.contactDesk')} onAction={() => nav.navigate('Help')} />
    </>
  );
};
export const EditProfileScreen: React.FC = () => {
  const {t} = useTranslation();
  const res = useMe();
  return (
    <Screen title={t('profile.edit')}>
      <Loaded of={res}>{v => <EditForm vet={v} />}</Loaded>
    </Screen>
  );
};

/** The profile as a farmer meets it when choosing a vet. */
export const FarmerViewScreen: React.FC = () => {
  const {t} = useTranslation();
  const res = useData(async () => {
    const [vet, rows] = await Promise.all([vetRepository.me(), vetRepository.consults()]);
    const reviews = rows.flatMap(r => (r.consult.review ? [{...r.consult.review, name: r.farm.farmerName}] : []));
    return {vet, reviews, done: rows.filter(r => r.consult.status === 'COMPLETED').length};
  }, 'farmer');
  return (
    <Screen title={t('profile.asFarmer')}>
      <Loaded of={res}>
        {({vet: v, reviews, done}) => {
          const rating = reviews.length ? reviews.reduce((s, r) => s + r.stars, 0) / reviews.length : 0;
          return (
            <>
              <Note icon={Eye} text={t('profile.asFarmerText')} />
              <Card>
                <View style={styles.photo}>
                  <Avatar name={v.name} uri={v.photo} size={96} online={v.online} />
                  <AppText variant="title" weight="700" align="center">
                    {v.name}
                  </AppText>
                  <AppText color="textSecondary" align="center">
                    {v.title}
                  </AppText>
                  <Pill tone={v.online ? 'success' : 'neutral'} label={t(v.online ? 'home.online' : 'home.offline')} style={styles.center} />
                </View>
                <View style={styles.facts}>
                  {[
                    [rating ? `${rating.toFixed(1)} ★` : '–', t('reviews.count', {count: reviews.length})],
                    [String(new Date().getFullYear() - v.practiceSince), t('profile.years')],
                    [String(done), t('profile.consults')],
                  ].map(([a, b]) => (
                    <View key={b} style={styles.fact}>
                      <AppText variant="subtitle" weight="700">
                        {a}
                      </AppText>
                      <AppText variant="caption" color="textSecondary" align="center">
                        {b}
                      </AppText>
                    </View>
                  ))}
                </View>
              </Card>
              <Card>
                <AppText variant="subtitle" weight="700" style={styles.label}>
                  {t('apply.about')}
                </AppText>
                <AppText>{v.about}</AppText>
                <Wrap style={styles.top}>
                  {v.specialities.map(s => (
                    <Pill key={s} tone="primary" label={t(`spec.${s}`)} />
                  ))}
                </Wrap>
                <Wrap style={styles.tight}>
                  {v.modes.map(m => (
                    <ModePill key={m} mode={m} />
                  ))}
                </Wrap>
              </Card>
              <Card style={styles.list}>
                <KeyValue k={t('apply.languages')} v={v.languages.map(l => t(`langs.${l}`)).join(', ')} />
                <KeyValue k={t('apply.degrees')} v={v.degrees.join(', ')} divider />
                <KeyValue k={t('apply.clinicName')} v={`${v.clinicName}\n${v.clinicAddress}`} divider />
              </Card>
              <Card style={styles.list}>
                <Fees fees={v.fees} offered />
              </Card>
              {reviews
                .filter(r => r.text)
                .slice(0, 3)
                .map((r, i) => (
                  <Card key={i}>
                    <Stars value={r.stars} />
                    <AppText style={styles.tight}>{r.text}</AppText>
                    <AppText variant="caption" color="textSecondary" style={styles.tight}>
                      {r.name}
                    </AppText>
                  </Card>
                ))}
            </>
          );
        }}
      </Loaded>
    </Screen>
  );
};

export const SettingsScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const s = useSession();
  const {preference, setThemePreference} = useTheme();
  const [lang, setLang] = useState(false);
  const [out, setOut] = useState(false);
  const toggle = (label: string, value: boolean, onChange: (v: boolean) => void) => <Toggle label={label} value={value} onChange={onChange} />;
  const [unlock, setUnlock] = useState(false);
  const finger = async (on: boolean) => {
    if (!on) {
      s.set({biometrics: false});
    } else if (!(await canUseBiometrics())) {
      toast.warning(t('lock.noFingerprint'));
    } else if (await enableBiometrics({title: t('lock.promptTitle'), subtitle: t('lock.promptText'), cancel: t('common.cancel')})) {
      s.set({biometrics: true});
    } else {
      toast.error(t('lock.fingerprintFailed'));
    }
  };
  return (
    <Screen title={t('settings.title')}>
      <SectionTitle title={t('settings.look')} style={styles.noTop} />
      <Card style={styles.list}>
        <ListRow icon={Languages} tone="info" title={t('settings.language')} subtitle={s.language === 'hi' ? 'हिन्दी' : 'English'} onPress={() => setLang(true)} />
      </Card>
      <Card>
        <AppText variant="label" color="textSecondary" style={styles.label}>
          {t('settings.theme')}
        </AppText>
        <View style={styles.themes}>
          {(
            [
              ['light', Sun],
              ['dark', Moon],
              ['system', Smartphone],
            ] as [ThemePreference, LucideIcon][]
          ).map(([k, icon]) => (
            <Chip key={k} icon={icon} label={t(`settings.themes.${k}`)} selected={preference === k} onPress={() => setThemePreference(k)} />
          ))}
        </View>
      </Card>
      <SectionTitle title={t('settings.alerts')} />
      <Card style={styles.list}>
        <ListRow
          icon={Volume2}
          title={t('settings.requestSound')}
          subtitle={t('settings.requestSoundText')}
          lines={2}
          right={toggle(t('settings.requestSound'), s.requestSound, v => {
            s.set({requestSound: v});
            if (v) {
              ring.play('request');
            }
          })}
        />
        <ListRow icon={Bell} title={t('settings.notifications')} subtitle={t('settings.notificationsText')} lines={2} divider right={toggle(t('settings.notifications'), s.notifications, v => s.set({notifications: v}))} />
      </Card>
      <SectionTitle title={t('settings.privacy')} />
      <Card style={styles.list}>
        <ListRow
          icon={Lock}
          tone="success"
          title={t('settings.lock')}
          subtitle={t('settings.lockText')}
          lines={2}
          right={toggle(t('settings.lock'), s.lockEnabled, on => {
            if (on) {
              nav.navigate('LockSetup');
            } else {
              setUnlock(true);
            }
          })}
        />
        {s.lockEnabled ? <ListRow icon={Fingerprint} title={t('settings.fingerprint')} divider right={toggle(t('settings.fingerprint'), s.biometrics, finger)} /> : null}
        {s.lockEnabled ? <ListRow icon={PenLine} title={t('settings.changePin')} divider onPress={() => nav.navigate('LockSetup')} /> : null}
      </Card>
      <SectionTitle title={t('settings.more')} />
      <Card style={styles.list}>
        <ListRow icon={MessageSquareText} title={t('quick.title')} onPress={() => nav.navigate('QuickReplies')} />
        <ListRow icon={LifeBuoy} title={t('help.title')} onPress={() => nav.navigate('Help')} divider />
        <ListRow icon={LogOut} tone="error" title={t('settings.signOut')} onPress={() => setOut(true)} divider />
      </Card>
      <Press onLongPress={IS_MOCK ? () => nav.navigate('Demo') : undefined} label={t('settings.version', {version: VERSION})} style={styles.version} testID="version">
        <AppText variant="caption" color="textSecondary" align="center">
          {t('settings.version', {version: VERSION})}
          {IS_MOCK ? ` · ${t('common.sample')}` : ''}
        </AppText>
      </Press>
      <IdentitySheet
        open={unlock}
        onClose={() => setUnlock(false)}
        title={t('lock.turnOff')}
        onOk={() => {
          setUnlock(false);
          clearLock();
          s.set({lockEnabled: false, biometrics: false});
        }}
      />
      <Sheet open={lang} onClose={() => setLang(false)} title={t('settings.language')}>
        <LanguageList
          value={s.language ?? 'en'}
          onChange={l => {
            s.set({language: l});
            setLang(false);
          }}
        />
      </Sheet>
      <Confirm
        open={out}
        onClose={() => setOut(false)}
        title={t('settings.signOutTitle')}
        text={t('settings.signOutText')}
        action={t('settings.signOut')}
        kind="danger"
        onConfirm={async () => {
          setOut(false);
          await clearLock();
          s.set({signedIn: false, lockEnabled: false, biometrics: false});
        }}
      />
    </Screen>
  );
};

const QuickForm: React.FC<{saved: QuickReply[]}> = ({saved}) => {
  const {t} = useTranslation();
  const {busy, run} = useAction();
  const [edit, setEdit] = useState<QuickReply | null>(null);
  const save = (list: QuickReply[]) => run(() => vetRepository.saveQuickReplies(list));
  return (
    <>
      {saved.length ? (
        saved.map(q => (
          <Card key={q.id} onPress={() => setEdit(q)} label={`${q.en}, ${t('common.edit')}`}>
            <View style={styles.head}>
              <View style={styles.flex}>
                <AppText>{q.en || '–'}</AppText>
                <AppText color="textSecondary" style={styles.tight}>
                  {q.hi || '–'}
                </AppText>
              </View>
              <IconButton icon={Trash2} label={`${t('common.remove')}: ${q.en}`} color="#DC2626" disabled={busy} onPress={() => save(saved.filter(x => x.id !== q.id))} />
            </View>
          </Card>
        ))
      ) : (
        <Empty icon={MessageSquareText} title={t('quick.none')} text={t('quick.noneText')} />
      )}
      <Button title={t('quick.add')} icon={Plus} kind="soft" onPress={() => setEdit({id: `q${Date.now()}`, en: '', hi: ''})} />
      <Sheet
        open={!!edit}
        onClose={() => setEdit(null)}
        title={t('quick.line')}
        footer={
          <Button
            title={t('common.save')}
            loading={busy}
            disabled={!edit?.en.trim() && !edit?.hi.trim()}
            onPress={async () => {
              if (edit && (await save(saved.some(x => x.id === edit.id) ? saved.map(x => (x.id === edit.id ? edit : x)) : [...saved, edit]))) {
                setEdit(null);
              }
            }}
          />
        }>
        <Field label="English" value={edit?.en ?? ''} onChangeText={en => edit && setEdit({...edit, en})} multiline maxLength={200} style={styles.gap} />
        <Field label="हिन्दी" value={edit?.hi ?? ''} onChangeText={hi => edit && setEdit({...edit, hi})} multiline maxLength={200} />
      </Sheet>
    </>
  );
};
export const QuickRepliesScreen: React.FC = () => {
  const {t} = useTranslation();
  const res = useData(() => vetRepository.quickReplies(), 'quick');
  return (
    <Screen title={t('quick.title')}>
      <Loaded of={res}>{list => <QuickForm saved={list} />}</Loaded>
    </Screen>
  );
};

const QUESTIONS = ['online', 'start', 'cancel', 'notes', 'rx', 'lab', 'fees'] as const;
export const HelpScreen: React.FC = () => {
  const {t} = useTranslation();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Screen title={t('help.title')}>
      <Card>
        <ListRow icon={Headset} tone="primary" title={t('help.desk')} subtitle={t('help.deskText')} lines={3} />
        <Button small kind="soft" title={t('help.write')} onPress={() => Linking.openURL('mailto:').catch(() => toast.info(t('help.noMail')))} />
        <AppText variant="caption" color="textSecondary" align="center" style={styles.tight}>
          {t('help.sampleContact')}
        </AppText>
      </Card>
      <SectionTitle title={t('help.questions')} />
      <Card style={styles.list}>
        {QUESTIONS.map((q, i) => (
          <View key={q}>
            <ListRow title={t(`help.q.${q}`)} divider={i > 0} onPress={() => setOpen(open === q ? null : q)} />
            {open === q ? (
              <AppText color="textSecondary" style={styles.answer}>
                {t(`help.a.${q}`)}
              </AppText>
            ) : null}
          </View>
        ))}
      </Card>
    </Screen>
  );
};

const NOTICE_ICON: Record<NoticeType, LucideIcon> = {REQUEST: Inbox, BOOKING: CalendarClock, REMINDER: Bell, CHAT: MessageCircle, NOTES: ClipboardList, LAB: FlaskConical, OUTSIDE_RX: ScrollText};

export const NoticesScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const [only, setOnly] = useState<'all' | 'new'>('all');
  const res = useData(() => vetRepository.notices(), 'notices');
  const open = ({notice: n}: NoticeRow) => {
    vetRepository.markNoticesRead([n.id]);
    switch (n.type) {
      case 'REQUEST':
        return nav.navigate('Queue');
      case 'BOOKING':
      case 'REMINDER':
        return nav.navigate('Appointment', {id: n.refId});
      case 'CHAT':
        return nav.navigate('Chat', {farmId: n.refId});
      case 'NOTES':
        return nav.navigate('Room', {id: n.refId, tab: 'notes'});
      case 'LAB':
        return nav.navigate('LabDetail', {id: n.refId});
      default:
        return nav.navigate('OutsideReview', {id: n.refId});
    }
  };
  return (
    <Screen title={t('notices.title')} refreshing={res.refreshing} onRefresh={res.reload}>
      <Loaded of={res}>
        {all => {
          const unread = all.filter(x => !x.notice.read).length;
          const list = only === 'new' ? all.filter(x => !x.notice.read) : all;
          const days = [...new Set(list.map(x => startOfDay(x.notice.at)))];
          return all.length ? (
            <>
              <Segmented value={only} onChange={setOnly} options={[{value: 'all', label: t('common.all')}, {value: 'new', label: t('notices.unread'), badge: unread || undefined}]} style={styles.gap} />
              {days.map((d, i) => (
                <View key={d}>
                  <SectionTitle title={day(d)} style={i ? undefined : styles.noTop} action={i === 0 && unread ? t('notices.markAll') : undefined} onAction={() => vetRepository.markNoticesRead()} />
                  <Card style={styles.list}>
                    {list
                      .filter(x => startOfDay(x.notice.at) === d)
                      .map((x, j) => (
                        <ListRow
                          key={x.notice.id}
                          icon={NOTICE_ICON[x.notice.type]}
                          tone={x.notice.read ? 'neutral' : 'primary'}
                          title={t(`notices.type.${x.notice.type}`)}
                          subtitle={[x.farm?.name, time(x.notice.at)].filter(Boolean).join(' · ')}
                          divider={j > 0}
                          right={x.notice.read ? undefined : <Pill tone="primary" label={t('labs.new')} />}
                          onPress={() => open(x)}
                        />
                      ))}
                  </Card>
                </View>
              ))}
              {list.length ? null : <Empty icon={Bell} title={t('notices.allRead')} />}
            </>
          ) : (
            <Empty icon={Bell} title={t('notices.none')} text={t('notices.noneText')} />
          );
        }}
      </Loaded>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  noTop: {marginTop: 0},
  head: {flexDirection: 'row', alignItems: 'center', gap: 14},
  top: {marginTop: 14},
  tight: {marginTop: 8},
  gap: {marginBottom: 16},
  label: {marginBottom: 8},
  list: {paddingVertical: 4},
  photo: {alignItems: 'center', gap: 10, marginBottom: 16},
  center: {alignSelf: 'center'},
  facts: {flexDirection: 'row', gap: 8},
  fact: {flex: 1, alignItems: 'center'},
  themes: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  version: {minHeight: 56, justifyContent: 'center'},
  answer: {paddingBottom: 14},
});
