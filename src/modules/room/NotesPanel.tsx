import React, {useCallback, useEffect, useRef, useState} from 'react';
import {StyleSheet, Vibration, View} from 'react-native';
import {CalendarPlus, CheckCircle2, CloudOff, Eye, Lock, PenLine, Plus, X} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {LIMITS, notesComplete, notesDueHours} from '@/domain/consult';
import type {FollowUp, FollowUpType, Notes, NotesInput} from '@/domain/types';
import {type ConsultRow, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {DatePicker} from '@/shared/components/DatePicker';
import {Confirm, Sheet} from '@/shared/components/Sheet';
import {toast} from '@/shared/components/toast/toast';
import {Button, Card, Chip, Field, IconButton, ListRow, Note, Pill, Press, SectionTitle, useTone, Wrap} from '@/shared/components/ui';
import {toAppError, useAction} from '@/shared/hooks/useData';
import {date, dayTime, time} from '@/shared/utils/format';

const SAVE_AFTER = 900;
const TYPES: FollowUpType[] = ['REVIEW_CONSULT', 'FIELD_VISIT', 'LAB'];

const pick = (n: Notes): NotesInput => ({history: n.history, observations: n.observations, provisionalDiagnosis: n.provisionalDiagnosis, differentials: n.differentials, advice: n.advice});

/** The text of the notes, also how the farmer reads it (history and other possibilities stay with the vet). */
export const NotesView: React.FC<{notes: Notes; farmer?: boolean}> = ({notes, farmer}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const rows: [string, string][] = farmer
    ? [
        ['farmerDiagnosis', notes.provisionalDiagnosis],
        ['observations', notes.observations],
        ['advice', notes.advice],
      ]
    : [
        ['history', notes.history],
        ['observations', notes.observations],
        ['provisionalDiagnosis', notes.provisionalDiagnosis],
        ['differentials', notes.differentials.join(', ')],
        ['advice', notes.advice],
      ];
  return (
    <Card>
      {rows
        .filter(([, v]) => v)
        .map(([k, v], i) => (
          <View key={k} style={i ? [styles.block, {borderTopColor: colors.border}] : undefined}>
            <AppText variant="caption" color="textSecondary" weight="600">
              {t(`notes.${k}`)}
            </AppText>
            <AppText style={styles.value}>{v}</AppText>
          </View>
        ))}
      {notes.addenda.map(a => (
        <View key={a.id} style={[styles.block, {borderTopColor: colors.border}]}>
          <AppText variant="caption" color="textSecondary" weight="600">
            {t('notes.addendumOn', {date: dayTime(a.at)})}
          </AppText>
          <AppText style={styles.value}>{a.text}</AppText>
        </View>
      ))}
      {rows.every(([, v]) => !v) ? <AppText color="textSecondary">{t('notes.nothing')}</AppText> : null}
    </Card>
  );
};

const FollowUpSheet: React.FC<{consultId: string; open: boolean; onClose: () => void}> = ({consultId, open, onClose}) => {
  const {t} = useTranslation();
  const {busy, run} = useAction();
  const [type, setType] = useState<FollowUpType>('REVIEW_CONSULT');
  const [sure, setSure] = useState(false);
  const [due, setDue] = useState<string>(new Date(Date.now() + 3 * 86_400_000).toISOString());
  const [condition, setCondition] = useState('');
  const [note, setNote] = useState('');
  const bad = !sure && condition.trim().length < 3;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('followUp.add')}
      footer={
        <Button
          title={t('common.save')}
          loading={busy}
          disabled={bad}
          onPress={async () => {
            const ok = await run(() => vetRepository.addFollowUp(consultId, {type, status: sure ? 'CONFIRMED' : 'CONDITIONAL', dueDate: due, condition: sure ? undefined : condition.trim(), note: note.trim() || undefined}));
            if (ok) {
              setCondition('');
              setNote('');
              onClose();
              toast.success(t('followUp.saved'));
            }
          }}
        />
      }>
      <AppText variant="label" color="textSecondary" style={styles.label}>
        {t('followUp.what')}
      </AppText>
      <Wrap style={styles.field}>
        {TYPES.map(x => (
          <Chip key={x} label={t(`followUp.type.${x}`)} selected={type === x} onPress={() => setType(x)} />
        ))}
      </Wrap>
      <AppText variant="label" color="textSecondary" style={styles.label}>
        {t('followUp.sure')}
      </AppText>
      <Wrap style={styles.field}>
        <Chip label={t('followUp.status.CONDITIONAL')} selected={!sure} onPress={() => setSure(false)} />
        <Chip label={t('followUp.status.CONFIRMED')} selected={sure} onPress={() => setSure(true)} />
      </Wrap>
      {sure ? null : <Field label={t('followUp.condition')} placeholder={t('followUp.conditionHint')} value={condition} onChangeText={setCondition} style={styles.field} />}
      <DatePicker label={t('followUp.due')} value={due} min={Date.now()} onChange={setDue} style={styles.field} />
      <Field label={t('followUp.note')} optional value={note} onChangeText={setNote} multiline />
    </Sheet>
  );
};

