import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import SaveButton from '../../components/learning/SaveButton';
import ScoredSentence from '../../components/learning/ScoredSentence';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { speak } from '../../lib/speech';
import { useVoice } from '../../state/voice';
import { useReadAloud } from './useReadAloud';
import Verdict from './Verdict';

/**
 * A deck of things to say correctly, one at a time: a sentence the learner got wrong (struck
 * through above the right one), a word they mispronounced, or a minimal pair ("ship / sheep").
 * items: [{ kind: 'sentence' | 'word' | 'pair', target, said?, pair?, hint? }]
 */
export default function DrillDeck({ items, voiceInput, onScore }) {
  const { t } = useTranslation();
  const voice = useVoice();
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(0);
  const reading = useReadAloud(voiceInput);
  const item = items[index % items.length];

  useEffect(() => setIndex(0), [items]);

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
    <div className="focus-body" key={`${item.target}-${index}`} data-stagger>
      <Badge>
        {t('practice.counter', { n: (index % items.length) + 1, total: items.length })} ·{' '}
        {t('practice.correctCount', { count: solved })}
      </Badge>

      {item.kind === 'sentence' && <p className="struck">{item.said}</p>}
      {result ? (
        <ScoredSentence words={result.words} className="sentence" />
      ) : (
        <p className="sentence">
          {item.target}
          {item.kind === 'pair' && <span className="pair-vs"> / {item.pair}</span>}
        </p>
      )}
      {item.hint && <p className="muted hint-line">{item.hint}</p>}
      {item.kind === 'pair' && !result && (
        <p className="muted hint-line">{t('practice.pairHint', { word: item.target })}</p>
      )}

      <Verdict
        result={result}
        error={reading.error}
        note={confused ? t('practice.confused', { word: item.pair, target: item.target }) : null}
      />

      <div className="actions">
        <Button variant="ghost" size="lg" icon="volume" onClick={() => speak(item.target, voice)}>
          {t('common.listen')}
        </Button>
        <Button size="lg" icon="mic" onClick={check} disabled={reading.listening}>
          {reading.listening ? t('practice.listening') : t('practice.sayIt')}
        </Button>
        <Button
          variant="ghost"
          size="lg"
          icon="right"
          iconOnly
          label={t('practice.next')}
          onClick={next}
          disabled={items.length < 2}
        />
      </div>
      {item.kind !== 'pair' && (
        <div className="small-links">
          {item.kind === 'sentence' ? (
            <SaveButton kind="fix" text={item.target} prompt={item.said} note={item.hint} />
          ) : (
            <SaveButton kind="word" text={item.target} prompt={item.hint} />
          )}
        </div>
      )}
    </div>
  );
}
