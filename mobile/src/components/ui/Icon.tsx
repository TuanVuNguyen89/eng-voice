// A line icon from @shared/icons, the same set as the web app. Decorative: label the control around it.
import { ICONS } from '@shared/icons';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useTheme } from '@/lib/theme';

const SIZES = { sm: 15, md: 18, lg: 22, xl: 26 } as const;

export type IconName = keyof typeof ICONS & string;

export default function Icon({
  name,
  size = 'md',
  color,
}: {
  name: IconName;
  size?: keyof typeof SIZES;
  color?: string;
}) {
  const { colors } = useTheme();
  const px = SIZES[size];
  const xml = `<svg viewBox="0 0 24 24" fill="none" stroke="${color ?? colors.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ''}</svg>`;
  // Hidden from screen readers by a View: the svg element itself takes no accessibility props on web.
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <SvgXml xml={xml} width={px} height={px} />
    </View>
  );
}
