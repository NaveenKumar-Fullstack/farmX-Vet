import React from 'react';
import {StyleSheet, useWindowDimensions, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle, ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Stop} from 'react-native-svg';
import {FarmXLogo} from '@/shared/components/brand/FarmXLogo';
import {AppText} from '@/shared/components/AppText';

const CURVE = 34;

/** FarmX orange with soft light and rings; its lower edge bows, so the page below reads as a sheet. */
export const HeroArt: React.FC<{height: number}> = ({height}) => {
  const {width} = useWindowDimensions();
  const edge = `M0 0 H${width} V${height - CURVE} Q${width / 2} ${height + CURVE * 0.7} 0 ${height - CURVE} Z`;
  return (
    <Svg width={width} height={height} style={styles.art} pointerEvents="none">
      <Defs>
        <LinearGradient id="heroBg" x1="0" y1="0" x2="0.6" y2="1">
          <Stop offset="0" stopColor="#FF6A2B" />
          <Stop offset="0.5" stopColor="#FF3B0B" />
          <Stop offset="1" stopColor="#DE2704" />
        </LinearGradient>
        <RadialGradient id="heroLight" gradientUnits="userSpaceOnUse" cx={width * 0.5} cy={height * 0.5} r={width * 0.62}>
          <Stop offset="0" stopColor="#FFE2CC" stopOpacity={0.4} />
          <Stop offset="1" stopColor="#FFE2CC" stopOpacity={0} />
        </RadialGradient>
        <ClipPath id="heroEdge">
          <Path d={edge} />
        </ClipPath>
      </Defs>
      <Path d={edge} fill="url(#heroBg)" />
      <Path d={edge} fill="url(#heroLight)" />
      <G clipPath="url(#heroEdge)">
        {[0.28, 0.46, 0.66].map((r, i) => (
          <Circle key={r} cx={width / 2} cy={height * 0.5} r={width * r} fill="none" stroke="#FFFFFF" strokeOpacity={0.2 - i * 0.05} />
        ))}
      </G>
    </Svg>
  );
};

export const HeroLogo: React.FC<{size?: number}> = ({size = 30}) => (
  <View style={styles.logo} accessible accessibilityRole="image" accessibilityLabel="FarmX Vet">
    <FarmXLogo size={size} tone="white" style={styles.word} />
    <View style={styles.chip}>
      <AppText allowFontScaling={false} style={styles.chipText}>
        VET
      </AppText>
    </View>
  </View>
);

/** Short hero for the first screens: logo and one line under it. */
export const BrandHero: React.FC<{text?: string}> = ({text}) => {
  const insets = useSafeAreaInsets();
  const height = insets.top + (text ? 168 : 140);
  return (
    <View style={{height}}>
      <HeroArt height={height} />
      <View style={[styles.body, {paddingTop: insets.top}]}>
        <HeroLogo size={36} />
        {text ? (
          <AppText variant="label" align="center" maxFontSizeMultiplier={1.2} style={styles.text}>
            {text}
          </AppText>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  art: {position: 'absolute', top: 0, left: 0},
  body: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: CURVE, paddingHorizontal: 24},
  logo: {flexDirection: 'row', alignItems: 'center', gap: 10},
  word: {alignSelf: 'auto'},
  chip: {backgroundColor: '#FFFFFF', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3},
  chipText: {color: '#E23206', fontSize: 13, lineHeight: 17, letterSpacing: 1.6, fontWeight: '800'},
  text: {color: '#FFFFFF', marginTop: 8},
});
