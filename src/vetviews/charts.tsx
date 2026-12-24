import React, {useState} from 'react';
import {Circle, Col, type Ink, Line, Path, Row, Svg, T, useCol} from '../vetkit';

const W = 320;
const path = (v: number[], x: (i: number) => number, y: (n: number) => number) => v.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join('');

/** The flock against its standard. Tap or point is not needed to read it: the ends are written out. */
export const Trend: React.FC<{v: number[]; std?: number[] | null; from: string; to: string; unit?: string; tone?: Ink; h?: number; d?: number; name?: string}> = ({v, std, from, to, unit = '', tone = 'red', h = 130, d = 1, name = 'Flock'}) => {
  const {c} = useCol();
  const all = [...v, ...(std ?? [])];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo || 1) * 0.12;
  const x = (i: number) => 6 + (i * (W - 12)) / Math.max(1, v.length - 1);
  const y = (n: number) => 8 + ((hi + pad - n) * (h - 16)) / (hi - lo + 2 * pad);
  const label = `${name}: ${from} ${v[0].toFixed(d)}${unit}, ${to} ${v[v.length - 1].toFixed(d)}${unit}`;
  return (
    <Col gap={6}>
      <Row between>
        <Row gap={6}>
          <Key tone={tone} />
          <T k="xs">{name}</T>
          {std ? (
            <>
              <Key tone="mut" dash />
              <T k="xs">Standard</T>
            </>
          ) : null}
        </Row>
        <T k="xs">{`${hi.toFixed(d)} to ${lo.toFixed(d)}${unit}`}</T>
      </Row>
      <Svg width="100%" height={h} viewBox={`0 0 ${W} ${h}`} preserveAspectRatio="none" accessibilityLabel={label}>
        {[0, 0.5, 1].map(p => (
          <Line key={p} x1={0} x2={W} y1={8 + p * (h - 16)} y2={8 + p * (h - 16)} stroke={c('line')} strokeWidth={1} />
        ))}
        {std ? <Path d={path(std, x, y)} fill="none" stroke={c('mut')} strokeWidth={1.8} strokeDasharray="5 4" /> : null}
        <Path d={path(v, x, y)} fill="none" stroke={c(tone)} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" />
        <Circle cx={x(v.length - 1)} cy={y(v[v.length - 1])} r={4} fill={c(tone)} />
      </Svg>
      <Row between>
        <T k="xs">{from}</T>
        <T k="xs">{to}</T>
      </Row>
    </Col>
  );
};
const Key: React.FC<{tone: Ink; dash?: boolean}> = ({tone, dash}) => {
  const {c} = useCol();
  return (
    <Svg width={16} height={6} viewBox="0 0 16 6">
      <Line x1={0} x2={16} y1={3} y2={3} stroke={c(tone)} strokeWidth={2.4} strokeDasharray={dash ? '4 3' : undefined} />
    </Svg>
  );
};

export const Spark: React.FC<{v: number[]; tone: Ink; h?: number}> = ({v, tone, h = 30}) => {
  const {c} = useCol();
  const lo = Math.min(...v);
  const span = Math.max(...v) - lo || 1;
  return (
    <Svg width="100%" height={h} viewBox={`0 0 100 ${h}`} preserveAspectRatio="none">
      <Path d={path(v, i => 1 + (i * 98) / Math.max(1, v.length - 1), n => 3 + ((lo + span - n) * (h - 6)) / span)} fill="none" stroke={c(tone)} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
};

/** Swaps a list for a short one with "Show all". */
export const useMore = <X,>(list: X[], n: number) => {
  const [all, setAll] = useState(false);
  return {shown: all ? list : list.slice(0, n), more: list.length > n, all, toggle: () => setAll(!all)};
};
