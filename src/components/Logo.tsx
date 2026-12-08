import React from 'react';
import Svg, { Rect, Path, Circle } from 'react-native-svg';

/** Le logo KichtApp : l'escalier et la pièce. */
export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no">
      <Rect x={2} y={2} width={96} height={96} rx={26} fill="#7C3AED" />
      <Path d="M19 84V68h20V54h20V40h22v44z" fill="#FFFFFF" />
      <Circle cx={70} cy={27} r={11} fill="#FBBF24" />
    </Svg>
  );
}
