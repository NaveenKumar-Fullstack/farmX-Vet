import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, PanResponder, ScrollView, StyleSheet, TextInput, View, type ViewStyle} from 'react-native';
import RNSvg, {Circle as RNCircle, Line as RNLine, Path as RNPath} from 'react-native-svg';
import {AppText} from '@/shared/components/AppText';
import {MonthGrid} from '@/shared/components/DatePicker';
import {Sheet as AppSheet} from '@/shared/components/Sheet';
import {Press as AppPress} from '@/shared/components/ui';
import {useTheme} from '@/core/theme/ThemeContext';
import {INK, type Ink, type Tone, TONE} from './colors';
import * as Icons from './icons';
import {tr} from './tr';

/**
 * The small set of parts the vet tools are drawn with. The vet panel has the same parts made of HTML,
 * so one view file serves both; `wide` tells a view which of the two designs it is on.
 */
export const wide = false;
export type {Ink, Tone} from './colors';
export type IconName = keyof typeof Icons;
type Kids = {children?: React.ReactNode};

/** In the dark, surfaces take the neutral greys of the rest of the app; the panel keeps the blue ones of its design. */
const DARK: Partial<Record<Ink, string>> = {canvas: '#121214', card: '#1C1C1E', ink: '#FAFAFA', ink2: '#E4E4E7', mut: '#A1A1AA', line: '#323236', field: '#27272A', dk: '#FAFAFA', onDk: '#121214'};
const GREY = '#2C2C30';

export const useCol = () => {
  const i = useTheme().isDarkMode ? 1 : 0;
  return {
    c: (k: Ink): string => (i && DARK[k]) || (k in TONE ? TONE[k as Tone].fg[i] : INK[k as keyof typeof INK][i]),
    bg: (k: Tone): string => (i && k === 'gry' ? GREY : TONE[k].bg[i]),
  };
};
export const Svg = RNSvg;
export const Path = RNPath;
export const Line = RNLine;
export const Circle = RNCircle;

export const Icon: React.FC<{n: IconName; size?: number; c?: Ink}> = ({n, size = 18, c = 'ink'}) => {
  const col = useCol();
  const I = Icons[n];
  return <I size={size} color={col.c(c)} strokeWidth={1.8} />;
};

type TextKind = 'h1' | 'h2' | 'h3' | 'big' | 'b' | 'p' | 's' | 'xs';
const TEXT: Record<TextKind, {fontSize: number; lineHeight: number; fontWeight: '400' | '500' | '600' | '700'}> = {
  h1: {fontSize: 25, lineHeight: 31, fontWeight: '700'},
  h2: {fontSize: 17, lineHeight: 23, fontWeight: '600'},
  h3: {fontSize: 15, lineHeight: 21, fontWeight: '600'},
  big: {fontSize: 23, lineHeight: 29, fontWeight: '600'},
  b: {fontSize: 14.5, lineHeight: 20, fontWeight: '600'},
  p: {fontSize: 14.5, lineHeight: 21, fontWeight: '400'},
  s: {fontSize: 13, lineHeight: 18.5, fontWeight: '400'},
  xs: {fontSize: 12, lineHeight: 16.5, fontWeight: '500'},
};
const words = (c: React.ReactNode): React.ReactNode => (typeof c === 'string' ? tr(c) : Array.isArray(c) && c.every(x => typeof x === 'string' || typeof x === 'number') ? tr(c.join('')) : c);
export const T: React.FC<Kids & {k?: TextKind; c?: Ink; right?: boolean; center?: boolean; lines?: number; strike?: boolean}> = ({children, k = 'p', c, right, center, lines, strike}) => {
  const col = useCol();
  return (
    <AppText
      accessibilityRole={k === 'h1' || k === 'h2' ? 'header' : undefined}
      numberOfLines={lines}
      maxFontSizeMultiplier={1.3}
      style={[TEXT[k], {letterSpacing: 0, color: col.c(c ?? (k === 's' || k === 'xs' ? 'mut' : 'ink'))}, right && s.right, center && s.center, strike && s.strike]}>
      {words(children)}
    </AppText>
  );
};

