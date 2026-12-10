import { useEffect, useMemo, useState } from 'react';
import { listenOnceWith, speak } from '../speech';
import { compareWords } from '@shared/words';
import ScoredWords from './ScoredWords';

const LEVELS = [
  { value: 0, label: 'All' },
  { value: 1, label: 'Easy' },
  { value: 2, label: 'Medium' },
  { value: 3, label: 'Hard' },
];

// mastered: sentences read at 100% (any device); onMastered(text) records a new one.
// suggestedLevel: the difficulty that suits the learner (placement test), 0 if unknown;
// onTakeTest: opens the placement test, offered while there is no suggestion.
export default function PracticeView({
  topic,
  voiceName,
  rate,
  voiceInput,
  mastered,
  onMastered,
  suggestedLevel = 0,
  onTakeTest,
}) {
  const samples = useMemo(() => (topic && topic.samples) || [], [topic]);
  const [level, setLevel] = useState(suggestedLevel);
  // A test taken while Practice is open picks the new level.
  useEffect(() => {
    if (suggestedLevel) setLevel(suggestedLevel);
  }, [suggestedLevel]);
  const pool = useMemo(() => samples.filter((s) => !level || s.level === level), [samples, level]);

  const [index, setIndex] = useState(0);
  const [target, setTarget] = useState('');
  const [result, setResult] = useState(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');

  const current = pool.length ? pool[index % pool.length] : null;
  const topicId = topic?.id;
  const currentText = current?.text ?? '';

  // A new topic or level starts from its first sentence.
  useEffect(() => {
    setIndex(0);
  }, [topicId, level]);

  // A new sentence starts with a clean slate.
  useEffect(() => {
    setTarget(currentText);
    setResult(null);
    setError('');
  }, [currentText]);

  const step = (delta) => setIndex((i) => (i + delta + pool.length) % pool.length);

  function shuffle() {
    if (pool.length < 2) return;
    let next = index;
    while (next === index) next = Math.floor(Math.random() * pool.length);
    setIndex(next);
  }

  const masteredCount = pool.filter((s) => mastered.has(s.text)).length;

  async function handleSay() {
    if (!target.trim()) return;
    setError('');
    setListening(true);
    try {
      const said = await listenOnceWith(voiceInput);
      const r = compareWords(target, said);
      setResult(r);
      // Only the model sentence counts, not one the learner edited.
      if (r.score === 100 && target.trim() === current.text.trim()) onMastered(current.text);
    } catch (e) {
      setError(e.message);
    } finally {
      setListening(false);
    }
  }

  const missedWords = result ? [...new Set(result.words.filter((x) => !x.ok).map((x) => x.w))] : [];

  return (
    <div className="practice">
      <div className="practice-top">
        <div className="segments" role="group" aria-label="Difficulty">
          {LEVELS.map((l) => (
            <button
              key={l.value}
              type="button"
              aria-pressed={level === l.value}
              className={`segment ${level === l.value ? 'on' : ''}`}
              onClick={() => setLevel(l.value)}
            >
              {l.label}
              {l.value && l.value === suggestedLevel ? <span className="sr-only"> (your level)</span> : null}
              {l.value && l.value === suggestedLevel ? <span aria-hidden="true"> ★</span> : null}
            </button>
          ))}
        </div>
      </div>

      {!suggestedLevel && onTakeTest && (
        <p className="level-hint">
          Not sure which level?{' '}
          <button type="button" className="link" onClick={onTakeTest} aria-haspopup="dialog">
            Take the 3-minute test
          </button>
        </p>
      )}

      {!current && <p className="muted">No sentences at this level.</p>}

      {current && (
        <>
          <div className="practice-meta">
            <span className="counter">
              Sentence {(index % pool.length) + 1} / {pool.length}
            </span>
            <span className="counter">
              ✓ {masteredCount} / {pool.length} mastered
            </span>
            {mastered.has(current.text) && <span className="counter done">✓ Mastered</span>}
          </div>
          {current.focus && <p className="muted">Focus: {current.focus}</p>}
          <label className="field">
            Model sentence (you can edit it)
            <textarea
              rows={3}
              value={target}
              onChange={(e) => {
                setTarget(e.target.value);
                setResult(null);
              }}
            />
          </label>
          <div className="row">
            <button type="button" className="ghost" onClick={() => speak(target, { voiceName, rate })}>
              <span aria-hidden="true">🔊</span> Listen
            </button>
            <button
              type="button"
              className="primary"
              onClick={handleSay}
              disabled={listening || !target.trim()}
            >
              {listening ? (
                'Listening...'
              ) : (
                <>
                  <span aria-hidden="true">🎤</span> Read the sentence
                </>
              )}
            </button>
          </div>
          <div className="row practice-nav">
            <button type="button" className="ghost" onClick={() => step(-1)} disabled={pool.length < 2}>
              ← Prev
            </button>
            <button type="button" className="ghost" onClick={() => step(1)} disabled={pool.length < 2}>
              Next →
            </button>
            <button type="button" className="ghost" onClick={shuffle} disabled={pool.length < 2}>
              <span aria-hidden="true">🔀</span> Shuffle
            </button>
          </div>
          {error && (
            <div className="status err" role="alert">
              {error}
            </div>
          )}

          {result && (
            <div className="result" aria-live="polite">
              <div className="row">
                <span className="big-score">{result.score}%</span>
                <span className="muted">
                  Correct: {result.words.filter((x) => x.ok).length}/{result.words.length} words
                </span>
              </div>
              <div className="muted">Heard: “{result.said}”</div>
              <ScoredWords words={result.words} voiceName={voiceName} rate={rate} />
              <p className="muted">
                {missedWords.length
                  ? `Practice these: ${missedWords.join(', ')}.`
                  : 'Excellent! You read the whole sentence correctly.'}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
