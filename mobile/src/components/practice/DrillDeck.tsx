// A deck of things to say correctly, one at a time: a sentence the learner got wrong (struck
// through above the right one), a word they mispronounced, or a minimal pair ("ship / sheep").
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import SaveButton from '@/components/learning/SaveButton';
import ScoredSentence from '@/components/learning/ScoredSentence';
import Badge from '@/components/ui/Badge';
import { Txt } from '@/components/ui/Text';
import { useReadAloud } from '@/hooks/useReadAloud';
import { useSay } from '@/hooks/useSay';
import { useTheme } from '@/theme';
import ReadControls from './ReadControls';
import { SENTENCE } from './SentencePractice';
import Verdict from './Verdict';

export type DrillItem = {
  kind: 'sentence' | 'word' | 'pair';
  target: string;
  said?: string;
  pair?: string;
  hint?: string;
};

export default function DrillDeck({
  items,
  onScore,
}: {
  items: DrillItem[];
  onScore: (score: number) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const say = useSay();
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(0);
  const reading = useReadAloud();
  const item = items[index % items.length];

  function next() {
    setIndex((i) => (i + 1) % items.length);
    reading.reset();
  }

  async function check() {
    const r = await reading.check(item.target);
    if (!r) return;
    onScore(r.score);
    if (r.score === 100) setSolved((n) => n + 1);
  }

  const result = reading.result;
  // A minimal pair said as its partner word: point it out.
  const confused = item.kind === 'pair' && result && result.score < 100 && result.said === item.pair;

  return (
    <View style={{ alignItems: 'center', gap: 16 }}>
      <Badge>
        {`${t('practice.counter', { n: (index % items.length) + 1, total: items.length })} · ${t(
          'practice.correctCount',
          { count: solved },
        )}`}
      </Badge>

      {item.kind === 'sentence' && !!item.said && (
        <Txt tone="red" center style={{ textDecorationLine: 'line-through' }}>
          {item.said}
        </Txt>
      )}
      {result ? (
        <ScoredSentence words={result.words} />
      ) : (
        <Txt style={[SENTENCE, { color: colors.inkStrong, textAlign: 'center' }]}>
          {item.target}
          {item.kind === 'pair' && <Txt style={[SENTENCE, { color: colors.faint }]}>{` / ${item.pair}`}</Txt>}
        </Txt>
      )}
      {!!item.hint && (
        <Txt size="small" tone="mute" center>
          {item.hint}
        </Txt>
      )}
      {item.kind === 'pair' && !result && (
        <Txt size="small" tone="mute" center>
          {t('practice.pairHint', { word: item.target })}
        </Txt>
      )}

      <Verdict
        result={result}
        error={reading.error}
        note={confused ? t('practice.confused', { word: item.pair, target: item.target }) : undefined}
      />

      <ReadControls
        listening={reading.listening}
        level={reading.level}
        micLabel={t('practice.sayIt')}
        canRead
        canNext={items.length > 1}
        onListen={() => say(item.target)}
        onRead={check}
        onNext={next}
      />

      {item.kind === 'sentence' && (
        <SaveButton kind="fix" text={item.target} prompt={item.said} note={item.hint} />
      )}
      {item.kind === 'word' && <SaveButton kind="word" text={item.target} prompt={item.hint} />}
    </View>
  );
}
