// One line of Settings: a label with an optional hint under it, and its control beside it (or
// under it when `stack`, for wide controls).
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export default function SettingRow({
  label,
  hint,
  stack,
  first,
  children,
}: {
  label: string;
  hint?: string;
  stack?: boolean;
  first?: boolean; // no line above the first row of a group
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: stack ? 'column' : 'row',
        alignItems: stack ? 'stretch' : 'center',
        gap: stack ? 10 : 12,
        paddingVertical: 12,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.line,
      }}
    >
      <View style={{ flex: stack ? undefined : 1, gap: 2 }}>
        <Txt weight="medium" tone="inkStrong">
          {label}
        </Txt>
        {hint ? (
          <Txt size="small" tone="mute">
            {hint}
          </Txt>
        ) : null}
      </View>
      {children}
    </View>
  );
}
