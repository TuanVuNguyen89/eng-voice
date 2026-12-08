// How the conversation list is grouped and dated, shared by the web and mobile History screens.

export const formatDate = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

// Which list heading a conversation falls under, in the learner's local time.
export function groupOf(iso, now = new Date()) {
  const day = new Date(iso);
  day.setHours(0, 0, 0, 0);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const daysAgo = Math.round((today - day) / 86400000);
  if (daysAgo <= 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  if (daysAgo < 7) return 'Earlier this week';
  return 'Older';
}

// Today's and yesterday's conversations show only the time; older ones the full date.
export const whenLabel = (iso, group) =>
  group === 'Older' || group === 'Earlier this week' ? formatDate(iso) : formatTime(iso);

/**
 * Filters conversations by search text (title or topic) and topic id, then groups them under
 * headings, keeping the server's newest-first order.
 */
export function groupSessions(sessions, { query = '', topicId = '', now = new Date() } = {}) {
  const q = query.trim().toLowerCase();
  const shown = sessions.filter(
    (s) =>
      (!topicId || s.topic_id === topicId) && (!q || `${s.title} ${s.topic_name}`.toLowerCase().includes(q)),
  );
  const out = [];
  shown.forEach((s) => {
    const name = groupOf(s.created_at, now);
    const last = out[out.length - 1];
    if (last && last.name === name) last.items.push(s);
    else out.push({ name, items: [s] });
  });
  return out;
}

/** The topics that appear in the list, as [id, name] sorted by name, for the topic filter. */
export function topicsUsed(sessions) {
  const seen = new Map();
  sessions.forEach((s) => seen.set(s.topic_id, s.topic_name));
  return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
}
