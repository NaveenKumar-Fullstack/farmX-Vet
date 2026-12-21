import React, {useState} from 'react';
import {type StyleProp, StyleSheet, View, type ViewStyle} from 'react-native';
import {CalendarDays, ChevronLeft, ChevronRight} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {startOfDay} from '@/domain/analytics';
import {weekdayOf} from '@/domain/consult';
import {date, month as monthName, weekday} from '@/shared/utils/format';
import {AppText} from './AppText';
import {Sheet} from './Sheet';
import {Chip, IconButton, Press, Wrap} from './ui';

const MONDAY = new Date(2024, 0, 1).getTime();
const DAY = 86_400_000;

/** A month as a grid, weeks starting on Monday. `marks` puts a dot under busy days. */
export const MonthGrid: React.FC<{value: number | null; onPick: (day: number) => void; min?: number; max?: number; marks?: Set<number>; years?: boolean}> = ({value, onPick, min, max, marks, years}) => {
  const {colors} = useTheme();
  const {t} = useTranslation();
  const [shown, setShown] = useState(() => {
    const d = new Date(value ?? Math.max(Date.now(), min ?? 0));
    return {y: d.getFullYear(), m: d.getMonth()};
  });
  const move = (by: number) => {
    const d = new Date(shown.y, shown.m + by, 1);
    setShown({y: d.getFullYear(), m: d.getMonth()});
  };
  const first = new Date(shown.y, shown.m, 1);
  const lead = weekdayOf(first) - 1;
  const count = new Date(shown.y, shown.m + 1, 0).getDate();
  const cells = Array.from({length: Math.ceil((lead + count) / 7) * 7}, (_, i) => (i >= lead && i < lead + count ? new Date(shown.y, shown.m, i - lead + 1).getTime() : null));
  const today = startOfDay(Date.now());
  const thisYear = new Date().getFullYear();
  return (
    <View>
      {years ? (
        <Wrap style={styles.years}>
          {Array.from({length: 6}, (_, i) => thisYear + i).map(y => (
            <Chip key={y} label={String(y)} selected={shown.y === y} onPress={() => setShown({...shown, y})} />
          ))}
        </Wrap>
      ) : null}
      <View style={styles.head}>
        <IconButton icon={ChevronLeft} label={t('date.prevMonth')} onPress={() => move(-1)} />
        <AppText variant="subtitle" weight="700" align="center" style={styles.flex}>
          {monthName(first.getTime())}
        </AppText>
        <IconButton icon={ChevronRight} label={t('date.nextMonth')} onPress={() => move(1)} />
      </View>
      <View style={styles.grid}>
        {Array.from({length: 7}, (_, i) => (
          <AppText key={i} variant="caption" color="textSecondary" align="center" maxFontSizeMultiplier={1.1} style={styles.cell}>
            {weekday(MONDAY + i * DAY)}
          </AppText>
        ))}
        {cells.map((c, i) => {
          if (c === null) {
            return <View key={i} style={styles.cell} />;
          }
          const on = value !== null && startOfDay(value) === c;
          const off = (min !== undefined && c < startOfDay(min)) || (max !== undefined && c > max);
          return (
            <View key={i} style={styles.cell}>
              <Press disabled={off} selected={on} label={date(c)} onPress={() => onPick(c)} style={[styles.day, on && {backgroundColor: colors.primary}, !on && c === today && {borderWidth: 1.5, borderColor: colors.primary}]}>
                <AppText variant="label" maxFontSizeMultiplier={1.15} style={{color: on ? '#FFFFFF' : off ? colors.textDisabled : colors.textPrimary}}>
                  {new Date(c).getDate()}
                </AppText>
                {marks?.has(c) ? <View style={[styles.mark, {backgroundColor: on ? '#FFFFFF' : colors.primary}]} /> : null}
              </Press>
            </View>
          );
        })}
      </View>
    </View>
  );
};

/** A field that opens the month grid. Values are ISO strings of the day's start. */
export const DatePicker: React.FC<{label: string; value: string | null; onChange: (iso: string) => void; min?: number; max?: number; years?: boolean; error?: string | null; style?: StyleProp<ViewStyle>}> = ({label, value, onChange, min, max, years, error, style}) => {
  const {colors} = useTheme();
  const {t} = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <View style={style}>
      <AppText variant="label" color="textSecondary" style={styles.label}>
        {label}
      </AppText>
      <Press onPress={() => setOpen(true)} label={`${label}, ${value ? date(value) : t('date.choose')}`} style={[styles.field, {backgroundColor: colors.inputBackground, borderColor: error ? colors.error : colors.border}]}>
        <AppText color={value ? 'textPrimary' : 'textTertiary'} style={styles.flex}>
          {value ? date(value) : t('date.choose')}
        </AppText>
        <CalendarDays size={19} color={colors.textSecondary} />
      </Press>
      {error ? (
        <AppText variant="caption" color="error" style={styles.error}>
          {error}
        </AppText>
      ) : null}
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <MonthGrid
          value={value ? Date.parse(value) : null}
          min={min}
          max={max}
          years={years}
          onPick={d => {
            onChange(new Date(d).toISOString());
            setOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  years: {marginBottom: 8},
  head: {flexDirection: 'row', alignItems: 'center', marginBottom: 6},
  grid: {flexDirection: 'row', flexWrap: 'wrap'},
  cell: {width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 2},
  day: {width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center'},
  mark: {position: 'absolute', bottom: 5, width: 4, height: 4, borderRadius: 2},
  label: {marginBottom: 6},
  field: {flexDirection: 'row', alignItems: 'center', minHeight: 50, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14},
  error: {marginTop: 5},
});
