import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {CalendarOff, Copy, Plus, Trash2} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {bookingsDuring, bookingsOutside, hoursProblem} from '@/domain/consult';
import type {Consult, HoursRule} from '@/domain/types';
import {useNav} from '@/navigation/navigationRef';
import {type ConsultRow, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {DatePicker} from '@/shared/components/DatePicker';
import {Screen} from '@/shared/components/Screen';
import {Sheet} from '@/shared/components/Sheet';
import {toast} from '@/shared/components/toast/toast';
import {Button, Card, Chip, Empty, Field, IconButton, ListRow, Loaded, Note, Press, SectionTitle, Segmented, Wrap} from '@/shared/components/ui';
import {useAction, useData} from '@/shared/hooks/useData';
import {dayTime, weekday} from '@/shared/utils/format';

const SLOTS = [10, 15, 20, 30, 45, 60, 90, 120];
const MODES = ['CHAT', 'VOICE', 'VIDEO'] as const;
const DAY = 86_400_000;
const nameOf = (d: number, width: 'short' | 'long' = 'long') => weekday(new Date(2024, 0, d).getTime(), width);
const pretty = (hhmm: string) => {
  const h = Number(hhmm.slice(0, 2));
  return `${h % 12 || 12}:${hhmm.slice(3)} ${h % 24 < 12 ? 'AM' : 'PM'}`;
};
const TIMES = Array.from({length: 48}, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

const TimeRow: React.FC<{label: string; value: string; onChange: (v: string) => void}> = ({label, value, onChange}) => (
  <View style={styles.field}>
    <AppText variant="label" color="textSecondary" style={styles.label}>
      {label}
    </AppText>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.times} contentOffset={{x: Math.max(0, TIMES.indexOf(value) * 98 - 100), y: 0}}>
      {TIMES.map(x => (
        <Chip key={x} label={pretty(x)} selected={x === value} onPress={() => onChange(x)} />
      ))}
    </ScrollView>
  </View>
);

/** Booked consults that stand in the way of a change. */
const Affected: React.FC<{rows: ConsultRow[]; text: string}> = ({rows, text}) => {
  const {t} = useTranslation();
  const nav = useNav();
  return rows.length ? (
    <View>
      <Note tone="error" text={text} />
      <Card style={styles.list}>
        {rows.map((r, i) => (
          <ListRow key={r.consult.id} title={r.farm.farmerName} subtitle={`${dayTime(r.consult.slotStart ?? '')} · ${t(`mode.${r.consult.mode}`)}`} divider={i > 0} onPress={() => nav.navigate('Appointment', {id: r.consult.id})} />
        ))}
      </Card>
    </View>
  ) : null;
};

const WindowSheet: React.FC<{rule: HoursRule | null; onClose: () => void; onSave: (r: HoursRule) => void; onDelete?: () => void}> = ({rule, onClose, onSave, onDelete}) => {
  const {t} = useTranslation();
  const [r, setR] = useState(rule);
  useEffect(() => {
    if (rule) {
      setR(rule);
    }
  }, [rule]);
  const problem = r ? hoursProblem([r]) : null;
  return (
    <Sheet
      open={!!rule}
      onClose={onClose}
      title={r ? nameOf(r.weekday) : ''}
      footer={
        <View style={styles.row}>
          {onDelete ? <Button title={t('common.remove')} icon={Trash2} kind="outline" onPress={onDelete} style={styles.flex} /> : null}
          <Button title={t('common.done')} disabled={!!problem} onPress={() => r && onSave(r)} style={styles.flex} />
        </View>
      }>
      {r ? (
        <>
          <TimeRow label={t('availability.from')} value={r.start} onChange={start => setR({...r, start})} />
          <TimeRow label={t('availability.to')} value={r.end} onChange={end => setR({...r, end})} />
          <AppText variant="label" color="textSecondary" style={styles.label}>
            {t('availability.slot')}
          </AppText>
          <Wrap style={styles.field}>
            {SLOTS.map(m => (
              <Chip key={m} label={t('time.minutes', {count: m})} selected={r.slotMinutes === m} onPress={() => setR({...r, slotMinutes: m})} />
            ))}
          </Wrap>
          <AppText variant="label" color="textSecondary" style={styles.label}>
            {t('availability.modes')}
          </AppText>
          <Wrap style={styles.field}>
            {MODES.map(m => (
              <Chip key={m} role="checkbox" label={t(`mode.${m}`)} selected={r.modes.includes(m)} onPress={() => setR({...r, modes: r.modes.includes(m) ? r.modes.filter(x => x !== m) : [...r.modes, m]})} />
            ))}
          </Wrap>
          {problem ? <Note tone="error" text={t(`availability.problem.${problem}`)} /> : null}
        </>
      ) : null}
    </Sheet>
  );
};

const CopySheet: React.FC<{from: number | null; onClose: () => void; onCopy: (days: number[]) => void}> = ({from, onClose, onCopy}) => {
  const {t} = useTranslation();
  const [days, setDays] = useState<number[]>([]);
  useEffect(() => setDays([]), [from]);
  return (
    <Sheet open={from !== null} onClose={onClose} title={t('availability.copyTitle', {day: from ? nameOf(from) : ''})} footer={<Button title={t('availability.copy')} disabled={!days.length} onPress={() => onCopy(days)} />}>
      <AppText color="textSecondary" style={styles.label}>
        {t('availability.copyText')}
      </AppText>
      <Wrap>
        {[1, 2, 3, 4, 5, 6, 7]
          .filter(d => d !== from)
          .map(d => (
            <Chip key={d} role="checkbox" label={nameOf(d)} selected={days.includes(d)} onPress={() => setDays(days.includes(d) ? days.filter(x => x !== d) : [...days, d])} />
          ))}
      </Wrap>
    </Sheet>
  );
};

const WeeklyHours: React.FC<{saved: HoursRule[]; rows: ConsultRow[]}> = ({saved, rows}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const {busy, run} = useAction();
  const [rules, setRules] = useState(saved);
  const [edit, setEdit] = useState<{rule: HoursRule; isNew: boolean} | null>(null);
  const [copy, setCopy] = useState<number | null>(null);
  const dirty = JSON.stringify(rules) !== JSON.stringify(saved);
  const problem = hoursProblem(rules);
  const all: Consult[] = rows.map(r => r.consult);
  // Only what this change breaks: a consult moved by the desk may already sit outside the hours.
  const before = new Set(bookingsOutside(saved, all, Date.now()).map(c => c.id));
  const hit = new Set(bookingsOutside(rules, all, Date.now()).filter(c => !before.has(c.id)).map(c => c.id));
  return (
    <>
      <Card style={styles.list}>
        {[1, 2, 3, 4, 5, 6, 7].map(d => {
          const own = rules.filter(r => r.weekday === d).sort((a, b) => a.start.localeCompare(b.start));
          return (
            <View key={d} style={[styles.day, d > 1 && {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border}]}>
              <View style={styles.dayHead}>
                <AppText variant="bodyMedium" weight="700" style={styles.flex}>
                  {nameOf(d)}
                </AppText>
                {own.length ? <IconButton icon={Copy} size={40} color={colors.textSecondary} label={t('availability.copyDay', {day: nameOf(d)})} onPress={() => setCopy(d)} /> : null}
                <IconButton icon={Plus} size={40} color={colors.primary} label={t('availability.addTo', {day: nameOf(d)})} onPress={() => setEdit({isNew: true, rule: {id: `new-${Date.now()}`, weekday: d, start: own.length ? '16:00' : '09:00', end: own.length ? '20:00' : '13:00', slotMinutes: 20, modes: [...MODES]}})} />
              </View>
              {own.length ? (
                own.map(r => (
                  <Press key={r.id} onPress={() => setEdit({rule: r, isNew: false})} label={`${pretty(r.start)} – ${pretty(r.end)}, ${t('common.edit')}`} style={[styles.window, {backgroundColor: colors.surfaceMuted}]}>
                    <AppText variant="label" weight="700">
                      {pretty(r.start)} – {pretty(r.end)}
                    </AppText>
                    <AppText variant="caption" color="textSecondary">
                      {t('availability.slotOf', {count: r.slotMinutes})} · {r.modes.map(m => t(`mode.${m}`)).join(', ')}
                    </AppText>
                  </Press>
                ))
              ) : (
                <AppText variant="caption" color="textSecondary" style={styles.closed}>
                  {t('availability.closed')}
                </AppText>
              )}
            </View>
          );
        })}
      </Card>
      {problem ? <Note tone="error" text={t(`availability.problem.${problem}`)} /> : null}
      <Affected rows={rows.filter(r => hit.has(r.consult.id))} text={t('availability.affected')} />
      {dirty ? (
        <View style={styles.row}>
          <Button title={t('availability.undo')} kind="outline" onPress={() => setRules(saved)} style={styles.flex} />
          <Button
            title={t('common.save')}
            loading={busy}
            disabled={!!problem || hit.size > 0}
            onPress={async () => {
              if (await run(() => vetRepository.saveHours(rules))) {
                toast.success(t('availability.saved'));
              }
            }}
            style={styles.flex}
          />
        </View>
      ) : null}
      <WindowSheet
        rule={edit?.rule ?? null}
        onClose={() => setEdit(null)}
        onSave={r => {
          setRules(edit?.isNew ? [...rules, r] : rules.map(x => (x.id === r.id ? r : x)));
          setEdit(null);
        }}
        onDelete={
          edit && !edit.isNew
            ? () => {
                setRules(rules.filter(x => x.id !== edit.rule.id));
                setEdit(null);
              }
            : undefined
        }
      />
      <CopySheet
        from={copy}
        onClose={() => setCopy(null)}
        onCopy={days => {
          const own = rules.filter(r => r.weekday === copy);
          setRules([...rules.filter(r => !days.includes(r.weekday)), ...days.flatMap(d => own.map((r, i) => ({...r, id: `h${d}-${i}-${Date.now()}`, weekday: d})))]);
          setCopy(null);
        }}
      />
    </>
  );
};

const at = (dayIso: string, hhmm: string) => {
  const d = new Date(dayIso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Number(hhmm.slice(0, 2)), Number(hhmm.slice(3))).toISOString();
};

const TimeOffSheet: React.FC<{open: boolean; onClose: () => void; rows: ConsultRow[]}> = ({open, onClose, rows}) => {
  const {t} = useTranslation();
  const {busy, run} = useAction();
  const [from, setFrom] = useState({day: new Date(Date.now() + DAY).toISOString(), time: '09:00'});
  const [to, setTo] = useState({day: new Date(Date.now() + DAY).toISOString(), time: '20:00'});
  const [reason, setReason] = useState('');
  const off = {startsAt: at(from.day, from.time), endsAt: at(to.day, to.time)};
  const order = Date.parse(off.endsAt) > Date.parse(off.startsAt) && Date.parse(off.startsAt) > Date.now();
  const hit = new Set(order ? bookingsDuring(off, rows.map(r => r.consult), Date.now()).map(c => c.id) : []);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('availability.addOff')}
      footer={
        <Button
          title={t('common.save')}
          loading={busy}
          disabled={!order || hit.size > 0}
          onPress={async () => {
            if (await run(() => vetRepository.addTimeOff({...off, reason: reason.trim() || undefined}))) {
              setReason('');
              onClose();
            }
          }}
        />
      }>
      <DatePicker label={t('availability.fromDay')} value={from.day} min={Date.now()} onChange={day => setFrom({...from, day})} style={styles.field} />
      <TimeRow label={t('availability.from')} value={from.time} onChange={time => setFrom({...from, time})} />
      <DatePicker label={t('availability.toDay')} value={to.day} min={Date.now()} onChange={day => setTo({...to, day})} style={styles.field} />
      <TimeRow label={t('availability.to')} value={to.time} onChange={time => setTo({...to, time})} />
      <Field label={t('availability.reason')} optional value={reason} onChangeText={setReason} maxLength={120} style={styles.field} />
      {!order ? <Note tone="error" text={t('availability.offOrder')} /> : null}
      <Affected rows={rows.filter(r => hit.has(r.consult.id))} text={t('availability.offAffected')} />
    </Sheet>
  );
};

