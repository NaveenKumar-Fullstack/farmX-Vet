import React, {useEffect, useRef, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {type Nav, useNav, useParams} from '@/navigation/navigationRef';
import {Screen} from '@/shared/components/Screen';
import * as C from '@/vetcore/cases/store';
import {feed, goTab, openCheck, optimise, sections, solved, TABS} from '@/vetcore/feed/store';
import * as V from '@/vetcore/vaccine/store';
import {Bar, Btn, Chip, Col, Empty, Grow, Icon, Pill, Row, SampleTag, Seg, Sheet, T} from '@/vetkit';
import {tr} from '@/vetkit/tr';
import {CaseLists} from '@/vetviews/cases/finish';
import {RequestView} from '@/vetviews/cases/record';
import {firstDraft, type Step, stepsOf} from '@/vetviews/cases/steps';
import {FeedView} from '@/vetviews/feed';
import {Decide, LiveBar} from '@/vetviews/feed/result';
import {FlockCard, Gallery, Inbox, KycCard, PlaceCard, SummaryCard, VetCard} from '@/vetviews/vaccine/flock';
import {Actions, Review, Timeline} from '@/vetviews/vaccine/schedule';

/* ── Feed lab ── */
/** In a row, so it sits in the middle of the title bar. */
const tag = (
  <Row>
    <SampleTag />
  </Row>
);

export const FeedLabScreen: React.FC = () => {
  const s = feed.use();
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const i = TABS.findIndex(([k]) => k === s.tab);
  const done = sections();
  const strip = useRef<ScrollView>(null);
  const run = () => {
    setBusy(true);
    // Lets the spinner draw before the solver takes the thread.
    setTimeout(() => {
      optimise();
      setBusy(false);
    }, 30);
  };
  return (
    // A new key for each tab, so every tab opens from its top.
    <Screen
      key={s.tab}
      title={tr('Feed lab')}
      subtitle={`${s.f.name || tr('New formula')} · ${s.f.farm}`}
      right={tag}
      footer={
        <Row>
          <Btn t="Steps" icon="ClipboardList" full onPress={() => setMenu(true)} />
          {s.tab === 'result' || s.tab === 'quick' || s.tab === 'library' ? solved() ? <Btn t="Optimise again" kind="pri" icon="Zap" full busy={busy} onPress={run} /> : <Btn t="Check and decide" kind="pri" icon="Zap" full onPress={openCheck} /> : <Btn t="Optimise" kind="pri" icon="Zap" full busy={busy} onPress={run} />}
        </Row>
      }>
      <Col gap={12}>
        <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.strip} style={styles.bleed}>
          {TABS.map(([k, t]) => (
            <View key={k} onLayout={k === s.tab ? e => strip.current?.scrollTo({x: Math.max(0, e.nativeEvent.layout.x - 90), animated: false}) : undefined}>
              <Chip t={t} on={k === s.tab} onPress={() => goTab(k)} />
            </View>
          ))}
        </ScrollView>
        <LiveBar />
        <FeedView key={s.tab} />
        {i < TABS.length - 1 ? <Btn t={`Next: ${TABS[i + 1][1]}`} onPress={() => goTab(TABS[i + 1][0])} /> : null}
      </Col>
      <Decide />
      <Sheet open={menu} title="Steps" onClose={() => setMenu(false)}>
        {done.map(({id: k, name, value, tone}) => (
          <Row key={k} between>
            <Grow>
              <T k="b">{name}</T>
            </Grow>
            <Pill t={value} tone={tone} />
            <Btn
              t={k === s.tab ? 'Here' : 'Open'}
              sm
              disabled={k === s.tab}
              onPress={() => {
                setMenu(false);
                goTab(k);
              }}
            />
          </Row>
        ))}
      </Sheet>
    </Screen>
  );
};

/* ── Case reports ── */
export const CaseReportsScreen: React.FC = () => {
  const nav = useNav();
  return (
    <Screen title={tr('Case reports')} right={tag}>
      <CaseLists onRequest={req => nav.navigate('CaseRequest', {req})} onCase={id => nav.navigate('CaseReport', {id})} />
    </Screen>
  );
};
export const CaseRequestScreen: React.FC = () => {
  const nav = useNav();
  const {req} = useParams<'CaseRequest'>();
  C.caseStore.use();
  const r = C.requestOf(req);
  const at = C.caseFor(req);
  return (
    <Screen title={tr('Farm visit request')} subtitle={r.farm} right={tag} footer={<Btn t={at ? 'Open case report' : 'Start case report'} kind="pri" icon="ClipboardList" onPress={() => nav.navigate('CaseReport', {id: C.openCaseFor(req)})} />}>
      <RequestView r={r} />
    </Screen>
  );
};

