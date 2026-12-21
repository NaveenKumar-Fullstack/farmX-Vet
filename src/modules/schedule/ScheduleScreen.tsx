import React, {useMemo, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {CalendarDays, CalendarOff, CalendarX2, Clock3, Settings2} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {startOfDay} from '@/domain/analytics';
import {freeSlots, STATUS_TONE, weekdayOf, whenOf} from '@/domain/consult';
import type {ConsultStatus, TimeOff} from '@/domain/types';
import {useNav} from '@/navigation/navigationRef';
import {type ConsultRow, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {ModePill, StatusPill} from '@/shared/components/clinical';
import {MonthGrid} from '@/shared/components/DatePicker';
import {Screen} from '@/shared/components/Screen';
import {Sheet} from '@/shared/components/Sheet';
import {CardSkeletons, Chip, Empty, IconButton, Loaded, Press, useTone} from '@/shared/components/ui';
import {useData, useNow} from '@/shared/hooks/useData';
import {day as dayName, date, dayTime, month, num, time, weekday} from '@/shared/utils/format';

const FILTERS: ConsultStatus[] = ['BOOKED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED_BY_FARMER', 'CANCELLED_BY_VET', 'NO_SHOW_FARMER', 'NO_SHOW_VET', 'TIMED_OUT'];
/** Days are counted on the calendar, so a clock change never skips one. */
const plus = (d: number, n: number) => {
  const x = new Date(d);
  return new Date(x.getFullYear(), x.getMonth(), x.getDate() + n).getTime();
};

type Entry = {at: number; kind: 'consult'; row: ConsultRow} | {at: number; end: number; kind: 'free'; count: number} | {at: number; kind: 'off'; off: TimeOff};

const Line: React.FC<{at: number; children: React.ReactNode; tint: string; now?: boolean}> = ({at, children, tint}) => {
  const {colors} = useTheme();
  return (
    <View style={styles.line}>
      <AppText variant="caption" weight="600" color="textSecondary" align="right" maxFontSizeMultiplier={1.15} style={styles.hour}>
        {time(at)}
      </AppText>
      <View style={styles.rail}>
        <View style={[styles.railDot, {borderColor: tint, backgroundColor: colors.background}]} />
        <View style={[styles.railLine, {backgroundColor: colors.border}]} />
      </View>
      <View style={styles.flex}>{children}</View>
    </View>
  );
};

export const ScheduleScreen: React.FC = () => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const tone = useTone();
  const nav = useNav();
  const now = useNow(60_000);
  const today = startOfDay(now);
  const [selected, setSelected] = useState(today);
  const [filter, setFilter] = useState<ConsultStatus | null>(null);
  const [picker, setPicker] = useState(false);
  const res = useData(async () => {
    const [rows, availability] = await Promise.all([vetRepository.consults(), vetRepository.availability()]);
    return {rows, ...availability};
  }, 'schedule');

  const monday = plus(selected, 1 - weekdayOf(new Date(selected)));
  const busy = useMemo(() => new Set((res.data?.rows ?? []).filter(r => r.consult.slotStart).map(r => startOfDay(whenOf(r.consult)))), [res.data]);

  const entries = useMemo((): Entry[] => {
    if (!res.data) {
      return [];
    }
    const {rows, hours, timeOff} = res.data;
    const list: Entry[] = rows
      .filter(r => startOfDay(whenOf(r.consult)) === selected && (!filter || r.consult.status === filter))
      .map(row => ({at: Date.parse(whenOf(row.consult)), kind: 'consult', row}));
    if (!filter) {
      timeOff.filter(o => Date.parse(o.startsAt) < plus(selected, 1) && Date.parse(o.endsAt) > selected).forEach(off => list.push({at: Math.max(Date.parse(off.startsAt), selected), kind: 'off', off}));
      // Neighbouring free slots become one line, or a quiet day would be a wall of them.
      let run: {at: number; end: number; count: number} | null = null;
      for (const s of freeSlots(new Date(selected), hours, timeOff, rows.map(r => r.consult), now)) {
        if (run && run.end === s.start) {
          run.end = s.end;
          run.count++;
        } else {
          run = {at: s.start, end: s.end, count: 1};
          list.push(Object.assign(run, {kind: 'free' as const}));
        }
      }
    }
    return list.sort((a, b) => a.at - b.at);
  }, [res.data, selected, filter, now]);
  const counts = useMemo(() => {
    const c = new Map<ConsultStatus, number>();
    res.data?.rows.filter(r => startOfDay(whenOf(r.consult)) === selected).forEach(r => c.set(r.consult.status, (c.get(r.consult.status) ?? 0) + 1));
    return c;
  }, [res.data, selected]);
  const booked = [...counts.values()].reduce((a, b) => a + b, 0);

  return (
    <Screen
      tab
      title={t('tabs.schedule')}
      refreshing={res.refreshing}
      onRefresh={res.reload}
      right={
        <>
          <IconButton icon={CalendarDays} label={t('schedule.pickDate')} onPress={() => setPicker(true)} />
          <IconButton icon={Settings2} label={t('availability.title')} onPress={() => nav.navigate('Availability')} />
        </>
      }>
      <View style={styles.monthRow}>
        <AppText variant="label" weight="600" color="textSecondary" style={styles.flex}>
          {month(selected)}
        </AppText>
        {selected !== today ? (
          <Press onPress={() => setSelected(today)} label={t('time.today')} role="link" style={styles.todayBtn}>
            <AppText variant="label" color="primary" weight="700">
              {t('time.today')}
            </AppText>
          </Press>
        ) : null}
      </View>
      <View style={styles.week}>
        {Array.from({length: 7}, (_, i) => plus(monday, i)).map(d => {
          const on = d === selected;
          return (
            <View key={d} style={styles.flex}>
              <Press onPress={() => setSelected(d)} selected={on} role="tab" label={`${weekday(d, 'long')}, ${date(d, false)}`} style={[styles.day, {backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? colors.primary : d === today ? colors.primary : colors.border}]}>
                <AppText variant="caption" maxFontSizeMultiplier={1.1} style={{color: on ? '#FFFFFF' : colors.textSecondary}}>
                  {weekday(d)}
                </AppText>
                <AppText variant="subtitle" weight="700" maxFontSizeMultiplier={1.1} style={{color: on ? '#FFFFFF' : colors.textPrimary}}>
                  {new Date(d).getDate()}
                </AppText>
                <View style={[styles.dayDot, {backgroundColor: busy.has(d) ? (on ? '#FFFFFF' : colors.primary) : 'transparent'}]} />
              </Press>
            </View>
          );
        })}
      </View>
      <View style={styles.weekNav}>
        <Press onPress={() => setSelected(plus(selected, -7))} label={t('schedule.prevWeek')} style={styles.weekBtn}>
          <AppText variant="caption" color="textSecondary" weight="600">
            ‹ {t('schedule.prevWeek')}
          </AppText>
        </Press>
        <Press onPress={() => setSelected(plus(selected, 7))} label={t('schedule.nextWeek')} style={styles.weekBtn}>
          <AppText variant="caption" color="textSecondary" weight="600">
            {t('schedule.nextWeek')} ›
          </AppText>
        </Press>
      </View>
      {counts.size ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          <Chip label={`${t('common.all')} ${booked}`} selected={!filter} onPress={() => setFilter(null)} />
          {FILTERS.filter(s => counts.has(s) || s === filter).map(s => (
            <Chip key={s} label={`${t(`status.${s}`)} ${counts.get(s) ?? 0}`} selected={filter === s} onPress={() => setFilter(filter === s ? null : s)} />
          ))}
        </ScrollView>
      ) : null}
      <AppText variant="subtitle" weight="700" style={styles.dayTitle} accessibilityRole="header">
        {dayName(selected)} · {t('schedule.consults', {count: booked})}
      </AppText>
      <Loaded of={res} skeleton={<CardSkeletons count={5} />}>
        {() =>
          entries.length ? (
            entries.map(e =>
              e.kind === 'consult' ? (
                <Line key={e.row.consult.id} at={e.at} tint={tone(STATUS_TONE[e.row.consult.status]).fg}>
                  <Press
                    onPress={() => nav.navigate('Appointment', {id: e.row.consult.id})}
                    label={`${e.row.farm.farmerName}, ${t(`status.${e.row.consult.status}`)}`}
                    style={[styles.block, {backgroundColor: colors.surface, borderColor: colors.border, borderLeftColor: tone(STATUS_TONE[e.row.consult.status]).fg}]}>
                    <AppText variant="bodyMedium" weight="700" numberOfLines={2}>
                      {e.row.farm.farmerName}
                    </AppText>
                    <AppText variant="caption" color="textSecondary" numberOfLines={2}>
                      {e.row.farm.name} · {t(`bird.${e.row.flock.birdType}`)}, {num(e.row.flock.count)}
                    </AppText>
                    <View style={styles.pills}>
                      <StatusPill status={e.row.consult.status} />
                      <ModePill mode={e.row.consult.mode} />
                    </View>
                  </Press>
                </Line>
              ) : e.kind === 'free' ? (
                <Line key={`free${e.at}`} at={e.at} tint={colors.borderStrong}>
                  <View style={[styles.free, {borderColor: colors.borderStrong}]}>
                    <Clock3 size={15} color={colors.textSecondary} />
                    <AppText variant="caption" color="textSecondary" style={styles.flex}>
                      {t('schedule.free', {count: e.count, till: time(e.end)})}
                    </AppText>
                  </View>
                </Line>
              ) : (
                <Line key={e.off.id} at={e.at} tint={tone('warning').fg}>
                  <View style={[styles.free, styles.off, {backgroundColor: tone('warning').bg}]}>
                    <CalendarOff size={15} color={tone('warning').fg} />
                    <AppText variant="caption" style={[styles.flex, {color: tone('warning').fg}]}>
                      {t('schedule.off', {till: dayTime(e.off.endsAt)})}
                      {e.off.reason ? ` · ${e.off.reason}` : ''}
                    </AppText>
                  </View>
                </Line>
              ),
            )
          ) : (
            <Empty
              icon={CalendarX2}
              title={t(filter ? 'states.noResults' : 'schedule.empty')}
              text={t(filter ? 'states.noResultsText' : selected < today ? 'schedule.emptyPast' : 'schedule.emptyText')}
              action={filter ? t('common.clear') : selected < today ? undefined : t('availability.title')}
              onAction={() => (filter ? setFilter(null) : nav.navigate('Availability'))}
            />
          )
        }
      </Loaded>
      <Sheet open={picker} onClose={() => setPicker(false)} title={t('schedule.pickDate')}>
        <MonthGrid
          value={selected}
          marks={busy}
          onPick={d => {
            setSelected(d);
            setPicker(false);
          }}
        />
      </Sheet>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  monthRow: {flexDirection: 'row', alignItems: 'center', minHeight: 40},
  todayBtn: {minHeight: 40, paddingHorizontal: 10, justifyContent: 'center'},
  week: {flexDirection: 'row', gap: 5},
  day: {alignItems: 'center', paddingVertical: 9, borderRadius: 14, borderWidth: 1},
  dayDot: {width: 5, height: 5, borderRadius: 3, marginTop: 3},
  weekNav: {flexDirection: 'row', justifyContent: 'space-between'},
  weekBtn: {minHeight: 44, justifyContent: 'center', paddingHorizontal: 4},
  filters: {gap: 8, paddingBottom: 12},
  dayTitle: {marginBottom: 12},
  line: {flexDirection: 'row', gap: 10},
  hour: {width: 58, paddingTop: 12},
  rail: {width: 12, alignItems: 'center'},
  railDot: {width: 12, height: 12, borderRadius: 6, borderWidth: 2.5, marginTop: 14, zIndex: 1},
  railLine: {flex: 1, width: 1.5, marginTop: -1},
  block: {borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, borderLeftWidth: 4, padding: 12, marginBottom: 12},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 9},
  free: {flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, paddingHorizontal: 12, minHeight: 42, paddingVertical: 8, marginBottom: 12},
  off: {borderWidth: 0},
});
