// A small 🔊 button that says a word or sentence, like the web's .say buttons.
import { Pressable, Text } from 'react-native';
import { useSay } from '@/hooks/useSay';
import { fonts, shape, useTheme } from '@/theme';

export default function SayButton({ text, label }: { text: string; label?: string }) {
  const { colors } = useTheme();
  const say = useSay();
  return (
    <Pressable
      onPress={() => say(text)}
      accessibilityRole="button"
      accessibilityLabel={`Listen to "${text}"`}
      hitSlop={6}
      style={({ pressed }) => ({
        minWidth: shape.touch - 8,
        minHeight: shape.touch - 8,
        paddingHorizontal: label ? 12 : 0,
        borderRadius: 999,
        borderWidth: 2,
        borderColor: colors.line,
        backgroundColor: pressed ? colors.sun : colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 6,
      })}
    >
      <Text style={{ fontSize: 15 }}>🔊</Text>
      {!!label && <Text style={{ fontFamily: fonts.display, fontSize: 15, color: colors.ink }}>{label}</Text>}
    </Pressable>
  );
}
