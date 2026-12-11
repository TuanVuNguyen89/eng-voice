// Practice sentences of the chosen topic, one big sentence at a time.
// suggestedLevel: the difficulty that suits the learner (placement test), 0 if unknown.
import type { Topic } from '@shared/apiClient';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';
import ScoredSentence from '@/components/learning/ScoredSentence';
import TopicLabel from '@/components/learning/TopicLabel';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Segmented from '@/components/ui/Segmented';
import SmallLink from '@/components/ui/SmallLink';
import { Txt } from '@/components/ui/Text';
import { useMastered } from '@/hooks/useMastered';
import { useReadAloud } from '@/hooks/useReadAloud';
import { useSay } from '@/hooks/useSay';
import { fonts, shape, useTheme } from '@/theme';
import ReadControls from './ReadControls';
import Verdict from './Verdict';

const LEVELS = ['0', '1', '2', '3'] as const; // 0: all levels
type LevelKey = (typeof LEVELS)[number];

export const SENTENCE = { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 32, letterSpacing: -0.65 };

export default function SentencePractice({
  topic,
  suggestedLevel,
  onPickTopic,
  onTakeTest,
  onScore,
}: {
  topic: Topic | null;
  suggestedLevel: number;
  onPickTopic: () => void;
  onTakeTest?: () => void;
  onScore: (score: number) => void;
}) {
  const { t } = useTranslation();
  const { colors, dark } = useTheme();
  const say = useSay();
  const { mastered, mark } = useMastered();
  const reading = useReadAloud();

  // The learner's choice of level; until they choose, the placement test's.
  const [chosen, setChosen] = useState<number | null>(null);
  const level = chosen ?? suggestedLevel;
  const samples = useMemo(() => topic?.samples ?? [], [topic]);
  const pool = useMemo(() => samples.filter((s) => !level || s.level === level), [samples, level]);

  // The position, the edited text and the last reading each belong to one topic, level or
  // sentence, and start over when it changes.
  const listKey = `${topic?.id}|${level}`;
  const [pos, setPos] = useState({ key: '', index: 0 });
  const index = pos.key === listKey ? pos.index : 0;
  const current = pool.length ? pool[index % pool.length] : null;
  const key = `${listKey}|${current?.text ?? ''}`;
  const [edit, setEdit] = useState<{ key: string; text: string; open: boolean } | null>(null);
  const editing = edit?.key === key && edit.open;
  const target = edit?.key === key ? edit.text : (current?.text ?? '');
  const [readKey, setReadKey] = useState('');
  const result = readKey === key ? reading.result : null;
  const error = readKey === key ? reading.error : '';

  function go(next: number) {
    setPos({ key: listKey, index: (next + pool.length) % pool.length });
    reading.reset();
  }
  function shuffle() {
    if (pool.length < 2) return;
    let next = index;
    while (next === index) next = Math.floor(Math.random() * pool.length);
    go(next);
  }

  async function read() {
    if (!current) return;
    setReadKey(key);
    const r = await reading.check(target);
    if (!r) return;
    onScore(r.score);
    // Only the model sentence counts, not one the learner edited.
    if (r.score === 100 && target.trim() === current.text.trim()) mark(current.text);
  }

  const masteredCount = pool.filter((s) => mastered.has(s.text)).length;
  const levelLabel = (l: number) => (l ? t(`level.practice.${l}`) : t('practice.allLevels'));

  return (
    <View style={{ gap: 18 }}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        {topic && (
          <SmallLink onPress={onPickTopic} label={`${topic.name}, ${t('practice.changeTopic')}`}>
            <TopicLabel topic={topic} />
            <Icon name="down" size="sm" color={colors.mute} />
          </SmallLink>
        )}
        <Segmented<LevelKey>
          label={t('practice.level')}
          value={String(level) as LevelKey}
          onChange={(v) => setChosen(Number(v))}
          options={LEVELS.map((l) => {
            const n = Number(l);
            return { value: l, label: n && n === suggestedLevel ? `${levelLabel(n)} ★` : levelLabel(n) };
          })}
        />
        {!suggestedLevel && onTakeTest && (
          <View
            style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}
          >
            <Txt size="small" tone="mute">
              {t('practice.notSure')}
            </Txt>
            <Button variant="text" title={t('practice.takeTest')} onPress={onTakeTest} />
          </View>
        )}
      </View>

      {topic && !current && (
        <Txt tone="mute" center>
          {t('practice.noSentences')}
        </Txt>
      )}

      {current && (
        <View style={{ alignItems: 'center', gap: 16 }}>
          <Badge>
            {`${t('practice.counter', { n: (index % pool.length) + 1, total: pool.length })} · ${
              mastered.has(current.text)
                ? t('practice.masteredThis')
                : t('practice.mastered', { count: masteredCount })
            }`}
          </Badge>

          {editing ? (
            <TextInput
              value={target}
              onChangeText={(text) => {
                setEdit({ key, text, open: true });
                reading.reset();
              }}
              accessibilityLabel={t('practice.editLabel')}
              multiline
              autoFocus
              keyboardAppearance={dark ? 'dark' : 'light'}
              style={[
                SENTENCE,
                {
                  alignSelf: 'stretch',
                  fontSize: 20,
                  lineHeight: 26,
                  minHeight: 96,
                  padding: 12,
                  borderRadius: shape.radius,
                  borderWidth: 1,
                  borderColor: colors.line,
                  backgroundColor: colors.surface,
                  color: colors.inkStrong,
                  textAlignVertical: 'top',
                },
              ]}
            />
          ) : result ? (
            <ScoredSentence words={result.words} />
          ) : (
            <Txt style={[SENTENCE, { color: colors.inkStrong, textAlign: 'center' }]}>{target}</Txt>
          )}

          {!!current.focus && !result && (
            <Txt size="small" tone="mute" center>
              {t('practice.focus', { focus: current.focus })}
            </Txt>
          )}
          <Verdict result={result} error={error} />

          <ReadControls
            listening={reading.listening}
            level={reading.level}
            micLabel={t('practice.readAloud')}
            canRead={!!target.trim()}
            canNext={pool.length > 1}
            onListen={() => say(target)}
            onRead={read}
            onNext={() => go(index + 1)}
          />

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
            {pool.length > 1 && (
              <>
                <SmallLink onPress={() => go(index - 1)}>
                  <Icon name="left" size="sm" color={colors.mute} />
                  <Txt size="small" weight="medium" tone="inkStrong">
                    {t('practice.prev')}
                  </Txt>
                </SmallLink>
                <SmallLink onPress={shuffle}>
                  <Icon name="shuffle" size="sm" color={colors.mute} />
                  <Txt size="small" weight="medium" tone="inkStrong">
                    {t('practice.shuffle')}
                  </Txt>
                </SmallLink>
              </>
            )}
            <SmallLink onPress={() => setEdit({ key, text: target, open: !editing })}>
              <Icon name="edit" size="sm" color={colors.mute} />
              <Txt size="small" weight="medium" tone="inkStrong">
                {editing ? t('practice.editDone') : t('practice.edit')}
              </Txt>
            </SmallLink>
          </View>
        </View>
      )}
    </View>
  );
}