export const FollowUps: React.FC<{consultId: string; list: FollowUp[]; open: boolean; setOpen: (o: boolean) => void}> = ({consultId, list, open, setOpen}) => {
  const {t} = useTranslation();
  const {run} = useAction();
  const [choose, setChoose] = useState<FollowUp | null>(null);
  return (
    <>
      <SectionTitle title={t('followUp.title')} />
      <Card style={styles.list}>
        {list.map((f, i) => (
          <ListRow
            key={f.id}
            icon={CalendarPlus}
            tone="info"
            title={t(`followUp.type.${f.type}`)}
            subtitle={[f.dueDate ? date(f.dueDate) : '', f.condition ?? '', f.note ?? ''].filter(Boolean).join(' · ')}
            lines={3}
            divider={i > 0}
            right={<Pill tone={f.status === 'DONE' ? 'success' : f.status === 'CONFIRMED' ? 'info' : f.status === 'CONDITIONAL' ? 'warning' : 'neutral'} label={t(`followUp.status.${f.status}`)} />}
            onPress={() => setChoose(f)}
          />
        ))}
        <Press onPress={() => setOpen(true)} label={t('followUp.add')} style={styles.add}>
          <Plus size={18} color="#E83200" />
          <AppText variant="label" color="primary" weight="700">
            {t('followUp.add')}
          </AppText>
        </Press>
      </Card>
      <FollowUpSheet consultId={consultId} open={open} onClose={() => setOpen(false)} />
      <Sheet open={!!choose} onClose={() => setChoose(null)} title={t('followUp.change')}>
        {(['CONDITIONAL', 'CONFIRMED', 'DONE', 'NOT_NEEDED'] as const).map((s, i) => (
          <ListRow
            key={s}
            title={t(`followUp.status.${s}`)}
            divider={i > 0}
            right={choose?.status === s ? <CheckCircle2 size={20} color="#16A34A" /> : undefined}
            onPress={() => {
              const f = choose;
              setChoose(null);
              if (f && f.status !== s) {
                run(() => vetRepository.setFollowUp(consultId, f.id, s));
              }
            }}
          />
        ))}
      </Sheet>
    </>
  );
};

const Differentials: React.FC<{list: string[]; onChange: (l: string[]) => void}> = ({list, onChange}) => {
  const {t} = useTranslation();
  const tone = useTone()('neutral');
  const [text, setText] = useState('');
  const add = () => {
    const v = text.trim();
    if (v && !list.some(x => x.toLowerCase() === v.toLowerCase()) && list.length < 10) {
      onChange([...list, v]);
    }
    setText('');
  };
  return (
    <View style={styles.field}>
      <View style={styles.addRow}>
        <Field label={t('notes.differentials')} optional value={text} onChangeText={setText} onSubmitEditing={add} editable={list.length < 10} placeholder={t('notes.differentialsHint')} returnKeyType="done" blurOnSubmit={false} style={styles.flex} />
        <Button title={t('common.add')} small kind="soft" disabled={!text.trim()} onPress={add} style={styles.addBtn} />
      </View>
      {list.length ? (
        <Wrap style={styles.chips}>
          {list.map(d => (
            <View key={d} style={[styles.diff, {backgroundColor: tone.bg}]}>
              <AppText variant="label" style={styles.diffText}>
                {d}
              </AppText>
              <IconButton icon={X} size={36} color={tone.fg} label={`${t('common.remove')} ${d}`} onPress={() => onChange(list.filter(x => x !== d))} />
            </View>
          ))}
        </Wrap>
      ) : null}
    </View>
  );
};

