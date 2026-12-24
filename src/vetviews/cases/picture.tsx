import React from 'react';
import {picture, type Shape} from '../../vetcore/cases/pictures';
import type {Finding} from '../../vetcore/cases/store';
import {Col, Frame, Grid, Path, Svg, T} from '../../vetkit';

/** The drawing of a sign or lesion, as wide as its box. Nothing for a finding the vet typed in. */
export const Picture: React.FC<{n: string}> = React.memo(({n}) => {
  const shapes = picture(n);
  return shapes ? (
    <Svg width="100%" height="100%" viewBox="0 0 120 90" accessibilityLabel={n}>
      <Path d="M0 0H120V90H0Z" fill="#C5DAE4" />
      {shapes.map((s: Shape, i) => (
        <Path key={i} d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke} strokeWidth={s.w} strokeDasharray={s.dash} strokeLinecap={s.dash ? 'butt' : 'round'} strokeLinejoin="round" opacity={s.o ?? 1} transform={s.t} vectorEffect="none" />
      ))}
    </Svg>
  ) : null;
});
/** The recorded findings as pictures with their names, for the report. */
export const Pictures: React.FC<{list: Finding[]; text: (f: Finding) => string}> = ({list, text}) => (
  <Grid cols={3} wide={6} gap={8}>
    {list
      .filter(f => picture(f.n))
      .map(f => (
        <Col key={f.n} gap={4}>
          <Frame>
            <Picture n={f.n} />
          </Frame>
          <T k="xs" c="ink2">
            {f.n}
          </T>
          <T k="xs">{text(f)}</T>
        </Col>
      ))}
  </Grid>
);
