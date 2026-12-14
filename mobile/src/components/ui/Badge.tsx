// The grey pill above a title ("Sao · AI speaking partner"), optionally with Sao and a status dot.
import { View } from 'react-native';
import Mascot from '@/components/brand/Mascot';
import { useTheme } from '@/lib/theme';
import { Txt } from './Text';

export default function Badge({
  children,
  withSao,
  live,
}: {
  children: string;
  withSao?: boolean;
  /** A dot at the end: green when Sao is on, amber while busy, grey when idle. */
  live?: 'on' | 'busy' | 'idle';
}) {
  const { colors } = useTheme();
  const dot = live && { on: colors.green, busy: colors.amber, idle: colors.faint }[live];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'center',
        gap: 7,
        paddingVertical: 5,
        paddingLeft: withSao ? 5 : 12,
        paddingRight: 12,
        borderRadius: 999,
        backgroundColor: colors.chipBg,
      }}
    >
      {withSao && (
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <Mascot size={17} decorative still />
        </View>
      )}
      <Txt size="small" weight="medium" tone="inkStrong">
        {children}
      </Txt>
      {dot && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dot }} />}
    </View>
  );
}
