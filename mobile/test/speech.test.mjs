// The speech layer against a fake recognizer that replays what iOS and Android send.
// Run with `npm test`.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';

import { ExpoSpeechRecognitionModule as rec } from './fakes/expo-speech-recognition.mjs';
import { modes } from './fakes/expo-audio.mjs';
import { spoken } from './fakes/expo-speech.mjs';
import {
  askingForMic,
  createTurnListener,
  englishVoices,
  listenOnce,
  micErrorMessage,
  prepareAudio,
  speak,
  stopListening,
} from '../src/lib/speech.ts';

const starts = () => rec.calls.filter((c) => c[0] === 'start');
const result = (transcript, isFinal = false) => rec.emit('result', { isFinal, results: [{ transcript }] });
const flush = () => new Promise((resolve) => setImmediate(resolve));

// A listener whose callbacks are recorded.
function turn(options = {}) {
  const seen = { partials: [], finals: [], errors: [], levels: [], discarded: [] };
  const listener = createTurnListener({
    record: true,
    onPartial: (t) => seen.partials.push(t),
    onFinal: (text, audio) => seen.finals.push({ text, audio }),
    onError: (code) => seen.errors.push(code),
    onLevel: (l) => seen.levels.push(l),
    onDiscard: (uri) => seen.discarded.push(uri),
    ...options,
  });
  return { listener, seen };
}

// One recognizer session: it starts recording to `uri`.
function session(uri) {
  rec.emit('start');
  rec.emit('audiostart', { uri, timestamp: Date.now() });
}

function endSession(uri) {
  rec.emit('audioend', { uri, timestamp: Date.now() });
  rec.emit('end');
}

beforeEach(() => {
  rec.reset();
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
});

afterEach(() => {
  stopListening(); // a test may leave a listener running
  mock.timers.reset();
});

test('sends after 2 s of silence following a complete phrase, with its recording', async () => {
  const { listener, seen } = turn();
  await listener.start();
  assert.equal(starts().length, 1);
  const options = starts()[0][1];
  assert.equal(options.continuous, true);
  assert.equal(options.recordingOptions.persist, true);

  session('file:///a.wav');
  result('I went');
  result('I went to the market', true);
  assert.deepEqual(seen.partials, ['I went', 'I went to the market']);

  mock.timers.tick(1999);
  assert.equal(seen.finals.length, 0, 'not yet: still inside the silence window');
  mock.timers.tick(1);
  // Sending stops the recognizer so the recording file is completed...
  assert.deepEqual(rec.calls.at(-1), ['stop']);
  assert.equal(seen.finals.length, 0, '...and waits for it');
  endSession('file:///a.wav');
  assert.deepEqual(seen.finals, [{ text: 'I went to the market', audio: 'file:///a.wav' }]);
  assert.equal(listener.isRunning(), false);
  assert.equal(rec.listenerCount(), 0, 'no listeners left behind');
});

test('waits 4 s after a phrase that trails off', async () => {
  const { listener, seen } = turn();
  await listener.start();
  session('file:///a.wav');
  result('I like it because');
  mock.timers.tick(3999);
  assert.equal(rec.calls.at(-1)[0], 'start', 'still listening at 3.999 s');
  result('I like it because it is fun');
  mock.timers.tick(2000);
  endSession('file:///a.wav');
  assert.equal(seen.finals[0].text, 'I like it because it is fun');
});

test('nothing said yet: keeps waiting, however long', async () => {
  const { listener, seen } = turn();
  await listener.start();
  session('file:///a.wav');
  mock.timers.tick(60_000);
  assert.equal(seen.finals.length, 0);
  assert.equal(listener.isRunning(), true);
});

test('finish() sends now and keeps the last words the recognizer delivers while stopping', async () => {
  const { listener, seen } = turn();
  await listener.start();
  session('file:///a.wav');
  result('my favourite food');
  listener.finish();
  assert.deepEqual(rec.calls.at(-1), ['stop']);
  result('my favourite food is pho', true); // iOS gives the final result after stop
  endSession('file:///a.wav');
  assert.deepEqual(seen.finals, [{ text: 'my favourite food is pho', audio: 'file:///a.wav' }]);
  assert.equal(seen.levels.at(-1), 0, 'the mic ring goes quiet');
});

test('finish() still sends if the phone never reports the end', async () => {
  const { listener, seen } = turn();
  await listener.start();
  session('file:///a.wav');
  result('hello there');
  listener.finish();
  mock.timers.tick(1500);
  assert.deepEqual(seen.finals, [{ text: 'hello there', audio: null }]);
  assert.deepEqual(rec.calls.at(-1), ['abort']);
});

