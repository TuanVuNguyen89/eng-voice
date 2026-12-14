// Practice: read one sentence at a time and let Sao check it. Three kinds: the topic's sentences,
// the learner's own mistakes, and sounds that are easy to confuse.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import Scene from '@/components/brand/Scene';
import MistakeDrills from '@/components/practice/MistakeDrills';
import SentencePractice from '@/components/practice/SentencePractice';
import SoundPairs from '@/components/practice/SoundPairs';
import LoadError from '@/components/ui/LoadError';
import Segmented from '@/components/ui/Segmented';
import { useProgress } from '@/state/progress';
import { useWorkspace } from '@/state/workspace';
import { useTheme } from '@/lib/theme';

const MODES = ['sentences', 'mistakes', 'pairs'] as const;
type Mode = (typeof MODES)[number];

export default function PracticeTab() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { topic, topicsError, reloadTopics } = useWorkspace();
  const { placement } = useProgress();
  const [mode, setMode] = useState<Mode>('sentences');
  const [cheer, setCheer] = useState(false); // Sao is happy after a perfect reading
  const onScore = (score: number) => setCheer(score === 100);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Scene
        height="low"
        sao={{ x: 8, y: 14, size: 72 }}
        say={t('practice.yourTurn')}
        mood={cheer ? 'happy' : 'idle'}
      />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <Segmented<Mode>
          label={t('practice.kind')}
          value={mode}
          onChange={(m) => {
            setMode(m);
            setCheer(false);
          }}
          options={MODES.map((m) => ({ value: m, label: t(`practice.mode.${m}`) }))}
          stretch
        />
        {!!topicsError && <LoadError what={t('topics.what')} message={topicsError} onRetry={reloadTopics} />}
        {mode === 'sentences' && (
          <SentencePractice
            topic={topic}
            suggestedLevel={placement?.practice_level || 0}
            onPickTopic={() => router.push({ pathname: '/topics', params: { for: 'practice' } })}
            onTakeTest={() => router.push('/placement')}
            onScore={onScore}
          />
        )}
        {mode === 'mistakes' && <MistakeDrills onScore={onScore} />}
        {mode === 'pairs' && <SoundPairs onScore={onScore} />}
      </ScrollView>
    </View>
  );
}
