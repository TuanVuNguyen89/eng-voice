// Sao's feedback on one learner turn: score, corrections (said → better, why) and pronunciation
// tips, each with Listen and Save. Folded, it is a one-line pill that opens it.
import type { Feedback } from '@shared/apiClient';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Icon from '@/components/ui/Icon';
import Panel from '@/components/ui/Panel';
import ScorePill from '@/components/ui/ScorePill';
import { Txt } from '@/components/ui/Text';
import { useTheme } from '@/theme';
import ListenButton from './ListenButton';
import SaveButton from './SaveButton';

const toScore = (raw: unknown) =>
  raw !== null && raw !== undefined && Number.isFinite(Number(raw)) ? Math.round(Number(raw)) : null;

function Row({ bar, children, why }: { bar: string; children: React.ReactNode; why?: string }) {
  return (
    <View style={{ borderLeftWidth: 2, borderLeftColor: bar, paddingLeft: 10, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>{children}</View>
      {why ? (
        <Txt size="small" tone="mute">
          {why}
        </Txt>
      ) : null}
    </View>
  );
}

export default function FeedbackCard({
  feedback,
  defaultOpen = false,
}: {
  feedback: Feedback;
  defaultOpen?: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  const corrections = feedback.corrections || [];
  const tips = feedback.tips || [];
  const score = toScore(feedback.score);
  const clean = corrections.length === 0 && tips.length === 0;

  if (!open) {
    const summary = [
      corrections.length > 0 && t('feedback.fixes', { count: corrections.length }),
      tips.length > 0 && t('feedback.tips', { count: tips.length }),
      clean && t('feedback.nice'),
    ]
      .filter(Boolean)
      .join(' · ');
    return (
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityState={{ expanded: false }}
        accessibilityHint={t('feedback.show')}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          alignSelf: 'flex-end',
          paddingVertical: 6,
          paddingHorizontal: 12,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.surface,
        }}
      >
        <Icon name="sparkle" size="sm" color={colors.blue} />
        <Txt size="small" weight="medium" tone="inkStrong">
          {summary}
        </Txt>
        <ScorePill score={score} />
        <Icon name="down" size="sm" color={colors.mute} />
      </Pressable>
    );
  }

  return (
    <Panel style={{ gap: 12, alignSelf: 'stretch' }}>
      <Pressable
        onPress={() => setOpen(false)}
        accessibilityRole="button"
        accessibilityState={{ expanded: true }}
        accessibilityHint={t('feedback.hide')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
      >
        <Icon name="sparkle" size="sm" color={colors.blue} />
        <Txt size="small" weight="semibold" tone="blue" style={{ flex: 1 }}>
          {t('feedback.title')}
        </Txt>
        <ScorePill score={score} label={score !== null ? t('feedback.score', { score }) : undefined} />
      </Pressable>

      {corrections.map((c, i) => (
        <Row key={`c${i}`} bar={colors.red} why={c.why}>
          <Txt tone="red" style={{ textDecorationLine: 'line-through' }}>
            {c.said}
          </Txt>
          <Icon name="arrow" size="sm" color={colors.faint} />
          <Txt weight="semibold" tone="green">
            {c.better}
          </Txt>
          <ListenButton text={c.better} />
          <SaveButton kind="fix" text={c.better} prompt={c.said} note={c.why} />
        </Row>
      ))}

      {tips.map((tip, i) => (
        <Row key={`t${i}`} bar={colors.amber} why={tip.tip}>
          <Txt weight="semibold" tone="inkStrong">
            {tip.word}
          </Txt>
          <ListenButton text={tip.word} />
          <SaveButton kind="word" text={tip.word} prompt={tip.tip} />
        </Row>
      ))}

      {clean ? <Txt tone="mute">{t('feedback.cleanBody')}</Txt> : null}
    </Panel>
  );
}
