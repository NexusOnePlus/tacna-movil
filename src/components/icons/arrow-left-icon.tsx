import Svg, { Path } from 'react-native-svg';

type ArrowLeftIconProps = {
  size?: number;
  color?: string;
};

export function ArrowLeftIcon({ size = 18, color = '#010101' }: ArrowLeftIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Path
        d="M11.5 3.5 6 9l5.5 5.5"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
