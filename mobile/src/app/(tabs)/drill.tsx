// Fix mistakes: say again the sentences and words the learner got wrong in Chat, plus built-in
// pairs of easily confused sounds. Ported from the web's DrillView.
import type { Drills } from '@shared/apiClient';
import { SOUND_PAIRS } from '@shared/drills';
import { compareWords } from '@shared/words';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { api } from '@/api';
import LoadError from '@/components/LoadError';
import Mascot from '@/components/brand/Mascot';
import ScoredWords from '@/components/ScoredWords';
import Segments from '@/components/Segments';
import { Body, Button, Card, ErrorText, Heading, TabScreen } from '@/components/ui';
import { perfect } from '@/haptics';
import { useListenOnce } from '@/hooks/useListenOnce';
import { useSay } from '@/hooks/useSay';
import { fonts, shape, useTheme } from '@/theme';

type Kind = 'sentences' | 'words' | 'pairs';

// What an empty tab says. Sound pairs are built in and never empty.
const EMPTY = {
  sentences: {
    title: 'Nothing to practice yet.',
    body: 'Chat with Sao for a few turns. Sentences you get wrong will show up here.',
  },
  words: {
    title: 'No words to practice yet.',
    body: 'When Sao gives you a pronunciation tip in Chat, the word shows up here.',
  },
};

const TABS = [
  { value: 'sentences', label: 'Fix your sentences' },
  { value: 'words', label: 'Words you miss' },
  { value: 'pairs', label: 'Sound pairs' },
] as const;

interface Item {
  kind: 'sentence' | 'word' | 'pair';
  target: string;
  said?: string;
  pair?: string;
  hint?: string;
}

type Verdict = ReturnType<typeof compareWords> & { confusedWith: string | null };

export default function Drill() {
  const { colors } = useTheme();
  const say = useSay();
  const { listening, listen } = useListenOnce();
  const [tab, setTab] = useState<Kind>('sentences');
  const [data, setData] = useState<Drills | null>(null);
  const [loadError, setLoadError] = useState('');
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Verdict | null>(null);
  const [error, setError] = useState(''); // a failed check (microphone)
  const [solved, setSolved] = useState(0);

  // Reload on every visit: mistakes from the latest chat show up right away.
  const load = useCallback(() => {
    api
      .getDrills()
      .then((d) => {
        setData(d);
        setLoadError('');
      })
      .catch((e: Error) => setLoadError(e.message));
  }, []);
  useFocusEffect(load);

  const items = useMemo<Item[]>(() => {
    // Sound pairs are built in, so they work even when the learner's own data failed to load.
    if (tab === 'pairs') {
      return SOUND_PAIRS.map((p) => ({ kind: 'pair', target: p.word, pair: p.pair, hint: p.tip }));
    }
    if (!data) return [];
    if (tab === 'sentences') {
      return data.sentences.map((s) => ({ kind: 'sentence', target: s.better, said: s.said, hint: s.why }));
    }
    return data.words.map((w) => ({ kind: 'word', target: w.word, hint: w.tip }));
  }, [data, tab]);

  const current = items.length ? items[index % items.length] : null;

  function chooseTab(next: Kind) {
    setTab(next);
    setIndex(0);
    setResult(null);
    setError('');
  }

  function next() {
    if (items.length < 2) return;
    setIndex((i) => (i + 1) % items.length);
    setResult(null);
    setError('');
  }

  async function check() {
    if (!current) return;
    setError('');
    try {
      const said = await listen();
      const r = compareWords(current.target, said);
      // For a minimal pair: if the learner said the partner word instead, point it out.
      const confusedWith =
        current.kind === 'pair' && r.score < 100 && current.pair && r.said === current.pair
          ? current.pair
          : null;
      setResult({ ...r, said, confusedWith });
      if (r.score === 100) {
        setSolved((n) => n + 1);
        perfect();
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const mood = listening ? 'listening' : result?.score === 100 ? 'happy' : 'idle';
  const empty = data && items.length === 0 && tab !== 'pairs' ? EMPTY[tab] : null;
  const big = { fontFamily: fonts.displayBold, fontSize: 30, lineHeight: 38, color: colors.ink };

  return (
    <TabScreen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Mascot mood={mood} size={72} />
        <Body tone="muted" style={{ flex: 1 }}>
          Say it correctly and let Sao check it. These come from your own conversations.
        </Body>
      </View>

      <Segments label="Exercise type" options={TABS} value={tab} onChange={chooseTab} />

      {!data && !loadError && tab !== 'pairs' && <Body tone="muted">Loading exercises...</Body>}
      {!!loadError && tab !== 'pairs' && (
        <LoadError what="your exercises" message={loadError} onRetry={load} />
      )}

      {empty && (
        <Card style={{ alignItems: 'center', gap: 8 }}>
          <Mascot mood="idle" size={64} />
          <Heading size={20}>{empty.title}</Heading>
          <Body tone="muted" style={{ textAlign: 'center' }}>
            {empty.body}
          </Body>
        </Card>
      )}

      {current && (
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Body tone="muted" bold>
              {(index % items.length) + 1} / {items.length}
            </Body>
            <Body tone="muted" bold>
              · Correct: {solved}
            </Body>
          </View>

          {current.kind === 'sentence' && (
            <>
              <Body tone="muted">
                You said:{' '}
                <Body tone="muted" style={{ textDecorationLine: 'line-through' }}>
                  {current.said}
                </Body>
              </Body>
              <Body style={{ fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 30 }}>
                {current.target}
              </Body>
              {!!current.hint && <Body tone="muted">{current.hint}</Body>}
            </>
          )}

          {current.kind === 'word' && (
            <>
              <Body style={big}>{current.target}</Body>
              <Body tone="muted">{current.hint}</Body>
            </>
          )}

          {current.kind === 'pair' && (
            <>
              <Body style={big}>
                {current.target}
                {!!current.pair && (
                  <Body style={{ ...big, color: colors.muted }}>{` / ${current.pair}`}</Body>
                )}
              </Body>
              <Body tone="muted">{current.hint}</Body>
              {!!current.pair && (
                <Body tone="muted">Say the first word ({current.target}), not the second.</Body>
              )}
            </>
          )}

          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Button label="🔊 Listen" onPress={() => say(current.target)} />
            <Button
              variant="primary"
              label={listening ? 'Listening...' : '🎤 Say it'}
              onPress={check}
              disabled={listening}
              style={{ flexGrow: 1 }}
            />
            <Button label="Next →" onPress={next} disabled={items.length < 2} />
          </View>

          {!!error && <ErrorText>{error}</ErrorText>}

          {result && (
            <View
              accessibilityLiveRegion="polite"
              style={{
                gap: 8,
                padding: 12,
                borderRadius: 16,
                borderWidth: shape.edge,
                borderColor: colors.line,
                backgroundColor: result.score === 100 ? colors.okBg : colors.note,
              }}
            >
              <Body style={{ fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 28 }}>
                {result.score === 100 ? 'Perfect!' : `${result.score}%`}
              </Body>
              <ScoredWords words={result.words} />
              <Body tone="muted">Heard: “{result.said}”</Body>
              {!!result.confusedWith && (
                <Body bold>
                  You sounded like “{result.confusedWith}”. Try {current.target} again.
                </Body>
              )}
              {result.score < 100 && !result.confusedWith && (
                <Body tone="muted">Listen to the model and try again, slower.</Body>
              )}
            </View>
          )}
        </Card>
      )}
    </TabScreen>
  );
}
