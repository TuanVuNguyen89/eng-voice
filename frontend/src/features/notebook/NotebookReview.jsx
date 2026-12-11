import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { compareWords } from '@shared/words';
import { GRADES, suggestGrade } from '@shared/vocab';
import Mascot from '../../components/brand/Mascot';
import Scene from '../../components/brand/Scene';
import ListenButton from '../../components/learning/ListenButton';
import ScoredSentence from '../../components/learning/ScoredSentence';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ScorePill from '../../components/ui/ScorePill';
import { voiceErrorText } from '../../i18n';
import { intervalText } from '../../i18n/format';
import { listenOnceWith } from '../../lib/speech';
import { useVocab } from '../../state/vocab';

const MAX_REPEATS = 2; // a card answered "Again" comes back at most this many times in one session

// What the front of a card asks, and whether the answer is already visible there.
function front(item) {
  if (item.kind === 'fix') return { ask: 'notebook.ask.fix', shows: false };
  if (item.kind === 'word') return { ask: 'notebook.ask.word', shows: true };
  if (item.prompt) return { ask: 'notebook.ask.meaning', shows: false };
  return { ask: 'notebook.ask.read', shows: true };
}

/**
 * One review session over the due cards: the learner tries to say the answer (Sao checks it and
 * suggests a grade) or reveals it, then grades how well they remembered (keys 1-4 work too).
 * queue: the due items at the start; onExit: back to the notebook.
 */
export default function NotebookReview({ queue: initial, voiceInput, onExit }) {
  const { t } = useTranslation();
  const vocab = useVocab();
  const [queue, setQueue] = useState(initial);
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState(null);
  const [listening, setListening] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [tally, setTally] = useState({ again: 0, hard: 0, good: 0, easy: 0 });
  const repeats = useRef({});
  const answerRef = useRef(null);

  const card = queue[pos];
  // The latest copy of the card: its Vietnamese explanation may have arrived since.
  const item = card && ((vocab?.items || []).find((i) => i.id === card.id) || card);
  const done = !card;
  const suggested = result ? suggestGrade(result.score) : null;

  useEffect(() => {
    if (revealed) answerRef.current?.focus();
  }, [revealed]);

  async function say() {
    setError(null);
    setListening(true);
    try {
      const heard = await listenOnceWith(voiceInput);
      setResult({ ...compareWords(item.text, heard), heard });
      setRevealed(true);
    } catch (e) {
      setError(e);
    } finally {
      setListening(false);
    }
  }

  async function grade(g) {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await vocab.review(item.id, g);
    } catch (e) {
      setError({ message: t('notebook.gradeFailed', { error: e.message }) });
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
    setResult(null);
    setSaving(false);
  }

  useEffect(() => {
    function onKey(e) {
      if (done || !revealed || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest('input, textarea, select')) return;
      const index = ['1', '2', '3', '4'].indexOf(e.key);
      if (index >= 0) {
        e.preventDefault();
        grade(GRADES[index]);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (done) {
    const total = Object.values(tally).reduce((a, b) => a + b, 0);
    return (
      <>
        <Scene sao={{ x: 76, y: 14, size: 92 }} say={t('notebook.doneSay')} mood="happy" />
        <div className="screen-scroll">
          <div className="focus center" data-stagger aria-live="polite">
            <Mascot mood="happy" size={72} decorative />
            <h1 className="h1 h1-md">
              {t('notebook.doneTitle')}
              <em>{t('notebook.doneCount', { count: total })}</em>
            </h1>
            <p className="lede">
              {t('notebook.doneBody', {
                remembered: tally.good + tally.easy,
                hard: tally.hard,
                again: tally.again,
              })}
            </p>
            <Button size="lg" onClick={onExit}>
              {t('notebook.backToList')}
            </Button>
          </div>
        </div>
      </>
    );
  }

  const { ask, shows } = front(item);
  const answerVisible = shows || revealed;

  return (
    <>
      <Scene sao={{ x: 76, y: 14, size: 92 }} mood={listening ? 'listening' : 'idle'} />
      <div className="screen-scroll">
        <div className="focus center" key={`${item.id}-${pos}`} data-stagger>
          <Badge>{t('notebook.cardOf', { n: pos + 1, total: queue.length })}</Badge>
          <p className="card-ask">{t(ask)}</p>
          {item.kind === 'fix' && <p className="struck">{item.prompt}</p>}
          {item.kind === 'phrase' && item.prompt && <p className="sentence sentence-sm">{item.prompt}</p>}

          {answerVisible &&
            (result ? (
              <ScoredSentence words={result.words} className="sentence" />
            ) : (
              <p className="sentence" ref={answerRef} tabIndex={-1}>
                {item.text}
              </p>
            ))}
          {answerVisible && (
            <div className="answer-tools">
              <ListenButton text={item.text} />
              {item.kind === 'word' && item.prompt && <span className="muted">{item.prompt}</span>}
            </div>
          )}
          {revealed && item.note && <p className="muted hint-line">{item.note}</p>}
          {revealed && item.vi && (
            <p className="vi hint-line" lang="vi">
              {item.vi}
            </p>
          )}

          {result && (
            <p className="verdict-line" aria-live="polite">
              <ScorePill score={result.score}>{result.score}%</ScorePill>
              {suggested ? t('notebook.suggest', { grade: t(`notebook.grade.${suggested}`) }) : null}
            </p>
          )}
          {error && (
            <p className="verdict error" role="alert">
              {voiceErrorText(t, error)}
            </p>
          )}

          {!revealed && (
            <div className="actions">
              {voiceInput && (
                <Button size="lg" icon="mic" onClick={say} disabled={listening}>
                  {listening ? t('practice.listening') : t('practice.sayIt')}
                </Button>
              )}
              <Button
                variant={voiceInput ? 'ghost' : 'primary'}
                size="lg"
                icon="eye"
                onClick={() => setRevealed(true)}
                disabled={listening}
              >
                {answerVisible ? t('notebook.iKnow') : t('notebook.showAnswer')}
              </Button>
            </div>
          )}

          {revealed && (
            <div className="grades" role="group" aria-label={t('notebook.howWell')}>
              {GRADES.map((g, i) => (
                <button
                  key={g}
                  type="button"
                  className={`grade press ${g} ${suggested === g ? 'suggested' : ''}`}
                  onClick={() => grade(g)}
                  disabled={saving}
                  aria-keyshortcuts={String(i + 1)}
                >
                  {t(`notebook.grade.${g}`)}
                  <small>{intervalText(t, item.next[g])}</small>
                </button>
              ))}
            </div>
          )}
          {revealed && voiceInput && (
            <Button variant="text" icon="mic" onClick={say} disabled={listening}>
              {listening ? t('practice.listening') : t('notebook.sayAgain')}
            </Button>
          )}

          <Button variant="text" onClick={onExit}>
            {t('notebook.endReview')}
          </Button>
        </div>
      </div>
    </>
  );
}
