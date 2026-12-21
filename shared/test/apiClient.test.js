import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createApi, isSessionToken, makeToken } from '../apiClient.js';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

// Replaces fetch with one that records each call and answers with the given status and body.
function fakeFetch(status, body) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => {
        if (body === undefined) throw new SyntaxError('no body');
        return body;
      },
    };
  };
  return calls;
}

test('makeToken is base64 of user:password and handles non-Latin characters', () => {
  assert.equal(makeToken('sao', 'pw'), btoa('sao:pw'));
  assert.equal(Buffer.from(makeToken('sao', 'mậtkhẩu'), 'base64').toString('utf8'), 'sao:mậtkhẩu');
});

test('requests go to origin + /api with the Basic auth header once a token is set', async () => {
  const calls = fakeFetch(200, []);
  const api = createApi({ origin: 'https://example.test' });
  await api.getTopics();
  assert.equal(calls[0].url, 'https://example.test/api/topics');
  assert.equal(calls[0].init.headers.Authorization, undefined);

  api.setToken('abc');
  await api.getTopics();
  assert.equal(calls[1].init.headers.Authorization, 'Basic abc');
});

test('a session token goes as Bearer; an old saved login as Basic', async () => {
  const calls = fakeFetch(200, []);
  const api = createApi({});
  api.setToken('sao_xyz');
  await api.getTopics();
  assert.equal(calls[0].init.headers.Authorization, 'Bearer sao_xyz');
  assert.equal(isSessionToken('sao_xyz'), true);
  assert.equal(isSessionToken(makeToken('a', 'b')), false);
  assert.equal(isSessionToken(undefined), false);
});

test('signIn sends the credentials and the device; upgradeSession only the device', async () => {
  const calls = fakeFetch(201, { username: 'ana', token: 'sao_1' });
  const api = createApi({});
  assert.deepEqual(await api.signIn('ana', 'pw', 'web Chrome/1'), { username: 'ana', token: 'sao_1' });
  assert.equal(calls[0].url, '/api/auth/session');
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    username: 'ana',
    password: 'pw',
    device: 'web Chrome/1',
  });
  api.setToken(makeToken('ana', 'pw'));
  await api.upgradeSession('ios 1.0');
  assert.deepEqual(JSON.parse(calls[1].init.body), { device: 'ios 1.0' });
  assert.match(calls[1].init.headers.Authorization, /^Basic /);
});

test('JSON bodies carry a Content-Type header', async () => {
  const calls = fakeFetch(201, { id: '1' });
  await createApi({}).createSession('travel');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(calls[0].init.body), { topic_id: 'travel' });
});

test("an error uses the server's detail message and carries the status", async () => {
  fakeFetch(400, { detail: 'The sentence is empty' });
  await assert.rejects(createApi({}).getTopics(), { message: 'The sentence is empty', status: 400 });
});

test('an error without a JSON body falls back to the status code', async () => {
  fakeFetch(502, undefined);
  await assert.rejects(createApi({}).getTopics(), /Error 502/);
});

test('a 401 reports the login as lost, but not where it means a wrong password', async () => {
  fakeFetch(401, { detail: 'Wrong username or password' });
  const api = createApi({});
  let lost = 0;
  api.setAuthLostHandler(() => {
    lost += 1;
  });
  api.setToken('abc');
  await assert.rejects(api.signIn('minh', 'wrong'));
  await assert.rejects(api.changePassword('wrong', 'a-new-password'));
  assert.equal(lost, 0);
  await assert.rejects(api.getTopics());
  assert.equal(lost, 1);
});

test('a 401 on the device list or /auth/me means this device was signed out', async () => {
  fakeFetch(401, { detail: 'Please log in again' });
  const api = createApi({});
  let lost = 0;
  api.setAuthLostHandler(() => {
    lost += 1;
  });
  api.setToken('sao_ended');
  await assert.rejects(api.getDevices());
  await assert.rejects(api.logoutOthers());
  await assert.rejects(api.me());
  assert.equal(lost, 3);
});

test('getClientConfig works before sign-in', async () => {
  const calls = fakeFetch(200, { sentry_dsn: null, environment: 'local', min_app_version: '1.2.0' });
  const api = createApi({ origin: 'https://example.test' });
  assert.equal((await api.getClientConfig()).min_app_version, '1.2.0');
  assert.equal(calls[0].url, 'https://example.test/api/client-config');
  assert.equal(calls[0].init.headers.Authorization, undefined);
});

test('a 204 response resolves to null', async () => {
  fakeFetch(204, undefined);
  assert.equal(await createApi({}).deleteSession('s1'), null);
});

test('postTurn sends text and lets the platform attach the audio', async () => {
  const calls = fakeFetch(200, {});
  const attached = [];
  const api = createApi({ appendAudio: (form, audio) => attached.push(audio) });
  await api.postTurn('s1', 'hello', 'REC');
  await api.postTurn('s1', 'typed', null);
  assert.equal(calls[0].url, '/api/sessions/s1/turns');
  assert.equal(calls[0].init.body.get('text'), 'hello');
  assert.equal(calls[0].init.body.get('lang'), null); // the server's default: English
  assert.deepEqual(attached, ['REC']);
});

test('postTurn and getReview pass the explanation language when given', async () => {
  const calls = fakeFetch(200, {});
  const api = createApi({});
  await api.postTurn('s1', 'hello', null, 'vi');
  await api.getReview('s1', 'vi');
  assert.equal(calls[0].init.body.get('lang'), 'vi');
  assert.equal(calls[1].url, '/api/sessions/s1/review?lang=vi');
});

