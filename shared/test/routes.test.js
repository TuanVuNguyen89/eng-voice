import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parsePath, pathOf } from '../routes.js';

const ID = '3f2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5b';

test('each screen has its own address, and back again', () => {
  for (const tab of ['practice', 'notebook', 'progress', 'profile', 'settings']) {
    assert.equal(pathOf({ tab }), `/${tab}`);
    assert.deepEqual(parsePath(`/${tab}`), { tab, session: null, conversation: null, known: true });
  }
});

test('Talk is the home page, with or without an open conversation', () => {
  assert.equal(pathOf({ tab: 'talk' }), '/');
  assert.equal(parsePath('/').tab, 'talk');
  assert.equal(pathOf({ tab: 'talk', session: ID }), `/talk/c/${ID}`);
  assert.deepEqual(parsePath(`/talk/c/${ID}`), { tab: 'talk', session: ID, conversation: null, known: true });
  assert.equal(parsePath('/talk').tab, 'talk');
});

test('a past conversation in Progress', () => {
  assert.equal(pathOf({ tab: 'progress', conversation: ID }), `/progress/c/${ID}`);
  assert.deepEqual(parsePath(`/progress/c/${ID}/`), {
    tab: 'progress',
    session: null,
    conversation: ID,
    known: true,
  });
});

test('ids only belong to Talk and Progress, and must look like ids', () => {
  assert.equal(pathOf({ tab: 'settings', session: ID }), '/settings');
  assert.equal(parsePath(`/settings/c/${ID}`).known, false);
  assert.equal(parsePath('/talk/c/not-an-id').known, false);
  assert.equal(parsePath('/talk/c/not-an-id').session, null);
});

test('an unknown address shows Talk', () => {
  assert.deepEqual(parsePath('/nope'), { tab: 'talk', session: null, conversation: null, known: false });
  assert.equal(parsePath('/practice/extra').tab, 'practice');
  assert.equal(parsePath('/practice/extra').known, false);
});

test('ids are compared in lower case', () => {
  assert.equal(parsePath(`/talk/c/${ID.toUpperCase()}`).session, ID);
});
