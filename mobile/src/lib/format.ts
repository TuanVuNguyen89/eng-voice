// Dates, times and durations in the interface language (the mobile twin of the web's
// i18n/format.js). The shared helpers decide the numbers (@shared/vocab, @shared/history);
// these only put them into words.
import type { GroupKey } from '@shared/history';
import { dueIn, intervalIn, type Schedule } from '@shared/vocab';
import type { TFunction } from 'i18next';
import i18n from '@/lib/i18n';

const LOCALES: Record<string, string> = { en: 'en-US', vi: 'vi-VN' };
const locale = () => LOCALES[i18n.language] || LOCALES.en;

/** "Dec 6, 2026, 9:41 PM" */
export const dateText = (iso: string) =>
  new Date(iso).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' });

/** "9:41 PM" */
export const timeText = (iso: string) =>
  new Date(iso).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });

/** A calendar day ("2026-12-06"); noon avoids time-zone shifts. */
export const dayText = (day: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(locale(), opts);

/** Today's and yesterday's conversations show the time only; older ones the full date. */
export const whenText = (iso: string, group: GroupKey) =>
  group === 'today' || group === 'yesterday' ? timeText(iso) : dateText(iso);

/** When a notebook card is due: "now", "in 10 min", "tomorrow", "in 3 days"... */
export function dueText(t: TFunction, item: Schedule, now: number) {
  const { unit, n } = dueIn(item, now);
  return t(`time.due.${unit}`, { count: n });
}

/** The wait after a grade: "10 min", "3 days", "6 wk"... */
export function intervalText(t: TFunction, days: number) {
  const { unit, n } = intervalIn(days);
  return t(`time.interval.${unit}`, { count: n });
}
