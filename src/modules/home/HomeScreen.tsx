import React, {useState} from 'react';
import {StyleSheet, useWindowDimensions, View} from 'react-native';
import Animated, {FadeInDown, useAnimatedStyle, useSharedValue, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle, Defs, LinearGradient, Path, Stop} from 'react-native-svg';
import {AlertTriangle, Bell, CalendarClock, CheckCircle2, ChevronDown, ClipboardList, Clock, FileText, FlaskConical, History, Inbox, type LucideIcon, MessageCircle, ScrollText, Star, Syringe, Users, Wheat} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {change} from '@/domain/analytics';
import {assignLeft, canStart, LIMITS, notesState, type Tone} from '@/domain/consult';
import {useNav} from '@/navigation/navigationRef';
import {type ConsultRow, type Dashboard, type Todo, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {BarChart, Legend, useSeriesColors} from '@/shared/components/charts';
import {ModePill} from '@/shared/components/clinical';
import {GradientFill} from '@/shared/components/GradientFill';
import {Screen} from '@/shared/components/Screen';
import {Confirm} from '@/shared/components/Sheet';
import {Skeleton} from '@/shared/components/states/Skeleton';
import {Avatar, Button, Card, CardSkeletons, IconButton, ListRow, Loaded, Pill, Press, SectionTitle, Toggle, useTone} from '@/shared/components/ui';
import {useAction, useData, useNow} from '@/shared/hooks/useData';
import {useStart} from '@/shared/hooks/useStart';
import {ago, clock, money, num, time, weekday} from '@/shared/utils/format';
import {LiveDot} from './LiveBar';
import {QueueCard} from './queue';

const HEADER = '#FF5A1F';
const HEADER_DARK = '#B52E06';

/** The orange of the header runs on under the first card and ends in a curve. It scrolls away with the page. */
const HeaderTail: React.FC = () => {
  const {isDarkMode: d} = useTheme();
  const {width: w} = useWindowDimensions();
  const h = 196;
  return (
    <Svg width={w} height={h} style={styles.tail} pointerEvents="none">
      <Defs>
        <LinearGradient id="homeTail" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={d ? HEADER_DARK : HEADER} />
          <Stop offset="1" stopColor={d ? '#5E1603' : '#E02C05'} />
        </LinearGradient>
      </Defs>
      <Path d={`M0 0 H${w} V${h - 34} Q${w / 2} ${h + 24} 0 ${h - 34} Z`} fill="url(#homeTail)" />
      <Circle cx={w * 0.92} cy={20} r={74} fill="none" stroke="#FFFFFF" strokeOpacity={0.12} />
      <Circle cx={w * 0.92} cy={20} r={118} fill="none" stroke="#FFFFFF" strokeOpacity={0.08} />
    </Svg>
  );
};

const Stat: React.FC<{icon: LucideIcon; tone: Tone; value: string; label: string; onPress: () => void}> = ({icon: Icon, tone, value, label, onPress}) => {
  const c = useTone()(tone);
  return (
    <Press onPress={onPress} label={`${label}: ${value}`} style={styles.stat}>
      <View style={[styles.statIcon, {backgroundColor: c.bg}]}>
        <Icon size={18} color={c.fg} strokeWidth={2.2} />
      </View>
      <AppText variant="title" weight="700" maxFontSizeMultiplier={1.15} style={styles.statValue}>
        {value}
      </AppText>
      <AppText variant="caption" color="textSecondary" numberOfLines={1} maxFontSizeMultiplier={1.1}>
        {label}
      </AppText>
    </Press>
  );
};

/** The day at a glance: how far along, then the four numbers. */
const Today: React.FC<{d: Dashboard}> = ({d}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const nav = useNav();
  const all = d.today.done + d.today.left;
  return (
    <Card>
      {all ? (
        <View style={styles.progress}>
          <AppText variant="label" weight="600">
            {t('home.progress', {done: num(d.today.done), all: num(all)})}
          </AppText>
          <View style={[styles.track, {backgroundColor: colors.surfaceMuted}]}>
            <View style={[styles.bar, {width: `${(d.today.done / all) * 100}%`}]} />
          </View>
        </View>
      ) : null}
      <View style={styles.stats}>
        <Stat icon={CheckCircle2} tone="success" value={num(d.today.done)} label={t('home.done')} onPress={() => nav.navigate('Schedule')} />
        <Stat icon={CalendarClock} tone="info" value={num(d.today.left)} label={t('home.left')} onPress={() => nav.navigate('Schedule')} />
        <Stat icon={Clock} tone="warning" value={num(d.today.waiting)} label={t('home.waiting')} onPress={() => nav.navigate('Queue')} />
        <Stat icon={Star} tone="primary" value={d.today.rating ? d.today.rating.toFixed(1) : '–'} label={t('home.rating')} onPress={() => nav.navigate('Reviews')} />
      </View>
    </Card>
  );
};

const Shortcuts: React.FC = () => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const nav = useNav();
  const tone = useTone();
  const items: [LucideIcon, Tone, string, () => void][] = [
    [FileText, 'primary', t('home.goRx'), () => nav.navigate('RxList')],
    [FlaskConical, 'info', t('home.goLabs'), () => nav.navigate('LabList')],
    [CalendarClock, 'success', t('home.goHours'), () => nav.navigate('Availability')],
    [History, 'warning', t('home.goHistory'), () => nav.navigate('History')],
  ];
  return (
    <View style={styles.shortcuts}>
      {items.map(([Icon, k, label, go]) => (
        <Press key={label} onPress={go} label={label} style={styles.shortcut}>
          <View style={[styles.shortcutIcon, {backgroundColor: colors.surface, borderColor: colors.border}]}>
            <Icon size={24} color={tone(k).fg} strokeWidth={1.9} />
          </View>
          <AppText variant="caption" weight="600" align="center" numberOfLines={2} maxFontSizeMultiplier={1.1}>
            {label}
          </AppText>
        </Press>
      ))}
    </View>
  );
};

