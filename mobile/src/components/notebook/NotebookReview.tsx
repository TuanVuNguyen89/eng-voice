// One review session over the due cards: the learner tries to say the answer (Sao checks it and
// suggests a grade) or reveals it, then grades how well they remembered.
// queue: the due items at the start; onExit: back to the notebook.
import type { Grade, VocabItem } from '@shared/apiClient';
import { GRADES, suggestGrade } from '@shared/vocab';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import Mascot from '@/components/brand/Mascot';
import Scene from '@/components/brand/Scene';
import ListenButton from '@/components/learning/ListenButton';
import ScoredSentence from '@/components/learning/ScoredSentence';
import { SENTENCE } from '@/components/practice/SentencePractice';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ScorePill from '@/components/ui/ScorePill';
import { Title, Txt } from '@/components/ui/Text';
import { intervalText } from '@/format';
import { useReadAloud } from '@/hooks/useReadAloud';
import { useVocab } from '@/state/vocab';
import { useTheme, type Colors } from '@/theme';

const MAX_REPEATS = 2; // a card answered "Again" comes back at most this many times in one session

// What the front of a card asks, and whether the answer is already visible there.
function front(item: VocabItem) {
  if (item.kind === 'fix') return { ask: 'notebook.ask.fix', shows: false };
  if (item.kind === 'word') return { ask: 'notebook.ask.word', shows: true };
  if (item.prompt) return { ask: 'notebook.ask.meaning', shows: false };
  return { ask: 'notebook.ask.read', shows: true };
}

const GRADE_TONE = (colors: Colors): Record<Grade, [string, string]> => ({
  again: [colors.red, colors.redSoft],
  hard: [colors.amber, colors.amberSoft],
  good: [colors.green, colors.greenSoft],
  easy: [colors.blue, colors.blueSoft],
});

