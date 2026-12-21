import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, Vibration, View} from 'react-native';
import Animated, {FadeInRight} from 'react-native-reanimated';
import {CheckCircle2, ClipboardCopy, Minus, Pill as PillIcon, Plus, Save, ScrollText, ShieldAlert, ShieldCheck} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {basicsProblem, birdsOf, type DraftProblem, givesEggs, holdsOk, isAntimicrobial, itemsProblem, quantityOf, warningKey, warningsOf} from '@/domain/rx';
import type {Farm, Flock, Medicine, OutsideRx, Prescription, RxDraft, RxItem, RxTemplate, Vet} from '@/domain/types';
import {IdentitySheet} from '@/modules/auth/lockScreens';
import {useNav, useParams} from '@/navigation/navigationRef';
import {vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {Screen} from '@/shared/components/Screen';
import {Confirm, Sheet} from '@/shared/components/Sheet';
import {toast} from '@/shared/components/toast/toast';
import {Button, Card, Empty, Field, IconButton, ListRow, Loaded, Note, Pill, Press, SectionTitle, Toggle} from '@/shared/components/ui';
import {useAction, useData} from '@/shared/hooks/useData';
import {num, toNumber} from '@/shared/utils/format';
import {useSession} from '@/store/sessionStore';
import {ItemSheet, MedicineSheet} from './ItemSheet';
import {RxDocument} from './RxDocument';

interface Context {
  draft: RxDraft;
  farm: Farm;
  flocks: Flock[];
  meds: Medicine[];
  templates: RxTemplate[];
  others: Prescription[];
  vet: Vet;
  outside?: OutsideRx;
}

type Params = {draftId?: string; farmId?: string; consultId?: string; outsideId?: string; supersedesId?: string};
const asDraft = ({id, farmId, consultId, outsideId, supersedesId, diagnosis, flocks, validDays, items, notes, repeat, reasons}: RxDraft): RxDraft => ({id, farmId, consultId, outsideId, supersedesId, diagnosis, flocks, validDays, items, notes, repeat, reasons});

/** Collects what the builder starts from: a draft, a consult, an outside prescription or one to replace. */
const load = async (p: Params): Promise<Context> => {
  const [meds, templates, all, vet, outsides] = await Promise.all([vetRepository.medicines(), vetRepository.templates(), vetRepository.prescriptions(), vetRepository.me(), p.outsideId ? vetRepository.outside() : Promise.resolve([])]);
  const from = all.find(r => r.rx.id === (p.draftId ?? p.supersedesId))?.rx;
  const outside = outsides.find(o => o.outside.id === (p.outsideId ?? from?.outsideId))?.outside;
  const farmId = from?.farmId ?? outside?.farmId ?? p.farmId ?? '';
  const [patient, consult] = await Promise.all([vetRepository.patient(farmId), p.consultId ? vetRepository.consult(p.consultId) : null]);
  const first = patient.flocks.find(f => f.id === (consult?.flock.id ?? outside?.flockId)) ?? patient.flocks[0];
  const draft: RxDraft = from
    ? {...asDraft(from), id: p.draftId, ...(p.supersedesId ? {supersedesId: p.supersedesId, reasons: {}} : {})}
    : {farmId, consultId: p.consultId, outsideId: p.outsideId, diagnosis: consult?.consult.notes.provisionalDiagnosis ?? '', flocks: first ? [{flockId: first.id, affected: first.count}] : [], validDays: 30, items: [], notes: outside?.medicines.length ? outside.medicines.join('\n') : undefined, reasons: {}};
  return {draft, farm: patient.farm, flocks: patient.flocks, meds, templates, others: all.map(r => r.rx).filter(r => r.farmId === farmId && r.id !== p.draftId), vet, outside};
};

const Steps: React.FC<{step: number; onGo: (i: number) => void; reach: number}> = ({step, onGo, reach}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  return (
    <View style={styles.steps}>
      {[0, 1, 2, 3].map(i => (
        <View key={i} style={styles.flex}>
          <Press onPress={() => onGo(i)} disabled={i > reach} role="tab" selected={i === step} label={t(`rx.steps.${i}`)} style={styles.step}>
            <View style={[styles.stepBar, {backgroundColor: i <= step ? colors.primary : colors.borderStrong}]} />
            <AppText variant="caption" weight={i === step ? '700' : '500'} color={i === step ? 'textPrimary' : 'textSecondary'} numberOfLines={1} align="center" maxFontSizeMultiplier={1.15}>
              {t(`rx.steps.${i}`)}
            </AppText>
          </Press>
        </View>
      ))}
    </View>
  );
};

const Basics: React.FC<{d: RxDraft; put: (p: Partial<RxDraft>) => void; ctx: Context; problem: DraftProblem | null}> = ({d, put, ctx, problem}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const [templates, setTemplates] = useState(false);
  return (
    <>
      {ctx.outside ? (
        <Note icon={ScrollText} text={t('rx.fromOutside', {by: ctx.outside.issuedBy, list: ctx.outside.medicines.join(', ') || '–'})} />
      ) : d.supersedesId ? (
        <Note text={t('rx.replaces', {no: ctx.others.find(o => o.id === d.supersedesId)?.no ?? ''})} />
      ) : null}
      <Button title={t('rx.useTemplate')} icon={ClipboardCopy} kind="soft" small onPress={() => setTemplates(true)} style={styles.field} />
      <Field label={t('rx.diagnosis')} value={d.diagnosis} onChangeText={diagnosis => put({diagnosis})} error={problem === 'diagnosis' ? t('rx.problem.diagnosis') : null} style={styles.field} testID="rx-diagnosis" />
      <AppText variant="label" color="textSecondary" style={styles.label}>
        {t('rx.flocksTreated')}
      </AppText>
      {ctx.flocks.map(f => {
        const on = d.flocks.find(x => x.flockId === f.id);
        const over = !!on && (on.affected > f.count || on.affected < 1);
        return (
          <Card key={f.id} style={on && {borderColor: colors.primary, borderWidth: 1}}>
            <Press role="checkbox" selected={!!on} label={`${f.shed}, ${t(`bird.${f.birdType}`)}`} onPress={() => put({flocks: on ? d.flocks.filter(x => x.flockId !== f.id) : [...d.flocks, {flockId: f.id, affected: f.count}]})} style={styles.flock}>
              <CheckCircle2 size={22} color={on ? colors.primary : colors.borderStrong} />
              <View style={styles.flex}>
                <AppText variant="bodyMedium" weight="700">
                  {f.shed} · {t(`bird.${f.birdType}`)}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  {t('rx.alive', {n: num(f.count)})}
                </AppText>
              </View>
            </Press>
            {on ? (
              <Field
                label={t('rx.affected')}
                keyboardType="number-pad"
                value={on.affected ? String(on.affected) : ''}
                onChangeText={v => put({flocks: d.flocks.map(x => (x.flockId === f.id ? {...x, affected: Math.floor(toNumber(v))} : x))})}
                error={over ? t('rx.problem.affected', {n: num(f.count)}) : null}
                style={styles.affected}
              />
            ) : null}
          </Card>
        );
      })}
      {problem === 'flocks' ? <Note tone="error" text={t('rx.problem.flocks')} /> : null}
      <Field label={t('rx.validFor')} keyboardType="number-pad" value={d.validDays ? String(d.validDays) : ''} onChangeText={v => put({validDays: Math.floor(toNumber(v))})} suffix={t('rx.daysShort')} hint={t('rx.validHint')} error={problem === 'validity' ? t('rx.problem.validity') : null} />
      <Sheet open={templates} onClose={() => setTemplates(false)} title={t('rx.templates')}>
        {ctx.templates.map((x, i) => (
          <ListRow
            key={x.id}
            icon={ClipboardCopy}
            title={x.name}
            subtitle={x.items.map(it => ctx.meds.find(m => m.id === it.medicineId)?.name).join(', ')}
            lines={2}
            divider={i > 0}
            onPress={() => {
              put({diagnosis: d.diagnosis || x.diagnosis, items: x.items, reasons: {}});
              setTemplates(false);
              toast.success(t('rx.templateUsed'));
            }}
          />
        ))}
      </Sheet>
    </>
  );
};

const Medicines: React.FC<{d: RxDraft; put: (p: Partial<RxDraft>) => void; ctx: Context; byId: Map<string, Medicine>}> = ({d, put, ctx, byId}) => {
  const {t} = useTranslation();
  const [choose, setChoose] = useState(false);
  const [edit, setEdit] = useState<{item: RxItem; index: number | null} | null>(null);
  const birds = birdsOf(d);
  const chosen = ctx.flocks.filter(f => d.flocks.some(x => x.flockId === f.id));
  const laying = givesEggs(chosen);
  const fresh = (m: Medicine): RxItem => ({medicineId: m.id, ...m.defaults, avgWeightKg: chosen[0]?.avgWeightKg});
  return (
    <>
      {d.items.length ? (
        d.items.map((i, n) => {
          const m = byId.get(i.medicineId);
          if (!m) {
            return null;
          }
          const q = quantityOf(i, m, birds);
          const held = holdsOk(m, i, laying);
          return (
            <Card key={`${i.medicineId}${n}`} onPress={() => setEdit({item: i, index: n})} label={`${m.name}, ${t('common.edit')}`} testID={`rx-item-${n}`}>
              <View style={styles.itemHead}>
                <PillIcon size={18} color="#E83200" />
                <AppText variant="bodyMedium" weight="700" style={styles.flex}>
                  {m.name}
                </AppText>
                {m.antimicrobial ? <Pill tone="warning" icon={ShieldAlert} label={t('rx.amShort')} /> : null}
              </View>
              <AppText variant="label" weight="400" style={styles.itemLine}>
                {num(i.dose, 3)} {t(`unit.${i.doseUnit}`)} · {t(`route.${i.route}`)} · {t(`freq.${i.frequency}`)} · {t('time.days', {count: i.days})}
              </AppText>
              <AppText variant="label" color={q.ok && held ? 'textSecondary' : 'error'} style={styles.itemLine}>
                {!q.ok ? t('rx.tapToComplete') : !held ? t('rx.tapWithdrawal') : t('rx.quantityLine', {qty: num(q.qty, 1), unit: t(`pack.${m.pack.unit}`), packs: q.packs, size: num(m.pack.size)})}
              </AppText>
            </Card>
          );
        })
      ) : (
        <Empty icon={PillIcon} title={t('rx.noMedicines')} text={t('rx.noMedicinesText')} />
      )}
      {d.items.length < 12 ? <Button title={t('rx.addMedicine')} icon={Plus} kind={d.items.length ? 'soft' : 'primary'} onPress={() => setChoose(true)} testID="add-medicine" /> : null}

      <SectionTitle title={t('rx.repeat')} />
      <Card>
        <View style={styles.repeatHead}>
          <AppText variant="label" weight="400" color="textSecondary" style={styles.flex}>
            {t('rx.repeatText')}
          </AppText>
          <Toggle label={t('rx.repeat')} value={!!d.repeat} onChange={on => put({repeat: on ? {everyDays: 30, cycles: 2} : undefined})} />
        </View>
        {d.repeat ? (
          <View style={styles.repeatRow}>
            {(['everyDays', 'cycles'] as const).map(k => {
              const v = d.repeat?.[k] ?? 2;
              const [min, max, step] = k === 'cycles' ? [2, 12, 1] : [1, 90, 1];
              const set = (n: number) => d.repeat && put({repeat: {...d.repeat, [k]: Math.max(min, Math.min(max, n))}});
              return (
                <View key={k} style={styles.flex}>
                  <AppText variant="caption" color="textSecondary" align="center">
                    {t(`rx.${k}`)}
                  </AppText>
                  <View style={styles.stepper}>
                    <IconButton icon={Minus} label={`${t(`rx.${k}`)} −`} disabled={v <= min} onPress={() => set(v - step)} />
                    <AppText variant="subtitle" weight="700">
                      {v}
                    </AppText>
                    <IconButton icon={Plus} label={`${t(`rx.${k}`)} +`} disabled={v >= max} onPress={() => set(v + step)} />
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
      </Card>
      <Field label={t('rx.notes')} optional value={d.notes ?? ''} onChangeText={notes => put({notes: notes || undefined})} multiline maxLength={500} />

      <MedicineSheet
        open={choose}
        onClose={() => setChoose(false)}
        meds={ctx.meds}
        onPick={m => {
          setChoose(false);
          // One sheet closes before the next opens.
          setTimeout(() => setEdit({item: fresh(m), index: null}), 260);
        }}
      />
      <ItemSheet
        item={edit?.item ?? null}
        medicine={edit ? byId.get(edit.item.medicineId) : undefined}
        birds={birds}
        laying={laying}
        onClose={() => setEdit(null)}
        onSave={i => {
          put({items: edit?.index === null ? [...d.items, i] : d.items.map((x, n) => (n === edit?.index ? i : x))});
          setEdit(null);
        }}
        onRemove={
          edit && edit.index !== null
            ? () => {
                put({items: d.items.filter((_, n) => n !== edit.index)});
                setEdit(null);
              }
            : undefined
        }
      />
    </>
  );
};

const Safety: React.FC<{d: RxDraft; put: (p: Partial<RxDraft>) => void; ctx: Context; byId: Map<string, Medicine>; toMedicines: () => void}> = ({d, put, ctx, byId, toMedicines}) => {
  const {t} = useTranslation();
  const list = warningsOf(d, byId, ctx.flocks, ctx.others);
  return (
    <>
      {isAntimicrobial(d.items, byId) ? <Note tone="warning" icon={ShieldAlert} text={t('rx.antimicrobialText')} /> : null}
      {list.length ? (
        <>
          <AppText color="textSecondary" style={styles.field}>
            {t('rx.safetyText')}
          </AppText>
          {list.map(w => {
            const key = warningKey(w);
            const reason = d.reasons[key] ?? '';
            return (
              <Card key={key}>
                <Pill tone={w.type === 'INTERACTION' ? 'error' : 'warning'} icon={ShieldAlert} label={t(`rx.warning.${w.type}.title`)} />
                <AppText style={styles.warnText}>{t(`rx.warning.${w.type}.text`, {medicine: w.medicine, other: w.other})}</AppText>
                <Field label={t('rx.reason')} value={reason} onChangeText={v => put({reasons: {...d.reasons, [key]: v}})} multiline hint={reason.trim().length < 5 ? t('rx.reasonHint') : undefined} />
                <Button title={t('rx.changeMedicine')} kind="ghost" small onPress={toMedicines} style={styles.change} />
              </Card>
            );
          })}
        </>
      ) : (
        <Empty icon={ShieldCheck} title={t('rx.safe')} text={t('rx.safeText')} />
      )}
      <Note text={t('rx.sampleRules')} />
    </>
  );
};

const Builder: React.FC<{ctx: Context}> = ({ctx}) => {
  const {t} = useTranslation();
  const nav = useNav();
  const {busy, run} = useAction();
  const locked = useSession(s => s.lockEnabled);
  const [d, setD] = useState(ctx.draft);
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [sign, setSign] = useState(false);
  const [leave, setLeave] = useState(false);
  const first = useRef(JSON.stringify(ctx.draft));
  const dirty = JSON.stringify(d) !== first.current;
  const left = useRef(false);
  const byId = new Map(ctx.meds.map(m => [m.id, m]));
  const put = (p: Partial<RxDraft>) => setD(x => ({...x, ...p}));

  const basics = basicsProblem(d, ctx.flocks);
  const items = itemsProblem(d, byId, ctx.flocks);
  const open = warningsOf(d, byId, ctx.flocks, ctx.others).filter(w => (d.reasons[warningKey(w)] ?? '').trim().length < 5).length;
  const reach = basics ? 0 : items ? 1 : open ? 2 : 3;

  useEffect(
    () =>
      nav.addListener('beforeRemove', e => {
        if (dirty && !left.current) {
          e.preventDefault();
          setLeave(true);
        }
      }),
    [nav, dirty],
  );
  const go = () => {
    left.current = true;
    nav.goBack();
  };
  const saveDraft = async () => {
    if (await run(() => vetRepository.saveDraft(d))) {
      toast.success(t('rx.draftSaved'));
      go();
    }
  };
  const issue = () =>
    run(async () => {
      const id = await vetRepository.issue(d);
      setSign(false);
      Vibration.vibrate(30);
      left.current = true;
      nav.replace('RxDetail', {id, justSigned: true});
    });
  const next = () => {
    if (step < reach) {
      setTried(false);
      setStep(step + 1);
    } else {
      setTried(true);
      toast.warning(t(step === 0 ? `rx.problem.${basics}` : step === 1 ? `rx.problem.${items}` : 'rx.problem.reasons', {n: ''}));
    }
  };
  return (
    <Screen
      title={t(d.supersedesId ? 'rx.replaceTitle' : 'rx.newTitle')}
      subtitle={ctx.farm.name}
      onBack={() => (step ? setStep(step - 1) : nav.goBack())}
      right={<IconButton icon={Save} label={t('rx.saveDraft')} disabled={busy} onPress={saveDraft} />}
      footer={step < 3 ? <Button title={t('common.next')} onPress={next} testID="rx-next" /> : <Button title={t('rx.sign')} icon={ShieldCheck} loading={busy && !sign} onPress={() => setSign(true)} testID="rx-sign" />}>
      <Steps step={step} onGo={setStep} reach={reach} />
      <Animated.View key={step} entering={FadeInRight.duration(220)}>
        {step === 0 ? (
          <Basics d={d} put={put} ctx={ctx} problem={tried ? basics : null} />
        ) : step === 1 ? (
          <Medicines d={d} put={put} ctx={ctx} byId={byId} />
        ) : step === 2 ? (
          <Safety d={d} put={put} ctx={ctx} byId={byId} toMedicines={() => setStep(1)} />
        ) : (
          <>
            <AppText color="textSecondary" style={styles.field}>
              {t('rx.reviewText')}
            </AppText>
            <RxDocument rx={d} farm={ctx.farm} flocks={ctx.flocks} meds={byId} vet={ctx.vet} />
          </>
        )}
      </Animated.View>
      {locked ? (
        <IdentitySheet open={sign} onClose={() => setSign(false)} title={t('rx.signTitle')} onOk={issue} />
      ) : (
        <Confirm open={sign} onClose={() => setSign(false)} title={t('rx.signTitle')} text={t('rx.signNoLock')} action={t('rx.sign')} busy={busy} onConfirm={issue} />
      )}
      <Sheet
        open={leave}
        onClose={() => setLeave(false)}
        title={t('rx.leaveTitle')}
        footer={
          <View style={styles.buttons}>
            <Button title={t('rx.saveDraft')} loading={busy} onPress={saveDraft} />
            <Button title={t('rx.discard')} kind="outline" onPress={go} />
          </View>
        }>
        <AppText color="textSecondary">{t('rx.leaveText')}</AppText>
      </Sheet>
    </Screen>
  );
};

/** Also lets the vet choose the farm when the builder is opened from a list. */
export const BuilderScreen: React.FC = () => {
  const params = useParams<'RxBuilder'>();
  const {t} = useTranslation();
  const [farmId, setFarmId] = useState(params.farmId);
  const ready = !!(farmId || params.draftId || params.outsideId || params.supersedesId);
  return ready ? <LoadBuilder {...params} farmId={farmId} /> : <ChooseFarm title={t('rx.newTitle')} onPick={setFarmId} />;
};

const LoadBuilder: React.FC<Params> = p => {
  const {t} = useTranslation();
  // Loaded once: the sample server must not swap the form under the vet's fingers.
  const kept = useRef<Promise<Context>>();
  const res = useData(() => {
    if (!kept.current) {
      const job = load(p);
      kept.current = job;
      job.catch(() => {
        kept.current = undefined;
      });
    }
    return kept.current ?? load(p);
  }, 'builder');
  return res.data ? (
    <Builder ctx={res.data} />
  ) : (
    <Screen title={t('rx.newTitle')}>
      <Loaded of={res}>{() => null}</Loaded>
    </Screen>
  );
};

const ChooseFarm: React.FC<{title: string; onPick: (id: string) => void}> = ({title, onPick}) => {
  const {t} = useTranslation();
  const res = useData(() => vetRepository.patients(), 'choose');
  return (
    <Screen title={title} subtitle={t('rx.chooseFarm')}>
      <Loaded of={res}>
        {list => (
          <Card style={styles.list}>
            {list.map((p, i) => (
              <ListRow key={p.farm.id} title={p.farm.name} subtitle={`${p.farm.farmerName} · ${p.farm.district}`} divider={i > 0} onPress={() => onPick(p.farm.id)} />
            ))}
          </Card>
        )}
      </Loaded>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  list: {paddingVertical: 4},
  steps: {flexDirection: 'row', gap: 6, marginBottom: 16},
  step: {gap: 7, minHeight: 44, justifyContent: 'center'},
  stepBar: {height: 5, borderRadius: 3},
  field: {marginBottom: 16},
  label: {marginBottom: 8},
  flock: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44},
  affected: {marginTop: 12},
  itemHead: {flexDirection: 'row', alignItems: 'center', gap: 10},
  itemLine: {marginTop: 6},
  repeatHead: {flexDirection: 'row', alignItems: 'center', gap: 12},
  repeatRow: {flexDirection: 'row', marginTop: 14},
  stepper: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  warnText: {marginVertical: 12},
  change: {marginTop: 6, alignSelf: 'flex-start'},
  buttons: {gap: 10},
});
