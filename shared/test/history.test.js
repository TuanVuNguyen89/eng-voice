import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterKey, groupOf, groupSessions, topicsUsed, whenLabel } from '../history.js';

const now = new Date(2026, 11, 10, 15, 0); // Thu 10 Dec 2026, 15:00 local time
const at = (day, hour = 9) => new Date(2026, 11, day, hour, 30).toISOString();

test('groups by local calendar day', () => {
  assert.equal(groupOf(at(10, 0), now), 'Today');
  assert.equal(groupOf(at(9, 23), now), 'Yesterday');
  assert.equal(groupOf(at(4), now), 'Earlier this week');
  assert.equal(groupOf(at(3), now), 'Older');
  assert.equal(groupOf(at(11), now), 'Today', 'a clock slightly ahead still counts as today');
});

test('time only for today and yesterday, full date before that', () => {
  assert.match(whenLabel(at(10), 'Today'), /^9:30\sAM$/);
  assert.match(whenLabel(at(3), 'Older'), /Dec 3, 2026/);
});

const sessions = [
  { id: 'a', topic_id: 'food', topic_name: 'Food', title: 'I like pho', created_at: at(10) },
  { id: 'b', topic_id: 'travel', topic_name: 'Travel', title: 'Going to Hue', created_at: at(10, 8) },
  { id: 'c', topic_id: 'food', topic_name: 'Food', title: 'Breakfast', created_at: at(9) },
  { id: 'd', topic_id: 'work', topic_name: 'Work', title: 'My job', created_at: at(1) },
];

test('groups in order under headings', () => {
  const groups = groupSessions(sessions, { now });
  assert.deepEqual(
    groups.map((g) => [g.key, g.name, g.items.map((s) => s.id)]),
    [
      ['today', 'Today', ['a', 'b']],
      ['yesterday', 'Yesterday', ['c']],
      ['older', 'Older', ['d']],
    ],
  );
});

test('filters by search text (title or topic) and by topic', () => {
  const ids = (opts) => groupSessions(sessions, { now, ...opts }).flatMap((g) => g.items.map((s) => s.id));
  assert.deepEqual(ids({ query: ' PHO ' }), ['a']);
  assert.deepEqual(ids({ query: 'food' }), ['a', 'c']);
  assert.deepEqual(ids({ topicId: 'travel' }), ['b']);
  assert.deepEqual(ids({ query: 'pho', topicId: 'travel' }), []);
});

test('topic filter lists each topic once, by name', () => {
  assert.deepEqual(topicsUsed(sessions), [
    ['food', 'Food'],
    ['travel', 'Travel'],
    ['work', 'Work'],
  ]);
});

test('role-plays are filtered apart from free talk on the same topic', () => {
  const list = [
    {
      id: '1',
      topic_id: 'restaurant',
      topic_name: 'Restaurant',
      title: 'a',
      created_at: '2026-01-01T10:00:00Z',
    },
    {
      id: '2',
      topic_id: 'restaurant',
      topic_name: 'Order at a café',
      title: 'b',
      created_at: '2026-01-01T09:00:00Z',
      scenario: { id: 'cafe' },
    },
  ];
  assert.equal(filterKey(list[0]), 'restaurant');
  assert.equal(filterKey(list[1]), 'roleplay:cafe');
  assert.deepEqual(topicsUsed(list), [
    ['roleplay:cafe', 'Order at a café'],
    ['restaurant', 'Restaurant'],
  ]);
  const only = (key) => groupSessions(list, { topicId: key }).flatMap((g) => g.items.map((s) => s.id));
  assert.deepEqual(only('roleplay:cafe'), ['2']);
  assert.deepEqual(only('restaurant'), ['1']);
});
