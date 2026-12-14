// "Try:" and a topic's words in one sliding line; each says itself when tapped.
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView } from 'react-native';
import { Txt } from '@/components/ui/Text';
import { useSay } from '@/hooks/useSay';
import { useTheme } from '@/lib/theme';

export default function WordsRow({ words }: { words: string[] }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const say = useSay();
  if (!words.length) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ alignItems: 'center', gap: 6, paddingHorizontal: 16 }}
      style={{ marginHorizontal: -16, flexGrow: 0 }}
    >
      <Txt size="small" tone="mute">
        {t('talk.tryWords')}
      </Txt>
      {words.slice(0, 8).map((w) => (
        <Pressable
          key={w}
          onPress={() => say(w)}
          accessibilityRole="button"
          accessibilityLabel={t('common.listenTo', { text: w })}
          style={({ pressed }) => ({
            paddingVertical: 5,
            paddingHorizontal: 10,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: colors.line,
            backgroundColor: pressed ? colors.chipBg : colors.surface,
          })}
        >
          <Txt size="small" weight="medium" tone="inkStrong">
            {w}
          </Txt>
        </Pressable>
      ))}
    </ScrollView>
  );
}
