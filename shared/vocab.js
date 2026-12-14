// The vocabulary notebook on the client: which items are due, what to suggest after speaking,
// and how to label intervals. The schedule itself is computed by the server (backend/app/services/srs.py).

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

/**
 * Days until the next review as a unit and a count, for labels in any language:
 * 0 -> { unit: 'min', n: 10 }, 3 -> { unit: 'day', n: 3 }, 45 -> { unit: 'week', n: 6 }.
 */
export function intervalIn(days) {
  if (days <= 0) return { unit: 'min', n: 10 };
  if (days < 14) return { unit: 'day', n: days };
  if (days < 60) return { unit: 'week', n: Math.round(days / 7) };
  if (days < 365) return { unit: 'month', n: Math.round(days / 30) };
  return { unit: 'year', n: Math.round((days / 365) * 10) / 10 };
}

const INTERVAL_EN = { min: 'min', week: 'wk', month: 'mo', year: 'yr' };

// Days until the next review, as shown on a grade button: 0 -> "10 min", 3 -> "3 days", 45 -> "6 wk".
export function intervalLabel(days) {
  const { unit, n } = intervalIn(days);
  if (unit === 'day') return n === 1 ? '1 day' : `${n} days`;
  return `${n} ${INTERVAL_EN[unit]}`;
}

const startOfDay = (t) => new Date(t).setHours(0, 0, 0, 0);

/**
 * When an item is due, relative to now, in the device's time zone, as a unit and a count:
 * { unit: 'now' }, { unit: 'min', n }, { unit: 'hour', n } (later today), { unit: 'tomorrow' },
 * { unit: 'day', n }.
 */
export function dueIn(item, now = Date.now()) {
  if (isDue(item, now)) return { unit: 'now', n: 0 };
  const due = Date.parse(item.due_at);
  const minutes = Math.ceil((due - now) / 60000);
  if (minutes < 60) return { unit: 'min', n: minutes };
  const days = Math.round((startOfDay(due) - startOfDay(now)) / 86400000);
  if (days <= 0) return { unit: 'hour', n: Math.round(minutes / 60) };
  return days === 1 ? { unit: 'tomorrow', n: 1 } : { unit: 'day', n: days };
}

// When an item is due, in English: "now", "in 10 min", "in 3 h", "tomorrow", "in 5 days".
export function dueLabel(item, now = Date.now()) {
  const { unit, n } = dueIn(item, now);
  if (unit === 'now' || unit === 'tomorrow') return unit;
  return `in ${n} ${{ min: 'min', hour: 'h', day: 'days' }[unit]}`;
}
