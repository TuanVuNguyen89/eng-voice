// The vocabulary notebook on the client: which items are due, what to suggest after speaking,
// and how to label intervals. The schedule itself is computed by the server (backend/app/srs.py).

export const GRADES = ['again', 'hard', 'good', 'easy'];
export const REVIEW_BATCH = 20; // cards in one review session

const SPACES = /\s+/g;
const END_PUNCT = /[\s.!?,;:]+$/;

// Same as vocab.key() on the server: case, spacing and final punctuation do not make a new item.
export function vocabKey(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(SPACES, ' ')
    .replace(END_PUNCT, '');
}

// A new card (never reviewed) is always due, whatever the difference between device and server clocks.
export const isDue = (item, now = Date.now()) => !item.reviewed_at || Date.parse(item.due_at) <= now;

// Due items, the longest-waiting first.
export function dueItems(items, now = Date.now()) {
  return items.filter((i) => isDue(i, now)).sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at));
}

// The soonest time an item that is not due yet becomes due, or null.
export function nextDue(items, now = Date.now()) {
  const later = items.filter((i) => !isDue(i, now)).map((i) => Date.parse(i.due_at));
  return later.length ? Math.min(...later) : null;
}

// The grade Sao suggests from how well the learner said the answer (compareWords score).
export function suggestGrade(score) {
  if (score === null || score === undefined) return null;
  if (score >= 100) return 'good';
  if (score >= 80) return 'hard';
  return 'again';
}

// Days until the next review, as shown on a grade button: 0 -> "10 min", 3 -> "3 days", 45 -> "6 wk".
export function intervalLabel(days) {
  if (days <= 0) return '10 min';
  if (days === 1) return '1 day';
  if (days < 14) return `${days} days`;
  if (days < 60) return `${Math.round(days / 7)} wk`;
  if (days < 365) return `${Math.round(days / 30)} mo`;
  return `${Math.round((days / 365) * 10) / 10} yr`;
}

const startOfDay = (t) => new Date(t).setHours(0, 0, 0, 0);

// When an item is due, relative to now, in the device's time zone:
// "now", "in 10 min", "in 3 h" (later today), "tomorrow", "in 5 days".
export function dueLabel(item, now = Date.now()) {
  if (isDue(item, now)) return 'now';
  const due = Date.parse(item.due_at);
  const ms = due - now;
  const minutes = Math.ceil(ms / 60000);
  if (minutes < 60) return `in ${minutes} min`;
  const days = Math.round((startOfDay(due) - startOfDay(now)) / 86400000);
  if (days <= 0) return `in ${Math.round(minutes / 60)} h`;
  return days === 1 ? 'tomorrow' : `in ${days} days`;
}
