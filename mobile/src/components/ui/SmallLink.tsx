// A quiet tappable line under a title ("Daily life ⌄", "New conversation"), in the Meadow's small links.
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import { useTheme } from '@/lib/theme';

export default function SmallLink({
  children,
  label,
  onPress,
}: {
  children: ReactNode;
  label?: string; // what a screen reader says, when the content alone is not enough
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        minHeight: 32,
        paddingHorizontal: 10,
        borderRadius: 999,
        backgroundColor: pressed ? colors.chipBg : colors.glass,
      })}
    >
      {children}
    </Pressable>
  );
}
