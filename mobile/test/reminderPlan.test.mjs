import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DAYS, formatTime, planReminders } from '../src/lib/reminderPlan.ts';

const EIGHT_PM = 20 * 60;
const morning = new Date(2026, 11, 9, 9, 30); // Dec 9, 09:30 local time
const night = new Date(2026, 11, 9, 21, 0); // after the reminder time

const day = (r) => r.at.getDate();

test('one reminder a day at the chosen time, starting today when it is still ahead', () => {
  const plan = planReminders(morning, EIGHT_PM, { streak: 0, todayTurns: 0 });
  assert.equal(plan.length, DAYS);
  assert.equal(day(plan[0]), 9);
  assert.ok(plan.every((r) => r.at.getHours() === 20 && r.at.getMinutes() === 0));
  // Consecutive days, also across the end of the month.
  assert.deepEqual(plan.map((r) => r.at.getDate()).slice(-3), [20, 21, 22]);
});

test('starts tomorrow once today’s time has passed', () => {
  const plan = planReminders(night, EIGHT_PM, null);
  assert.equal(day(plan[0]), 10);
  assert.equal(plan.length, DAYS - 1);
});

test('no reminder today after practising, and tomorrow’s keeps the streak', () => {
  const plan = planReminders(morning, EIGHT_PM, { streak: 5, todayTurns: 3 });
  assert.equal(day(plan[0]), 10);
  assert.equal(plan[0].title, '🔥 5 days in a row');
  assert.doesNotMatch(plan[1].title, /in a row/);
});

test('a streak not yet extended today is mentioned today only', () => {
  const plan = planReminders(morning, EIGHT_PM, { streak: 1, todayTurns: 0 });
  assert.equal(day(plan[0]), 9);
  assert.equal(plan[0].title, '🔥 1 day in a row');
  assert.ok(plan.slice(1).every((r) => !/in a row/.test(r.title)));
});

test('without progress (offline) every day gets a plain nudge', () => {
  const plan = planReminders(morning, EIGHT_PM, null);
  assert.ok(plan.every((r) => r.title && r.body && !/in a row/.test(r.title)));
});

test('times are shown as HH:MM', () => {
  assert.equal(formatTime(EIGHT_PM), '20:00');
  assert.equal(formatTime(7 * 60 + 15), '07:15');
  assert.equal(formatTime(0), '00:00');
});
