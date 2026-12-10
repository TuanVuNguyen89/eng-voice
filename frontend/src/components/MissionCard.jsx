// The goals of a role-play above the chat, ticked as the learner reaches them.
// aiEnabled: goals are checked by the AI; without it they are a guide only.
export default function MissionCard({ scenario, aiEnabled, onReview }) {
  const done = new Set(scenario.goals_done || []);
  const complete = aiEnabled && scenario.goals.length > 0 && done.size >= scenario.goals.length;
  return (
    <section className={`mission ${complete ? 'complete' : ''}`} aria-label="Role-play goals">
      <p className="mission-roles">
        <span aria-hidden="true">{scenario.icon}</span> Sao is <b>{scenario.sao_role}</b>. You are{' '}
        <b>{scenario.learner_role}</b>.
      </p>
      <ol className="mission-goals">
        {scenario.goals.map((g, i) => (
          <li key={g} className={done.has(i) ? 'done' : ''}>
            <span className="goal-mark" aria-hidden="true">
              {done.has(i) ? '✓' : i + 1}
            </span>
            {g}
            {done.has(i) && <span className="sr-only"> (done)</span>}
          </li>
        ))}
      </ol>
      {!aiEnabled && <p className="muted">Goals are checked when AI feedback is on. Use them as a guide.</p>}
      {complete && (
        <div className="mission-done" role="status">
          <span>
            <span aria-hidden="true">🎉</span> Mission complete!
          </span>
          {onReview && (
            <button type="button" className="primary sun" onClick={onReview}>
              See your review
            </button>
          )}
        </div>
      )}
    </section>
  );
}
