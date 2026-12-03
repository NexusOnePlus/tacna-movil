import Svg, { Circle, Path } from 'react-native-svg';

type LocateIconProps = {
  size?: number;
  color?: string;
};

export function LocateIcon({ size = 20, color = '#1B63D6' }: LocateIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="7" stroke={color} strokeWidth={1.8} />
      <Circle cx="12" cy="12" r="2.4" fill={color} />
      <Path
        d="M12 2v3M12 19v3M2 12h3M19 12h3"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}
