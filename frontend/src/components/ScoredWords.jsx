import { speak } from '../speech';

// The target sentence word by word after a reading: green if heard, red if missed.
// Each missed word has a 🔊 button that says it. `words` comes from compareWords().
export default function ScoredWords({ words, voiceName, rate }) {
  return (
    <div className="words">
      {words.map((x, i) => (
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
  );
}
