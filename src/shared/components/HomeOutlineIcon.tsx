import React from 'react';
import Svg, {Path} from 'react-native-svg';

export interface HomeOutlineIconProps {
  size?: number;
  color: string;
  strokeWidth?: number;
}

/** House with an open inside: lucide's door lines run together at tab-bar size. */
export const HomeOutlineIcon: React.FC<HomeOutlineIconProps> = ({size = 24, color, strokeWidth = 1.8}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3.5 10.9a2 2 0 0 1 .74-1.55l6.5-5.28a2 2 0 0 1 2.52 0l6.5 5.28a2 2 0 0 1 .74 1.55V18.5a2.5 2.5 0 0 1-2.5 2.5H6a2.5 2.5 0 0 1-2.5-2.5z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <Path d="M9 16.8h6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);
