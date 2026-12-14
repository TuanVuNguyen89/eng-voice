// The learner's own mistakes from their conversations: sentences to fix, then words they missed.
import type { Drills } from '@shared/apiClient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { api } from '@/lib/api';
import LoadError from '@/components/ui/LoadError';
import { Txt } from '@/components/ui/Text';
import DrillDeck, { type DrillItem } from './DrillDeck';

export default function MistakeDrills({ onScore }: { onScore: (score: number) => void }) {
  const { t } = useTranslation();
  const [data, setData] = useState<Drills | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .getDrills()
      .then((d) => {
        setData(d);
        setError('');
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  // New mistakes come from conversations: reload each time Practice comes back into view.
  useFocusEffect(load);

  const items = useMemo<DrillItem[]>(
    () =>
      data
        ? [
            ...data.sentences.map((s) => ({
              kind: 'sentence' as const,
              target: s.better,
              said: s.said,
              hint: s.why,
            })),
            ...data.words.map((w) => ({ kind: 'word' as const, target: w.word, hint: w.tip })),
          ]
        : [],
    [data],
  );

  if (error && !data) return <LoadError what={t('practice.mistakesWhat')} message={error} onRetry={load} />;
  if (!data) {
    return (
      <Txt tone="mute" center>
        {t('common.loading')}
      </Txt>
    );
  }
  if (!items.length) {
    return (
      <View style={{ alignItems: 'center', gap: 6, paddingVertical: 12 }}>
        <Txt weight="semibold" tone="inkStrong" center>
          {t('practice.noMistakes')}
        </Txt>
        <Txt size="small" tone="mute" center>
          {t('practice.noMistakesBody')}
        </Txt>
      </View>
    );
  }
  return <DrillDeck key={items.map((x) => x.target).join('|')} items={items} onScore={onScore} />;
}
