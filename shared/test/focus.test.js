// Every focus the server's practice sentences use reads as Vietnamese, quotes and sounds kept.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { focusText } from '../focus.js';

const topics = JSON.parse(
  readFileSync(new URL('../../backend/app/content/topics.json', import.meta.url), 'utf8'),
);
const focuses = [...new Set(topics.flatMap((t) => (t.samples || []).map((s) => s.focus).filter(Boolean)))];
const ENGLISH = /\b(in|and|vs|with|stress|linking|consonant|cluster|schwa|vowel|final|sounds?|questions?)\b/;
const outsideQuotes = (s) => s.replace(/'[^']*'/g, '');

test('the content has focuses to check', () => {
  assert.ok(focuses.length > 100, String(focuses.length));
});

test('every focus reads as Vietnamese, with its words and sounds kept', () => {
  for (const focus of focuses) {
    const vi = focusText(focus, 'vi');
    assert.notEqual(vi, focus, focus);
    assert.doesNotMatch(outsideQuotes(vi), ENGLISH, `${focus} → ${vi}`);
    for (const kept of focus.match(/'[^']*'|\/[^/\s]+\//g) || []) {
      assert.ok(vi.includes(kept), `${focus} → ${vi}`);
    }
  }
});

test('examples', () => {
  assert.equal(focusText("stress in 'recommend'", 'vi'), "trọng âm của 'recommend'");
  assert.equal(
    focusText("/θ/ vs /s/ in 'thrill' and 'sill'", 'vi'),
    "âm /θ/ và /s/ trong 'thrill' và 'sill'",
  );
  assert.equal(focusText('long vowel /iː/', 'vi'), 'nguyên âm dài /iː/');
  assert.equal(focusText('/r/ and /l/ sounds', 'vi'), 'các âm /r/ và /l/');
  assert.equal(focusText('final /t/ sound', 'vi'), 'âm cuối /t/');
});

test('English, and an unknown focus, stay as they are', () => {
  assert.equal(focusText("stress in 'recommend'", 'en'), "stress in 'recommend'");
  assert.equal(focusText('something new', 'vi'), 'something new');
  assert.equal(focusText('', 'vi'), '');
});
