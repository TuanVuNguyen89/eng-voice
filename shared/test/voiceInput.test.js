import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chooseVoiceInput } from '../voiceInput.js';

const both = { browser: true, server: true };

test('auto prefers the browser recognizer, then the server', () => {
  assert.equal(chooseVoiceInput('auto', both), 'browser');
  assert.equal(chooseVoiceInput('auto', { browser: false, server: true }), 'server');
});

test('an explicit choice wins when it is available', () => {
  assert.equal(chooseVoiceInput('server', both), 'server');
  assert.equal(chooseVoiceInput('browser', both), 'browser');
});

test('an unavailable choice falls back to what works', () => {
  assert.equal(chooseVoiceInput('server', { browser: true, server: false }), 'browser');
  assert.equal(chooseVoiceInput('browser', { browser: false, server: true }), 'server');
});

test('nothing available: null (typing still works)', () => {
  assert.equal(chooseVoiceInput('auto', { browser: false, server: false }), null);
  assert.equal(chooseVoiceInput(undefined, { browser: false, server: false }), null);
});
