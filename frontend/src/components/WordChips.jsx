import { speak } from '../speech';

// The topic's suggested words; tapping one says it with the learner's chosen voice.
export default function WordChips({ words, voiceName, rate }) {
  return (
    <div className="topic-info">
      <div className="desktop-only">Suggested words (tap to hear):</div>
      <div className="chips">
        {words.map((w) => (
          <button
            key={w}
            type="button"
            className="chip"
            aria-label={`Listen to "${w}"`}
            onClick={() => speak(w, { voiceName, rate })}
          >
            <span aria-hidden="true">🔊</span> {w}
          </button>
        ))}
      </div>
    </div>
  );
}
