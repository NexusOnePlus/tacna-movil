import { useDark } from '@/features/settings/settings-provider';
import Svg, { Path } from 'react-native-svg';

type ArrowLeftIconProps = {
  size?: number;
  color?: string;
};

export function ArrowLeftIcon({ size = 18, color }: ArrowLeftIconProps) {
  const dark = useDark();
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Path
        d="M11.5 3.5 6 9l5.5 5.5"
        stroke={color ?? (dark ? '#F5F5F7' : '#010101')}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
