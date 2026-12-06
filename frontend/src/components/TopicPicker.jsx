import { useState } from 'react';

// Searchable grid of topic stickers, used in the desktop sidebar and the mobile sheet.
export default function TopicPicker({ topics, activeId, onPick }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const list = q ? topics.filter((t) => t.name.toLowerCase().includes(q)) : topics;

  return (
    <div className="topic-picker">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search topics..."
        aria-label="Search topics"
      />
      <div className="topics">
        {list.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`topic ${t.id === activeId ? 'active' : ''}`}
            aria-pressed={t.id === activeId}
            onClick={() => onPick(t.id)}
          >
            <span aria-hidden="true">{t.icon}</span> {t.name}
          </button>
        ))}
        {list.length === 0 && <p className="muted topics-empty">No topic matches “{query.trim()}”.</p>}
      </div>
    </div>
  );
}
