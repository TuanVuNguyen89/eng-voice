// Sentences per day over the last 14 days, as blue bars (today in full blue). Tap a bar for the
// day's numbers; screen readers hear each day as a button with the same numbers.
import type { ProgressDay } from '@shared/apiClient';
import { tipSide } from '@shared/progress';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Panel from '@/components/ui/Panel';
import { Txt } from '@/components/ui/Text';
import { dayText } from '@/lib/format';
import { useTheme } from '@/lib/theme';

const PLOT = 120; // px

export default function ActivityChart({ days }: { days: ProgressDay[] }) {
  const { t } = useTranslation();
  const { colors, dark } = useTheme();
  const [picked, setPicked] = useState<number | null>(null);

  const max = Math.max(1, ...days.map((d) => d.turns));
  const quiet = days.every((d) => d.turns === 0);
  const tip = picked !== null ? days[picked] : null;
  const side = picked !== null ? tipSide(picked, days.length) : '';
  const axis = (i: number) => {
    if (i === days.length - 1) return t('progress.today');
    if (i === 0 || i === 7) return dayText(days[i].date, { month: 'short', day: 'numeric' });
    return '';
  };
  const dayLabel = (d: ProgressDay) =>
    [
      dayText(d.date, { weekday: 'long', month: 'long', day: 'numeric' }),
      t('progress.sentences', { count: d.turns }),
      d.avg_score !== null ? t('progress.avg', { score: d.avg_score }) : '',
    ]
      .filter(Boolean)
      .join(', ');
  // A pale blue for past days, full blue for today and the picked day.
  const pale = dark ? 'rgba(96,165,250,0.35)' : 'rgba(31,111,235,0.24)';

  return (
    <Panel style={{ gap: 14 }}>
      <Txt weight="semibold" tone="inkStrong" accessibilityRole="header">
        {t('progress.chartTitle')}{' '}
        <Txt size="small" tone="faint">
          {t('progress.chartRange')}
        </Txt>
      </Txt>
      {quiet ? (
        <Txt size="small" tone="mute">
          {t('progress.chartEmpty')}
        </Txt>
      ) : (
        <View>
          <View style={{ height: PLOT, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
            {days.map((d, i) => {
              const on = picked === i || i === days.length - 1;
              return (
                <Pressable
                  key={d.date}
                  onPress={() => setPicked((p) => (p === i ? null : i))}
                  accessibilityRole="button"
                  accessibilityLabel={dayLabel(d)}
                  accessibilityState={{ selected: picked === i }}
                  style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}
                >
                  <View
                    style={{
                      height: Math.max(3, (d.turns / max) * PLOT),
                      borderTopLeftRadius: 4,
                      borderTopRightRadius: 4,
                      borderBottomLeftRadius: 2,
                      borderBottomRightRadius: 2,
                      backgroundColor: on ? colors.blue : pale,
                    }}
                  />
                </Pressable>
              );
            })}
          </View>
          {tip && picked !== null && (
            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[
                {
                  position: 'absolute',
                  top: -8,
                  paddingVertical: 6,
                  paddingHorizontal: 10,
                  borderRadius: 8,
                  backgroundColor: colors.btn,
                },
                side === 'end'
                  ? { right: `${((days.length - picked - 1) / days.length) * 100}%` }
                  : side === 'start'
                    ? { left: `${(picked / days.length) * 100}%` }
                    : {
                        left: `${((picked + 0.5) / days.length) * 100}%`,
                        transform: [{ translateX: -60 }],
                        width: 120,
                      },
              ]}
            >
              <Txt size="caption" weight="semibold" style={{ color: colors.btnInk }}>
                {dayText(tip.date, { weekday: 'short', month: 'short', day: 'numeric' })}
              </Txt>
              <Txt size="caption" style={{ color: colors.btnInk }}>
                {t('progress.sentences', { count: tip.turns })}
              </Txt>
              {tip.avg_score !== null && (
                <Txt size="caption" style={{ color: colors.btnInk }}>
                  {t('progress.avg', { score: tip.avg_score })}
                </Txt>
              )}
            </View>
          )}
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}
          >
            {[0, 7, days.length - 1].map((i) => (
              <Txt key={i} size="caption" tone="faint">
                {axis(i)}
              </Txt>
            ))}
          </View>
        </View>
      )}
    </Panel>
  );
}
