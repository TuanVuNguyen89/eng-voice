// The lines under a sentence after reading it: the score and one sentence about it, or the error.
// note: an extra sentence (e.g. "You sounded like ship").
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import ScorePill from '@/components/ui/ScorePill';
import { Txt } from '@/components/ui/Text';
import type { Reading } from '@/hooks/useReadAloud';
import { useTheme } from '@/lib/theme';

export default function Verdict({
  result,
  error,
  note,
}: {
  result: Reading | null;
  error: string;
  note?: string;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  if (error) {
    return (
      <View
        accessibilityRole="alert"
        style={{
          paddingVertical: 8,
          paddingHorizontal: 12,
          borderRadius: 12,
          backgroundColor: colors.redSoft,
        }}
      >
        <Txt size="small" tone="red" center>
          {error}
        </Txt>
      </View>
    );
  }
  if (!result) return null;
  const perfect = result.score === 100;
  return (
    <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ScorePill score={result.score} label={`${result.score}%`} />
        <Txt weight="semibold" tone="inkStrong">
          {perfect ? t('practice.perfect') : t('practice.almost')}
        </Txt>
      </View>
      <Txt size="small" tone="mute" center>
        {perfect ? t('practice.perfectBody') : t('practice.almostBody')}
        {note ? ` ${note}` : ''}
      </Txt>
      <Txt size="caption" tone="faint" center>
        {t('practice.heard', { said: result.heard })}
      </Txt>
    </View>
  );
}
