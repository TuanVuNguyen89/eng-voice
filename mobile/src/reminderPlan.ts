// Which daily reminders to schedule, worked out from the time the learner picked and their
// progress. Plain logic, no notifications here, so it can be tested.
//
// One reminder per day for the next DAYS days, each scheduled on its own rather than as one
// repeating reminder, so today's can be skipped once the learner has practised and the wording
// can follow the streak. The app schedules them again whenever it is opened or a turn is sent.

export const DAYS = 14;

export interface Reminder {
  at: Date;
  title: string;
  body: string;
}

export interface ReminderProgress {
  streak: number; // days in a row, counting today if practised today, else up to yesterday
  todayTurns: number;
}

// Plain nudges for days when there is no streak to keep, varied so they do not get stale.
const NUDGES = [
  { title: 'Time for English with Sao', body: 'Say a few sentences to Sao. Two minutes is enough.' },
  {
    title: 'Sao has a question for you',
    body: 'Open the app and answer out loud. Practice makes it easier.',
  },
  { title: 'A little English today?', body: 'Read one sentence in Practice, or chat with Sao for a minute.' },
];

const plural = (n: number) => (n === 1 ? 'day' : 'days');

/** Minutes after midnight ⇄ "20:00". */
export const formatTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export function planReminders(now: Date, minutes: number, progress: ReminderProgress | null): Reminder[] {
  const practisedToday = (progress?.todayTurns ?? 0) > 0;
  const streak = progress?.streak ?? 0;
  const out: Reminder[] = [];
  for (let day = 0; day < DAYS; day++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, 0, minutes);
    if (at <= now) continue; // today's time has passed
    if (day === 0 && practisedToday) continue; // done for today
    // The streak is still alive on this day only if nothing was missed in between: today when
    // the learner has not practised yet, or tomorrow when they already have.
    const alive = streak > 0 && ((day === 0 && !practisedToday) || (day === 1 && practisedToday));
    if (alive) {
      out.push({
        at,
        title: `🔥 ${streak} ${plural(streak)} in a row`,
        body: 'Say a few sentences to Sao to keep it going!',
      });
    } else {
      out.push({ at, ...NUDGES[day % NUDGES.length] });
    }
  }
  return out;
}
