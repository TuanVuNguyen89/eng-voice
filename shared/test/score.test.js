import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreTone } from '../score.js';

test('scoreTone: green from 85, amber from 60, red below', () => {
  assert.deepEqual([100, 85, 84, 60, 59, 0].map(scoreTone), ['good', 'good', 'warm', 'warm', 'bad', 'bad']);
});