test('restarts a session the phone ended on its own and keeps the words', async () => {
  const { listener, seen } = turn();
  await listener.start();
  session('file:///1.wav');
  result('I think');
  mock.timers.tick(1500);
  endSession('file:///1.wav'); // e.g. iOS one-minute limit
  assert.equal(starts().length, 2, 'a new session started');
  session('file:///2.wav');
  result('it is good', true);
  mock.timers.tick(2000);
  endSession('file:///2.wav');
  assert.equal(seen.finals[0].text, 'I think it is good');
  assert.equal(seen.finals[0].audio, null, 'speech is split over two files: no single recording');
});

test('a session that heard nothing does not cost the recording', async () => {
  const { listener, seen } = turn();
  await listener.start();
  session('file:///silent.wav');
  mock.timers.tick(5000);
  endSession('file:///silent.wav'); // Android ends quiet sessions
  session('file:///2.wav');
  result('good morning', true);
  mock.timers.tick(2000);
  endSession('file:///2.wav');
  assert.deepEqual(seen.finals, [{ text: 'good morning', audio: 'file:///2.wav' }]);
});

test('recordings the turn does not use are handed back to be deleted', async () => {
  // A silent session, then speech split over two sessions: three files, none delivered.
  const split = turn();
  await split.listener.start();
  session('file:///silent.wav');
  mock.timers.tick(5000);
  endSession('file:///silent.wav');
  assert.deepEqual(split.seen.discarded, ['file:///silent.wav']);
  session('file:///1.wav');
  result('I think');
  mock.timers.tick(1500);
  endSession('file:///1.wav');
  session('file:///2.wav');
  result('it is good', true);
  mock.timers.tick(2000);
  endSession('file:///2.wav');
  assert.equal(split.seen.finals[0].audio, null);
  assert.deepEqual(split.seen.discarded, ['file:///silent.wav', 'file:///1.wav', 'file:///2.wav']);

  // The delivered recording is the caller's: it is not discarded.
  const one = turn();
  await one.listener.start();
  session('file:///a.wav');
  result('good morning', true);
  mock.timers.tick(2000);
  endSession('file:///a.wav');
  assert.equal(one.seen.finals[0].audio, 'file:///a.wav');
  assert.deepEqual(one.seen.discarded, []);
});

test('stop() and errors discard the recordings of the turn', async () => {
  const stopped = turn();
  await stopped.listener.start();
  session('file:///1.wav');
  result('I think', true);
  mock.timers.tick(1500);
  endSession('file:///1.wav');
  session('file:///2.wav');
  stopped.listener.stop();
  assert.deepEqual(stopped.seen.discarded, ['file:///1.wav', 'file:///2.wav']);

  const failed = turn();
  await failed.listener.start();
  session('file:///x.wav');
  result('hello');
  rec.emit('error', { error: 'network', message: '' });
  assert.deepEqual(failed.seen.discarded, ['file:///x.wav']);
});

test('harmless errors keep it listening; real ones are reported once', async () => {
  const { listener, seen } = turn();
  await listener.start();
  session('file:///a.wav');
  rec.emit('error', { error: 'no-speech', message: '' });
  rec.emit('error', { error: 'speech-timeout', message: '' });
  assert.equal(listener.isRunning(), true);
  assert.deepEqual(seen.errors, []);

  rec.emit('error', { error: 'network', message: '' });
  rec.emit('end');
  assert.deepEqual(seen.errors, ['network']);
  assert.equal(listener.isRunning(), false);
  assert.deepEqual(rec.calls.at(-1), ['abort']);
  assert.equal(starts().length, 1, 'no restart after a real error');
});

test('gives up when the recognizer keeps stopping right away', async () => {
  const { listener, seen } = turn();
  await listener.start();
  for (let i = 0; i < 3; i++) {
    mock.timers.tick(100);
    rec.emit('end');
  }
  assert.deepEqual(seen.errors, ['keeps-stopping']);
  assert.equal(starts().length, 3);
  assert.equal(listener.isRunning(), false);
});

test('stop() discards the turn', async () => {
  const { listener, seen } = turn();
  await listener.start();
  session('file:///a.wav');
  result('never mind');
  listener.stop();
  mock.timers.tick(10_000);
  rec.emit('end');
  assert.deepEqual(seen.finals, []);
  assert.equal(rec.listenerCount(), 0);
});

test('a second listener ends the first', async () => {
  const first = turn();
  const second = turn();
  await first.listener.start();
  await second.listener.start();
  assert.equal(first.listener.isRunning(), false);
  assert.equal(second.listener.isRunning(), true);
  result('hi', true);
  assert.deepEqual(first.seen.partials, []);
  assert.deepEqual(second.seen.partials, ['hi']);
});

