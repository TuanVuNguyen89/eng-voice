// Settings → Your plan: Free or Premium, and today's AI use against the plan's daily budget.
import type { Usage } from '@shared/apiClient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { api } from '@/lib/api';
import SettingRow from '@/components/settings/SettingRow';
import { Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export default function PlanUsage() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const [usage, setUsage] = useState<Usage | null>(null);

  // Read again each time Settings comes back into view: the count moves as the learner talks.
  useFocusEffect(
    useCallback(() => {
      let live = true;
      api
        .getUsage()
        .then((u) => live && setUsage(u))
        .catch(() => live && setUsage(null));
      return () => {
        live = false;
      };
    }, []),
  );

  const limit = usage?.daily_limit ?? null;
  const share = usage && limit ? Math.min(1, usage.used_today / limit) : 0;
  const until = usage?.plan_until
    ? t('plan.until', { date: new Date(usage.plan_until).toLocaleDateString(i18n.language) })
    : '';
  const used = usage
    ? limit
      ? t('plan.used', { used: usage.used_today, limit })
      : t('plan.usedNoLimit', { used: usage.used_today })
    : t('plan.loading');

  return (
    <SettingRow label={t('plan.title')} stack>
      {usage && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -4 }}>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: usage.plan === 'premium' ? colors.amberSoft : colors.surface2,
              borderWidth: usage.plan === 'premium' ? 1 : 0,
              borderColor: colors.amber,
            }}
          >
            <Txt size="small" weight="medium" tone="inkStrong">
              {t(`plan.${usage.plan}`)}
            </Txt>
          </View>
          {!!until && (
            <Txt size="small" tone="mute">
              {until}
            </Txt>
          )}
        </View>
      )}
      <Txt size="small">{used}</Txt>
      {usage && limit ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={used}
          accessibilityValue={{ min: 0, max: limit, now: Math.min(usage.used_today, limit) }}
          style={{ height: 8, borderRadius: 999, backgroundColor: colors.surface2, overflow: 'hidden' }}
        >
          <View
            style={{
              width: `${share * 100}%`,
              height: '100%',
              borderRadius: 999,
              backgroundColor: share >= 0.9 ? colors.amber : colors.blue,
            }}
          />
        </View>
      ) : null}
      {usage && (
        <Txt size="small" tone="mute">
          {t('plan.hint')}
        </Txt>
      )}
    </SettingRow>
  );
}
