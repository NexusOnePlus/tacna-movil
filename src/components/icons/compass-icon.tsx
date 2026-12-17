import Svg, { Circle, Path } from 'react-native-svg';

type CompassIconProps = {
  size?: number;
  north?: string;
  south?: string;
};

/** Aguja de brújula: el extremo rojo señala el norte. */
export function CompassIcon({
  size = 22,
  north = '#E5484D',
  south = '#8E8E93',
}: CompassIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 2.6 16.2 12H7.8L12 2.6Z" fill={north} />
      <Path d="M12 21.4 7.8 12h8.4L12 21.4Z" fill={south} />
      <Circle cx="12" cy="12" r="1.5" fill="#FFFFFF" />
    </Svg>
  );
}
