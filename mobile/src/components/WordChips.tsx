// The topic's suggested words, scrolling sideways; tapping one says it.
import { Pressable, ScrollView, Text } from 'react-native';
import { useSay } from '@/hooks/useSay';
import { fonts, shape, useTheme } from '@/theme';

export default function WordChips({ words }: { words: string[] }) {
  const { colors } = useTheme();
  const say = useSay();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingVertical: 4, paddingRight: 8 }}
      accessibilityLabel="Suggested words, tap to hear"
    >
      {words.map((w) => (
        <Pressable
          key={w}
          onPress={() => say(w)}
          accessibilityRole="button"
          accessibilityLabel={`Listen to "${w}"`}
          style={({ pressed }) => ({
            minHeight: shape.touch - 8,
            paddingHorizontal: 12,
            justifyContent: 'center',
            borderRadius: 999,
            borderWidth: 2,
            borderColor: colors.line,
            backgroundColor: pressed ? colors.note : colors.surface,
          })}
        >
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink }}>🔊 {w}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