export default function NotebookReview({
  queue: initial,
  onExit,
}: {
  queue: VocabItem[];
  onExit: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const vocab = useVocab();
  const reading = useReadAloud();
  const [queue, setQueue] = useState(initial);
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [gradeError, setGradeError] = useState('');
  const [tally, setTally] = useState<Record<Grade, number>>({ again: 0, hard: 0, good: 0, easy: 0 });
  const repeats = useRef<Record<string, number>>({});

  const card = queue[pos];
  // The latest copy of the card: its Vietnamese explanation may have arrived since.
  const item = card && ((vocab?.items || []).find((i) => i.id === card.id) || card);
  const result = reading.result;
  const suggested = result ? suggestGrade(result.score) : null;

  async function say() {
    setGradeError('');
    const r = await reading.check(item.text);
    if (r) setRevealed(true);
  }

  async function grade(g: Grade) {
    if (saving || !vocab) return;
    setSaving(true);
    setGradeError('');
    try {
      await vocab.review(item.id, g);
    } catch (e) {
      setGradeError(t('notebook.gradeFailed', { error: (e as Error).message }));
      setSaving(false);
      return;
    }
    setTally((x) => ({ ...x, [g]: x[g] + 1 }));
    const seen = repeats.current[item.id] || 0;
    if (g === 'again' && seen < MAX_REPEATS) {
      repeats.current[item.id] = seen + 1;
      setQueue((q) => [...q, card]); // once more before the session ends
    }
    setPos((p) => p + 1);
    setRevealed(false);
    reading.reset();
    setSaving(false);
  }

  if (!item) {
    const total = Object.values(tally).reduce((a, b) => a + b, 0);
    return (
      <View style={{ flex: 1 }}>
        <Scene height="low" sao={{ x: 10, y: 14, size: 76 }} say={t('notebook.doneSay')} mood="happy" />
        <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 40, alignItems: 'center', gap: 16 }}>
          <Mascot mood="happy" size={72} decorative />
          <Title size="md" accent={t('notebook.doneCount', { count: total })} center>
            {t('notebook.doneTitle')}
          </Title>
          <Txt size="lead" tone="mute" center>
            {t('notebook.doneBody', {
              remembered: tally.good + tally.easy,
              hard: tally.hard,
              again: tally.again,
            })}
          </Txt>
          <Button size="lg" title={t('notebook.backToList')} onPress={onExit} />
        </ScrollView>
      </View>
    );
  }

  const { ask, shows } = front(item);
  const answerVisible = shows || revealed;
  const tones = GRADE_TONE(colors);
  const error = gradeError || reading.error;

  return (
    <View style={{ flex: 1 }}>
      <Scene height="low" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40, alignItems: 'center', gap: 14 }}>
        <Badge>{t('notebook.cardOf', { n: pos + 1, total: queue.length })}</Badge>
        <Txt size="small" weight="semibold" tone="mute">
          {t(ask)}
        </Txt>
        {item.kind === 'fix' && !!item.prompt && (
          <Txt tone="red" center style={{ textDecorationLine: 'line-through' }}>
            {item.prompt}
          </Txt>
        )}
        {item.kind === 'phrase' && !!item.prompt && (
          <Txt size="heading" weight="semibold" tone="inkStrong" center>
            {item.prompt}
          </Txt>
        )}

        {answerVisible &&
          (result ? (
            <ScoredSentence words={result.words} />
          ) : (
            <Txt style={[SENTENCE, { color: colors.inkStrong, textAlign: 'center' }]}>{item.text}</Txt>
          ))}
        {answerVisible && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <ListenButton text={item.text} />
            {item.kind === 'word' && !!item.prompt && (
              <Txt size="small" tone="mute">
                {item.prompt}
              </Txt>
            )}
          </View>
        )}
        {revealed && !!item.note && (
          <Txt size="small" tone="mute" center>
            {item.note}
          </Txt>
        )}
        {revealed && !!item.vi && (
          <Txt size="small" tone="blue" center>
            {item.vi}
          </Txt>
        )}

        {result && (
          <View
            accessibilityLiveRegion="polite"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <ScorePill score={result.score} label={`${result.score}%`} />
            {suggested && (
              <Txt size="small" tone="mute">
                {t('notebook.suggest', { grade: t(`notebook.grade.${suggested}`) })}
              </Txt>
            )}
          </View>
        )}
        {!!error && (
          <View
            accessibilityRole="alert"
            style={{
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 12,
              backgroundColor: colors.redSoft,
            }}
          >
            <Txt size="small" tone="red" center>
              {error}
            </Txt>
          </View>
        )}

        {!revealed && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
            <Button
              size="lg"
              icon="mic"
              title={reading.listening ? t('practice.listening') : t('practice.sayIt')}
              onPress={say}
              disabled={reading.listening}
            />
            <Button
              variant="ghost"
              size="lg"
              icon="eye"
              title={answerVisible ? t('notebook.iKnow') : t('notebook.showAnswer')}
              onPress={() => setRevealed(true)}
              disabled={reading.listening}
            />
          </View>
        )}

        {revealed && (
          <View accessibilityLabel={t('notebook.howWell')} style={{ alignSelf: 'stretch', gap: 8 }}>
            <Txt size="small" tone="mute" center>
              {t('notebook.howWell')}
            </Txt>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {GRADES.map((g) => {
                const [ink, soft] = tones[g];
                const on = suggested === g;
                return (
                  <Pressable
                    key={g}
                    onPress={() => grade(g)}
                    disabled={saving}
                    accessibilityRole="button"
                    accessibilityLabel={`${t(`notebook.grade.${g}`)}, ${intervalText(t, item.next[g])}`}
                    style={({ pressed }) => ({
                      flex: 1,
                      minHeight: 60,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                      borderRadius: 12,
                      borderWidth: on ? 2 : 1,
                      borderColor: on ? ink : colors.line,
                      backgroundColor: pressed || on ? soft : colors.surface,
                      opacity: saving ? 0.6 : 1,
                    })}
                  >
                    <Txt size="small" weight="semibold" style={{ color: ink }}>
                      {t(`notebook.grade.${g}`)}
                    </Txt>
                    <Txt size="caption" tone="mute">
                      {intervalText(t, item.next[g])}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
        {revealed && (
          <Button
            variant="text"
            icon="mic"
            title={reading.listening ? t('practice.listening') : t('notebook.sayAgain')}
            onPress={say}
            disabled={reading.listening}
          />
        )}

        <Button variant="text" title={t('notebook.endReview')} onPress={onExit} />
      </ScrollView>
    </View>
  );
}