test('no permission: reports not-allowed and never starts', async () => {
  rec.permission = { granted: false, canAskAgain: false };
  const { listener, seen } = turn();
  await listener.start();
  assert.deepEqual(seen.errors, ['not-allowed']);
  assert.equal(starts().length, 0);
  assert.match(micErrorMessage('not-allowed'), /Settings/);
});

test('the permission dialog is known to be open while it is asked', async () => {
  rec.permission = { granted: false, canAskAgain: true };
  let during = null;
  const ask = rec.requestPermissionsAsync;
  rec.requestPermissionsAsync = async () => {
    during = askingForMic();
    return { granted: true, canAskAgain: true };
  };
  try {
    const { listener } = turn();
    await listener.start();
    assert.equal(during, true);
    assert.equal(askingForMic(), false, 'closed again once answered');
    assert.equal(starts().length, 1);
  } finally {
    rec.requestPermissionsAsync = ask;
  }
});

test('a permission check that throws is reported, not left hanging', async () => {
  const get = rec.getPermissionsAsync;
  rec.getPermissionsAsync = async () => {
    throw new Error('boom');
  };
  try {
    const { listener, seen } = turn();
    await listener.start();
    assert.deepEqual(seen.errors, ['not-allowed']);
    assert.equal(listener.isRunning(), false);
    assert.equal(starts().length, 0);
  } finally {
    rec.getPermissionsAsync = get;
  }
});

test('no recording on phones that cannot keep one', async () => {
  rec.recording = false;
  const { listener } = turn();
  await listener.start();
  assert.equal(starts()[0][1].recordingOptions, undefined);
});

test('loudness is scaled to 0..1', async () => {
  const { listener, seen } = turn();
  await listener.start();
  for (const value of [-2, 0, 4, 8, 10]) rec.emit('volumechange', { value });
  assert.deepEqual(seen.levels, [0, 0, 0.5, 1, 1]);
});

test('listenOnce resolves with the final result', async () => {
  const heard = listenOnce();
  await flush();
  assert.equal(starts()[0][1].continuous, false);
  result('the weather');
  result('the weather is nice', true);
  assert.equal(await heard, 'the weather is nice');
  assert.equal(rec.listenerCount(), 0);
});

test('listenOnce: nothing heard, or a microphone problem', async () => {
  let heard = listenOnce();
  await flush();
  rec.emit('end');
  await assert.rejects(heard, /Didn't catch anything/);

  heard = listenOnce();
  await flush();
  rec.emit('error', { error: 'no-speech', message: '' });
  await assert.rejects(heard, /Didn't catch anything/);

  heard = listenOnce();
  await flush();
  rec.emit('error', { error: 'audio-capture', message: '' });
  await assert.rejects(heard, /microphone is busy/);
});

test('listenOnce rejects when the permission check throws', async () => {
  const get = rec.getPermissionsAsync;
  rec.getPermissionsAsync = async () => {
    throw new Error('boom');
  };
  try {
    await assert.rejects(listenOnce(), /microphone/i);
  } finally {
    rec.getPermissionsAsync = get;
  }
});

test('listenOnce keeps a partial result when the phone ends without a final one', async () => {
  const heard = listenOnce();
  await flush();
  result('thank you');
  rec.emit('end');
  assert.equal(await heard, 'thank you');
});

test('English voices only, sorted by accent then name, without novelty voices', async () => {
  const voices = await englishVoices();
  assert.deepEqual(
    voices.map((v) => v.id),
    ['gb-1', 'us-1', 'com.apple.voice.enhanced.en-US.Ava', 'us-2'],
  );
  // Higher-quality downloads are told apart from the standard voice of the same name.
  assert.equal(voices.find((v) => v.name.startsWith('Ava'))?.name, 'Ava (Enhanced)');
});

test('speak passes the chosen voice and rate, and resolves when done', async () => {
  const done = speak('Hello!', { voiceName: 'us-1', rate: 0.8 });
  const { text, options } = spoken.at(-1);
  assert.equal(text, 'Hello!');
  assert.equal(options.voice, 'us-1');
  assert.equal(options.rate, 0.8);
  options.onDone();
  await done;
});

test('iOS audio is set up for loudspeaker playback and recording', () => {
  prepareAudio();
  const [, options] = rec.calls.find((c) => c[0] === 'setCategoryIOS');
  assert.equal(options.category, 'playAndRecord');
  assert.ok(options.categoryOptions.includes('defaultToSpeaker'));
  // expo-audio gets the same session, so replaying a recording keeps Sao audible.
  assert.deepEqual(modes.at(-1), {
    playsInSilentMode: true,
    allowsRecording: true,
    interruptionMode: 'doNotMix',
  });
});
