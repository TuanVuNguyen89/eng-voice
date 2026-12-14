// A role-play's goals under the title, ticked as the learner reaches them.
// aiEnabled: goals are checked by the AI; without it they are a guide only.
import type { Scenario } from '@shared/apiClient';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Panel from '@/components/ui/Panel';
import { Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export default function MissionBar({
  scenario,
  aiEnabled,
  onReview,
}: {
  scenario: Scenario & { goals_done?: number[] };
  aiEnabled: boolean;
  onReview: (() => void) | null;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const done = new Set(scenario.goals_done || []);
  const complete = aiEnabled && scenario.goals.length > 0 && done.size >= scenario.goals.length;

  return (
    <Panel style={{ gap: 8, padding: 12 }} accessibilityLabel={t('talk.goals')}>
      {scenario.goals.map((goal, i) => {
        const ok = done.has(i);
        return (
          <View
            key={goal}
            accessible
            accessibilityLabel={ok ? `${goal} (${t('talk.goalDone')})` : goal}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: ok ? colors.green : colors.chipBg,
              }}
            >
              {ok ? (
                <Icon name="check" size="sm" color="#fff" />
              ) : (
                <Txt size="caption" weight="semibold" tone="mute">
                  {String(i + 1)}
                </Txt>
              )}
            </View>
            <Txt
              size="small"
              tone={ok ? 'mute' : 'inkStrong'}
              style={[{ flex: 1 }, ok && { textDecorationLine: 'line-through' }]}
            >
              {goal}
            </Txt>
          </View>
        );
      })}
      {!aiEnabled && (
        <Txt size="caption" tone="mute">
          {t('talk.goalsGuide')}
        </Txt>
      )}
      {complete && (
        <View
          accessibilityRole="alert"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingTop: 4,
            borderTopWidth: 1,
            borderTopColor: colors.line,
          }}
        >
          <Icon name="sparkle" size="sm" color={colors.green} />
          <Txt size="small" weight="semibold" tone="green" style={{ flex: 1 }}>
            {t('talk.missionComplete')}
          </Txt>
          {onReview && <Button variant="text" title={t('talk.seeReview')} onPress={onReview} />}
        </View>
      )}
    </Panel>
  );
}
