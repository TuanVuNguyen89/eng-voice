import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SOUND_PAIRS } from '../drills.js';

test('every drill has a word and a tip, and words are unique', () => {
  for (const d of SOUND_PAIRS) {
    assert.ok(d.word && d.tip, JSON.stringify(d));
    assert.notEqual(d.word, d.pair);
  }
  assert.equal(new Set(SOUND_PAIRS.map((d) => d.word)).size, SOUND_PAIRS.length);
});
