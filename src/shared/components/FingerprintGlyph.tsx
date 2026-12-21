import React from 'react';
import Svg, {ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop} from 'react-native-svg';

export interface FingerprintGlyphProps {
  size: number;
  /** Unique per drawing: SVG ids are global. */
  id: string;
  /** Top and bottom ink colours. */
  ink: [string, string];
}

const W = 100;
const H = 124;
const CX = 50;
/** Height of the whorl's centre. */
const CORE = 56;

/**
 * Ridges of a loop pattern: nested arches around a core that lean slightly to one side and open
 * downwards. Broken strokes give them the uneven look of a real print.
 */
const RIDGES = [
  {r: 4.5, lean: 3, legs: [22, 12], dash: '40 200'},
  {r: 10.5, lean: 3.4, legs: [44, 30], dash: '34 4 58 3.5 60'},
  {r: 16.5, lean: 3.2, legs: [62, 48], dash: '52 3.5 34 4 90'},
  {r: 22.5, lean: 2.8, legs: [64, 62], dash: '24 4 66 3.5 48 4 60'},
  {r: 28.5, lean: 2.2, legs: [58, 64], dash: '60 3.5 42 4 70 3.5 40'},
  {r: 34.5, lean: 1.4, legs: [48, 56], dash: '30 4 88 3.5 36 4 60'},
  {r: 40.5, lean: 0.6, legs: [34, 42], dash: '46 3.5 70 4 60'},
  {r: 46, lean: 0, legs: [16, 22], dash: '20 4 110 3.5 40'},
].map(({r, lean, legs, dash}) => {
  const left = CX - r;
  const right = CX + r;
  const top = CORE - r * 1.12;
  const k = r * 0.56;
  return {
    dash,
    d:
      `M${left + lean * 2.2} ${CORE + legs[0]}` +
      `Q${left - 0.6} ${CORE + legs[0] * 0.5} ${left} ${CORE}` +
      `C${left} ${CORE - k * 1.12} ${CX - k + lean} ${top} ${CX + lean} ${top}` +
      `C${CX + k + lean} ${top} ${right} ${CORE - k * 1.12} ${right} ${CORE}` +
      `Q${right + 0.8} ${CORE + legs[1] * 0.5} ${right - lean * 1.4} ${CORE + legs[1]}`,
  };
});

export const FINGERPRINT_RATIO = H / W;

/** A realistic fingerprint, drawn (no image file) so it stays sharp and takes any colour. */
export const FingerprintGlyph: React.FC<FingerprintGlyphProps> = ({size, id, ink}) => (
  <Svg width={size} height={size * FINGERPRINT_RATIO} viewBox={`0 0 ${W} ${H}`}>
    <Defs>
      <ClipPath id={`${id}-clip`}>
        <Ellipse cx={CX} cy={H / 2} rx={47} ry={60} />
      </ClipPath>
      <LinearGradient id={`${id}-ink`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={H}>
        <Stop offset="0" stopColor={ink[0]} />
        <Stop offset="1" stopColor={ink[1]} />
      </LinearGradient>
    </Defs>
    <G clipPath={`url(#${id}-clip)`}>
      {RIDGES.map(({d, dash}) => (
        <Path
          key={d}
          d={d}
          fill="none"
          stroke={`url(#${id}-ink)`}
          strokeWidth={3.1}
          strokeLinecap="round"
          strokeDasharray={dash.split(' ').map(Number)}
        />
      ))}
    </G>
  </Svg>
);
