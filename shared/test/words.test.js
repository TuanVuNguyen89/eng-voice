import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareWords } from '../words.js';

test('a perfect read scores 100, ignoring case and punctuation', () => {
  const r = compareWords('Hello, world!', 'hello world');
  assert.equal(r.score, 100);
  assert.deepEqual(
    r.words.map((w) => w.ok),
    [true, true],
  );
});

test('a missed word is marked and lowers the score', () => {
  const r = compareWords('I like green tea', 'I like tea');
  assert.equal(r.score, 75);
  assert.deepEqual(
    r.words.filter((w) => !w.ok).map((w) => w.w),
    ['green'],
  );
});

test('extra words the learner said are not counted against them', () => {
  assert.equal(compareWords('good morning', 'um good uh morning').score, 100);
});

test('curly apostrophes match straight ones', () => {
  assert.equal(compareWords('I’m fine', "I'm fine").score, 100);
});

test('an empty target scores 0 instead of dividing by zero', () => {
  assert.equal(compareWords('', 'anything').score, 0);
});

test('said is returned normalised', () => {
  assert.equal(compareWords('hi', 'Hi, THERE!').said, 'hi there');
});
