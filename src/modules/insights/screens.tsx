import React, {useMemo, useState} from 'react';
import {SectionList, StyleSheet, View} from 'react-native';
import {FileText, History as HistoryIcon, IndianRupee, SearchX, SlidersHorizontal, Star} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {type Analysis, change, type Period, startOfDay} from '@/domain/analytics';
import {isPast, whenOf} from '@/domain/consult';
import type {ConsultMode, ConsultStatus} from '@/domain/types';
import {useNav} from '@/navigation/navigationRef';
import {type ConsultRow, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {BarChart, Legend, LineChart, RankBars, useSeriesColors} from '@/shared/components/charts';
import {ConsultCard, Stars} from '@/shared/components/clinical';
import {DatePicker} from '@/shared/components/DatePicker';
import {Screen} from '@/shared/components/Screen';
import {SearchBox} from '@/shared/components/SearchBox';
import {Sheet} from '@/shared/components/Sheet';
import {Button, Card, CardSkeletons, Chip, Empty, IconButton, ListRow, Loaded, Note, Pill, Segmented, Wrap} from '@/shared/components/ui';
import {useData} from '@/shared/hooks/useData';
import {date, dayTime, money, month, num, weekday} from '@/shared/utils/format';

const DAY = 86_400_000;
const PAST: ConsultStatus[] = ['COMPLETED', 'CANCELLED_BY_FARMER', 'CANCELLED_BY_VET', 'NO_SHOW_FARMER', 'NO_SHOW_VET', 'TIMED_OUT'];
const MODES: ConsultMode[] = ['CHAT', 'VOICE', 'VIDEO'];

interface Filter {
  mode: ConsultMode | null;
  status: ConsultStatus | null;
  rx: boolean | null;
  from: string | null;
  to: string | null;
}
const NONE: Filter = {mode: null, status: null, rx: null, from: null, to: null};

const Label: React.FC<{text: string}> = ({text}) => (
  <AppText variant="label" color="textSecondary" style={styles.label}>
    {text}
  </AppText>
);

export const HistoryScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const [q, setQ] = useState('');
  const [f, setF] = useState<Filter>(NONE);
  const [open, setOpen] = useState(false);
  const res = useData(async () => {
    const [rows, rx] = await Promise.all([vetRepository.consults(), vetRepository.prescriptions()]);
    return {rows: rows.filter(r => isPast(r.consult)), rx: new Set(rx.filter(r => r.rx.status !== 'DRAFT').map(r => r.rx.consultId))};
  }, 'history');
  const active = Object.values(f).filter(v => v !== null).length;

  const {sections, count} = useMemo(() => {
    const s = q.trim().toLowerCase();
    const hit = (r: ConsultRow) => {
      const c = r.consult;
      const at = Date.parse(whenOf(c));
      return (
        (!s || `${r.farm.name} ${r.farm.farmerName} ${c.no} ${c.notes.provisionalDiagnosis}`.toLowerCase().includes(s)) &&
        (!f.mode || c.mode === f.mode) &&
        (!f.status || c.status === f.status) &&
        (f.rx === null || f.rx === !!res.data?.rx.has(c.id)) &&
        (!f.from || at >= startOfDay(f.from)) &&
        (!f.to || at < startOfDay(f.to) + DAY)
      );
    };
    const groups = new Map<string, ConsultRow[]>();
    const list = (res.data?.rows ?? []).filter(hit);
    list.forEach(r => {
      const k = month(whenOf(r.consult));
      groups.set(k, [...(groups.get(k) ?? []), r]);
    });
    return {sections: [...groups].map(([title, data]) => ({title, data})), count: list.length};
  }, [res.data, q, f]);
  const clear = () => {
    setQ('');
    setF(NONE);
  };
  return (
    <Screen title={t('history.title')} scroll={false} right={<IconButton icon={SlidersHorizontal} label={t('history.filters')} badge={active || undefined} onPress={() => setOpen(true)} />}>
      <View style={styles.search}>
        <SearchBox value={q} onChange={setQ} placeholder={t('history.search')} />
      </View>
      <Loaded of={res} skeleton={<View style={styles.pad}><CardSkeletons count={5} height={120} /></View>}>
        {d => (
          <SectionList
            sections={sections}
            keyExtractor={r => r.consult.id}
            keyboardShouldPersistTaps="handled"
            stickySectionHeadersEnabled={false}
            refreshing={res.refreshing}
            onRefresh={res.reload}
            contentContainerStyle={styles.listPad}
            initialNumToRender={8}
            renderSectionHeader={({section}) => (
              <View style={styles.month}>
                <AppText variant="subtitle" weight="700" style={styles.flex}>
                  {section.title}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  {t('schedule.consults', {count: section.data.length})}
                </AppText>
              </View>
            )}
            renderItem={({item}) => <ConsultCard row={item} onPress={() => nav.navigate('Summary', {id: item.consult.id})} />}
            ListEmptyComponent={d.rows.length ? <Empty icon={SearchX} title={t('states.noResults')} text={t('states.noResultsText')} action={t('common.clear')} onAction={clear} /> : <Empty icon={HistoryIcon} title={t('history.none')} text={t('history.noneText')} />}
          />
        )}
      </Loaded>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t('history.filters')}
        footer={
          <View style={styles.row}>
            <Button title={t('common.clear')} kind="outline" onPress={() => setF(NONE)} style={styles.flex} />
            <Button title={t('history.show', {count})} onPress={() => setOpen(false)} style={styles.flex} />
          </View>
        }>
        <View style={[styles.row, styles.gap]}>
          <DatePicker label={t('history.from')} value={f.from} max={Date.now()} onChange={from => setF({...f, from})} style={styles.flex} />
          <DatePicker label={t('history.to')} value={f.to} max={Date.now()} onChange={to => setF({...f, to})} style={styles.flex} />
        </View>
        <Label text={t('appointment.mode')} />
        <Wrap style={styles.gap}>
          {MODES.map(m => (
            <Chip key={m} label={t(`mode.${m}`)} selected={f.mode === m} onPress={() => setF({...f, mode: f.mode === m ? null : m})} />
          ))}
        </Wrap>
        <Label text={t('outside.status')} />
        <Wrap style={styles.gap}>
          {PAST.map(s => (
            <Chip key={s} label={t(`status.${s}`)} selected={f.status === s} onPress={() => setF({...f, status: f.status === s ? null : s})} />
          ))}
        </Wrap>
        <Label text={t('room.prescription')} />
        <Wrap>
          {[true, false].map(x => (
            <Chip key={String(x)} label={t(x ? 'history.withRx' : 'history.withoutRx')} selected={f.rx === x} onPress={() => setF({...f, rx: f.rx === x ? null : x})} />
          ))}
        </Wrap>
      </Sheet>
    </Screen>
  );
};

