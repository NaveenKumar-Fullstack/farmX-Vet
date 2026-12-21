import React, {useMemo, useState} from 'react';
import {FlatList, RefreshControl, ScrollView, StyleSheet, View} from 'react-native';
import {FilePlus2, FileText, FlaskConical, MapPin, MessageCircle, SearchX, TrendingUp, Users} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {isLiveRx} from '@/domain/rx';
import {useNav, useParams} from '@/navigation/navigationRef';
import {type PatientRecord, type PatientRow, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {ConsultCard, FlockCard, LabPill, RxPill} from '@/shared/components/clinical';
import {Screen} from '@/shared/components/Screen';
import {SearchBox} from '@/shared/components/SearchBox';
import {Avatar, Button, Card, CardSkeletons, Chip, Empty, KeyValue, ListRow, Loaded, Note, Pill, SectionTitle} from '@/shared/components/ui';
import {useData} from '@/shared/hooks/useData';
import {date, day, num} from '@/shared/utils/format';

const PatientCard: React.FC<{p: PatientRow}> = ({p}) => {
  const {t} = useTranslation();
  const nav = useNav();
  return (
    <Card onPress={() => nav.navigate('Patient', {farmId: p.farm.id})} label={`${p.farm.name}, ${p.farm.farmerName}${p.rising ? `, ${t('flock.rising')}` : ''}`}>
      <View style={styles.head}>
        <Avatar name={p.farm.farmerName} size={48} />
        <View style={styles.flex}>
          <AppText variant="bodyMedium" weight="700" numberOfLines={2}>
            {p.farm.name}
          </AppText>
          <AppText variant="caption" color="textSecondary" numberOfLines={2}>
            {p.farm.farmerName} · {p.farm.village}, {p.farm.district}
          </AppText>
        </View>
      </View>
      <View style={styles.pills}>
        {p.rising ? <Pill tone="error" icon={TrendingUp} label={t('flock.rising')} /> : null}
        <Pill label={t('patients.flocks', {count: p.flocks.length, birds: num(p.flocks.reduce((s, f) => s + f.count, 0))})} />
        <Pill label={t('patients.seen', {day: day(p.lastConsultAt)})} />
      </View>
    </Card>
  );
};

export const PatientsScreen: React.FC = () => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const res = useData(() => vetRepository.patients(), 'patients');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'recent' | 'risk'>('recent');
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = (res.data ?? []).filter(p => !s || `${p.farm.name} ${p.farm.farmerName} ${p.farm.village} ${p.farm.district} ${p.farm.code}`.toLowerCase().includes(s));
    return sort === 'risk' ? [...list].sort((a, b) => Number(b.rising) - Number(a.rising) || b.mortality - a.mortality) : list;
  }, [res.data, q, sort]);
  return (
    <Screen tab title={t('tabs.patients')} scroll={false}>
      <View style={styles.tools}>
        <SearchBox value={q} onChange={setQ} placeholder={t('patients.search')} />
        <View style={styles.sort}>
          <Chip label={t('patients.recent')} selected={sort === 'recent'} onPress={() => setSort('recent')} />
          <Chip label={t('patients.risk')} icon={TrendingUp} selected={sort === 'risk'} onPress={() => setSort('risk')} />
        </View>
      </View>
      <Loaded of={res} skeleton={<View style={styles.pad}><CardSkeletons count={5} height={120} /></View>}>
        {all => (
          <FlatList
            data={rows}
            keyExtractor={p => p.farm.id}
            renderItem={({item}) => <PatientCard p={item} />}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={res.refreshing} onRefresh={res.reload} colors={[colors.primary]} progressBackgroundColor={colors.surface} />}
            contentContainerStyle={styles.listPad}
            ListEmptyComponent={all.length ? <Empty icon={SearchX} title={t('states.noResults')} text={t('states.noResultsText')} action={t('common.clear')} onAction={() => setQ('')} /> : <Empty icon={Users} title={t('patients.none')} text={t('patients.noneText')} />}
            ListFooterComponent={all.length ? <Note text={t('patients.window')} /> : null}
          />
        )}
      </Loaded>
    </Screen>
  );
};

const TABS = ['overview', 'flocks', 'consults', 'rx', 'labs'] as const;
type Tab = (typeof TABS)[number];

