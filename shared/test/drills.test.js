import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SOUND_PAIRS } from '../drills.js';

test('every drill has a word and a tip in both languages, and words are unique', () => {
  for (const d of SOUND_PAIRS) {
    assert.ok(d.word && d.tip && d.tip_vi, JSON.stringify(d));
    assert.notEqual(d.tip, d.tip_vi, d.word);
    assert.notEqual(d.word, d.pair);
  }
  assert.equal(new Set(SOUND_PAIRS.map((d) => d.word)).size, SOUND_PAIRS.length);
});
