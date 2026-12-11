// A sentence after a reading, word by word: words Sao heard stay as they are, missed words turn red
// with an underline and say themselves when tapped. `words` comes from compareWords().
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { useSay } from '@/hooks/useSay';
import { fonts, useTheme } from '@/theme';

export default function ScoredSentence({
  words,
  size = 26,
  center = true,
}: {
  words: { w: string; ok: boolean }[];
  size?: number;
  center?: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const say = useSay();
  return (
    <Text
      style={{
        fontFamily: fonts.semibold,
        fontSize: size,
        lineHeight: size * 1.22,
        letterSpacing: -size * 0.025,
        color: colors.inkStrong,
        textAlign: center ? 'center' : 'left',
      }}
    >
      {words.map((x, i) => (
        <Text key={i}>
          {x.ok ? (
            x.w
          ) : (
            <Text
              onPress={() => say(x.w)}
              accessibilityRole="button"
              accessibilityLabel={`${x.w}, ${t('common.missed')}`}
              style={{ color: colors.red, textDecorationLine: 'underline', textDecorationColor: colors.red }}
            >
              {x.w}
            </Text>
          )}
          {i < words.length - 1 ? ' ' : ''}
        </Text>
      ))}
    </Text>
  );
}
