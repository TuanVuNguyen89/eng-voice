// A placement result's details: sub-scores as bars, what went well and what to work on next.
// The level itself is shown by the caller (the page title, or the test's last step).
import type { PlacementResult } from '@shared/apiClient';
import { scoreRows } from '@shared/placement';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

function List({ title, items }: { title: string; items: string[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt size="small" weight="semibold" tone="mute" accessibilityRole="header">
        {title}
      </Txt>
      {items.map((s) => (
        <View key={s} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          <View
            style={{ width: 5, height: 5, borderRadius: 3, marginTop: 9, backgroundColor: colors.blue }}
          />
          <Txt size="small" style={{ flex: 1 }}>
            {s}
          </Txt>
        </View>
      ))}
    </View>
  );
}

export default function LevelResult({ result }: { result: PlacementResult }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const rows = scoreRows(result);
  return (
    <View style={{ gap: 14 }}>
      {!!result.summary && <Txt>{result.summary}</Txt>}
      {!result.ai && (
        <Txt size="small" tone="mute">
          {t('level.rough')}
        </Txt>
      )}
      {!!result.kept_level && <Txt size="small">{t('level.kept', { level: result.kept_level })}</Txt>}
      {rows.length > 0 && (
        <View style={{ gap: 8 }}>
          {rows.map((r) => (
            <View
              key={r.key}
              accessible
              accessibilityLabel={`${t(`level.score.${r.key}`)}: ${r.value}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <Txt size="small" tone="mute" style={{ width: 104 }}>
                {t(`level.score.${r.key}`)}
              </Txt>
              <View
                style={{
                  flex: 1,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: colors.chipBg,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    width: `${r.value}%`,
                    height: '100%',
                    borderRadius: 3,
                    backgroundColor: colors.blue,
                  }}
                />
              </View>
              <Txt size="small" weight="semibold" tone="inkStrong" style={{ width: 28, textAlign: 'right' }}>
                {String(r.value)}
              </Txt>
            </View>
          ))}
        </View>
      )}
      {result.strengths?.length > 0 && <List title={t('level.goingWell')} items={result.strengths} />}
      {result.focus?.length > 0 && <List title={t('level.workOn')} items={result.focus} />}
    </View>
  );
}
