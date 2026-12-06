import { useEffect, useMemo, useRef, useState } from 'react';
import { deleteSession, getSession, listSessions } from '../api';
import AudioClip from './AudioClip';
import ConfirmDialog from './ConfirmDialog';
import Feedback from './Feedback';
import LoadError from './LoadError';
import Mascot from './Mascot';
import ProgressCard from './ProgressCard';

const formatDate = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
const formatTime = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

// Which list heading a conversation falls under, in the learner's local time.
function groupOf(iso) {
  const day = new Date(iso);
  day.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysAgo = Math.round((today - day) / 86400000);
  if (daysAgo <= 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  if (daysAgo < 7) return 'Earlier this week';
  return 'Older';
}

export default function HistoryView({ voiceName, rate, onOpen }) {
  const [sessions, setSessions] = useState([]);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(''); // a failed action (open, delete)
  const [loadError, setLoadError] = useState(''); // the list itself could not be loaded
  const [pending, setPending] = useState(null); // session id waiting for confirmation
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [deletions, setDeletions] = useState(0); // reloads the progress card after a delete
  const listRef = useRef(null);
  const headingRef = useRef(null);
  const focusSlot = useRef(null); // list position to focus once a deleted row is gone

  const refresh = () =>
    listSessions()
      .then((list) => {
        setSessions(list);
        setLoadError('');
      })
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false));

  function retry() {
    setLoading(true);
    setLoadError('');
    refresh();
  }

  useEffect(() => {
    refresh();
  }, []);

  const topicsUsed = useMemo(() => {
    const seen = new Map();
    sessions.forEach((s) => seen.set(s.topic_id, s.topic_name));
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [sessions]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const shown = sessions.filter(
      (s) =>
        (!topicFilter || s.topic_id === topicFilter) &&
        (!q || `${s.title} ${s.topic_name}`.toLowerCase().includes(q)),
    );
    const out = [];
    shown.forEach((s) => {
      const name = groupOf(s.created_at);
      const last = out[out.length - 1];
      if (last && last.name === name) last.items.push(s);
      else out.push({ name, items: [s] });
    });
    return out;
  }, [sessions, query, topicFilter]);

  async function openDetail(id) {
    setError('');
    try {
      setDetail(await getSession(id));
    } catch (e) {
      setError(e.message);
    }
  }

  // After a delete, keep keyboard focus in the list: the row now in the deleted row's
  // place, else the last row, else the list heading.
  useEffect(() => {
    if (focusSlot.current === null || !listRef.current) return;
    const rows = listRef.current.querySelectorAll('.session-item');
    const target = rows[Math.min(focusSlot.current, rows.length - 1)] || headingRef.current;
    focusSlot.current = null;
    if (target) target.focus();
  }, [sessions]);

  async function confirmRemove() {
    const id = pending;
    setPending(null);
    const rows = listRef.current ? [...listRef.current.querySelectorAll('.session-item')] : [];
    const slot = rows.findIndex((el) => el.dataset.id === id);
    try {
      await deleteSession(id);
      if (detail && detail.id === id) setDetail(null);
      setDeletions((n) => n + 1);
      focusSlot.current = Math.max(0, slot);
      refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  const dialog = (
    <ConfirmDialog
      open={!!pending}
      title="Delete this conversation?"
      message="All messages, feedback and recordings in this conversation will be deleted. This cannot be undone."
      confirmLabel="Delete forever"
      cancelLabel="Keep it"
      danger
      onConfirm={confirmRemove}
      onCancel={() => setPending(null)}
    />
  );

  if (detail) {
    const turns = detail.messages.filter((m) => m.role === 'user').length;
    return (
      <div className="history">
        <div className="history-top">
          <button type="button" className="ghost" onClick={() => setDetail(null)}>
            ← All conversations
          </button>
          <button type="button" className="primary" onClick={() => onOpen(detail.id, detail.topic_id)}>
            Continue
          </button>
        </div>
        <header className="history-title">
          <span className="chip active">{detail.topic_name}</span>
          <h2 className="display">{detail.title || 'No messages yet'}</h2>
          <p className="muted">
            {formatDate(detail.created_at)} · {turns} {turns === 1 ? 'turn' : 'turns'}
          </p>
        </header>

        <div className="log transcript">
          {detail.messages.map((m) => (
            <div key={m.id} className={`msg-row ${m.role}`}>
              {m.role === 'assistant' && <Mascot mood="idle" size={34} />}
              <div className="msg-col">
                <span className="who">{m.role === 'user' ? 'You' : 'Sao'}</span>
                <div className={`msg ${m.role}`}>
                  <p>{m.text}</p>
                  {m.audio_url && <AudioClip url={m.audio_url} />}
                </div>
                {m.role === 'user' && m.feedback && (
                  <Feedback feedback={m.feedback} voiceName={voiceName} rate={rate} />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const filtering = query.trim() || topicFilter;

  return (
    <div className="history" ref={listRef}>
      <ProgressCard refreshKey={deletions} />

      <div className="history-top">
        <h2 className="display" ref={headingRef} tabIndex={-1}>
          Conversations
        </h2>
        {!loadError && !loading && (
          <span className="muted">
            {sessions.length} {sessions.length === 1 ? 'conversation' : 'conversations'}
          </span>
        )}
      </div>

      {sessions.length > 0 && (
        <div className="history-filters">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
          />
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label="Filter by topic"
          >
            <option value="">All topics</option>
            {topicsUsed.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div className="status err" role="alert">
          {error}
        </div>
      )}
      {loadError && <LoadError what="your conversations" message={loadError} onRetry={retry} />}
      {loading && <p className="muted">Loading...</p>}
      {!loading && !loadError && sessions.length === 0 && (
        <div className="empty">
          <Mascot mood="idle" size={72} />
          <p className="display">No conversations yet.</p>
          <p className="muted">Say at least one sentence to Sao and the conversation will be saved here.</p>
        </div>
      )}
      {!loading && sessions.length > 0 && groups.length === 0 && filtering && (
        <p className="muted">No conversation matches your search.</p>
      )}

      {groups.map((g) => (
        <section key={g.name} className="history-group" aria-label={g.name}>
          <h3 className="group-title">{g.name}</h3>
          <ul className="session-list">
            {g.items.map((s) => (
              <li key={s.id} className="session-row">
                <button
                  type="button"
                  className="session-item"
                  data-id={s.id}
                  onClick={() => openDetail(s.id)}
                >
                  <span className="session-meta">
                    <span className="chip">{s.topic_name}</span>
                    {s.avg_score != null && <span className="score-pill">avg {s.avg_score}</span>}
                  </span>
                  <b>{s.title || 'No messages yet'}</b>
                  <small className="muted">
                    {g.name === 'Older' || g.name === 'Earlier this week'
                      ? formatDate(s.created_at)
                      : formatTime(s.created_at)}
                    {' · '}
                    {s.message_count} messages
                  </small>
                </button>
                <button
                  type="button"
                  className="ghost danger"
                  aria-label={`Delete conversation: ${s.title || s.topic_name}`}
                  onClick={() => setPending(s.id)}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {dialog}
    </div>
  );
}
