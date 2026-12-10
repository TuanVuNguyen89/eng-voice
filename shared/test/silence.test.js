import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSilenceDetector, loudness, QUIET_LEVEL, SPEECH_LEVEL } from '../silence.js';

const LOUD = SPEECH_LEVEL + 0.1;
const SOFT = (SPEECH_LEVEL + QUIET_LEVEL) / 2;
const QUIET = QUIET_LEVEL / 2;

test('loudness: silence is 0, a full-scale wave is 1, no samples is 0', () => {
  assert.equal(loudness(new Uint8Array(64).fill(128)), 0);
  assert.equal(loudness(Uint8Array.from({ length: 64 }, (_, i) => (i % 2 ? 0 : 255))), 1);
  assert.equal(loudness(new Uint8Array(0)), 0);
});

test('speech then enough silence: done', () => {
  const d = createSilenceDetector({ silenceMs: 1000, maxMs: 60000, startedAt: 0 });
  assert.equal(d.push(QUIET, 500), null); // waiting for the learner to start
  assert.equal(d.push(LOUD, 1000), null);
  assert.equal(d.heard(), true);
  assert.equal(d.push(QUIET, 1900), null); // a short pause is fine
  assert.equal(d.push(QUIET, 2000), 'done');
});

test('soft sounds after speech keep the turn open', () => {
  const d = createSilenceDetector({ silenceMs: 1000, maxMs: 60000, startedAt: 0 });
  d.push(LOUD, 0);
  assert.equal(d.push(SOFT, 900), null);
  assert.equal(d.push(QUIET, 1800), null); // 900 ms since the soft sound
  assert.equal(d.push(QUIET, 1900), 'done');
});

test('soft sounds alone do not count as speech', () => {
  const d = createSilenceDetector({ silenceMs: 1000, maxMs: 60000, noSpeechMs: 3000, startedAt: 0 });
  assert.equal(d.push(SOFT, 2000), null);
  assert.equal(d.heard(), false);
  assert.equal(d.push(SOFT, 3000), 'nothing');
});

test('without noSpeechMs it waits for speech until maxMs', () => {
  const d = createSilenceDetector({ silenceMs: 1000, maxMs: 10000, startedAt: 0 });
  assert.equal(d.push(QUIET, 9999), null);
  assert.equal(d.push(QUIET, 10000), 'nothing');
});

test('maxMs ends a long turn that is still going', () => {
  const d = createSilenceDetector({ silenceMs: 1000, maxMs: 5000, startedAt: 100 });
  d.push(LOUD, 200);
  assert.equal(d.push(LOUD, 5099), null);
  assert.equal(d.push(LOUD, 5100), 'done');
});
