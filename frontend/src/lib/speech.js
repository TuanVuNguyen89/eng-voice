// Browser speech helpers (Web Speech API): text-to-speech and turn-based speech-to-text.
import { silenceBeforeSend } from '@shared/turnLogic';
import { chooseVoiceInput } from '@shared/voiceInput';
import { canRecord } from './recording';
import { recordOnce, VoiceError } from './serverSpeech';

// Apple's sound-effect voices (Bubbles, Zarvox...) and its old Eloquence and MacinTalk voices
// (Grandma, Rocko, Fred...): fun, but no model for learners. Safari names them by voiceURI,
// Chrome only by name (sometimes with the language after it in brackets).
const NOVELTY_URI = /^com\.apple\.(speech\.synthesis\.voice|eloquence)\./;
const NOVELTY_NAMES = new Set(
  (
    'Albert,Bad News,Bahh,Bells,Boing,Bubbles,Cellos,Good News,Jester,Organ,Superstar,Trinoids,' +
    'Whisper,Wobble,Zarvox,Fred,Junior,Kathy,Ralph,Eddy,Flo,Grandma,Grandpa,Reed,Rocko,Sandy,Shelley'
  ).split(','),
);

export function isNoveltyVoice(v) {
  if (NOVELTY_URI.test(v.voiceURI || '')) return true;
  return v.localService !== false && NOVELTY_NAMES.has(v.name.replace(/\s*\(.*\)\s*$/, ''));
}

export function englishVoices() {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis
    .getVoices()
    .filter((v) => /^en/i.test(v.lang) && !isNoveltyVoice(v))
    .sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
}

// Sao's voice when the learner has not picked one. Left to itself the browser may take a novelty
// voice (Chrome and Edge on a Mac start with "Albert"), so: a natural-sounding US voice if there is
// one, else any US voice, else any English one.
const PREFERRED = [/natural/i, /^Google US English$/, /^Samantha$/, /^Microsoft (Aria|Jenny|Guy)\b/];
export function defaultVoice(voices = englishVoices()) {
  const us = voices.filter((v) => /^en[-_]US$/i.test(v.lang));
  for (const pool of [us, voices]) {
    for (const name of PREFERRED) {
      const found = pool.find((v) => name.test(v.name));
      if (found) return found;
    }
  }
  return us.find((v) => v.default) || us[0] || voices[0] || null;
}

// Speaks once and resolves when finished: true if it played to the end (or could not play at all),
// false if something cut it off (stopSpeaking, or another speak() call). Never repeats on its own.
export function speak(text, { voiceName, rate = 0.95 } = {}) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window) || !text) return resolve(true);
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voice =
      (voiceName && speechSynthesis.getVoices().find((v) => v.name === voiceName)) || defaultVoice();
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else {
      u.lang = 'en-US';
    }
    u.rate = Number(rate) || 1;
    u.onend = () => resolve(true);
    // Chrome reports a cancel as "interrupted", Safari as "canceled".
    u.onerror = (e) => resolve(e?.error !== 'interrupted' && e?.error !== 'canceled');
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const NOT_SUPPORTED = 'This browser does not support voice input. Use Chrome or Edge.';
export const NO_VOICE_INPUT =
  'Voice input does not work in this browser. Use Chrome or Edge, or type instead.';
const NOTHING_HEARD = "Didn't catch anything. Try again.";

export function hasRecognition() {
  return Boolean(SpeechRecognition);
}

/**
 * Turn-based listener. Keeps listening across pauses and calls onFinal(text) only after the
 * learner has been silent long enough:
 *  - silenceMs after a complete-looking phrase,
 *  - pauseMs after a phrase that trails off (e.g. "...because"), so thinking time is respected.
 * finish() sends immediately. stop() discards without sending.
 */
