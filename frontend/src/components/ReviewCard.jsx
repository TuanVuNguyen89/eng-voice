import { useEffect, useState } from 'react';
import { getReview } from '../api';
import { speak } from '../speech';
import LoadError from './LoadError';
import Mascot from './Mascot';
import SaveButton from './SaveButton';

const plural = (n, one, many) => (n === 1 ? one : many);

function SayButton({ text, voiceName, rate }) {
  return (
    <button
      type="button"
      className="say"
      title={`Listen to "${text}"`}
      aria-label={`Listen to "${text}"`}
      onClick={() => speak(text, { voiceName, rate })}
    >
      <span aria-hidden="true">🔊</span>
    </button>
  );
}

// The review of one conversation: numbers, what went well, what to fix, phrases to try, next step.
// Loads GET /api/sessions/{id}/review when shown; the server reuses it until a new turn is added.
// lang: 'en' | 'vi', the language of the note and the advice.
export default function ReviewCard({ sessionId, voiceName, rate, lang }) {
  const [review, setReview] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"

  useEffect(() => {
    let cancelled = false;
    setReview(null);
    setError('');
    getReview(sessionId, lang)
      .then((r) => !cancelled && setReview(r))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [sessionId, lang, attempt]);

  if (error) {
    return <LoadError what="the review" message={error} onRetry={() => setAttempt((n) => n + 1)} />;
  }
  if (!review) {
    return (
      <div className="review loading" aria-live="polite">
        <Mascot mood="thinking" size={56} />
        <p className="muted">Sao is reading your conversation…</p>
      </div>
    );
  }

  const say = { voiceName, rate };
  return (
    <div className="review" aria-live="polite">
      <div className="review-head">
        <Mascot mood="happy" size={56} />
        <p lang={review.overall ? review.lang : undefined}>
          {review.overall || 'Here is how this conversation went.'}
        </p>
      </div>

      <div className="stats review-stats">
        <div className="stat">
          <span className="stat-value">{review.turns}</span>
          <span className="stat-label">{plural(review.turns, 'sentence', 'sentences')}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{review.words}</span>
          <span className="stat-label">{plural(review.words, 'word', 'words')} spoken</span>
        </div>
        <div className="stat">
          <span className="stat-value">{review.avg_score ?? '—'}</span>
          <span className="stat-label">average score</span>
        </div>
      </div>

      {review.strengths.length > 0 && (
        <section className="review-part">
          <h4>What went well</h4>
          <ul className="review-list good-list">
            {review.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </section>
      )}

      {review.corrections.length > 0 && (
        <section className="review-part">
          <h4>Fix these</h4>
          <ul className="review-list">
            {review.corrections.map((c, i) => (
              <li key={i}>
                <span className="bad">{c.said}</span> → <span className="good">{c.better}</span>
                <SayButton text={c.better} {...say} />
                <SaveButton kind="fix" text={c.better} prompt={c.said} note={c.why} />
                {c.why && <div className="muted">{c.why}</div>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {review.tips.length > 0 && (
        <section className="review-part">
          <h4>Sounds to practise</h4>
          <ul className="review-list">
            {review.tips.map((t, i) => (
              <li key={i}>
                <b>{t.word}</b> — {t.tip}
                <SayButton text={t.word} {...say} />
                <SaveButton kind="word" text={t.word} prompt={t.tip} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {review.phrases.length > 0 && (
        <section className="review-part">
          <h4>Phrases to try next time</h4>
          <ul className="review-list">
            {review.phrases.map((p, i) => (
              <li key={i}>
                <b>{p.phrase}</b>
                <SayButton text={p.phrase} {...say} />
                <SaveButton kind="phrase" text={p.phrase} prompt={p.meaning} />
                {p.meaning && (
                  <div className="muted" lang={review.lang}>
                    {p.meaning}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {review.next_step && (
        <section className="review-part next-step">
          <h4>
            <span aria-hidden="true">👉</span> Next step
          </h4>
          <p lang={review.lang}>{review.next_step}</p>
        </section>
      )}
    </div>
  );
}