/** Case reports, vaccination and feed formulas. They run on sample data until their APIs exist. */
const VetTools: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  return (
    <>
      <SectionTitle title={t('home.tools')} />
      <Card>
        <ListRow icon={ClipboardList} title={t('home.toolCases')} subtitle={t('home.toolCasesText')} onPress={() => nav.navigate('CaseReports')} />
        <ListRow icon={Syringe} title={t('home.toolVaccine')} subtitle={t('home.toolVaccineText')} onPress={() => nav.navigate('Vaccination')} />
        <ListRow icon={Wheat} title={t('home.toolFeed')} subtitle={t('home.toolFeedText')} onPress={() => nav.navigate('FeedLab')} />
      </Card>
    </>
  );
};

const OnlineSwitch: React.FC<{online: boolean; active: boolean; waiting: number}> = ({online, active, waiting}) => {
  const {t} = useTranslation();
  const {busy, run} = useAction();
  const [ask, setAsk] = useState(false);
  const set = (v: boolean) => run(() => vetRepository.setOnline(v));
  const glow = useSharedValue(online ? 1 : 0);
  glow.value = withTiming(online ? 1 : 0, {duration: 260});
  const fill = useAnimatedStyle(() => ({opacity: glow.value}));
  return (
    <View style={styles.online}>
      <Animated.View style={[StyleSheet.absoluteFill, fill]} pointerEvents="none">
        <GradientFill id="online" direction="horizontal" stops={[{offset: 0, color: '#14532D'}, {offset: 1, color: '#166534'}]} />
      </Animated.View>
      <View style={[styles.onlineDot, {backgroundColor: online ? '#4ADE80' : 'rgba(255,255,255,0.6)'}]} />
      <View style={styles.flex}>
        <AppText variant="subtitle" weight="700" style={styles.white}>
          {t(online ? 'home.online' : 'home.offline')}
        </AppText>
        <AppText variant="caption" style={styles.white}>
          {t(!active ? 'home.inactiveText' : online ? 'home.onlineText' : 'home.offlineText')}
        </AppText>
      </View>
      <Toggle label={t(online ? 'home.goOffline' : 'home.goOnline')} value={online} disabled={busy || !active} onChange={v => (!v && waiting ? setAsk(true) : set(v))} />
      <Confirm
        open={ask}
        onClose={() => setAsk(false)}
        title={t('home.goOfflineTitle')}
        text={t('home.goOfflineText', {count: waiting})}
        action={t('home.goOffline')}
        onConfirm={() => {
          setAsk(false);
          set(false);
        }}
      />
    </View>
  );
};

