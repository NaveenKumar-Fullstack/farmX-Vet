import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import Svg, {Circle, Line, Path, Rect} from 'react-native-svg';
import {useTheme} from '@/core/theme/ThemeContext';
import {AppText} from './AppText';
import {num} from '@/shared/utils/format';

/** One hue per series, readable on both themes; always shown with a legend. */
export const useSeriesColors = () => {
  const {isDarkMode: d} = useTheme();
  return {CHAT: d ? '#60A5FA' : '#2563EB', VOICE: d ? '#FBBF24' : '#D97706', VIDEO: '#FF3B0B', bad: d ? '#F87171' : '#DC2626', good: d ? '#4ADE80' : '#16A34A'};
};

export const Legend: React.FC<{items: {label: string; color: string}[]}> = ({items}) => (
  <View style={styles.legend}>
    {items.map(i => (
      <View key={i.label} style={styles.legendItem}>
        <View style={[styles.dot, {backgroundColor: i.color}]} />
        <AppText variant="caption" color="textSecondary">
          {i.label}
        </AppText>
      </View>
    ))}
  </View>
);

export interface BarDatum {
  key: string;
  /** Under the bar; empty for the ones in between. */
  label: string;
  /** Shown when the bar is tapped, and read aloud. */
  detail: string;
  parts: {value: number; color: string}[];
}

/** Stacked bars. Tap one to read its value. */
export const BarChart: React.FC<{data: BarDatum[]; height?: number}> = ({data, height = 120}) => {
  const {colors} = useTheme();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const total = (d: BarDatum) => d.parts.reduce((s, p) => s + p.value, 0);
  const max = Math.max(1, ...data.map(total));
  const slot = width / Math.max(1, data.length);
  const bar = Math.min(26, slot * 0.62);
  const chosen = data.find(d => d.key === picked);
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <AppText variant="caption" weight="600" color={chosen ? 'textPrimary' : 'textTertiary'} style={styles.readout}>
        {/* Nothing picked: the value of the top line, so the bars can be read. */}
        {chosen?.detail ?? num(max)}
      </AppText>
      <View style={{height}}>
        {width ? (
          <Svg width={width} height={height}>
            {[0, 0.5, 1].map(g => (
              <Line key={g} x1={0} x2={width} y1={1 + (height - 2) * g} y2={1 + (height - 2) * g} stroke={colors.border} strokeWidth={StyleSheet.hairlineWidth} />
            ))}
            {data.map((d, i) => {
              let y = height - 1;
              return d.parts.map((p, j) => {
                const h = (p.value / max) * (height - 2);
                y -= h;
                return h > 0 ? (
                  <Rect key={`${d.key}${j}`} x={i * slot + (slot - bar) / 2} y={y} width={bar} height={Math.max(h - 1.5, 1)} rx={3} fill={p.color} opacity={picked && picked !== d.key ? 0.35 : 1} />
                ) : null;
              });
            })}
          </Svg>
        ) : null}
        <View style={[StyleSheet.absoluteFill, styles.hits]}>
          {data.map(d => (
            <Pressable key={d.key} style={styles.flex} onPress={() => setPicked(picked === d.key ? null : d.key)} accessibilityRole="button" accessibilityLabel={d.detail} />
          ))}
        </View>
      </View>
      <View style={styles.axis}>
        {data.map(d => (
          <AppText key={d.key} variant="caption" color="textTertiary" align="center" numberOfLines={1} maxFontSizeMultiplier={1.1} style={styles.tick}>
            {d.label}
          </AppText>
        ))}
      </View>
    </View>
  );
};

export interface LinePoint {
  key: string;
  label: string;
  detail: string;
  /** null leaves a gap. */
  value: number | null;
}

/** One line. Tap to read a point. `from` fixes the bottom of the scale (0 for counts). */
export const LineChart: React.FC<{data: LinePoint[]; color: string; height?: number; from?: number; to?: number}> = ({data, color, height = 96, from = 0, to}) => {
  const {colors} = useTheme();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const values = data.flatMap(d => (d.value === null ? [] : [d.value]));
  const max = to ?? Math.max(from + 1, ...values);
  const slot = width / Math.max(1, data.length);
  const x = (i: number) => slot * (i + 0.5);
  const y = (v: number) => 6 + (1 - (v - from) / (max - from)) * (height - 12);
  let path = '';
  data.forEach((d, i) => {
    if (d.value !== null) {
      path += `${path ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`;
    }
  });
  const chosen = data.findIndex(d => d.key === picked);
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <AppText variant="caption" weight="600" color={chosen >= 0 ? 'textPrimary' : 'textTertiary'} style={styles.readout}>
        {data[chosen]?.detail ?? ' '}
      </AppText>
      <View style={{height}}>
        {width && path ? (
          <Svg width={width} height={height}>
            <Line x1={0} x2={width} y1={height - 1} y2={height - 1} stroke={colors.border} strokeWidth={1} />
            <Path d={path} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {data.map((d, i) => (d.value === null ? null : <Circle key={d.key} cx={x(i)} cy={y(d.value)} r={i === chosen ? 5 : 2.8} fill={i === chosen ? color : colors.surface} stroke={color} strokeWidth={2} />))}
          </Svg>
        ) : null}
        <View style={[StyleSheet.absoluteFill, styles.hits]}>
          {data.map(d => (
            <Pressable key={d.key} style={styles.flex} onPress={() => setPicked(picked === d.key ? null : d.key)} accessibilityRole="button" accessibilityLabel={d.detail} />
          ))}
        </View>
      </View>
      <View style={styles.axis}>
        {data.map(d => (
          <AppText key={d.key} variant="caption" color="textTertiary" align="center" numberOfLines={1} maxFontSizeMultiplier={1.1} style={styles.tick}>
            {d.label}
          </AppText>
        ))}
      </View>
    </View>
  );
};

/** Ranked horizontal bars with their value. */
export const RankBars: React.FC<{items: {label: string; value: number; text: string; color?: string}[]}> = ({items}) => {
  const {colors} = useTheme();
  const max = Math.max(1, ...items.map(i => i.value));
  return (
    <View style={styles.ranks}>
      {items.map(i => (
        <View key={i.label} accessible accessibilityLabel={`${i.label}: ${i.text}`}>
          <View style={styles.rankHead}>
            <AppText variant="label" numberOfLines={1} style={styles.flex}>
              {i.label}
            </AppText>
            <AppText variant="label" weight="700">
              {i.text}
            </AppText>
          </View>
          <View style={[styles.track, {backgroundColor: colors.surfaceMuted}]}>
            <View style={[styles.fill, {backgroundColor: i.color ?? colors.primary, width: `${(i.value / max) * 100}%`}]} />
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  legend: {flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 10},
  legendItem: {flexDirection: 'row', alignItems: 'center', gap: 6},
  dot: {width: 9, height: 9, borderRadius: 3},
  readout: {marginBottom: 6},
  hits: {flexDirection: 'row'},
  axis: {flexDirection: 'row', marginTop: 6},
  // Labels may be wider than a narrow slot; the neighbours are empty.
  tick: {flex: 1, marginHorizontal: -8},
  ranks: {gap: 12},
  rankHead: {flexDirection: 'row', gap: 10, marginBottom: 5},
  track: {height: 8, borderRadius: 4, overflow: 'hidden'},
  fill: {height: 8, borderRadius: 4},
});
