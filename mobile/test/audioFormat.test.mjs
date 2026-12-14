import assert from 'node:assert/strict';
import { test } from 'node:test';

import { playableOn, sniffAudio } from '../src/lib/audioFormat.ts';

const bytes = (...parts) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)));

test('recognises WAV, MP4/AAC and WebM from their first bytes', () => {
  assert.equal(sniffAudio(bytes('RIFF', [0x24, 0, 0, 0], 'WAVEfmt ')), 'wav');
  assert.equal(sniffAudio(bytes([0, 0, 0, 0x20], 'ftypM4A ')), 'm4a');
  assert.equal(sniffAudio(bytes([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42])), 'webm');
  assert.equal(sniffAudio(bytes('{"detail":"no"}')), 'unknown');
  assert.equal(sniffAudio(new Uint8Array()), 'unknown');
});

test('WebM plays on Android but not on iPhone', () => {
  assert.equal(playableOn('webm', 'ios'), false);
  assert.equal(playableOn('webm', 'android'), true);
  assert.equal(playableOn('wav', 'ios'), true);
  assert.equal(playableOn('m4a', 'ios'), true);
});
