// Practice: read model sentences from the topic aloud and see which words Sao heard.
import { compareWords } from '@shared/words';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import LoadError from '@/components/LoadError';
import ScoredWords from '@/components/ScoredWords';
import Segments from '@/components/Segments';
import TopicBar from '@/components/TopicBar';
import { Body, Button, Card, ErrorText, TabScreen } from '@/components/ui';
import { perfect } from '@/haptics';
import { useListenOnce } from '@/hooks/useListenOnce';
import { useMastered } from '@/hooks/useMastered';
import { useSay } from '@/hooks/useSay';
import { useWorkspace } from '@/state/workspace';
import { fonts, shape, useTheme } from '@/theme';

const LEVELS = [
  { value: 0, label: 'All' },
  { value: 1, label: 'Easy' },
  { value: 2, label: 'Medium' },
  { value: 3, label: 'Hard' },
] as const;

type Result = ReturnType<typeof compareWords>;

function Counter({ children, done }: { children: string; done?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        borderWidth: 2,
        borderColor: colors.line,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 2,
        backgroundColor: done ? colors.mint : colors.surface,
      }}
    >
      <Body bold style={{ fontSize: 13, color: done ? colors.onAccent : colors.ink }}>
        {children}
      </Body>
    </View>
  );
}

export default function Practice() {
  const { colors, dark } = useTheme();
  const say = useSay();
  const { topicsError, reloadTopics, practiceTopic: topic } = useWorkspace();
  const { mastered, mark } = useMastered();
  const { listening, listen } = useListenOnce();

  const [level, setLevel] = useState<number>(0);
  const samples = useMemo(() => topic?.samples ?? [], [topic]);
  const pool = useMemo(() => samples.filter((s) => !level || s.level === level), [samples, level]);
  const [index, setIndex] = useState(0);
  // What the learner typed over the model sentence, and the last reading; both belong to one
  // sentence and reset when the sentence changes.
  const [edit, setEdit] = useState<{ key: string; text: string } | null>(null);
  const [result, setResult] = useState<{ key: string; value: Result } | null>(null);
  const [error, setError] = useState<{ key: string; text: string } | null>(null);

  const current = pool.length ? pool[index % pool.length] : null;
  const key = `${topic?.id}|${level}|${current?.text ?? ''}`;
  const target = edit?.key === key ? edit.text : (current?.text ?? '');
  const shown = result?.key === key ? result.value : null;
  const shownError = error?.key === key ? error.text : '';

  function chooseLevel(l: number) {
    setLevel(l);
    setIndex(0);
  }

  const step = (delta: number) => setIndex((i) => (i + delta + pool.length) % pool.length);

  function shuffle() {
    if (pool.length < 2) return;
    let next = index;
    while (next === index) next = Math.floor(Math.random() * pool.length);
    setIndex(next);
  }

  async function read() {
    if (!current || !target.trim()) return;
    setError(null);
    try {
      const said = await listen();
      const r = compareWords(target, said);
      setResult({ key, value: r });
      if (r.score === 100) perfect();
      // Only the model sentence counts, not one the learner edited.
      if (r.score === 100 && target.trim() === current.text.trim()) mark(current.text);
    } catch (e) {
      setError({ key, text: (e as Error).message });
    }
  }

  const masteredCount = pool.filter((s) => mastered.has(s.text)).length;
  const missedWords = shown ? [...new Set(shown.words.filter((x) => !x.ok).map((x) => x.w))] : [];

  return (
    <TabScreen>
      {!!topicsError && <LoadError what="topics" message={topicsError} onRetry={reloadTopics} />}
      {topic && <TopicBar topic={topic} target="practice" />}

      <Segments label="Difficulty" options={LEVELS} value={level as 0 | 1 | 2 | 3} onChange={chooseLevel} />

      {topic && !current && <Body tone="muted">No sentences at this level.</Body>}

      {current && (
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Counter>{`Sentence ${(index % pool.length) + 1} / ${pool.length}`}</Counter>
            <Counter>{`✓ ${masteredCount} / ${pool.length} mastered`}</Counter>
            {mastered.has(current.text) && <Counter done>✓ Mastered</Counter>}
          </View>
          {!!current.focus && <Body tone="muted">Focus: {current.focus}</Body>}

          <View style={{ gap: 6 }}>
            <Body tone="muted" bold style={{ fontSize: 14 }}>
              Model sentence (you can edit it)
            </Body>
            <TextInput
              multiline
              value={target}
              onChangeText={(text) => {
                setEdit({ key, text });
                setResult(null);
              }}
              accessibilityLabel="Model sentence"
              keyboardAppearance={dark ? 'dark' : 'light'}
              style={{
                minHeight: 92,
                borderWidth: shape.edge,
                borderColor: colors.line,
                borderRadius: shape.radiusSm,
                backgroundColor: colors.surface,
                color: colors.ink,
                padding: 12,
                fontFamily: fonts.bodyBold,
                fontSize: 18,
                lineHeight: 25,
                textAlignVertical: 'top',
              }}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Button label="🔊 Listen" onPress={() => say(target)} disabled={!target.trim()} />
            <Button
              variant="primary"
              label={listening ? 'Listening...' : '🎤 Read the sentence'}
              onPress={read}
              disabled={listening || !target.trim()}
              style={{ flexGrow: 1 }}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Button label="← Prev" onPress={() => step(-1)} disabled={pool.length < 2} />
            <Button label="Next →" onPress={() => step(1)} disabled={pool.length < 2} />
            <Button label="🔀 Shuffle" onPress={shuffle} disabled={pool.length < 2} />
          </View>

          {!!shownError && <ErrorText>{shownError}</ErrorText>}

          {shown && (
            <View
              accessibilityLiveRegion="polite"
              style={{
                gap: 10,
                borderTopWidth: 2,
                borderStyle: 'dashed',
                borderColor: colors.divider,
                paddingTop: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View
                  style={{
                    backgroundColor: shown.score === 100 ? colors.mint : colors.sun,
                    borderWidth: shape.edge,
                    borderColor: colors.line,
                    borderRadius: 16,
                    paddingHorizontal: 14,
                    paddingVertical: 4,
                  }}
                >
                  <Body
                    style={{
                      fontFamily: fonts.displayBold,
                      fontSize: 30,
                      lineHeight: 36,
                      color: colors.onAccent,
                    }}
                  >
                    {`${shown.score}%`}
                  </Body>
                </View>
                <Body tone="muted">
                  Correct: {shown.words.filter((x) => x.ok).length}/{shown.words.length} words
                </Body>
              </View>
              <Body tone="muted">Heard: “{shown.said}”</Body>
              <ScoredWords words={shown.words} />
              <Body tone="muted">
                {missedWords.length
                  ? `Practice these: ${missedWords.join(', ')}.`
                  : 'Excellent! You read the whole sentence correctly.'}
              </Body>
            </View>
          )}
        </Card>
      )}
    </TabScreen>
  );
}
