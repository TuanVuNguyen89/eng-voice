import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVEL_NAMES,
  PRACTICE_NAMES,
  appendAnswer,
  cleanAnswers,
  scoreRows,
  testSteps,
} from '../placement.js';

test('every level and practice level has a name', () => {
  assert.deepEqual(Object.keys(LEVEL_NAMES), ['A1', 'A2', 'B1', 'B2', 'C1']);
  assert.deepEqual(Object.values(PRACTICE_NAMES), ['Easy', 'Medium', 'Hard']);
});

test('testSteps puts the reading first, then the questions', () => {
  const steps = testSteps({
    reads: [{ id: 'r1', level: 'A1', text: 'Hi.' }],
    questions: [
      { id: 'q1', text: 'Who?' },
      { id: 'q2', text: 'Why?' },
    ],
  });
  assert.deepEqual(steps, [
    { kind: 'read', id: 'r1', text: 'Hi.' },
    { kind: 'question', id: 'q1', text: 'Who?' },
    { kind: 'question', id: 'q2', text: 'Why?' },
  ]);
});

test('cleanAnswers trims and drops empty answers', () => {
  assert.deepEqual(cleanAnswers({ r1: '  hi ', r2: '', q1: '   ', q2: null, q3: undefined }), { r1: 'hi' });
});

test('appendAnswer joins pieces of an open answer', () => {
  assert.equal(appendAnswer('', ' I live in Hanoi '), 'I live in Hanoi');
  assert.equal(appendAnswer('I live in Hanoi', 'and I work there'), 'I live in Hanoi and I work there');
  assert.equal(appendAnswer('Same', '  '), 'Same');
  assert.equal(appendAnswer(undefined, undefined), '');
});

test('scoreRows lists only the scores the result has, in order', () => {
  const rows = scoreRows({ scores: { fluency: 40, grammar: null, pronunciation: 0, vocabulary: undefined } });
  assert.deepEqual(rows, [
    { key: 'pronunciation', label: 'Pronunciation', value: 0 },
    { key: 'fluency', label: 'Fluency', value: 40 },
  ]);
  assert.deepEqual(scoreRows(null), []);
});