/** One step on each screen. Back and Next stay at the bottom; the arrow at the top leaves the report. */
export const CaseReportScreen: React.FC = () => {
  const nav = useNav();
  const {id} = useParams<'CaseReport'>();
  C.caseStore.use();
  const c = C.findCase(id);
  return c ? (
    <CaseFlow c={c} nav={nav} />
  ) : (
    <Screen title={tr('Case reports')}>
      <Empty icon="FolderOpen" title="Report not found" t="Open it again from the list." />
    </Screen>
  );
};
const CaseFlow: React.FC<{c: C.CaseDoc; nav: Nav}> = ({c, nav}) => {
  const [draft, setDraft] = useState(() => firstDraft(c));
  const [menu, setMenu] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const steps = stepsOf(c, draft, p => alive.current && setDraft(d => ({...d, ...p})));
  const found = steps.findIndex(s => s.id === c.step);
  // A step can go away, for example when a body system is taken off again.
  const i = Math.max(0, found);
  const step = steps[i];
  const to = (s?: Step) => (s ? C.setStep(c.id, s.id) : nav.goBack());
  const next = () => {
    if (!c.signed) {
      step.go?.();
    }
    // Reading a document can add steps, so the list is made again before moving.
    const fresh = stepsOf(C.findCase(c.id) as C.CaseDoc, draft, () => undefined);
    to(fresh[fresh.findIndex(s => s.id === step.id) + 1]);
  };
  const last = i === steps.length - 1;
  const r = C.requestOf(c.req);
  const st = C.status(c);
  const jump = (sec: C.SectionId) => {
    setMenu(false);
    to(steps.find(s => s.sec === sec));
  };
  return (
    <Screen
      key={step.id}
      title={tr(step.title)}
      subtitle={step.kicker}
      right={<Btn t="Steps" sm kind="gh" onPress={() => setMenu(true)} />}
      footer={
        <Row>
          <Btn t="Back" full onPress={() => (i ? to(steps[i - 1]) : nav.goBack())} />
          {step.skip ? <Btn t="Skip" full kind="gh" onPress={() => to(steps.slice(i + 1).find(s => !s.skip))} /> : null}
          <Btn t={step.next} kind="pri" full disabled={step.stop} onPress={last ? () => nav.goBack() : next} />
        </Row>
      }>
      <Col gap={14}>
        <Row between>
          <T k="xs">{`${r.farm} · ${r.shed}`}</T>
          <SampleTag />
        </Row>
        <Row>
          <Bar v={((i + 1) / steps.length) * 100} tone="ok" />
        </Row>
        {step.id === 'dx' || step.id === 'kpi' || step.id === 'kyc' ? null : c.signed ? <Pill t="Signed and locked" tone="ok" icon="Lock" /> : null}
        <View key={step.id}>{step.El}</View>
      </Col>
      <Sheet open={menu} title="Case report" sub={c.id} onClose={() => setMenu(false)}>
        {C.SECTIONS.map(([k, t]) => (
          <Row key={k} between>
            <Row>
              <Icon n={st[k].done ? 'CheckCircle2' : 'Minus'} c={st[k].done ? 'ok' : 'mut'} />
              <T k="b">{`${k} · ${t}`}</T>
            </Row>
            {st[k].t === 'Skipped' ? <Pill t="Skipped" /> : steps.some(s => s.sec === k) ? <Btn t={`${st[k].t}`} sm onPress={() => jump(k)} /> : <Pill t="Open" />}
          </Row>
        ))}
        {c.signed ? null : (
          <Btn
            t="Start again with an empty report"
            sm
            icon="RefreshCw"
            onPress={() => {
              C.restartCase(c.id);
              setDraft({kind: '', file: '', how: '', busy: false});
              setMenu(false);
            }}
          />
        )}
      </Sheet>
    </Screen>
  );
};

/* ── Vaccination ── */
export const VaccinationScreen: React.FC = () => {
  const nav = useNav();
  const [tab, setTab] = useState('inbox');
  const open = (id: string) => nav.navigate('VaccineSchedule', {id});
  return (
    <Screen title={tr('Vaccination')} right={tag}>
      <Col gap={14}>
        <Seg
          v={tab}
          opts={[
            ['inbox', 'Inbox'],
            ['gallery', 'Gallery'],
          ]}
          onChange={setTab}
        />
        {tab === 'inbox' ? <Inbox onOpen={open} /> : <Gallery onOpen={open} />}
      </Col>
    </Screen>
  );
};
export const VaccineScheduleScreen: React.FC = () => {
  const {id} = useParams<'VaccineSchedule'>();
  V.vaxStore.use();
  const s = V.find(id);
  // A new schedule starts with the farm details; one with vaccines opens on them.
  const [tab, setTab] = useState(s?.rows.length ? 'schedule' : 'flock');
  if (!s) {
    return (
      <Screen title={tr('Vaccination')}>
        <Empty icon="FolderOpen" title="Schedule not found" t="It may have been deleted." />
      </Screen>
    );
  }
  return (
    <Screen key={tab} title={s.kyc.farm} subtitle={s.link?.id ?? s.flock.shed} right={tag} footer={tab === 'flock' ? <Btn t="Next: schedule" kind="pri" onPress={() => setTab('schedule')} /> : <Actions s={s} />}>
      <Col gap={12}>
        <Seg
          v={tab}
          opts={[
            ['flock', 'Flock'],
            ['schedule', 'Schedule'],
            ['review', 'AI review'],
          ]}
          onChange={setTab}
        />
        {tab === 'flock' ? (
          <>
            <KycCard s={s} />
            <FlockCard s={s} />
            <PlaceCard s={s} />
            <VetCard />
          </>
        ) : tab === 'schedule' ? (
          <>
            <SummaryCard s={s} />
            <Timeline s={s} />
          </>
        ) : (
          <Review s={s} />
        )}
      </Col>
    </Screen>
  );
};

const styles = StyleSheet.create({
  strip: {gap: 8, paddingHorizontal: 16},
  bleed: {marginHorizontal: -16},
});
