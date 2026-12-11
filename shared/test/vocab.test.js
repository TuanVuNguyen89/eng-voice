import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  dueIn,
  dueItems,
  dueLabel,
  intervalIn,
  intervalLabel,
  isDue,
  nextDue,
  suggestGrade,
  vocabKey,
} from '../vocab.js';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const at = (minutes) => new Date(NOW + minutes * 60000).toISOString();

test('vocabKey matches the server: case, spacing and final punctuation are ignored', () => {
  assert.equal(vocabKey('  How   are you?! '), 'how are you');
  assert.equal(vocabKey('I go to school.'), vocabKey('i go to SCHOOL'));
  assert.equal(vocabKey('Well, I think so.'), 'well, i think so');
  assert.equal(vocabKey(null), '');
});

test('due items: only those whose time has come, longest-waiting first', () => {
  const seen = at(-120);
  const items = [
    { id: 'a', due_at: at(-5), reviewed_at: seen },
    { id: 'b', due_at: at(30), reviewed_at: seen },
    { id: 'c', due_at: at(-60), reviewed_at: seen },
    { id: 'd', due_at: at(0), reviewed_at: seen },
  ];
  assert.equal(isDue(items[1], NOW), false);
  assert.deepEqual(
    dueItems(items, NOW).map((i) => i.id),
    ['c', 'a', 'd'],
  );
  assert.equal(nextDue(items, NOW), NOW + 30 * 60000);
  assert.equal(nextDue([{ due_at: at(-1), reviewed_at: seen }], NOW), null);
  assert.equal(nextDue([], NOW), null);
});

test('a new card is due even if the server clock is ahead of the device', () => {
  const fresh = { due_at: at(2), reviewed_at: null };
  assert.equal(isDue(fresh, NOW), true);
  assert.equal(dueItems([fresh], NOW).length, 1);
  assert.equal(nextDue([fresh], NOW), null);
});

test('suggestGrade from the speaking score', () => {
  assert.equal(suggestGrade(100), 'good');
  assert.equal(suggestGrade(85), 'hard');
  assert.equal(suggestGrade(80), 'hard');
  assert.equal(suggestGrade(79), 'again');
  assert.equal(suggestGrade(0), 'again');
  assert.equal(suggestGrade(null), null);
});

test('intervalLabel', () => {
  assert.deepEqual([0, 1, 3, 13, 14, 45, 60, 200, 365].map(intervalLabel), [
    '10 min',
    '1 day',
    '3 days',
    '13 days',
    '2 wk',
    '6 wk',
    '2 mo',
    '7 mo',
    '1 yr',
  ]);
});

test('dueLabel counts calendar days in the device time zone', () => {
  // Midday, local time: labels do not depend on the zone the tests run in.
  const noon = new Date(2026, 11, 10, 12, 0).getTime();
  const local = (day, hour, minute = 0) => ({
    due_at: new Date(2026, 11, day, hour, minute).toISOString(),
    reviewed_at: new Date(2026, 11, 9).toISOString(),
  });
  assert.equal(dueLabel(local(10, 11), noon), 'now');
  assert.equal(dueLabel(local(10, 12, 10), noon), 'in 10 min');
  assert.equal(dueLabel(local(10, 17), noon), 'in 5 h');
  assert.equal(dueLabel(local(11, 0), noon), 'tomorrow'); // a review "in 1 day" starts at midnight
  assert.equal(dueLabel(local(11, 23), noon), 'tomorrow');
  assert.equal(dueLabel(local(13, 0), noon), 'in 3 days');
  assert.equal(dueLabel({ due_at: local(10, 12, 1).due_at, reviewed_at: null }, noon), 'now'); // new card
});

test('intervalIn and dueIn give a unit and a count for translated labels', () => {
  assert.deepEqual(intervalIn(0), { unit: 'min', n: 10 });
  assert.deepEqual(intervalIn(3), { unit: 'day', n: 3 });
  assert.deepEqual(intervalIn(45), { unit: 'week', n: 6 });
  assert.deepEqual(intervalIn(200), { unit: 'month', n: 7 });
  const noon = new Date(2026, 11, 10, 12, 0).getTime();
  const at = (day, hour) => ({
    due_at: new Date(2026, 11, day, hour).toISOString(),
    reviewed_at: new Date(2026, 11, 9).toISOString(),
  });
  assert.deepEqual(dueIn(at(10, 11), noon), { unit: 'now', n: 0 });
  assert.deepEqual(dueIn(at(10, 17), noon), { unit: 'hour', n: 5 });
  assert.deepEqual(dueIn(at(11, 9), noon), { unit: 'tomorrow', n: 1 });
  assert.deepEqual(dueIn(at(14, 9), noon), { unit: 'day', n: 4 });
});
