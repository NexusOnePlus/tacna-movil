import Svg, { Path } from 'react-native-svg';

type CloseIconProps = {
  size?: number;
  color?: string;
};

export function CloseIcon({ size = 14, color = 'rgba(0, 0, 0, 0.45)' }: CloseIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 14 14" fill="none">
      <Path d="M1 1l12 12M13 1L1 13" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}
