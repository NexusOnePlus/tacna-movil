import { useDark } from '@/features/settings/settings-provider';
import Svg, { Path, Rect } from 'react-native-svg';

type SearchIconProps = {
  size?: number;
};

export function SearchIcon({ size = 22 }: SearchIconProps) {
  const dark = useDark();
  return (
    <Svg width={size} height={(size / 22) * 22.9202} viewBox="0 0 22 22.9202" fill="none">
      <Path
        d="M13.5 0C18.1944 0 22 3.80558 22 8.5C22 13.1944 18.1944 17 13.5 17C8.80558 17 5 13.1944 5 8.5C5 3.80558 8.80558 0 13.5 0ZM13.5 5C11.567 5 10 6.567 10 8.5C10 10.433 11.567 12 13.5 12C15.433 12 17 10.433 17 8.5C17 6.567 15.433 5 13.5 5Z"
        fill={dark ? '#ADADAF' : '#767474'}
      />
      <Rect
        x="7.66878"
        y="12.4734"
        width="3.92877"
        height="10.8453"
        rx="1.96438"
        rotation={45}
        originX={7.66878}
        originY={12.4734}
        fill={dark ? '#ADADAF' : '#767474'}
      />
    </Svg>
  );
}