const Record: React.FC<{p: PatientRecord; tab: Tab; setTab: (t: Tab) => void}> = ({p, tab, setTab}) => {
  const {t} = useTranslation();
  const nav = useNav();
  const inForce = p.prescriptions.filter(isLiveRx);
  const latest = p.consults[0];
  if (tab === 'flocks') {
    return <>{p.flocks.map(f => <FlockCard key={f.id} flock={f} />)}</>;
  }
  if (tab === 'consults') {
    return p.consults.length ? (
      <>
        {p.consults.map(c => {
          const flock = p.flocks.find(f => f.id === c.flockId) ?? p.flocks[0];
          const past = c.status !== 'BOOKED' && c.status !== 'ASSIGNED' && c.status !== 'IN_PROGRESS';
          return <ConsultCard key={c.id} showFarm={false} row={{consult: c, farm: p.farm, flock}} onPress={() => (past ? nav.navigate('Summary', {id: c.id}) : nav.navigate('Appointment', {id: c.id}))} />;
        })}
      </>
    ) : (
      <Empty icon={Users} title={t('history.none')} />
    );
  }
  if (tab === 'rx') {
    return p.prescriptions.length ? (
      <Card style={styles.list}>
        {p.prescriptions.map((r, i) => (
          <ListRow key={r.id} icon={FileText} tone="info" title={r.diagnosis || t('rx.noDiagnosis')} subtitle={`${r.no} · ${date(r.createdAt)}`} divider={i > 0} right={<RxPill status={r.status} />} onPress={() => (r.status === 'DRAFT' ? nav.navigate('RxBuilder', {draftId: r.id}) : nav.navigate('RxDetail', {id: r.id}))} />
        ))}
      </Card>
    ) : (
      <Empty icon={FileText} title={t('rx.none')} text={t('rx.noneText')} />
    );
  }
  if (tab === 'labs') {
    return p.labs.length ? (
      <Card style={styles.list}>
        {p.labs.map((l, i) => (
          <ListRow key={l.id} icon={FlaskConical} tone="info" title={l.no} subtitle={date(l.requestedAt)} divider={i > 0} right={<LabPill status={l.status} />} onPress={() => nav.navigate('LabDetail', {id: l.id})} />
        ))}
      </Card>
    ) : (
      <Empty icon={FlaskConical} title={t('labs.none')} text={t('labs.noneText')} />
    );
  }
  return (
    <>
      {p.rising ? <Note tone="error" icon={TrendingUp} text={`${t('flock.rising')}. ${t('flock.risingText', {pct: p.mortality.toFixed(1)})}`} action={t('patients.seeFlocks')} onAction={() => setTab('flocks')} /> : null}
      <Card style={styles.list}>
        <KeyValue k={t('patients.code')} v={p.farm.code} />
        <KeyValue k={t('patients.place')} v={`${p.farm.village}, ${p.farm.district}, ${p.farm.state}`} divider />
        <KeyValue k={t('patients.keeps')} v={p.farm.productionTypes.map(b => t(`bird.${b}`)).join(', ')} divider />
        <KeyValue k={t('patients.birds')} v={num(p.flocks.reduce((s, f) => s + f.count, 0))} divider />
        <KeyValue k={t('patients.consultCount')} v={num(p.consults.filter(c => c.status === 'COMPLETED').length)} divider />
      </Card>
      {latest ? (
        <>
          <SectionTitle title={t('patients.last')} action={t('common.seeAll')} onAction={() => setTab('consults')} />
          <ConsultCard showFarm={false} row={{consult: latest, farm: p.farm, flock: p.flocks[0]}} onPress={() => nav.navigate('Appointment', {id: latest.id})} />
        </>
      ) : null}
      <SectionTitle title={t('room.rxInForce')} action={t('common.seeAll')} onAction={() => setTab('rx')} />
      <Card style={styles.list}>{inForce.length ? inForce.slice(0, 3).map((r, i) => <ListRow key={r.id} icon={FileText} tone="info" title={r.diagnosis} subtitle={r.no} divider={i > 0} onPress={() => nav.navigate('RxDetail', {id: r.id})} />) : <ListRow icon={FileText} title={t('room.noRx')} />}</Card>
    </>
  );
};

export const PatientScreen: React.FC = () => {
  const {farmId} = useParams<'Patient'>();
  const {t} = useTranslation();
  const nav = useNav();
  const [tab, setTab] = useState<Tab>('overview');
  const res = useData(() => vetRepository.patient(farmId), farmId);
  const p = res.data;
  return (
    <Screen
      title={t('patients.record')}
      refreshing={res.refreshing}
      onRefresh={res.reload}
      slimFooter
      footer={
        p ? (
          <View style={styles.actions}>
            <Button small kind="soft" icon={MessageCircle} title={t('patients.message')} onPress={() => nav.navigate('Chat', {farmId})} style={styles.flex} />
            <Button small kind="soft" icon={FlaskConical} title={t('patients.lab')} onPress={() => nav.navigate('LabRequest', {farmId})} style={styles.flex} />
            <Button small icon={FilePlus2} title={t('patients.rx')} onPress={() => nav.navigate('RxBuilder', {farmId})} style={styles.flex} />
          </View>
        ) : undefined
      }>
      <Loaded of={res}>
        {d => (
          <>
            <View style={styles.hero}>
              <Avatar name={d.farm.farmerName} size={60} />
              <View style={styles.flex}>
                <AppText variant="title" weight="700">
                  {d.farm.farmerName}
                </AppText>
                <AppText color="textSecondary">{d.farm.name}</AppText>
                <View style={styles.place}>
                  <MapPin size={13} color="#71717A" />
                  <AppText variant="caption" color="textSecondary">
                    {d.farm.village}, {d.farm.district}
                  </AppText>
                </View>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={styles.tabsBox}>
              {TABS.map(x => (
                <Chip key={x} label={t(`patients.tab.${x}`)} selected={tab === x} onPress={() => setTab(x)} />
              ))}
            </ScrollView>
            <Record p={d} tab={tab} setTab={setTab} />
          </>
        )}
      </Loaded>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  pad: {paddingHorizontal: 20},
  tools: {paddingHorizontal: 20, paddingBottom: 12, gap: 10},
  sort: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  listPad: {paddingHorizontal: 20, paddingBottom: 16, flexGrow: 1},
  head: {flexDirection: 'row', alignItems: 'center', gap: 12},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12},
  hero: {flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14},
  place: {flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3},
  tabsBox: {marginHorizontal: -20, marginBottom: 14, flexGrow: 0},
  tabs: {gap: 8, paddingHorizontal: 20},
  list: {paddingVertical: 4},
  actions: {flexDirection: 'row', gap: 8, marginHorizontal: -6},
});