/** Notes that save themselves while typing, and become fixed once finalised. */
export const NotesPanel: React.FC<{row: ConsultRow; addFollowUp: boolean; setAddFollowUp: (o: boolean) => void}> = ({row, addFollowUp, setAddFollowUp}) => {
  const {t} = useTranslation();
  const {consult: c} = row;
  const {busy, run} = useAction();
  const [n, setN] = useState<NotesInput>(() => pick(c.notes));
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle');
  const [ask, setAsk] = useState(false);
  const [preview, setPreview] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addendum, setAddendum] = useState('');
  const pending = useRef<NotesInput | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const next = pending.current;
    if (!next) {
      return true;
    }
    pending.current = null;
    setState('saving');
    try {
      await vetRepository.saveNotes(c.id, next);
      setState('idle');
      return true;
    } catch (e) {
      const {code} = toAppError(e);
      if (code !== 'NETWORK' && code !== 'SERVER') {
        setState('idle');
        return false;
      }
      // Keep the text and try again; nothing the vet typed may be lost.
      pending.current = pending.current ?? next;
      setState('failed');
      timer.current = setTimeout(flush, 5000);
      return false;
    }
  }, [c.id]);
  useEffect(
    () => () => {
      flush();
      clearTimeout(timer.current);
    },
    [flush],
  );
  const put = (p: Partial<NotesInput>) => {
    const next = {...n, ...p};
    setN(next);
    pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_AFTER);
  };

  if (c.notes.finalizedAt) {
    return (
      <>
        <Note tone="success" icon={Lock} text={t('notes.finalOn', {date: dayTime(c.notes.finalizedAt)})} />
        <NotesView notes={c.notes} />
        <Button title={t('notes.addAddendum')} icon={PenLine} kind="soft" onPress={() => setAdding(true)} testID="add-addendum" />
        <FollowUps consultId={c.id} list={c.followUps} open={addFollowUp} setOpen={setAddFollowUp} />
        <Sheet
          open={adding}
          onClose={() => setAdding(false)}
          title={t('notes.addAddendum')}
          footer={
            <Button
              title={t('common.save')}
              loading={busy}
              disabled={addendum.trim().length < 3}
              onPress={async () => {
                if (await run(() => vetRepository.addAddendum(c.id, addendum.trim()))) {
                  setAddendum('');
                  setAdding(false);
                }
              }}
            />
          }>
          <Field label={t('notes.addendum')} hint={t('notes.addendumHint')} value={addendum} onChangeText={setAddendum} multiline />
        </Sheet>
      </>
    );
  }

  const due = notesDueHours(c, Date.now());
  const ready = notesComplete(n);
  return (
    <>
      {due !== null && due >= 12 ? <Note tone={due >= LIMITS.notesOverdueHours ? 'error' : 'warning'} text={t(due >= LIMITS.notesOverdueHours ? 'notes.overdue' : 'notes.due', {count: due})} /> : null}
      <View style={styles.saved} accessibilityLiveRegion="polite">
        {state === 'failed' ? <CloudOff size={15} color="#D97706" /> : <CheckCircle2 size={15} color="#16A34A" />}
        <AppText variant="caption" color="textSecondary">
          {state === 'failed' ? t('notes.notSaved') : state === 'saving' ? t('notes.saving') : c.notes.savedAt ? t('notes.savedAt', {time: time(c.notes.savedAt)}) : t('notes.autosave')}
        </AppText>
      </View>
      <Field label={t('notes.history')} optional value={n.history} onChangeText={history => put({history})} multiline placeholder={t('notes.historyHint')} style={styles.field} testID="notes-history" />
      <Field label={t('notes.observations')} value={n.observations} onChangeText={observations => put({observations})} multiline placeholder={t('notes.observationsHint')} style={styles.field} testID="notes-observations" />
      <Field label={t('notes.provisionalDiagnosis')} value={n.provisionalDiagnosis} onChangeText={provisionalDiagnosis => put({provisionalDiagnosis})} placeholder={t('notes.diagnosisHint')} style={styles.field} testID="notes-diagnosis" />
      <Differentials list={n.differentials} onChange={differentials => put({differentials})} />
      <Field label={t('notes.advice')} value={n.advice} onChangeText={advice => put({advice})} multiline placeholder={t('notes.adviceHint')} style={styles.field} testID="notes-advice" />
      <View style={styles.row}>
        <Button title={t('notes.preview')} icon={Eye} kind="outline" onPress={() => setPreview(true)} style={styles.flex} />
        <Button title={t('notes.finalise')} icon={Lock} disabled={!ready} onPress={() => setAsk(true)} style={styles.flex} testID="finalise" />
      </View>
      {!ready ? (
        <AppText variant="caption" color="textSecondary" align="center" style={styles.missing}>
          {t('notes.missing')}
        </AppText>
      ) : null}
      <FollowUps consultId={c.id} list={c.followUps} open={addFollowUp} setOpen={setAddFollowUp} />
      <Confirm
        open={ask}
        onClose={() => setAsk(false)}
        title={t('notes.finaliseTitle')}
        text={t('notes.finaliseText')}
        action={t('notes.finalise')}
        busy={busy}
        onConfirm={async () => {
          const ok = await run(async () => {
            pending.current = n;
            if (!(await flush())) {
              return;
            }
            await vetRepository.finalizeNotes(c.id);
            Vibration.vibrate(25);
            toast.success(t('notes.finalised'));
          });
          if (ok) {
            setAsk(false);
          }
        }}
      />
      <Sheet open={preview} onClose={() => setPreview(false)} title={t('notes.farmerSees')}>
        <NotesView farmer notes={{...c.notes, ...n}} />
      </Sheet>
    </>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  row: {flexDirection: 'row', gap: 10},
  field: {marginBottom: 16},
  label: {marginBottom: 8},
  block: {borderTopWidth: StyleSheet.hairlineWidth, marginTop: 12, paddingTop: 12},
  value: {marginTop: 3},
  list: {paddingVertical: 4},
  add: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50},
  addRow: {flexDirection: 'row', alignItems: 'flex-end', gap: 10},
  addBtn: {minHeight: 52},
  chips: {marginTop: 10},
  diff: {flexDirection: 'row', alignItems: 'center', borderRadius: 999, paddingLeft: 14},
  diffText: {flexShrink: 1},
  saved: {flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14},
  missing: {marginTop: 8},
});