/** The live or next consult: what to do now, and when. */
const NextCard: React.FC<{row: ConsultRow}> = ({row}) => {
  const {consult: c, farm, flock} = row;
  const {t} = useTranslation();
  const {colors} = useTheme();
  const tone = useTone();
  const nav = useNav();
  const now = useNow();
  const {busy, start} = useStart();
  const running = c.status === 'IN_PROGRESS';
  const accepted = c.status === 'ASSIGNED';
  const check = canStart(c, [], now);
  const until = (Date.parse(c.slotStart ?? '') - now) / 1000;
  const line = running
    ? t('home.runningFor', {time: clock((now - Date.parse(c.startedAt ?? '')) / 1000)})
    : accepted
    ? t('home.startWithin', {time: clock(assignLeft(c, now) / 1000)})
    : until > 0
    ? until > 5400
    ? t('home.startsAt', {time: time(c.slotStart ?? '')})
    : t('home.startsIn', {time: clock(until)})
    : t('home.slotStarted', {time: clock(-until)});
  return (
    <Card onPress={() => nav.navigate('Appointment', {id: c.id})} label={`${farm.farmerName}, ${line}`} style={styles.next}>
      <View style={styles.nextTop}>
        {running ? <LiveDot color={colors.primary} /> : null}
        <AppText variant="label" weight="700" style={[styles.flex, {color: tone('primary').fg}]}>
          {t(running ? 'home.liveNow' : accepted ? 'home.acceptedLabel' : 'home.nextLabel')}
        </AppText>
        <ModePill mode={c.mode} />
      </View>
      <View style={styles.nextRow}>
        <Avatar name={farm.farmerName} size={56} />
        <View style={styles.flex}>
          <AppText variant="title" weight="700" numberOfLines={1}>
            {farm.farmerName}
          </AppText>
          <AppText variant="label" weight="400" color="textSecondary" numberOfLines={1}>
            {farm.name}
          </AppText>
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>
            {t(`bird.${flock.birdType}`)} · {t('common.birds', {n: num(flock.count)})}
          </AppText>
        </View>
      </View>
      <View style={[styles.nextFoot, {backgroundColor: tone('primary').bg}]}>
        <Clock size={18} color={tone('primary').fg} strokeWidth={2.2} />
        <AppText variant="bodyMedium" weight="700" style={[styles.flex, styles.tabular]} maxFontSizeMultiplier={1.15}>
          {line}
        </AppText>
        <Button
          small
          title={t(running ? 'home.join' : check.ok ? 'home.start' : 'home.details')}
          disabled={busy}
          testID="next-action"
          onPress={() => (running ? nav.navigate('Room', {id: c.id}) : check.ok ? start(c.id) : nav.navigate('Appointment', {id: c.id}))}
          style={styles.nextBtn}
        />
      </View>
    </Card>
  );
};

/** Farmers are waiting, but this vet is offline. */
const OfflineCard: React.FC<{waiting: number; active: boolean}> = ({waiting, active}) => {
  const {t} = useTranslation();
  const {busy, run} = useAction();
  const tone = useTone()(waiting ? 'warning' : 'neutral');
  return (
    <Card>
      <View style={styles.offline}>
        <View style={[styles.offlineIcon, {backgroundColor: tone.bg}]}>
          <Users size={24} color={tone.fg} strokeWidth={2} />
        </View>
        <AppText variant="bodyMedium" style={styles.flex}>
          {waiting ? t('home.waitingOffline', {count: waiting}) : t('home.offlineNote')}
        </AppText>
      </View>
      {active ? <Button small title={t('home.goOnline')} loading={busy} onPress={() => run(() => vetRepository.setOnline(true))} style={styles.goOnline} /> : null}
    </Card>
  );
};

const TODO_FIRST = 4;

