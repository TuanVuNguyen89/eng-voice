import assert from 'node:assert/strict';
import { test } from 'node:test';
import { axisLabel, dayName, sentencesLabel, tipSide } from '../progress.js';

const days = Array.from({ length: 14 }, (_, i) => ({ date: `2026-11-${String(20 + i).padStart(2, '0')}` }));

test('dayName keeps the calendar day whatever the timezone', () => {
  assert.equal(dayName('2026-12-06', { month: 'short', day: 'numeric' }), 'Dec 6');
});

test('axis shows the first day of each week and Today', () => {
  const labels = days.map((_, i) => axisLabel(days, i));
  assert.equal(labels[0], 'Nov 20');
  assert.equal(labels[7], 'Nov 27');
  assert.equal(labels[13], 'Today');
  assert.equal(labels.filter(Boolean).length, 3);
});

test('tooltip hugs the edge for the first and last two bars', () => {
  assert.deepEqual(
    [0, 1, 2, 11, 12, 13].map((i) => tipSide(i, 14)),
    ['start', 'start', '', '', 'end', 'end'],
  );
});

test('sentence counts are pluralised', () => {
  assert.equal(sentencesLabel(1), '1 sentence');
  assert.equal(sentencesLabel(0), '0 sentences');
});