export function createTurnListener({ silenceMs, pauseMs, onPartial, onFinal, onError }) {
  if (!SpeechRecognition) throw new VoiceError('not-supported', NOT_SUPPORTED);

  let rec = null;
  let running = false;
  let committed = '';
  let hypothesis = '';
  let timer = null;

  const current = () => `${committed} ${hypothesis}`.trim();

  function arm() {
    clearTimeout(timer);
    const wait = silenceBeforeSend(current(), { silenceMs, pauseMs });
    if (wait !== null) timer = setTimeout(finish, wait); // null: nothing said yet, wait as long as needed
  }

  function finish() {
    const text = current();
    stop();
    onFinal && onFinal(text);
  }

  function stop() {
    running = false;
    clearTimeout(timer);
    const r = rec;
    rec = null;
    if (r) {
      try {
        r.abort();
      } catch {
        /* already stopped */
      }
    }
  }

  function launch() {
    const r = new SpeechRecognition();
    rec = r;
    r.lang = 'en-US';
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) committed = `${committed} ${res[0].transcript}`.trim();
        else interim += res[0].transcript;
      }
      hypothesis = interim.trim();
      onPartial && onPartial(current());
      arm();
    };
    r.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return; // harmless, keep going
      running = false;
      clearTimeout(timer);
      onError && onError(e.error);
    };
    // Chrome ends continuous sessions on its own (e.g. after long silence): restart them.
    r.onend = () => {
      if (running && rec === r) {
        try {
          launch();
        } catch (err) {
          running = false;
          onError && onError(String(err));
        }
      }
    };
    r.start();
  }

  return {
    start() {
      committed = '';
      hypothesis = '';
      running = true;
      launch();
    },
    finish,
    stop,
    isRunning: () => running,
  };
}

// Turn a Web Speech error code into a sentence the learner can act on.
const MIC_ERRORS = {
  'not-allowed':
    'Sao cannot use your microphone. Click the lock icon in the address bar, allow the microphone, then try again.',
  'service-not-allowed':
    'Voice input is blocked in this browser. Allow the microphone in site settings, or type instead.',
  'audio-capture': 'No microphone found. Plug one in or check your system sound settings.',
  network: 'Voice input needs an internet connection. Check your connection and try again.',
  'language-not-supported': 'This browser cannot recognise English speech. Try Chrome or Edge.',
};

export function micErrorMessage(code) {
  return MIC_ERRORS[code] || `Microphone problem (${code}). Try again, or type instead.`;
}

/** A readable sentence for an error from serverSpeech.js (VoiceError) or anything else. */
export function voiceErrorText(e) {
  if (e?.code && MIC_ERRORS[e.code]) return MIC_ERRORS[e.code];
  return e?.message || String(e);
}

/**
 * The recognizer to use: 'browser', 'server' or null (none works: typing only).
 * @param {string} pref the learner's setting, see @shared/voiceInput
 * @param {boolean} serverEnabled the server can transcribe (config.stt_enabled)
 */
export function voiceInputMode(pref, serverEnabled) {
  return chooseVoiceInput(pref, { browser: hasRecognition(), server: Boolean(serverEnabled) && canRecord() });
}

/** One sentence for Practice and Fix mistakes, with the recognizer chosen by voiceInputMode(). */
export async function listenOnceWith(mode) {
  if (mode === 'server') {
    try {
      return await recordOnce();
    } catch (e) {
      throw new VoiceError(e?.code || 'transcribe', voiceErrorText(e));
    }
  }
  if (mode === 'browser') return listenOnce();
  throw new VoiceError('no-voice-input', NO_VOICE_INPUT);
}

// One-shot recognition for Practice. Errors are VoiceErrors: their `code` lets the UI translate them.
export function listenOnce() {
  return new Promise((resolve, reject) => {
    if (!SpeechRecognition) return reject(new VoiceError('not-supported', NOT_SUPPORTED));
    const r = new SpeechRecognition();
    r.lang = 'en-US';
    r.interimResults = false;
    r.maxAlternatives = 1;
    let got = false;
    r.onresult = (e) => {
      got = true;
      resolve(e.results[0][0].transcript);
    };
    r.onerror = (e) =>
      reject(new VoiceError(e.error, e.error === 'no-speech' ? NOTHING_HEARD : micErrorMessage(e.error)));
    r.onend = () => {
      if (!got) reject(new VoiceError('no-speech', NOTHING_HEARD));
    };
    try {
      r.start();
    } catch (e) {
      reject(e);
    }
  });
}