const TodoList: React.FC<{todo: Todo}> = ({todo}) => {
  const {t} = useTranslation();
  const tone = useTone()('primary');
  const [all, setAll] = useState(false);
  const nav = useNav();
  const rows = [
    ...todo.notes.map(({row, hours}) => ({
      key: `n${row.consult.id}`,
      icon: ClipboardList,
      tone: hours >= LIMITS.notesOverdueHours ? ('error' as const) : hours >= 12 ? ('warning' as const) : ('info' as const),
      title: t(notesState(row.consult.notes) === 'empty' ? 'todo.writeNotes' : 'todo.finishNotes', {farm: row.farm.name}),
      subtitle: hours >= LIMITS.notesOverdueHours ? t('todo.overdue', {count: hours}) : hours < 1 ? t('todo.justEnded') : t('todo.sinceConsult', {count: hours}),
      go: () => nav.navigate('Room', {id: row.consult.id, tab: 'notes'}),
    })),
    ...todo.drafts.map(({rx, farm}) => ({key: rx.id, icon: FileText, tone: 'warning' as const, title: t('todo.draft', {farm: farm.name}), subtitle: `${rx.no} · ${rx.diagnosis || t('rx.noDiagnosis')}`, go: () => nav.navigate('RxBuilder', {draftId: rx.id})})),
    ...todo.outside.map(({outside: o, farm}) => ({key: o.id, icon: ScrollText, tone: 'warning' as const, title: t('todo.outside', {farm: farm.name}), subtitle: ago(o.uploadedAt), go: () => nav.navigate('OutsideReview', {id: o.id})})),
    ...todo.labs.map(({lab, test, farm}) => ({key: lab.id, icon: FlaskConical, tone: 'success' as const, title: t('todo.lab', {farm: farm.name}), subtitle: test.name, go: () => nav.navigate('LabDetail', {id: lab.id})})),
    ...todo.chats.map(c => ({key: c.id, icon: MessageCircle, tone: 'info' as const, title: t('todo.chat', {count: c.unread, name: c.farm.farmerName}), subtitle: c.last?.text ?? t('media.photo'), go: () => nav.navigate('Chat', {farmId: c.farm.id})})),
  ];
  if (!rows.length) {
    return null;
  }
  return (
    <>
      <SectionTitle title={t('home.toFinish', {count: rows.length})} />
      <Card style={styles.list}>
        {(all ? rows : rows.slice(0, TODO_FIRST)).map((r, i) => (
          <ListRow key={r.key} icon={r.icon} tone={r.tone} title={r.title} subtitle={r.subtitle} onPress={r.go} divider={i > 0} />
        ))}
        {!all && rows.length > TODO_FIRST ? (
          <Press onPress={() => setAll(true)} label={t('home.showMore', {count: rows.length - TODO_FIRST})} style={styles.more} testID="todo-more">
            <AppText variant="label" weight="700" style={{color: tone.fg}}>
              {t('home.showMore', {count: rows.length - TODO_FIRST})}
            </AppText>
            <ChevronDown size={16} color={tone.fg} strokeWidth={2.4} />
          </Press>
        ) : null}
      </Card>
    </>
  );
};

const Body: React.FC<{d: Dashboard}> = ({d}) => {
  const {t} = useTranslation();
  const nav = useNav();
  const series = useSeriesColors();
  const active = d.vet.status === 'ACTIVE';
  const card = d.live ?? d.next;
  const diff = change(d.week.cur.completed, d.week.prev.completed);
  return (
    <>
      <OnlineSwitch online={d.vet.online} active={active} waiting={d.queue.length} />
      {card ? (
        <Animated.View entering={FadeInDown.duration(260)}>
          <NextCard row={card} />
        </Animated.View>
      ) : (
        <Card>
          <ListRow icon={CalendarClock} title={t('home.noNext')} subtitle={t('home.noNextText')} lines={2} />
        </Card>
      )}

      <Shortcuts />
      <VetTools />

      <SectionTitle title={t('home.waitingNow')} action={d.queue.length > 1 ? t('home.allRequests', {count: d.queue.length}) : undefined} onAction={() => nav.navigate('Queue')} />
      {!d.vet.online ? (
        <OfflineCard waiting={d.queue.length} active={active} />
      ) : d.queue.length ? (
        <QueueCard item={d.queue[0]} />
      ) : (
        <Card>
          <ListRow icon={Inbox} title={t('queue.empty')} subtitle={t('queue.emptyText')} lines={2} />
        </Card>
      )}

      <SectionTitle title={t('home.todayNumbers')} />
      <Today d={d} />

      <TodoList todo={d.todo} />

      <SectionTitle title={t('home.thisWeek')} action={t('home.analytics')} onAction={() => nav.navigate('Analytics')} />
      <Card>
        <View style={styles.week}>
          <View style={styles.flex}>
            <AppText variant="heading" maxFontSizeMultiplier={1.2}>
              {num(d.week.cur.completed)}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {t('home.weekConsults')}
            </AppText>
          </View>
          <View style={styles.flex}>
            <AppText variant="heading" maxFontSizeMultiplier={1.2}>
              {money(d.week.cur.fees)}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {t('home.weekFees')}
            </AppText>
          </View>
        </View>
        {diff !== null ? <Pill tone={diff >= 0 ? 'success' : 'neutral'} label={t('analytics.vsBefore', {pct: `${diff > 0 ? '+' : ''}${diff}`})} style={styles.diff} /> : null}
        <BarChart
          height={96}
          data={d.week.buckets.map(b => ({
            key: String(b.from),
            label: weekday(b.from),
            detail: t('analytics.dayDetail', {day: weekday(b.from, 'long'), n: b.CHAT + b.VOICE + b.VIDEO}),
            parts: (['CHAT', 'VOICE', 'VIDEO'] as const).map(m => ({value: b[m], color: series[m]})),
          }))}
        />
        <Legend items={(['CHAT', 'VOICE', 'VIDEO'] as const).map(m => ({label: t(`mode.${m}`), color: series[m]}))} />
      </Card>

      {d.critical.length ? (
        <>
          <SectionTitle title={t('home.critical')} />
          <Card style={styles.list}>
            {d.critical.map((p, i) => (
              <ListRow key={p.farm.id} icon={AlertTriangle} tone="error" title={p.farm.name} subtitle={t('flock.risingText', {pct: p.mortality.toFixed(1)})} lines={2} divider={i > 0} onPress={() => nav.navigate('Patient', {farmId: p.farm.id})} />
            ))}
          </Card>
        </>
      ) : null}
    </>
  );
};

