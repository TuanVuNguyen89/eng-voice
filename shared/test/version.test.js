import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOlderThan } from '../version.js';

test('no minimum never blocks', () => {
  assert.equal(isOlderThan('0.1.0', null), false);
  assert.equal(isOlderThan('0.1.0', ''), false);
});

test('compares each part as a number, not as text', () => {
  assert.equal(isOlderThan('1.9.0', '1.10.0'), true);
  assert.equal(isOlderThan('1.10.0', '1.9.0'), false);
});

test('equal versions are not older, missing parts count as 0', () => {
  assert.equal(isOlderThan('1.2.0', '1.2.0'), false);
  assert.equal(isOlderThan('1.2', '1.2.0'), false);
  assert.equal(isOlderThan('1.2', '1.2.1'), true);
});