const PERIODS: Period[] = [7, 30, 90];
const PeriodTabs: React.FC<{value: Period; onChange: (p: Period) => void}> = ({value, onChange}) => {
  const {t} = useTranslation();
  return <Segmented value={value} onChange={onChange} options={PERIODS.map(p => ({value: p, label: t('time.days', {count: p})}))} style={styles.gap} />;
};

const Change: React.FC<{cur: number; prev: number}> = ({cur, prev}) => {
  const {t} = useTranslation();
  const d = change(cur, prev);
  return <Pill tone={d !== null && d > 0 ? 'success' : 'neutral'} label={d === null ? t('analytics.noBefore') : t('analytics.vsBefore', {pct: `${d > 0 ? '+' : ''}${d}`})} />;
};

const Block: React.FC<{title: string; take: string; empty?: boolean; children: React.ReactNode}> = ({title, take, empty, children}) => {
  const {t} = useTranslation();
  return (
    <Card>
      <AppText variant="subtitle" weight="700" accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="label" weight="400" color="textSecondary" style={empty ? styles.take : styles.blockTake}>
        {empty ? t('analytics.empty') : take}
      </AppText>
      {empty ? null : children}
    </Card>
  );
};

const bucketName = (from: number, step: number) => (step === 1 ? date(from, false) : `${date(from, false)} – ${date(from + (step - 1) * DAY, false)}`);