export const AvailabilityScreen: React.FC = () => {
  const {t} = useTranslation();
  const [tab, setTab] = useState<'hours' | 'off'>('hours');
  const [adding, setAdding] = useState(false);
  const {run} = useAction();
  const res = useData(async () => {
    const [a, rows] = await Promise.all([vetRepository.availability(), vetRepository.consults()]);
    return {...a, rows};
  }, 'availability');
  return (
    <Screen title={t('availability.title')} refreshing={res.refreshing} onRefresh={res.reload}>
      <Segmented value={tab} onChange={setTab} options={[{value: 'hours', label: t('availability.hours')}, {value: 'off', label: t('availability.timeOff')}]} style={styles.field} />
      <Loaded of={res}>
        {d =>
          tab === 'hours' ? (
            <WeeklyHours key={JSON.stringify(d.hours)} saved={d.hours} rows={d.rows} />
          ) : (
            <>
              <SectionTitle title={t('availability.timeOff')} style={styles.noTop} />
              {d.timeOff.length ? (
                <Card style={styles.list}>
                  {d.timeOff.map((o, i) => (
                    <ListRow
                      key={o.id}
                      icon={CalendarOff}
                      tone="warning"
                      title={o.reason || t('availability.timeOff')}
                      subtitle={`${dayTime(o.startsAt)} – ${dayTime(o.endsAt)}`}
                      lines={2}
                      divider={i > 0}
                      right={<IconButton icon={Trash2} size={44} label={t('availability.removeOff')} onPress={() => run(() => vetRepository.removeTimeOff(o.id))} />}
                    />
                  ))}
                </Card>
              ) : (
                <Empty icon={CalendarOff} title={t('availability.noOff')} text={t('availability.noOffText')} />
              )}
              <Button title={t('availability.addOff')} icon={Plus} kind="soft" onPress={() => setAdding(true)} />
              <TimeOffSheet open={adding} onClose={() => setAdding(false)} rows={d.rows} />
            </>
          )
        }
      </Loaded>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  noTop: {marginTop: 0},
  list: {paddingVertical: 4},
  row: {flexDirection: 'row', gap: 10},
  field: {marginBottom: 16},
  label: {marginBottom: 8},
  times: {gap: 8},
  day: {paddingVertical: 8},
  dayHead: {flexDirection: 'row', alignItems: 'center', minHeight: 44},
  window: {borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 8, minHeight: 48},
  closed: {marginBottom: 8},
});