test('mastered sentences: read the list, add some', async () => {
  const calls = fakeFetch(200, { sentences: ['Hi.'] });
  const api = createApi({});
  assert.deepEqual(await api.getMastered(), { sentences: ['Hi.'] });
  await api.addMastered(['Hi.', 'Bye.']);
  assert.equal(calls[0].url, '/api/mastered');
  assert.equal(calls[1].url, '/api/mastered');
  assert.equal(calls[1].init.method, 'POST');
  assert.deepEqual(JSON.parse(calls[1].init.body), { sentences: ['Hi.', 'Bye.'] });
});

test('notebook calls: list, add, review with the time zone, explain, delete', async () => {
  const calls = fakeFetch(200, { items: [] });
  const api = createApi({});
  await api.listVocab();
  await api.addVocab({ kind: 'fix', text: 'I go', prompt: 'I goes' });
  await api.reviewVocab('v1', 'good');
  await api.explainVocab('v1');
  await api.deleteVocab('v1');
  assert.deepEqual(
    calls.map((c) => [c.init.method || 'GET', c.url]),
    [
      ['GET', '/api/vocab'],
      ['POST', '/api/vocab'],
      ['POST', '/api/vocab/v1/review'],
      ['POST', '/api/vocab/v1/explain'],
      ['DELETE', '/api/vocab/v1'],
    ],
  );
  assert.deepEqual(JSON.parse(calls[1].init.body), { kind: 'fix', text: 'I go', prompt: 'I goes' });
  assert.deepEqual(JSON.parse(calls[2].init.body), { grade: 'good', tz: new Date().getTimezoneOffset() });
});

test('role-plays: list scenarios, start one', async () => {
  const calls = fakeFetch(200, []);
  const api = createApi({});
  await api.getScenarios();
  await api.createRolePlay('cafe');
  assert.equal(calls[0].url, '/api/scenarios');
  assert.equal(calls[1].url, '/api/sessions');
  assert.deepEqual(JSON.parse(calls[1].init.body), { scenario_id: 'cafe' });
});

test('placement test: content, latest result, submit with or without a language', async () => {
  const calls = fakeFetch(200, {});
  const api = createApi({});
  await api.getPlacementTest();
  await api.getPlacement();
  await api.submitPlacement({ r1: 'my name is lan' });
  await api.submitPlacement({ q1: 'hi' }, 'vi');
  assert.deepEqual(
    calls.map((c) => c.url),
    ['/api/placement/test', '/api/placement', '/api/placement', '/api/placement'],
  );
  assert.deepEqual(JSON.parse(calls[2].init.body), { answers: { r1: 'my name is lan' } });
  assert.deepEqual(JSON.parse(calls[3].init.body), { answers: { q1: 'hi' }, lang: 'vi' });
});

test('getReview asks for the review of one conversation', async () => {
  const calls = fakeFetch(200, { turns: 2 });
  assert.deepEqual(await createApi({}).getReview('s1'), { turns: 2 });
  assert.equal(calls[0].url, '/api/sessions/s1/review');
});

test('transcribe posts the recording through the platform audio hook', async () => {
  const calls = fakeFetch(200, { text: 'hello there' });
  const attached = [];
  const api = createApi({ appendAudio: (form, audio) => attached.push(audio) });
  assert.deepEqual(await api.transcribe('REC'), { text: 'hello there' });
  assert.equal(calls[0].url, '/api/transcribe');
  assert.equal(calls[0].init.method, 'POST');
  assert.deepEqual(attached, ['REC']);
});

test('absoluteUrl prefixes server paths with the origin', () => {
  assert.equal(
    createApi({ origin: 'https://x.test' }).absoluteUrl('/api/audio/a/b'),
    'https://x.test/api/audio/a/b',
  );
  assert.equal(createApi({}).absoluteUrl('/api/audio/a/b'), '/api/audio/a/b');
});

test('a 429 from the AI limits says which limit, in the app language when given', async () => {
  globalThis.fetch = async () => ({
    ok: false,
    status: 429,
    headers: new Headers({ 'X-Limit': 'day' }),
    json: async () => ({ detail: 'Come back tomorrow.' }),
  });
  const plain = createApi({});
  await assert.rejects(plain.getConfig(), { status: 429, limit: 'day', message: 'Come back tomorrow.' });
  const vi = createApi({ limitMessage: (which) => `vi:${which}` });
  await assert.rejects(vi.getConfig(), { status: 429, limit: 'day', message: 'vi:day' });
});

test("the free plan's day limit has its own message", async () => {
  globalThis.fetch = async () => ({
    ok: false,
    status: 429,
    headers: new Headers({ 'X-Limit': 'day', 'X-Plan': 'free' }),
    json: async () => ({ detail: 'Come back tomorrow.' }),
  });
  const vi = createApi({ limitMessage: (which) => `vi:${which}` });
  await assert.rejects(vi.getConfig(), { status: 429, limit: 'day', plan: 'free', message: 'vi:dayFree' });
});

test('postTurn says when the sentence was typed, and only then', async () => {
  const calls = fakeFetch(200, {});
  const api = createApi({});
  await api.postTurn('s1', 'spoken', null, 'vi');
  await api.postTurn('s1', 'typed', null, 'vi', true);
  assert.equal(calls[0].init.body.get('typed'), null);
  assert.equal(calls[1].init.body.get('typed'), 'true');
});
