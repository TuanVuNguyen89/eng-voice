// A score out of 100, green (85+), amber (60+) or red, with a label for screen readers.
import { scoreTone } from '@shared/score';
import { View } from 'react-native';
import { useTheme } from '@/lib/theme';
import { Txt } from './Text';

export default function ScorePill({ score, label }: { score: number | null; label?: string }) {
  const { colors } = useTheme();
  if (score === null || score === undefined) return null;
  const tone = scoreTone(score);
  const [bg, ink] = {
    good: [colors.greenSoft, colors.green],
    warm: [colors.amberSoft, colors.amber],
    bad: [colors.redSoft, colors.red],
  }[tone];
  return (
    <View
      accessible
      accessibilityLabel={label ?? String(score)}
      style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: bg }}
    >
      <Txt size="small" weight="semibold" style={{ color: ink }}>
        {String(score)}
      </Txt>
    </View>
  );
}
