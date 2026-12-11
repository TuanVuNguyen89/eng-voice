// How the conversation list is grouped and dated, shared by the web and mobile History screens.

export const formatDate = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

// Which list heading a conversation falls under, in the learner's local time:
// 'today', 'yesterday', 'week' (earlier this week) or 'older'.
export function groupKey(iso, now = new Date()) {
  const day = new Date(iso);
  day.setHours(0, 0, 0, 0);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const daysAgo = Math.round((today - day) / 86400000);
  if (daysAgo <= 0) return 'today';
  if (daysAgo === 1) return 'yesterday';
  if (daysAgo < 7) return 'week';
  return 'older';
}

const GROUP_NAMES = { today: 'Today', yesterday: 'Yesterday', week: 'Earlier this week', older: 'Older' };

// The English list heading for a conversation.
export const groupOf = (iso, now = new Date()) => GROUP_NAMES[groupKey(iso, now)];

// Today's and yesterday's conversations show only the time; older ones the full date.
export const whenLabel = (iso, group) =>
  group === 'Older' || group === 'Earlier this week' ? formatDate(iso) : formatTime(iso);

/**
 * What the topic filter groups a conversation by: its topic, or its role-play
 * (a role-play has its scenario's name, so it is not mixed with free talk on the same topic).
 */
export const filterKey = (s) => (s.scenario?.id ? `roleplay:${s.scenario.id}` : s.topic_id);

/**
 * Filters conversations by search text (title or topic) and filterKey(), then groups them under
 * headings, keeping the server's newest-first order.
 */
export function groupSessions(sessions, { query = '', topicId = '', now = new Date() } = {}) {
  const q = query.trim().toLowerCase();
  const shown = sessions.filter(
    (s) =>
      (!topicId || filterKey(s) === topicId) &&
      (!q || `${s.title} ${s.topic_name}`.toLowerCase().includes(q)),
  );
  const out = [];
  shown.forEach((s) => {
    const key = groupKey(s.created_at, now);
    const last = out[out.length - 1];
    if (last && last.key === key) last.items.push(s);
    else out.push({ key, name: GROUP_NAMES[key], items: [s] });
  });
  return out;
}

/** The topics and role-plays in the list, as [filterKey, name] sorted by name, for the filter. */
export function topicsUsed(sessions) {
  const seen = new Map();
  sessions.forEach((s) => seen.set(filterKey(s), s.topic_name));
  return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
}
