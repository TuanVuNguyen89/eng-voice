import { dueIn, intervalIn } from '@shared/vocab';

// Dates, times and durations in the interface language. The shared helpers decide the numbers
// (@shared/vocab, @shared/history); these only put them into words.

const LOCALES = { en: 'en-US', vi: 'vi-VN' };
const locale = (lang) => LOCALES[lang] || LOCALES.en;

/** "Dec 6, 2026, 9:41 PM" */
export const dateText = (lang, iso) =>
  new Date(iso).toLocaleString(locale(lang), { dateStyle: 'medium', timeStyle: 'short' });

/** "9:41 PM" */
export const timeText = (lang, iso) =>
  new Date(iso).toLocaleTimeString(locale(lang), { hour: 'numeric', minute: '2-digit' });

/** A calendar day ("2026-12-06"); noon avoids time-zone shifts. */
export const dayText = (lang, day, opts) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(locale(lang), opts);

/** Today's and yesterday's conversations show the time only; older ones the full date. */
export const whenText = (lang, iso, groupKey) =>
  groupKey === 'today' || groupKey === 'yesterday' ? timeText(lang, iso) : dateText(lang, iso);

/** When a notebook card is due: "now", "in 10 min", "tomorrow", "in 3 days"... */
export function dueText(t, item, now) {
  const { unit, n } = dueIn(item, now);
  return t(`time.due.${unit}`, { count: n });
}

/** The wait after a grade: "10 min", "3 days", "6 wk"... */
export function intervalText(t, days) {
  const { unit, n } = intervalIn(days);
  return t(`time.interval.${unit}`, { count: n });
}

/** How long ago, in words: "now", "5 minutes ago", "2 hours ago", "yesterday", "3 days ago". */
export function agoText(lang, iso, now = Date.now()) {
  const secs = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale(lang), { numeric: 'auto' });
  if (secs < 60) return rtf.format(0, 'second');
  if (secs < 3600) return rtf.format(-Math.floor(secs / 60), 'minute');
  if (secs < 86400) return rtf.format(-Math.floor(secs / 3600), 'hour');
  return rtf.format(-Math.floor(secs / 86400), 'day');
}
