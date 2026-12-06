// The current topic above Chat and Practice. On phones its name is a button that opens the
// topic sheet; on desktop the sidebar does that, so the name is plain text.
// `onNewChat` is given only in Chat, where it adds the "New conversation" button.
export default function TopicBar({ topic, onOpenPicker, onNewChat }) {
  return (
    <div className="topic-bar">
      <button type="button" className="ghost topic-switch" aria-haspopup="dialog" onClick={onOpenPicker}>
        <span aria-hidden="true">{topic.icon}</span> {topic.name} <span aria-hidden="true">▾</span>
        <span className="sr-only">, change topic</span>
      </button>
      <span className="topic-label display">
        <span aria-hidden="true">{topic.icon}</span> {topic.name}
      </span>
      {onNewChat && (
        <button type="button" className="ghost new-chat" onClick={onNewChat}>
          <span aria-hidden="true">＋</span> New<span className="desktop-only"> conversation</span>
        </button>
      )}
    </div>
  );
}
