import { useEffect, useMemo, useState } from 'react';
import { listenOnce, speak } from '../speech';
import { compareWords } from '../words';

const MASTERED_KEY = 'speakbot.mastered';

// Sentences the learner has read at 100%, kept on this device.
function loadMastered() {
  try {
    return new Set(JSON.parse(localStorage.getItem(MASTERED_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

function saveMastered(set) {
  try {
    localStorage.setItem(MASTERED_KEY, JSON.stringify([...set]));
  } catch {
    /* storage blocked: marks last until reload */
  }
}

const LEVELS = [
  { value: 0, label: 'All' },
  { value: 1, label: 'Easy' },
  { value: 2, label: 'Medium' },
  { value: 3, label: 'Hard' },
];

export default function PracticeView({ topic, voiceName, rate }) {
  const samples = useMemo(() => (topic && topic.samples) || [], [topic]);
  const [level, setLevel] = useState(0);
  const pool = useMemo(() => samples.filter((s) => !level || s.level === level), [samples, level]);

  const [index, setIndex] = useState(0);
  const [target, setTarget] = useState('');
  const [result, setResult] = useState(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [mastered, setMastered] = useState(loadMastered);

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

  function markMastered(text) {
    if (mastered.has(text)) return;
    const next = new Set(mastered).add(text);
    saveMastered(next);
    setMastered(next);
  }

  const masteredCount = pool.filter((s) => mastered.has(s.text)).length;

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
            </button>
          ))}
        </div>
      </div>

      {!current && <p className="muted">No sentences at this level.</p>}

      {current && (
        <SentenceMode
          current={current}
          index={index}
          pool={pool}
          target={target}
          setTarget={setTarget}
          result={result}
          setResult={setResult}
          listening={listening}
          setListening={setListening}
          error={error}
          setError={setError}
          step={step}
          shuffle={shuffle}
          isMastered={mastered.has(current.text)}
          masteredCount={masteredCount}
          onPerfect={() => markMastered(current.text)}
          voiceName={voiceName}
          rate={rate}
        />
      )}
    </div>
  );
}

function SentenceMode({
  current,
  index,
  pool,
  target,
  setTarget,
  result,
  setResult,
  listening,
  setListening,
  error,
  setError,
  step,
  shuffle,
  isMastered,
  masteredCount,
  onPerfect,
  voiceName,
  rate,
}) {
  async function handleSay() {
    if (!target.trim()) return;
    setError('');
    setListening(true);
    try {
      const said = await listenOnce();
      const r = compareWords(target, said);
      setResult(r);
      // Only the model sentence counts, not one the learner edited.
      if (r.score === 100 && target.trim() === current.text.trim()) onPerfect();
    } catch (e) {
      setError(e.message);
    } finally {
      setListening(false);
    }
  }

  const bad = result ? [...new Set(result.words.filter((x) => !x.ok).map((x) => x.w))] : [];

  return (
    <>
      <div className="practice-meta">
        <span className="counter">
          Sentence {(index % pool.length) + 1} / {pool.length}
        </span>
        <span className="counter">
          ✓ {masteredCount} / {pool.length} mastered
        </span>
        {isMastered && <span className="counter done">✓ Mastered</span>}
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
        <button type="button" className="primary" onClick={handleSay} disabled={listening || !target.trim()}>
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
          <div className="words">
            {result.words.map((x, i) => (
              <span key={i}>
                <span className={`w ${x.ok ? 'ok' : 'bad'}`}>{x.w}</span>
                {!x.ok && (
                  <button
                    type="button"
                    className="say"
                    title={`Listen to "${x.w}"`}
                    aria-label={`Listen to "${x.w}"`}
                    onClick={() => speak(x.w, { voiceName, rate })}
                  >
                    <span aria-hidden="true">🔊</span>
                  </button>
                )}{' '}
              </span>
            ))}
          </div>
          <p className="muted">
            {bad.length
              ? `Practice these: ${bad.join(', ')}.`
              : 'Excellent! You read the whole sentence correctly.'}
          </p>
        </div>
      )}
    </>
  );
}