const Charts: React.FC<{a: Analysis}> = ({a}) => {
  const {t} = useTranslation();
  const s = useSeriesColors();
  const all = a.cur.completed + a.cur.cancelled + a.cur.missed;
  const label = (i: number, from: number) => (a.step === 1 ? weekday(from) : i % 3 === 1 ? date(from, false) : '');
  const topMode = MODES.reduce((x, m) => (a.byMode[m] > a.byMode[x] ? m : x), 'CHAT' as ConsultMode);
  const peak = a.hours.indexOf(Math.max(...a.hours));
  const clockHour = (h: number) => `${h % 12 || 12} ${h % 24 < 12 ? 'AM' : 'PM'}`;
  // Working hours only, unless somebody really was seen at night.
  const shown = a.hours.map((n, h) => ({n, h})).filter(x => (x.h >= 8 && x.h <= 21) || x.n);
  const pct = (n: number) => (all ? Math.round((n / all) * 100) : 0);
  return (
    <>
      <Block title={t('analytics.perDay')} empty={!a.cur.completed} take={t('analytics.perDayTake', {n: a.cur.completed, mode: t(`mode.${topMode}`)})}>
        <Change cur={a.cur.completed} prev={a.prev.completed} />
        <BarChart
          data={a.buckets.map((b, i) => ({
            key: String(b.from),
            label: label(i, b.from),
            detail: `${bucketName(b.from, a.step)}: ${MODES.map(m => `${t(`mode.${m}`)} ${b[m]}`).join(', ')}`,
            parts: MODES.map(m => ({value: b[m], color: s[m]})),
          }))}
        />
        <Legend items={MODES.map(m => ({label: `${t(`mode.${m}`)} ${a.byMode[m]}`, color: s[m]}))} />
      </Block>

      <Block title={t('analytics.results')} empty={!all} take={t('analytics.resultsTake', {pct: pct(a.cur.completed)})}>
        <RankBars
          items={[
            {label: t('analytics.completed'), value: a.cur.completed, text: `${a.cur.completed} (${pct(a.cur.completed)}%)`, color: s.good},
            {label: t('analytics.cancelled'), value: a.cur.cancelled, text: `${a.cur.cancelled} (${pct(a.cur.cancelled)}%)`, color: '#A1A1AA'},
            {label: t('analytics.missed'), value: a.cur.missed, text: `${a.cur.missed} (${pct(a.cur.missed)}%)`, color: s.bad},
          ]}
        />
        <AppText variant="caption" color="textSecondary" style={styles.before}>
          {t('analytics.resultsBefore', {done: a.prev.completed, cancelled: a.prev.cancelled, missed: a.prev.missed})}
        </AppText>
      </Block>

      <Block title={t('analytics.diagnoses')} empty={!a.diagnoses.length} take={t('analytics.diagnosesTake', {name: a.diagnoses[0]?.name})}>
        <RankBars items={a.diagnoses.map(d => ({label: d.name, value: d.count, text: num(d.count)}))} />
      </Block>

      <Block title={t('analytics.rx')} empty={!a.cur.issued} take={t('analytics.rxTake', {pct: a.cur.antimicrobialPct})}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="heading">{num(a.cur.issued)}</AppText>
            <AppText variant="caption" color="textSecondary">
              {t('analytics.issued')}
            </AppText>
          </View>
          <View style={styles.flex}>
            <AppText variant="heading">{a.cur.antimicrobialPct}%</AppText>
            <AppText variant="caption" color="textSecondary">
              {t('analytics.withAm')}
            </AppText>
          </View>
        </View>
        <AppText variant="caption" color="textSecondary" style={styles.before}>
          {a.prev.issued ? t('analytics.rxBefore', {n: a.prev.issued, pct: a.prev.antimicrobialPct}) : t('analytics.noBefore')}
        </AppText>
      </Block>

      <Block title={t('analytics.rating')} empty={a.cur.rating === null} take={t(a.prev.rating === null ? 'analytics.ratingTakeFirst' : 'analytics.ratingTake', {now: a.cur.rating?.toFixed(1), before: a.prev.rating?.toFixed(1)})}>
        <LineChart color="#D97706" from={1} to={5} data={a.buckets.map((b, i) => ({key: String(b.from), label: label(i, b.from), detail: b.rating === null ? `${bucketName(b.from, a.step)}: –` : `${bucketName(b.from, a.step)}: ${b.rating.toFixed(1)} ★`, value: b.rating}))} />
      </Block>

      <Block title={t('analytics.hours')} empty={!a.cur.completed} take={t('analytics.hoursTake', {from: clockHour(peak), to: clockHour(peak + 1)})}>
        <BarChart height={96} data={shown.map(({n, h}, i) => ({key: String(h), label: i % 3 === 0 ? clockHour(h) : '', detail: t('analytics.hourDetail', {hour: clockHour(h), n}), parts: [{value: n, color: s.CHAT}]}))} />
      </Block>
    </>
  );
};

export const AnalyticsScreen: React.FC = () => {
  const {t} = useTranslation();
  const [period, setPeriod] = useState<Period>(30);
  const res = useData(() => vetRepository.analytics(period), `a${period}`);
  return (
    <Screen title={t('analytics.title')} refreshing={res.refreshing} onRefresh={res.reload}>
      <PeriodTabs value={period} onChange={setPeriod} />
      <Loaded of={res} skeleton={<CardSkeletons count={3} height={220} />}>
        {a => <Charts a={a} />}
      </Loaded>
    </Screen>
  );
};

