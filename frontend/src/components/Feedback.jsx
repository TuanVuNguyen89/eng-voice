import { useState } from 'react';
import { speak } from '../speech';
import SaveButton from './SaveButton';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Feedback on one learner turn. Collapsed it is a one-line badge; open it shows the details.
export default function Feedback({ feedback, voiceName, rate, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const corrections = feedback.corrections || [];
  const tips = feedback.tips || [];
  const raw = feedback.score;
  const score =
    raw !== null && raw !== undefined && Number.isFinite(Number(raw)) ? Math.round(Number(raw)) : null;
  const clean = corrections.length === 0 && tips.length === 0;

  const summary = [
    score !== null && `${score}/100`,
    corrections.length > 0 && plural(corrections.length, 'fix', 'fixes'),
    tips.length > 0 && plural(tips.length, 'tip', 'tips'),
    clean && 'Nicely said!',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className={`feedback ${open ? 'open' : ''} ${clean ? 'clean' : ''}`}>
      <button
        type="button"
        className="feedback-toggle"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">{clean ? '🌟' : '📝'}</span>
        <span className="feedback-summary">{summary}</span>
        <span className="chevron" aria-hidden="true">
          ▾
        </span>
        <span className="sr-only">{open ? ', hide feedback' : ', show feedback'}</span>
      </button>

      {open && (
        <div className="feedback-body">
          {corrections.length > 0 && (
            <>
              <p className="feedback-label">Corrections</p>
              <ul>
                {corrections.map((c, i) => (
                  <li key={i}>
                    <span className="bad">{c.said}</span> → <span className="good">{c.better}</span>
                    <SaveButton kind="fix" text={c.better} prompt={c.said} note={c.why} />
                    {c.why && <div className="muted">{c.why}</div>}
                  </li>
                ))}
              </ul>
            </>
          )}

          {tips.length > 0 && (
            <>
              <p className="feedback-label">Pronunciation tips</p>
              <ul>
                {tips.map((t, i) => (
                  <li key={i}>
                    <b>{t.word}</b> — {t.tip}
                    <button
                      type="button"
                      className="say"
                      title={`Listen to "${t.word}"`}
                      aria-label={`Listen to "${t.word}"`}
                      onClick={() => speak(t.word, { voiceName, rate })}
                    >
                      <span aria-hidden="true">🔊</span>
                    </button>
                    <SaveButton kind="word" text={t.word} prompt={t.tip} />
                  </li>
                ))}
              </ul>
            </>
          )}

          {clean && <div className="muted">No mistakes in this sentence. Keep going!</div>}
        </div>
      )}
    </div>
  );
}
