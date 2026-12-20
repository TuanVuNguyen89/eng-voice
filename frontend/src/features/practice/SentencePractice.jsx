import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ScoredSentence from '../../components/learning/ScoredSentence';
import TopicLabel from '../../components/learning/TopicLabel';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Segmented from '../../components/ui/Segmented';
import { focusText } from '@shared/focus';
import { speak } from '../../lib/speech';
import { useVoice } from '../../state/voice';
import { useReadAloud } from './useReadAloud';
import Verdict from './Verdict';

const LEVELS = [0, 1, 2, 3]; // 0: all levels

/**
 * Practice sentences of the chosen topic, one big sentence at a time.
 * mastered: sentences read at 100% (any device); onMastered(text) records a new one.
 * suggestedLevel: the difficulty that suits the learner (placement test), 0 if unknown.
 * explainLang: the language the sentence's focus is shown in.
 */
export default function SentencePractice({
  topic,
  voiceInput,
  explainLang,
  mastered,
  onMastered,
  suggestedLevel,
  onPickTopic,
  onTakeTest,
  onScore,
}) {
  const { t } = useTranslation();
  const voice = useVoice();
  const samples = useMemo(() => topic?.samples || [], [topic]);
  const [level, setLevel] = useState(suggestedLevel);
  const [index, setIndex] = useState(0);
  const [target, setTarget] = useState('');
  const [editing, setEditing] = useState(false);
  const reading = useReadAloud(voiceInput);

  // A test taken while Practice is open picks the new level.
  useEffect(() => {
    if (suggestedLevel) setLevel(suggestedLevel);
  }, [suggestedLevel]);

  const pool = useMemo(() => samples.filter((s) => !level || s.level === level), [samples, level]);
  const current = pool.length ? pool[index % pool.length] : null;
  const currentText = current?.text ?? '';

  // A new topic or level starts from its first sentence; a new sentence starts clean.
  useEffect(() => setIndex(0), [topic?.id, level]);
  useEffect(() => {
    setTarget(currentText);
    setEditing(false);
    reading.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentText]);

  const step = (delta) => setIndex((i) => (i + delta + pool.length) % pool.length);
  function shuffle() {
    if (pool.length < 2) return;
    let next = index;
    while (next === index) next = Math.floor(Math.random() * pool.length);
    setIndex(next);
  }

  async function read() {
    const r = await reading.check(target);
    if (!r) return;
    onScore(r.score);
    // Only the model sentence counts, not one the learner edited.
    if (r.score === 100 && target.trim() === current.text.trim()) onMastered(current.text);
  }

  const masteredCount = pool.filter((s) => mastered.has(s.text)).length;
  const levelLabel = (l) => (l ? t(`level.practice.${l}`) : t('practice.allLevels'));

  return (
    <div className="focus-body" data-stagger>
      <div className="meta-row">
        {topic && (
          <button type="button" className="small-link press" onClick={onPickTopic} aria-haspopup="dialog">
            <TopicLabel topic={topic} />
            <Icon name="down" size="sm" />
            <span className="sr-only">, {t('practice.changeTopic')}</span>
          </button>
        )}
        <Segmented
          size="sm"
          label={t('practice.level')}
          value={level}
          onChange={setLevel}
          options={LEVELS.map((l) => ({
            value: l,
            label: l && l === suggestedLevel ? `${levelLabel(l)} ★` : levelLabel(l),
          }))}
        />
      </div>

      {!suggestedLevel && (
        <p className="level-hint">
          {t('practice.notSure')}{' '}
          <Button variant="text" onClick={onTakeTest} aria-haspopup="dialog">
            {t('practice.takeTest')}
          </Button>
        </p>
      )}

      {!current && <p className="muted">{t('practice.noSentences')}</p>}

      {current && (
        <>
          <Badge>
            {t('practice.counter', { n: (index % pool.length) + 1, total: pool.length })} ·{' '}
            {mastered.has(current.text)
              ? t('practice.masteredThis')
              : t('practice.mastered', { count: masteredCount })}
          </Badge>

          {editing ? (
            <textarea
              className="input sentence-edit"
              rows={3}
              value={target}
              aria-label={t('practice.editLabel')}
              onChange={(e) => {
                setTarget(e.target.value);
                reading.reset();
              }}
            />
          ) : reading.result ? (
            <ScoredSentence words={reading.result.words} className="sentence" />
          ) : (
            <p className="sentence">{target}</p>
          )}

          {current.focus && !reading.result && (
            <p className="muted">{t('practice.focus', { focus: focusText(current.focus, explainLang) })}</p>
          )}
          <Verdict result={reading.result} error={reading.error} />

          <div className="actions">
            <Button variant="ghost" size="lg" icon="volume" onClick={() => speak(target, voice)}>
              {t('common.listen')}
            </Button>
            <Button size="lg" icon="mic" onClick={read} disabled={reading.listening || !target.trim()}>
              {reading.listening ? t('practice.listening') : t('practice.readAloud')}
            </Button>
            <Button
              variant="ghost"
              size="lg"
              icon="right"
              iconOnly
              label={t('practice.next')}
              onClick={() => step(1)}
              disabled={pool.length < 2}
            />
          </div>
          <div className="small-links">
            <button
              type="button"
              className="small-link press"
              onClick={() => step(-1)}
              disabled={pool.length < 2}
            >
              <Icon name="left" size="sm" />
              {t('practice.prev')}
            </button>
            <button type="button" className="small-link press" onClick={shuffle} disabled={pool.length < 2}>
              <Icon name="shuffle" size="sm" />
              {t('practice.shuffle')}
            </button>
            <button
              type="button"
              className="small-link press"
              aria-pressed={editing}
              onClick={() => setEditing((v) => !v)}
            >
              <Icon name="edit" size="sm" />
              {editing ? t('practice.editDone') : t('practice.edit')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
