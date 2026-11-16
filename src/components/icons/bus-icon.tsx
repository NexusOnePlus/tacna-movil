import Svg, { Circle, Path, Rect } from 'react-native-svg';

type BusIconProps = {
  size?: number;
  color?: string;
  detailColor?: string;
};

export function BusIcon({ size = 22, color = '#FFFFFF', detailColor = '#1B63D6' }: BusIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">

      <Path
        d="M6 3.5h12a3 3 0 0 1 3 3V16a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6.5a3 3 0 0 1 3-3Z"
        fill={color}
      />

      <Rect x="6" y="6" width="12" height="5.2" rx="1.6" fill={detailColor} />

      <Circle cx="7.6" cy="14.6" r="1.15" fill={detailColor} />
      <Circle cx="16.4" cy="14.6" r="1.15" fill={detailColor} />

      <Rect x="6.6" y="18.4" width="3.4" height="2.6" rx="1.3" fill={color} />
      <Rect x="14" y="18.4" width="3.4" height="2.6" rx="1.3" fill={color} />
    </Svg>
  );
}
