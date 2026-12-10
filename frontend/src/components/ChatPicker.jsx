import ScenarioPicker from './ScenarioPicker';
import TopicPicker from './TopicPicker';

const MODES = [
  { id: 'topics', label: 'Topics' },
  { id: 'roleplay', label: 'Role-play' },
];

// What to talk about in Chat: a free conversation on a topic, or a role-play with goals.
// Sidebar and phone sheet.
export default function ChatPicker({
  mode,
  onMode,
  topics,
  scenarios,
  topicId,
  scenarioId,
  onTopic,
  onScenario,
}) {
  return (
    <>
      <div className="segments" role="group" aria-label="Conversation type">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            className={`segment ${mode === m.id ? 'on' : ''}`}
            onClick={() => onMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
      {mode === 'roleplay' ? (
        <ScenarioPicker scenarios={scenarios} activeId={scenarioId} onPick={onScenario} />
      ) : (
        <TopicPicker topics={topics} activeId={scenarioId ? null : topicId} onPick={onTopic} />
      )}
    </>
  );
}