export const Row: React.FC<Kids & {gap?: number; wrap?: boolean; top?: boolean; between?: boolean; end?: boolean}> = ({children, gap = 8, wrap, top, between, end}) => (
  <View style={[s.row, {gap}, wrap && s.wrap, top && s.top, between && s.between, end && s.end]}>{children}</View>
);
export const Col: React.FC<Kids & {gap?: number}> = ({children, gap = 10}) => <View style={{gap}}>{children}</View>;
export const Grow: React.FC<Kids & {gap?: number}> = ({children, gap = 2}) => <View style={[s.flex, {gap}]}>{children}</View>;
/** Equal columns: `cols` on the phone, `wide` in the panel. */
export const Grid: React.FC<Kids & {cols?: number; wide?: number; gap?: number}> = ({children, cols = 2, gap = 10}) => (
  <View style={[s.grid, {margin: -gap / 2}]}>
    {React.Children.toArray(children).map((x, i) => (
      <View key={i} style={{width: `${100 / cols}%`, padding: gap / 2}}>
        {x}
      </View>
    ))}
  </View>
);
/** A column of fixed width, so rows of boxes line up. */
export const Fix: React.FC<Kids & {w: number}> = ({w, children}) => <View style={{width: w}}>{children}</View>;
/** Two areas side by side in the panel, one under the other on the phone. */
export const Split: React.FC<{main: React.ReactNode; side: React.ReactNode; even?: boolean}> = ({main, side}) => (
  <Col gap={12}>
    {main}
    {side}
  </Col>
);
export const Sep: React.FC = () => <View style={{height: StyleSheet.hairlineWidth, backgroundColor: useCol().c('line')}} />;
export const Press: React.FC<Kids & {onPress?: () => void; label: string}> = ({children, onPress, label}) => (
  <AppPress onPress={onPress} label={tr(label)}>
    {children}
  </AppPress>
);

