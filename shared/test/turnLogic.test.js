import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAUSE_MS, SILENCE_MS, silenceBeforeSend } from '../turnLogic.js';

test('nothing said yet: no timer', () => {
  assert.equal(silenceBeforeSend(''), null);
  assert.equal(silenceBeforeSend('   '), null);
});

test('a complete phrase is sent after the short silence', () => {
  assert.equal(silenceBeforeSend('I like pho'), SILENCE_MS);
});

test('a phrase that trails off gets more thinking time', () => {
  assert.equal(silenceBeforeSend('I like pho because'), PAUSE_MS);
  assert.equal(silenceBeforeSend('I went to the '), PAUSE_MS);
  assert.equal(silenceBeforeSend('I think'), PAUSE_MS);
});

test('a word that only ends in a dangling word is not dangling', () => {
  assert.equal(silenceBeforeSend('I visited Bandar'), SILENCE_MS); // ends in "ar", not "a"
  assert.equal(silenceBeforeSend('it was grand'), SILENCE_MS); // "grand" is not "and"
});

test('custom timings are honoured', () => {
  assert.equal(silenceBeforeSend('ok', { silenceMs: 10, pauseMs: 20 }), 10);
  assert.equal(silenceBeforeSend('and', { silenceMs: 10, pauseMs: 20 }), 20);
});
