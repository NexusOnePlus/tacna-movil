import Svg, { Path, Rect } from 'react-native-svg';

type MicIconProps = {
  size?: number;
  color?: string;
};

export function MicIcon({ size = 22, color = '#FFFFFF' }: MicIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="9" y="3" width="6" height="11" rx="3" fill={color} />
      <Path
        d="M5.5 11a6.5 6.5 0 0 0 13 0"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Path d="M12 17.5V21" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}