export const HomeScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const res = useData(() => vetRepository.dashboard(), 'dashboard');
  const insets = useSafeAreaInsets();
  const {isDarkMode: d} = useTheme();
  const hour = new Date().getHours();
  const vet = res.data?.vet;
  return (
    <Screen
      tab
      refreshing={res.refreshing}
      onRefresh={res.reload}
      contentStyle={styles.content}
      header={null}
      hero={
        <View style={[styles.header, {paddingTop: insets.top + 6}]}>
          <GradientFill id="homeHeader" stops={[{offset: 0, color: d ? '#D23A0A' : '#FF7A3D'}, {offset: 1, color: d ? HEADER_DARK : HEADER}]} />
          <Press onPress={() => nav.navigate('Profile')} label={t('tabs.profile')} style={styles.avatarRing}>
            {vet ? <Avatar name={vet.name} uri={vet.photo} size={44} /> : <Skeleton width={44} height={44} radius={22} />}
          </Press>
          <View style={styles.flex}>
            <AppText variant="caption" style={styles.white}>
              {t(hour < 12 ? 'home.morning' : hour < 17 ? 'home.afternoon' : 'home.evening')}
            </AppText>
            {vet ? (
              <AppText variant="subtitle" weight="700" numberOfLines={1} accessibilityRole="header" style={[styles.white, styles.name]}>
                {vet.name}
              </AppText>
            ) : (
              <Skeleton width={150} height={18} style={styles.nameSkeleton} />
            )}
          </View>
          <IconButton icon={Bell} label={t('notices.title')} color="#FFFFFF" bg="rgba(0,0,0,0.14)" badge={res.data?.unreadNotices} onPress={() => nav.navigate('Notices')} />
        </View>
      }>
      {res.error && !res.data ? null : <HeaderTail />}
      <Loaded
        of={res}
        skeleton={
          <>
            <CardSkeletons count={1} height={76} />
            <CardSkeletons count={1} height={160} />
            <CardSkeletons count={3} />
          </>
        }>
        {d => <Body d={d} />}
      </Loaded>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  white: {color: '#FFFFFF'},
  tabular: {fontVariant: ['tabular-nums']},
  content: {paddingTop: 0},
  header: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 20, paddingRight: 18, paddingBottom: 12},
  avatarRing: {borderRadius: 25, borderWidth: 2, borderColor: 'rgba(255,255,255,0.85)', padding: 1},
  name: {fontSize: 18, lineHeight: 24},
  nameSkeleton: {marginTop: 5},
  tail: {position: 'absolute', top: 0, left: 0},
  online: {flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', backgroundColor: 'rgba(80,14,0,0.34)', paddingHorizontal: 16, paddingVertical: 11, marginTop: 4, marginBottom: 14, overflow: 'hidden'},
  onlineDot: {width: 11, height: 11, borderRadius: 6},
  next: {borderRadius: 24},
  nextTop: {flexDirection: 'row', alignItems: 'center', gap: 8},
  nextRow: {flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12},
  nextFoot: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, borderRadius: 16, paddingLeft: 14, paddingRight: 6, paddingVertical: 6},
  nextBtn: {minWidth: 92},
  offline: {flexDirection: 'row', alignItems: 'center', gap: 14},
  offlineIcon: {width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center'},
  goOnline: {marginTop: 14},
  shortcuts: {flexDirection: 'row', gap: 8, marginTop: 8},
  shortcut: {flex: 1, alignItems: 'center', gap: 8},
  shortcutIcon: {width: 60, height: 60, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', boxShadow: '0 3 10 0 rgba(24,24,27,0.06)'},
  progress: {gap: 10, marginBottom: 18},
  track: {height: 8, borderRadius: 4, overflow: 'hidden'},
  bar: {height: 8, borderRadius: 4, backgroundColor: '#16A34A'},
  stats: {flexDirection: 'row', gap: 4},
  stat: {flex: 1, alignItems: 'center'},
  statIcon: {width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center'},
  statValue: {marginTop: 8},
  more: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48},
  list: {paddingVertical: 4},
  week: {flexDirection: 'row', gap: 12},
  diff: {marginTop: 10, marginBottom: 2},
});