export const EarningsScreen: React.FC = () => {
  const {t} = useTranslation();
  const nav = useNav();
  const [period, setPeriod] = useState<Period>(30);
  const res = useData(async () => {
    const [a, rows] = await Promise.all([vetRepository.analytics(period), vetRepository.consults()]);
    const from = startOfDay(Date.now()) - (period - 1) * DAY;
    return {a, rows: rows.filter(r => r.consult.status === 'COMPLETED' && Date.parse(whenOf(r.consult)) >= from && Date.parse(whenOf(r.consult)) < startOfDay(Date.now()) + DAY)};
  }, `e${period}`);
  return (
    <Screen title={t('earnings.title')} refreshing={res.refreshing} onRefresh={res.reload}>
      <PeriodTabs value={period} onChange={setPeriod} />
      <Loaded of={res}>
        {({a, rows}) => (
          <>
            <Card>
              <AppText variant="label" color="textSecondary">
                {t('earnings.total')}
              </AppText>
              <AppText variant="display" adjustsFontSizeToFit numberOfLines={1} style={styles.total}>
                {money(a.cur.fees)}
              </AppText>
              <View style={styles.pills}>
                <Change cur={a.cur.fees} prev={a.prev.fees} />
                <Pill label={t('schedule.consults', {count: rows.length})} />
              </View>
            </Card>
            <Note icon={IndianRupee} text={t('earnings.note')} />
            {rows.length ? (
              <Card style={styles.list}>
                {rows.map((r, i) => (
                  <ListRow key={r.consult.id} title={r.farm.farmerName} subtitle={`${dayTime(whenOf(r.consult))} · ${t(`mode.${r.consult.mode}`)} · ${r.consult.no}`} lines={2} divider={i > 0} right={<AppText weight="700">{money(r.consult.fee)}</AppText>} onPress={() => nav.navigate('Summary', {id: r.consult.id})} />
                ))}
              </Card>
            ) : (
              <Empty icon={FileText} title={t('earnings.none')} text={t('earnings.noneText')} />
            )}
          </>
        )}
      </Loaded>
    </Screen>
  );
};

export const ReviewsScreen: React.FC = () => {
  const {t} = useTranslation();
  const res = useData(async () => (await vetRepository.consults()).filter(r => r.consult.review).sort((a, b) => Date.parse(b.consult.review?.at ?? '') - Date.parse(a.consult.review?.at ?? '')), 'reviews');
  return (
    <Screen title={t('reviews.title')} refreshing={res.refreshing} onRefresh={res.reload}>
      <Loaded of={res}>
        {rows => {
          if (!rows.length) {
            return <Empty icon={Star} title={t('reviews.none')} text={t('reviews.noneText')} />;
          }
          const stars = rows.map(r => r.consult.review?.stars ?? 0);
          const tags = new Map<string, number>();
          rows.forEach(r => r.consult.review?.tags.forEach(x => tags.set(x, (tags.get(x) ?? 0) + 1)));
          return (
            <>
              <Card>
                <View style={styles.score}>
                  <View style={styles.scoreBig}>
                    <AppText variant="display">{(stars.reduce((a, b) => a + b, 0) / stars.length).toFixed(1)}</AppText>
                    <Stars value={stars.reduce((a, b) => a + b, 0) / stars.length} />
                    <AppText variant="caption" color="textSecondary" style={styles.take}>
                      {t('reviews.count', {count: rows.length})}
                    </AppText>
                  </View>
                  <View style={styles.flex}>
                    <RankBars items={[5, 4, 3, 2, 1].map(n => ({label: `${n} ★`, value: stars.filter(x => x === n).length, text: num(stars.filter(x => x === n).length), color: '#F59E0B'}))} />
                  </View>
                </View>
                <Wrap style={styles.tagRow}>
                  {[...tags].map(([k, n]) => (
                    <Pill key={k} label={`${t(`tags.${k}`)} · ${n}`} />
                  ))}
                </Wrap>
              </Card>
              {rows.map(r => (
                <Card key={r.consult.id}>
                  <View style={styles.row}>
                    <AppText weight="700" style={styles.flex} numberOfLines={1}>
                      {r.farm.farmerName}
                    </AppText>
                    <Stars value={r.consult.review?.stars ?? 0} />
                  </View>
                  {r.consult.review?.text ? <AppText style={styles.take}>{r.consult.review.text}</AppText> : null}
                  <AppText variant="caption" color="textSecondary" style={styles.take}>
                    {date(r.consult.review?.at ?? '')} · {t(`mode.${r.consult.mode}`)}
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

const styles = StyleSheet.create({
  flex: {flex: 1},
  row: {flexDirection: 'row', gap: 12},
  pad: {paddingHorizontal: 20},
  search: {paddingHorizontal: 20, paddingBottom: 8},
  listPad: {paddingHorizontal: 20, paddingBottom: 40, flexGrow: 1},
  month: {flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 10},
  label: {marginBottom: 8},
  gap: {marginBottom: 16},
  take: {marginTop: 4},
  blockTake: {marginTop: 4, marginBottom: 12},
  before: {marginTop: 14},
  total: {marginTop: 4, marginBottom: 10},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  list: {paddingVertical: 4},
  score: {flexDirection: 'row', gap: 22, alignItems: 'center'},
  scoreBig: {alignItems: 'center'},
  tagRow: {marginTop: 16},
});
