import { formatDate } from '@shared/history';
import LevelResult from './LevelResult';

// History: the learner's level from the placement test, or an invitation to take it.
// placement: { latest, history } from the API, or null while loading.
export default function LevelCard({ placement, onTakeTest }) {
  if (!placement) return null;
  const { latest, history } = placement;
  return (
    <section className="level-card" aria-labelledby="level-title">
      <h2 id="level-title" className="display">
        Your level
      </h2>
      {latest ? (
        <>
          <LevelResult result={latest} />
          <p className="muted">
            Tested {formatDate(latest.created_at)}
            {history.length > 1 &&
              ` · before: ${history
                .slice(1, 4)
                .map((h) => h.level)
                .join(', ')}`}
          </p>
          <button type="button" className="ghost" onClick={onTakeTest} aria-haspopup="dialog">
            Take the test again
          </button>
        </>
      ) : (
        <>
          <p>Not sure where to start? A 3-minute speaking test finds your level.</p>
          <button type="button" className="primary sun" onClick={onTakeTest} aria-haspopup="dialog">
            Find my level
          </button>
        </>
      )}
    </section>
  );
}
