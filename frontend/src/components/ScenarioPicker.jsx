// Role-play scenarios as cards: what Sao plays and who the learner is. Sidebar and phone sheet.
export default function ScenarioPicker({ scenarios, activeId, onPick }) {
  if (!scenarios.length) return <p className="muted">Loading role-plays...</p>;
  return (
    <div className="scenarios">
      {scenarios.map((s) => (
        <button
          key={s.id}
          type="button"
          className={`scenario ${s.id === activeId ? 'active' : ''}`}
          aria-pressed={s.id === activeId}
          onClick={() => onPick(s.id)}
        >
          <span className="scenario-name">
            <span aria-hidden="true">{s.icon}</span> {s.name}
          </span>
          <span className="scenario-roles">
            Sao is {s.sao_role}. You are {s.learner_role}.
          </span>
        </button>
      ))}
    </div>
  );
}
