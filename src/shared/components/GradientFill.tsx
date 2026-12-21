import React, {useState} from 'react';
import {LayoutChangeEvent, StyleSheet, View} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';

export interface GradientStop {
  offset: number;
  color: string;
  opacity?: number;
}

export interface GradientFillProps {
  /** Unique id per screen (SVG gradient ids are global). */
  id: string;
  stops: GradientStop[];
  /** 'vertical' (top→bottom, default), 'horizontal' or 'diagonal'. */
  direction?: 'vertical' | 'horizontal' | 'diagonal';
  radius?: number;
}

const VECTORS = {
  vertical: {x1: '0', y1: '0', x2: '0', y2: '1'},
  horizontal: {x1: '0', y1: '0', x2: '1', y2: '0'},
  diagonal: {x1: '0', y1: '0', x2: '1', y2: '1'},
} as const;

/**
 * Absolute-fill linear gradient that measures its container and draws at the
 * exact pixel size. (react-native-svg's "100%" sizing can lag behind when the
 * parent grows after first layout, leaving an unpainted strip.)
 */
export const GradientFill: React.FC<GradientFillProps> = ({
  id,
  stops,
  direction = 'vertical',
  radius = 0,
}) => {
  const [size, setSize] = useState<{w: number; h: number} | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const {width, height} = e.nativeEvent.layout;
    if (!size || Math.abs(size.w - width) > 0.5 || Math.abs(size.h - height) > 0.5) {
      setSize({w: width, h: height});
    }
  };
  const v = VECTORS[direction];

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
      {size ? (
        <Svg width={size.w} height={size.h}>
          <Defs>
            <LinearGradient id={id} x1={v.x1} y1={v.y1} x2={v.x2} y2={v.y2}>
              {stops.map(s => (
                <Stop
                  key={`${s.offset}-${s.color}`}
                  offset={s.offset}
                  stopColor={s.color}
                  stopOpacity={s.opacity ?? 1}
                />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={size.w} height={size.h} rx={radius} fill={`url(#${id})`} />
        </Svg>
      ) : null}
    </View>
  );
};

export default GradientFill;
