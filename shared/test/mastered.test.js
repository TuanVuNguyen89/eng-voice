import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addLocal, applyServer, cacheFor, nextUpload, UPLOAD_LIMIT } from '../mastered.js';

test('nothing saved: an empty copy for this account', () => {
  assert.deepEqual(cacheFor(null, 'an'), { owner: 'an', items: [], pending: [] });
  assert.deepEqual(cacheFor('junk', 'an'), { owner: 'an', items: [], pending: [] });
});

test('an old bare list is adopted by the account that signs in, and uploaded', () => {
  assert.deepEqual(cacheFor(['A.', 'B.', 'A.', '', 3], 'an'), {
    owner: 'an',
    items: ['A.', 'B.'],
    pending: ['A.', 'B.'],
  });
});

test("another account's copy is not shown", () => {
  const saved = { owner: 'binh', items: ['A.'], pending: ['A.'] };
  assert.deepEqual(cacheFor(saved, 'an'), { owner: 'an', items: [], pending: [] });
});

test("the account's own copy is kept, pending sentences included", () => {
  const saved = { owner: 'an', items: ['A.'], pending: ['B.'] };
  assert.deepEqual(cacheFor(saved, 'an'), { owner: 'an', items: ['A.', 'B.'], pending: ['B.'] });
  assert.deepEqual(cacheFor({ owner: 'an', items: 'x' }, 'an'), { owner: 'an', items: [], pending: [] });
});

test('mastering a sentence shows it at once and queues it for the server', () => {
  const c = addLocal(cacheFor(null, 'an'), 'A.');
  assert.deepEqual(c, { owner: 'an', items: ['A.'], pending: ['A.'] });
  assert.equal(addLocal(c, 'A.'), c); // already there: unchanged
});

test('uploads go in batches the server accepts', () => {
  const many = Array.from({ length: UPLOAD_LIMIT + 3 }, (_, i) => `S${i}.`);
  const c = cacheFor(many, 'an');
  assert.equal(nextUpload(c).length, UPLOAD_LIMIT);
  assert.equal(nextUpload(c)[0], 'S0.');
});

test("the server's list wins; sentences mastered meanwhile stay pending", () => {
  let c = cacheFor(null, 'an');
  c = addLocal(c, 'A.');
  const sent = nextUpload(c);
  c = addLocal(c, 'B.'); // while the upload was on its way
  c = applyServer(c, ['Z.', 'A.'], sent);
  assert.deepEqual(c, { owner: 'an', items: ['Z.', 'A.', 'B.'], pending: ['B.'] });
});

test('a plain read keeps what is still pending', () => {
  const c = applyServer({ owner: 'an', items: ['A.'], pending: ['A.'] }, ['Z.']);
  assert.deepEqual(c, { owner: 'an', items: ['Z.', 'A.'], pending: ['A.'] });
  // ...and drops it from pending once the server has it anyway
  assert.deepEqual(applyServer(c, ['Z.', 'A.']).pending, []);
});
