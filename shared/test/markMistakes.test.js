import assert from 'node:assert/strict';
import { test } from 'node:test';
import { markMistakes } from '../markMistakes.js';

test('marks the corrected phrase, ignoring case', () => {
  assert.deepEqual(markMistakes('I goes to school', [{ said: 'i GOES' }]), [
    { text: 'I goes', bad: true },
    { text: ' to school', bad: false },
  ]);
});

test('no corrections, or a phrase not in the sentence, leaves it whole', () => {
  assert.deepEqual(markMistakes('Hello there'), [{ text: 'Hello there', bad: false }]);
  assert.deepEqual(markMistakes('Hello there', [{ said: 'goodbye' }, { said: '' }]), [
    { text: 'Hello there', bad: false },
  ]);
});

test('overlapping phrases keep the first; parts come in sentence order', () => {
  const parts = markMistakes('she go to the shop yesterday', [
    { said: 'shop yesterday' },
    { said: 'she go' },
    { said: 'go to' },
  ]);
  assert.deepEqual(
    parts.filter((p) => p.bad).map((p) => p.text),
    ['she go', 'shop yesterday'],
  );
  assert.equal(parts.map((p) => p.text).join(''), 'she go to the shop yesterday');
});