export const Pill: React.FC<{t: string; tone?: Tone; icon?: IconName}> = ({t, tone = 'gry', icon}) => {
  const {c, bg} = useCol();
  const I = icon && Icons[icon];
  return (
    <View style={[s.pill, {backgroundColor: bg(tone)}]}>
      {I ? <I size={12} color={c(tone)} strokeWidth={2.2} /> : null}
      <T k="xs" c={tone} lines={1}>
        {t}
      </T>
    </View>
  );
};
export const Card: React.FC<Kids & {L?: string; title?: string; sub?: string; right?: React.ReactNode; dash?: boolean; tone?: Tone; gap?: number}> = ({L, title, sub, right, dash, tone, gap = 12, children}) => {
  const {c, bg} = useCol();
  return (
    <View style={[s.card, {gap, backgroundColor: c('card'), borderColor: dash ? c('blu') : tone ? bg(tone) : c('line')}, dash && s.dash, tone && s.toned]}>
      {title ? (
        <View style={s.head}>
          {L ? (
            <View style={[s.letter, {backgroundColor: c('dk')}]}>
              <T k="xs" c="onDk">
                {L}
              </T>
            </View>
          ) : null}
          <Grow>
            <T k="h2">{title}</T>
            {sub ? <T k="s">{sub}</T> : null}
          </Grow>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
};
/** A tinted block inside a card. */
export const Panel: React.FC<Kids & {title?: string; right?: React.ReactNode}> = ({title, right, children}) => {
  const {c} = useCol();
  return (
    <View style={[s.panel, {backgroundColor: c('field')}]}>
      {title ? (
        <Row between>
          <Grow>
            <T k="h3">{title}</T>
          </Grow>
          {right}
        </Row>
      ) : null}
      {children}
    </View>
  );
};

export type BtnKind = 'pri' | 'dk' | 'ol' | 'gh' | 'red';
export const Btn: React.FC<{t: string; kind?: BtnKind; icon?: IconName; sm?: boolean; full?: boolean; disabled?: boolean; busy?: boolean; onPress: () => void}> = ({t, kind = 'ol', icon, sm, full, disabled, busy, onPress}) => {
  const {c, bg} = useCol();
  const I = icon && Icons[icon];
  const fg = kind === 'pri' ? '#FFFFFF' : c(kind === 'dk' ? 'onDk' : kind === 'red' ? 'red' : 'ink');
  const back = kind === 'pri' ? c('pri') : kind === 'dk' ? c('dk') : kind === 'red' ? bg('red') : kind === 'gh' ? 'transparent' : c('card');
  return (
    <AppPress onPress={onPress} disabled={disabled || busy} label={tr(t)} style={[s.btn, sm && s.btnSm, full && s.full, {backgroundColor: back, borderColor: kind === 'ol' ? c('line') : 'transparent'}, disabled && s.off]}>
      {busy ? <ActivityIndicator size="small" color={fg} /> : I ? <I size={sm ? 15 : 17} color={fg} strokeWidth={2} /> : null}
      <AppText numberOfLines={1} maxFontSizeMultiplier={1.2} style={[sm ? TEXT.s : TEXT.b, s.w600, {color: fg}]}>
        {tr(t)}
      </AppText>
    </AppPress>
  );
};
export const IconBtn: React.FC<{n: IconName; label: string; onPress: () => void; on?: boolean; c?: Ink}> = ({n, label, onPress, on, c = 'mut'}) => {
  const col = useCol();
  return (
    <AppPress onPress={onPress} label={tr(label)} style={[s.iconBtn, on && {backgroundColor: col.bg('blu')}]}>
      <Icon n={n} size={18} c={on ? 'blu' : c} />
    </AppPress>
  );
};
export const Chip: React.FC<{t: string; on?: boolean; disabled?: boolean; onPress: () => void}> = ({t, on, disabled, onPress}) => {
  const {c} = useCol();
  return (
    <AppPress onPress={onPress} disabled={disabled} label={tr(t)} role="button" style={[s.chip, {backgroundColor: on ? c('dk') : c('card'), borderColor: on ? c('dk') : c('line')}, disabled && s.off]}>
      <T k="s" c={on ? 'onDk' : 'ink2'} lines={1}>
        {t}
      </T>
    </AppPress>
  );
};
/** Chips wrap; `scroll` keeps them on one line that slides. */
export const Chips: React.FC<Kids & {scroll?: boolean}> = ({children, scroll}) =>
  scroll ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.scrollChips} style={s.bleed}>
      {children}
    </ScrollView>
  ) : (
    <View style={s.chips}>{children}</View>
  );
export const Seg: React.FC<{v: string; opts: readonly (readonly [string, string])[]; onChange: (v: string) => void}> = ({v, opts, onChange}) => {
  const {c} = useCol();
  return (
    <View style={[s.seg, {backgroundColor: c('field'), borderColor: c('line')}]}>
      {opts.map(([k, label]) => (
        <AppPress key={k} onPress={() => onChange(k)} label={tr(label)} style={[s.segItem, k === v && {backgroundColor: c('card'), borderColor: c('line')}]}>
          <T k="s" c={k === v ? 'ink' : 'mut'} center lines={2}>
            {label}
          </T>
        </AppPress>
      ))}
    </View>
  );
};

const Fld: React.FC<Kids & {label?: string}> = ({label, children}) => (
  <View style={s.fld}>
    {label ? (
      <T k="xs" lines={2}>
        {label}
      </T>
    ) : null}
    {children}
  </View>
);
export const In: React.FC<{label?: string; v: string; onChange: (v: string) => void; ph?: string; multi?: boolean; max?: number; name?: string}> = ({label, v, onChange, ph, multi, max, name}) => {
  const {c} = useCol();
  return (
    <Fld label={label}>
      <TextInput
        value={v}
        onChangeText={onChange}
        placeholder={ph ? tr(ph) : undefined}
        placeholderTextColor={c('mut')}
        multiline={multi}
        maxLength={max}
        accessibilityLabel={tr(name ?? label ?? ph ?? '')}
        maxFontSizeMultiplier={1.3}
        style={[s.input, multi && s.multi, {backgroundColor: c('field'), borderColor: c('line'), color: c('ink')}]}
      />
    </Fld>
  );
};
export const SearchIn: React.FC<{v: string; onChange: (v: string) => void; ph: string}> = ({v, onChange, ph}) => {
  const {c} = useCol();
  return (
    <View style={[s.search, {backgroundColor: c('field'), borderColor: c('line')}]}>
      <Icon n="Search" size={17} c="mut" />
      <TextInput value={v} onChangeText={onChange} placeholder={tr(ph)} placeholderTextColor={c('mut')} accessibilityLabel={tr(ph)} autoCorrect={false} maxFontSizeMultiplier={1.3} style={[s.searchIn, {color: c('ink')}]} />
      {v ? <IconBtn n="X" label="Clear" onPress={() => onChange('')} /> : null}
    </View>
  );
};
/** A number box that lets "0." and "" stand while typing, and answers null when empty. */
export const Num: React.FC<{label?: string; name?: string; v: number | null | undefined; onChange: (v: number | null) => void; ph?: string; big?: boolean; readOnly?: boolean; tone?: Tone}> = ({label, name, v, onChange, ph, big, readOnly, tone}) => {
  const {c, bg} = useCol();
  const show = v === null || v === undefined || Number.isNaN(v) ? '' : String(v);
  const [text, setText] = useState(show);
  const editing = useRef(false);
  useEffect(() => {
    if (!editing.current) {
      setText(show);
    }
  }, [show]);
  return (
    <Fld label={label}>
      <TextInput
        value={text}
        editable={!readOnly}
        keyboardType="numbers-and-punctuation"
        inputMode="decimal"
        placeholder={ph}
        placeholderTextColor={c('mut')}
        accessibilityLabel={tr(name ?? label ?? '')}
        maxFontSizeMultiplier={1.2}
        onFocus={() => (editing.current = true)}
        onBlur={() => {
          editing.current = false;
          setText(show);
        }}
        onChangeText={raw => {
          const next = raw.replace(',', '.').replace(/[^\d.-]/g, '');
          setText(next);
          const n = next === '' || next === '-' ? null : Number(next);
          if (n === null || !Number.isNaN(n)) {
            onChange(n);
          }
        }}
        style={[s.input, big && s.bigIn, {backgroundColor: tone ? bg(tone) : c('field'), borderColor: c('line'), color: tone ? c(tone) : c('ink')}, readOnly && s.off]}
      />
    </Fld>
  );
};
export type Opt = readonly [string, string];
export const Sel: React.FC<{label?: string; name?: string; v: string; opts: readonly Opt[]; onChange: (v: string) => void; ph?: string}> = ({label, name, v, opts, onChange, ph = 'Choose'}) => {
  const {c} = useCol();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const at = opts.find(o => o[0] === v);
  const title = label ?? name ?? ph;
  const list = q ? opts.filter(o => tr(o[1]).toLowerCase().includes(q.toLowerCase())) : opts;
  return (
    <Fld label={label}>
      <AppPress onPress={() => setOpen(true)} label={`${tr(title)}: ${tr(at?.[1] ?? ph)}`} style={[s.input, s.sel, {backgroundColor: c('field'), borderColor: c('line')}]}>
        <Grow>
          <T c={at ? 'ink' : 'mut'} lines={1}>
            {at?.[1] ?? ph}
          </T>
        </Grow>
        <Icon n="ChevronDown" size={16} c="mut" />
      </AppPress>
      <Sheet open={open} title={title} onClose={() => setOpen(false)}>
        {opts.length > 12 ? <SearchIn v={q} onChange={setQ} ph="Search" /> : null}
        {list.map(([k, t]) => (
          <Item
            key={k}
            title={t}
            on={k === v}
            radio
            onPress={() => {
              setOpen(false);
              setQ('');
              onChange(k);
            }}
          />
        ))}
      </Sheet>
    </Fld>
  );
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const Dt: React.FC<{label: string; v: string; onChange: (v: string) => void}> = ({label, v, onChange}) => {
  const {c} = useCol();
  const [open, setOpen] = useState(false);
  return (
    <Fld label={label}>
      <AppPress onPress={() => setOpen(true)} label={`${tr(label)}: ${v || tr('Pick a date')}`} style={[s.input, s.sel, {backgroundColor: c('field'), borderColor: c('line')}]}>
        <Grow>
          <T c={v ? 'ink' : 'mut'}>{v ? new Date(`${v}T00:00:00`).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'}) : 'Pick a date'}</T>
        </Grow>
        <Icon n="CalendarDays" size={16} c="mut" />
      </AppPress>
      <Sheet open={open} title={label} onClose={() => setOpen(false)}>
        <MonthGrid
          years
          value={v ? new Date(`${v}T00:00:00`).getTime() : null}
          onPick={day => {
            setOpen(false);
            onChange(iso(new Date(day)));
          }}
        />
      </Sheet>
    </Fld>
  );
};
export const Check: React.FC<{t: string; sub?: string; on: boolean; onPress: () => void}> = ({t, sub, on, onPress}) => (
  <AppPress onPress={onPress} label={tr(t)} role="checkbox" selected={on} style={s.check}>
    <Tick on={on} />
    <Grow>
      <T k="p" c="ink2">
        {t}
      </T>
      {sub ? <T k="s">{sub}</T> : null}
    </Grow>
  </AppPress>
);
/** A picture in a 4 by 3 box; `w` fixes the width, else it fills the column. */
export const Frame: React.FC<Kids & {w?: number}> = ({w, children}) => <View style={[s.frame, {width: w ?? '100%'}]}>{children}</View>;
/** A tick box with a picture over it. */
export const PicCheck: React.FC<Kids & {t: string; on: boolean; onPress: () => void}> = ({t, on, onPress, children}) => {
  const {c} = useCol();
  return (
    <AppPress onPress={onPress} label={tr(t)} role="checkbox" selected={on} style={[s.pic, {backgroundColor: c('card'), borderColor: on ? c('dk') : c('line')}]}>
      <Frame>{children}</Frame>
      <Row top gap={8}>
        <Tick on={on} />
        <Grow>
          <T k="s" c="ink2">
            {t}
          </T>
        </Grow>
      </Row>
    </AppPress>
  );
};
export const Tick: React.FC<{on: boolean; radio?: boolean}> = ({on, radio}) => {
  const {c} = useCol();
  return (
    <View style={[s.tick, radio && s.radio, {borderColor: on ? c('dk') : c('mut'), backgroundColor: on && !radio ? c('dk') : 'transparent'}]}>{on ? radio ? <View style={[s.dot, {backgroundColor: c('dk')}]} /> : <Icon n="Check" size={13} c="onDk" /> : null}</View>
  );
};
export const Toggle: React.FC<{on: boolean; onPress: () => void; label: string}> = ({on, onPress, label}) => {
  const {c} = useCol();
  return (
    <AppPress onPress={onPress} label={tr(label)} role="switch" selected={on} style={s.toggleHit}>
      <View style={[s.toggle, {backgroundColor: on ? c('ok') : c('line')}]}>
        <View style={[s.knob, on && s.knobOn]} />
      </View>
    </AppPress>
  );
};

export const Hint: React.FC<{t: string}> = ({t}) => <T k="s">{t}</T>;
export const Note: React.FC<{t: string; tone?: Tone; icon?: IconName; children?: React.ReactNode}> = ({t, tone = 'amb', icon, children}) => {
  const {bg} = useCol();
  return (
    <View style={[s.note, {backgroundColor: bg(tone)}]} accessibilityRole={tone === 'red' ? 'alert' : undefined}>
      <Icon n={icon ?? (tone === 'ok' ? 'CheckCircle2' : tone === 'blu' || tone === 'gry' ? 'Info' : 'AlertTriangle')} size={16} c={tone} />
      <Grow gap={6}>
        <T k="s" c={tone}>
          {t}
        </T>
        {children}
      </Grow>
    </View>
  );
};
export const Bullets: React.FC<{items: string[]}> = ({items}) => (
  <Col gap={5}>
    {items.map((x, i) => (
      <Row key={i} top gap={8}>
        <T k="s">•</T>
        <Grow>
          <T k="s">{x}</T>
        </Grow>
      </Row>
    ))}
  </Col>
);
export const KV: React.FC<{k: string; v: React.ReactNode; tone?: Tone}> = ({k, v, tone}) => (
  <Row between top gap={14}>
    <T k="s">{k}</T>
    <View style={s.kv}>
      {typeof v === 'string' || typeof v === 'number' ? (
        <T k="b" right c={tone}>
          {String(v)}
        </T>
      ) : (
        v
      )}
    </View>
  </Row>
);
export const Avatar: React.FC<{t: string}> = ({t}) => {
  const {c, bg} = useCol();
  return (
    <View style={[s.avatar, {backgroundColor: bg('gry'), borderColor: c('line')}]}>
      <T k="b" c="ink2">
        {t
          .split(' ')
          .slice(0, 2)
          .map(w => w[0])
          .join('')}
      </T>
    </View>
  );
};
export const Badge: React.FC<{n: IconName; tone?: Tone}> = ({n, tone = 'gry'}) => (
  <View style={[s.badge, {backgroundColor: useCol().bg(tone)}]}>
    <Icon n={n} size={19} c={tone} />
  </View>
);
/** A row that can be opened or chosen. A chosen one has the dark outline of the designs. */
export const Item: React.FC<Kids & {title: string; sub?: string; icon?: IconName; tone?: Tone; av?: string; pic?: React.ReactNode; right?: React.ReactNode; on?: boolean; radio?: boolean; tick?: boolean; onPress?: () => void; flat?: boolean}> = ({title, sub, icon, tone, av, pic, right, on, radio, tick, onPress, flat, children}) => {
  const {c} = useCol();
  const inside = (
    <>
      <Row gap={12}>
        {pic ? <Frame w={72}>{pic}</Frame> : av ? <Avatar t={av} /> : icon ? <Badge n={icon} tone={tone} /> : null}
        <Grow>
          <T k="b">{title}</T>
          {sub ? <T k="s">{sub}</T> : null}
        </Grow>
        {right}
        {radio || tick ? <Tick on={!!on} radio={radio} /> : null}
      </Row>
      {children}
    </>
  );
  const look: ViewStyle = flat ? s.flat : {...s.item, backgroundColor: c('card'), borderColor: on ? c('dk') : c('line')};
  return onPress ? (
    <AppPress onPress={onPress} label={[title, sub].filter(Boolean).map(x => tr(x as string)).join(', ')} role={tick ? 'checkbox' : radio ? 'radio' : 'button'} selected={tick || radio ? !!on : undefined} style={look}>
      {inside}
    </AppPress>
  ) : (
    <View style={look}>{inside}</View>
  );
};

export const Bar: React.FC<{v: number; tone?: Tone}> = ({v, tone = 'ok'}) => {
  const {c} = useCol();
  return (
    <View style={[s.bar, {backgroundColor: c('field')}]}>
      <View style={[s.barIn, {width: `${Math.max(0, Math.min(100, v))}%`, backgroundColor: c(tone)}]} />
    </View>
  );
};
export const Stat: React.FC<{label: string; value: string; unit?: string; sub?: string; tag?: React.ReactNode; tone?: Tone}> = ({label, value, unit, sub, tag, tone}) => {
  const {c} = useCol();
  return (
    <View style={[s.stat, {backgroundColor: c('card'), borderColor: c('line')}]}>
      <T k="xs" lines={2}>
        {label}
      </T>
      <View style={s.statLine}>
        <T k="big" c={tone}>
          {value}
        </T>
        {unit ? <T k="xs">{unit}</T> : null}
      </View>
      {tag}
      {sub ? <T k="xs">{sub}</T> : null}
    </View>
  );
};

export type Cell = React.ReactNode;
export interface ColDef {
  t: string;
  w?: number;
  r?: boolean;
}
export type Line_ = {cells: Cell[]; tone?: Tone; head?: string; bold?: boolean};
/** `fit` squeezes the columns into the width of the card instead of sliding sideways. */
export const Table: React.FC<{cols: ColDef[]; rows: Line_[]; fit?: boolean}> = ({cols, rows, fit}) => {
  const {c, bg} = useCol();
  const cell = (d: ColDef, i: number): ViewStyle => (fit ? (d.w ? {width: d.w} : s.flex) : {width: d.w ?? (i ? 84 : 150)});
  const draw = (x: Cell, d: ColDef, tone?: Tone, bold?: boolean) =>
    typeof x === 'string' || typeof x === 'number' ? (
      <T k={bold ? 'b' : 's'} c={tone ?? 'ink2'} right={d.r}>
        {String(x)}
      </T>
    ) : (
      x
    );
  const body = (
    <View>
      <View style={[s.tr, {borderColor: c('line')}]}>
        {cols.map((d, i) => (
          <View key={i} style={cell(d, i)}>
            <T k="xs" right={d.r}>
              {d.t}
            </T>
          </View>
        ))}
      </View>
      {rows.map((r, n) =>
        r.head ? (
          <View key={n} style={[s.tr, {borderColor: c('line'), backgroundColor: c('field')}]}>
            <T k="xs" c="ink2">
              {r.head}
            </T>
          </View>
        ) : (
          <View key={n} style={[s.tr, {borderColor: c('line')}, r.tone && {backgroundColor: bg(r.tone)}]}>
            {cols.map((d, i) => (
              <View key={i} style={cell(d, i)}>
                {draw(r.cells[i], d, r.tone, r.bold)}
              </View>
            ))}
          </View>
        ),
      )}
    </View>
  );
  return fit ? (
    body
  ) : (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {body}
    </ScrollView>
  );
};

export const Sheet: React.FC<Kids & {open: boolean; title: string; sub?: string; onClose: () => void; footer?: React.ReactNode; big?: boolean}> = ({open, title, sub, onClose, footer, children}) => (
  <AppSheet open={open} title={tr(title)} onClose={onClose} footer={footer}>
    <Col gap={12}>
      {sub ? <T k="s">{sub}</T> : null}
      {children}
    </Col>
  </AppSheet>
);
/** A box to sign in with a finger. The drawing is kept as an SVG path on a 320 wide canvas. */
export const SIGN_W = 320;
const SIGN_H = 150;
export const SignPad: React.FC<{v: string; onChange: (v: string) => void; label: string}> = ({v, onChange, label}) => {
  const {c} = useCol();
  const [draw, setDraw] = useState('');
  const box = useRef(SIGN_W);
  const from = useRef({x: 0, y: 0});
  const now = useRef({v, onChange, draw: ''});
  now.current.v = v;
  now.current.onChange = onChange;
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: e => {
        from.current = {x: e.nativeEvent.locationX, y: e.nativeEvent.locationY};
        add('M', from.current.x, from.current.y);
      },
      // Measured from the start: outside the box, locationX belongs to whatever is under the finger.
      onPanResponderMove: (_, g) => add('L', from.current.x + g.dx, from.current.y + g.dy),
      onPanResponderRelease: () => {
        now.current.onChange(now.current.v + now.current.draw);
        now.current.draw = '';
        setDraw('');
      },
    }),
  ).current;
  const add = (k: string, x: number, y: number) => {
    const f = SIGN_W / box.current;
    now.current.draw += `${k}${(x * f).toFixed(1)} ${(y * f).toFixed(1)}`;
    setDraw(now.current.draw);
  };
  return (
    <View accessible accessibilityLabel={tr(label)} onLayout={e => (box.current = e.nativeEvent.layout.width || SIGN_W)} style={[s.sign, {backgroundColor: c('field'), borderColor: c('mut')}]} {...pan.panHandlers}>
      <View pointerEvents="none">
        <Svg width="100%" height="100%" viewBox={`0 0 ${SIGN_W} ${SIGN_H}`}>
          <Path d={v + draw || 'M0 0'} stroke={c('ink')} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
    </View>
  );
};
export const Empty: React.FC<Kids & {icon: IconName; title: string; t: string}> = ({icon, title, t, children}) => (
  <View style={s.empty}>
    <Badge n={icon} />
    <T k="h3" center>
      {title}
    </T>
    <T k="s" center>
      {t}
    </T>
    {children}
  </View>
);
export const Busy: React.FC<{t: string; children?: React.ReactNode}> = ({t, children}) => (
  <View style={s.empty} accessibilityLiveRegion="polite">
    <ActivityIndicator color={useCol().c('pri')} />
    <T k="s" center>
      {t}
    </T>
    {children}
  </View>
);
/** Shown on every tool until the APIs exist. */
export const SampleTag: React.FC = () => <Pill t="Sample data" tone="amb" icon="Info" />;

