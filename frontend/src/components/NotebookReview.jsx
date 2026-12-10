import { useEffect, useRef, useState } from 'react';
import { compareWords } from '@shared/words';
import { GRADES, intervalLabel, suggestGrade } from '@shared/vocab';
import { listenOnceWith, speak } from '../speech';
import { useVocab } from '../vocab';
import Mascot from './Mascot';
import ScoredWords from './ScoredWords';

const GRADE_LABEL = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };
const MAX_REPEATS = 2; // a card answered "Again" comes back at most this many times in one session

// What the front of a card asks, and whether the answer is already visible there.
function front(item) {
  if (item.kind === 'fix') return { ask: 'Say it correctly', shows: false };
  if (item.kind === 'word') return { ask: 'Say this word clearly', shows: true };
  if (item.prompt) return { ask: 'Say the English for', shows: false };
  return { ask: 'Read it aloud', shows: true };
}

/**
 * One review session over the due cards: the learner tries to say the answer (Sao checks it and
 * suggests a grade), or just reveals it, then grades how well they remembered.
 * queue: the due items at the start; onExit: back to the notebook.
 */
export default function NotebookReview({ queue: initial, voiceName, rate, voiceInput, onExit }) {
  const vocab = useVocab();
  const [queue, setQueue] = useState(initial);
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState(null);
  const [listening, setListening] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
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
    setError('');
    setListening(true);
    try {
      const heard = await listenOnceWith(voiceInput);
      setResult(compareWords(item.text, heard));
      setRevealed(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setListening(false);
    }
  }

  async function grade(g) {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await vocab.review(item.id, g);
    } catch (e) {
      setError(`${e.message} Not saved, try again.`);
      setSaving(false);
      return;
    }
    setTally((t) => ({ ...t, [g]: t[g] + 1 }));
    const seen = repeats.current[item.id] || 0;
    if (g === 'again' && seen < MAX_REPEATS) {
      repeats.current[item.id] = seen + 1;
      setQueue((q) => [...q, card]); // try it once more before the session ends
    }
    setPos((p) => p + 1);
    setRevealed(false);
    setResult(null);
    setSaving(false);
  }

  // Keys 1-4 grade the card once the answer is shown.
  useEffect(() => {
    function onKey(e) {
      if (done || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest('input, textarea, select')) return;
      const index = ['1', '2', '3', '4'].indexOf(e.key);
      if (revealed && index >= 0) {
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
      <div className="drill-card notebook-done" aria-live="polite">
        <Mascot mood="happy" size={84} />
        <h3 className="display">Review done!</h3>
        <p>
          You reviewed {total} {total === 1 ? 'card' : 'cards'}: {tally.good + tally.easy} remembered,{' '}
          {tally.hard} hard, {tally.again} to practise again.
        </p>
        <p className="muted">Sao will bring each one back just before you would forget it.</p>
        <button type="button" className="primary" onClick={onExit}>
          Back to notebook
        </button>
      </div>
    );
  }

  const { ask, shows } = front(item);
  const answerVisible = shows || revealed;

  return (
    <div className="notebook-review">
      <div className="drill-meta">
        <span className="counter">
          Card {pos + 1} / {queue.length}
        </span>
        <button type="button" className="ghost small" onClick={onExit}>
          End review
        </button>
      </div>

      <div className="drill-card review-card" key={`${item.id}-${pos}`}>
        <p className="card-ask">{ask}</p>
        {item.kind === 'fix' && (
          <p className="said">
            You said: <s>{item.prompt}</s>
          </p>
        )}
        {item.kind === 'phrase' && item.prompt && <p className="prompt">{item.prompt}</p>}
        {shows && (
          <p className={`prompt ${item.kind === 'word' ? 'big' : ''}`}>
            {item.text}
            <button
              type="button"
              className="say"
              aria-label={`Listen to "${item.text}"`}
              title="Listen"
              onClick={() => speak(item.text, { voiceName, rate })}
            >
              <span aria-hidden="true">🔊</span>
            </button>
          </p>
        )}
        {item.kind === 'word' && item.prompt && <p className="muted">{item.prompt}</p>}

        {revealed && (
          <div className="card-answer" ref={answerRef} tabIndex={-1}>
            {!shows && (
              <p className="prompt answer">
                {item.text}
                <button
                  type="button"
                  className="say"
                  aria-label={`Listen to "${item.text}"`}
                  title="Listen"
                  onClick={() => speak(item.text, { voiceName, rate })}
                >
                  <span aria-hidden="true">🔊</span>
                </button>
              </p>
            )}
            {item.note && <p className="muted">{item.note}</p>}
            {item.vi && (
              <p className="vi" lang="vi">
                <span aria-hidden="true">🇻🇳 </span>
                {item.vi}
              </p>
            )}
          </div>
        )}

        {result && (
          <div className={`verdict ${result.score === 100 ? 'pass' : 'retry'}`} aria-live="polite">
            <span className="badge">{result.score === 100 ? 'Perfect!' : `${result.score}%`}</span>
            <ScoredWords words={result.words} voiceName={voiceName} rate={rate} />
            <p className="muted">Heard: “{result.said}”</p>
          </div>
        )}

        {error && (
          <div className="status err" role="alert">
            {error}
          </div>
        )}

        <div className="row">
          {voiceInput && (
            <button
              type="button"
              className={revealed ? 'ghost' : 'primary'}
              onClick={say}
              disabled={listening}
            >
              {listening ? (
                'Listening...'
              ) : (
                <>
                  <span aria-hidden="true">🎤</span> {result ? 'Say it again' : 'Say it'}
                </>
              )}
            </button>
          )}
          {!revealed && (
            <button
              type="button"
              className={voiceInput ? 'ghost' : 'primary'}
              onClick={() => setRevealed(true)}
              disabled={listening}
            >
              {answerVisible ? 'I know it' : 'Show answer'}
            </button>
          )}
        </div>

        {revealed && (
          <div className="grades" role="group" aria-label="How well did you remember it?">
            <p className="muted grades-title">
              How well did you remember it?
              {suggested && <> Sao suggests {GRADE_LABEL[suggested]}.</>}
            </p>
            {GRADES.map((g, i) => (
              <button
                key={g}
                type="button"
                className={`grade grade-${g} ${suggested === g ? 'suggested' : ''}`}
                onClick={() => grade(g)}
                disabled={saving}
                aria-keyshortcuts={String(i + 1)}
              >
                <span className="grade-label">{GRADE_LABEL[g]}</span>
                <span className="grade-next">{intervalLabel(item.next[g])}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
