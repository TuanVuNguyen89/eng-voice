// Feedback on one learner turn, a sticky note under the bubble. Collapsed it is a one-line badge
// ("80/100 · 1 fix · 2 tips"); open it shows the corrections and pronunciation tips.
import type { Feedback as FeedbackData } from '@shared/apiClient';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import SayButton from '@/components/SayButton';
import { Body } from '@/components/ui';
import { fonts, shape, useTheme } from '@/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Feedback({
  feedback,
  defaultOpen = false,
}: {
  feedback: FeedbackData;
  defaultOpen?: boolean;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  const corrections = feedback.corrections || [];
  const tips = feedback.tips || [];
  const raw = feedback.score;
  const score =
    raw !== null && raw !== undefined && Number.isFinite(Number(raw)) ? Math.round(Number(raw)) : null;
  const clean = corrections.length === 0 && tips.length === 0;

  const summary = [
    score !== null && `${score}/100`,
    corrections.length > 0 && plural(corrections.length, 'fix', 'fixes'),
    tips.length > 0 && plural(tips.length, 'tip', 'tips'),
    clean && 'Nicely said!',
  ]
    .filter(Boolean)
    .join(' · ');

  const label = (text: string) => (
    <Text style={{ fontFamily: fonts.displayBold, fontSize: 15, color: colors.ink, marginTop: 8 }}>
      {text}
    </Text>
  );

  return (
    <View
      style={{
        alignSelf: open ? 'stretch' : 'auto',
        marginTop: 2,
        backgroundColor: clean ? colors.okBg : colors.note,
        borderColor: colors.line,
        borderWidth: shape.edge,
        borderRadius: 14,
        boxShadow: `${shape.popSm}px ${shape.popSm}px 0 ${colors.shade}`,
        transform: [{ rotate: '-0.4deg' }],
      }}
    >
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Feedback: ${summary}`}
        accessibilityHint={open ? 'Hides the feedback' : 'Shows the feedback'}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          minHeight: shape.touch - 4,
          paddingHorizontal: 12,
        }}
      >
        <Text>{clean ? '🌟' : '📝'}</Text>
        <Text style={{ flexShrink: 1, fontFamily: fonts.display, fontSize: 14, color: colors.ink }}>
          {summary}
        </Text>
        <Text style={{ color: colors.ink, transform: [{ rotate: open ? '180deg' : '0deg' }] }}>▾</Text>
      </Pressable>

      {open && (
        <View style={{ paddingHorizontal: 14, paddingBottom: 12, gap: 6 }}>
          {corrections.length > 0 && (
            <>
              {label('Corrections')}
              {corrections.map((c, i) => (
                <View key={i} style={{ gap: 2 }}>
                  <Body>
                    <Body tone="bad" bold style={{ textDecorationLine: 'line-through' }}>
                      {c.said}
                    </Body>
                    {' → '}
                    <Body tone="ok" style={{ fontFamily: fonts.bodyHeavy }}>
                      {c.better}
                    </Body>
                  </Body>
                  {!!c.why && (
                    <Body tone="muted" style={{ fontSize: 15 }}>
                      {c.why}
                    </Body>
                  )}
                </View>
              ))}
            </>
          )}

          {tips.length > 0 && (
            <>
              {label('Pronunciation tips')}
              {tips.map((t, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Body style={{ flex: 1 }}>
                    <Body bold>{t.word}</Body> — {t.tip}
                  </Body>
                  <SayButton text={t.word} />
                </View>
              ))}
            </>
          )}

          {clean && <Body tone="muted">No mistakes in this sentence. Keep going!</Body>}
        </View>
      )}
    </View>
  );
}