const s = StyleSheet.create({
  flex: {flex: 1},
  right: {textAlign: 'right'},
  center: {textAlign: 'center'},
  strike: {textDecorationLine: 'line-through'},
  row: {flexDirection: 'row', alignItems: 'center'},
  wrap: {flexWrap: 'wrap'},
  top: {alignItems: 'flex-start'},
  end: {justifyContent: 'flex-end'},
  between: {justifyContent: 'space-between'},
  grid: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch'},
  pill: {flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'flex-start', maxWidth: '100%'},
  card: {borderRadius: 16, borderWidth: 1, padding: 15},
  dash: {borderStyle: 'dashed'},
  toned: {borderWidth: 2},
  head: {flexDirection: 'row', alignItems: 'center', gap: 10},
  letter: {width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center'},
  panel: {borderRadius: 14, padding: 13, gap: 11},
  btn: {minHeight: 48, borderRadius: 99, borderWidth: 1, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7},
  btnSm: {minHeight: 42, paddingHorizontal: 14},
  full: {flex: 1},
  w600: {fontWeight: '600', letterSpacing: 0},
  off: {opacity: 0.45},
  iconBtn: {width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center'},
  chip: {minHeight: 40, borderRadius: 99, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center'},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  scrollChips: {gap: 8, paddingHorizontal: 15},
  bleed: {marginHorizontal: -15, flexGrow: 0},
  seg: {flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 3, gap: 3},
  segItem: {flex: 1, minHeight: 42, borderRadius: 11, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4},
  fld: {gap: 5},
  input: {minHeight: 46, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, fontSize: 15},
  bigIn: {fontSize: 21, fontWeight: '600', paddingHorizontal: 10},
  multi: {minHeight: 110, textAlignVertical: 'top', lineHeight: 21},
  sel: {flexDirection: 'row', alignItems: 'center', gap: 6},
  search: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, borderRadius: 99, borderWidth: 1, paddingLeft: 14},
  searchIn: {flex: 1, fontSize: 15, paddingVertical: 8},
  check: {flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 44},
  frame: {aspectRatio: 4 / 3, borderRadius: 10, overflow: 'hidden'},
  pic: {flex: 1, gap: 8, padding: 7, paddingBottom: 10, borderRadius: 14, borderWidth: 1.5},
  tick: {width: 21, height: 21, borderRadius: 7, borderWidth: 1.6, alignItems: 'center', justifyContent: 'center'},
  radio: {borderRadius: 11},
  dot: {width: 11, height: 11, borderRadius: 6},
  toggleHit: {minHeight: 44, justifyContent: 'center'},
  toggle: {width: 44, height: 26, borderRadius: 13, padding: 3},
  knob: {width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF'},
  knobOn: {marginLeft: 18},
  note: {flexDirection: 'row', gap: 9, borderRadius: 12, padding: 12},
  kv: {flex: 1, alignItems: 'flex-end'},
  avatar: {width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  badge: {width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  item: {borderRadius: 16, borderWidth: 1.5, padding: 13, gap: 11},
  flat: {paddingVertical: 9, gap: 10},
  bar: {height: 8, borderRadius: 4, overflow: 'hidden', flex: 1},
  barIn: {height: 8, borderRadius: 4},
  stat: {flex: 1, borderRadius: 16, borderWidth: 1, padding: 13, gap: 5},
  statLine: {flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 4},
  tr: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth},
  sign: {aspectRatio: 320 / 150, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', overflow: 'hidden'},
  empty: {alignItems: 'center', gap: 10, paddingVertical: 22, paddingHorizontal: 16},
});
