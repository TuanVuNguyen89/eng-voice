// Speech recognition by Sao's server, for browsers without the Web Speech API (e.g. Firefox)
// or when the learner prefers it: record the turn, notice when the learner stops talking,
// then send the recording to /api/transcribe.
import { createSilenceDetector, loudness } from '@shared/silence';
import { SILENCE_MS } from '@shared/turnLogic';
import { transcribe } from './api';
import { recordingType } from './recording';

const TICK_MS = 100;
const NOTHING_HEARD = "Didn't catch anything. Try again.";

// getUserMedia errors, as the Web Speech API error codes that micErrorMessage() explains.
const MEDIA_ERRORS = {
  NotAllowedError: 'not-allowed',
  SecurityError: 'not-allowed',
  NotFoundError: 'audio-capture',
  NotReadableError: 'audio-capture',
  OverconstrainedError: 'audio-capture',
};

export class VoiceError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code; // a micErrorMessage() code, or 'transcribe' with a readable message
  }
}

/**
 * Records from the microphone until the silence detector (or finish()) ends it.
 * start() resolves { blob, heard }, or null after cancel().
 */
function createRecording({ silenceMs, maxMs, noSpeechMs, onStream }) {
  let stream = null;
  let recorder = null;
  let ctx = null;
  let timer = null;
  let detector = null;
  let settle = null; // resolves start()'s promise
  let done = false;

  function cleanup() {
    clearInterval(timer);
    if (ctx) ctx.close().catch(() => {});
    if (stream) stream.getTracks().forEach((t) => t.stop());
    ctx = null;
    stream = null;
  }

  // Stops recording; keep = false throws the audio away.
  function end(keep, heard) {
    if (done) return;
    done = true;
    clearInterval(timer);
    const rec = recorder;
    if (!keep || !rec || rec.state === 'inactive') {
      cleanup();
      settle?.(keep ? { blob: null, heard } : null);
      return;
    }
    const chunks = [];
    rec.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      cleanup();
      const blob = chunks.length ? new Blob(chunks, { type: rec.mimeType || 'audio/webm' }) : null;
      settle?.({ blob, heard });
    };
    rec.stop();
  }

  return {
    async start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        throw new VoiceError(MEDIA_ERRORS[e?.name] || 'audio-capture');
      }
      if (done) {
        cleanup(); // cancelled while the browser was asking for the mic
        return null;
      }
      onStream?.(stream);
      const type = recordingType();
      recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      recorder.start();

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const startedAt = Date.now();
      detector = createSilenceDetector({ silenceMs, maxMs, noSpeechMs, startedAt });
      if (AudioCtx) {
        ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const samples = new Uint8Array(analyser.fftSize);
        // An interval, not requestAnimationFrame: it keeps running in a background tab.
        timer = setInterval(() => {
          analyser.getByteTimeDomainData(samples);
          const verdict = detector.push(loudness(samples), Date.now());
          if (verdict) end(true, verdict === 'done');
        }, TICK_MS);
      } else {
        // No way to hear silence: stop at maxMs, or when the learner taps Send.
        timer = setTimeout(() => end(true, true), maxMs);
      }
      return new Promise((resolve) => {
        settle = resolve;
      });
    },
    // The learner says they are done: keep what was recorded, even if it sounded quiet.
    finish: () => end(true, true),
    cancel: () => end(false, false),
  };
}

const STT_MESSAGES = {
  network: 'Voice input needs an internet connection. Check your connection and try again.',
  'too-long': 'That was a long recording. Say one or two sentences at a time.',
  'stt-failed': "Sao couldn't make out your words this time. Try again, or type instead.",
};

async function toText(blob) {
  try {
    const { text } = await transcribe(blob);
    return text.trim();
  } catch (e) {
    // A friendly code for the learner (voice.* strings); the server's own words go to the console.
    console.warn('[transcribe]', e.message);
    if (e.limit) throw new VoiceError('limit', e.message); // already in the learner's language
    const code = !e.status ? 'network' : e.status === 413 ? 'too-long' : 'stt-failed';
    throw new VoiceError(code, STT_MESSAGES[code]);
  }
}

/**
 * Same shape as speech.js createTurnListener, but recognised by the server, so there are no
 * live words while speaking. onFinal(text, blob) also hands over the recording, to keep with the turn.
 * onTranscribing() fires between the end of speech and the text.
 */
export function createServerTurnListener({
  silenceMs = SILENCE_MS,
  onStream,
  onTranscribing,
  onFinal,
  onError,
}) {
  let recording = null;
  let running = false;

  return {
    start() {
      running = true;
      const rec = createRecording({ silenceMs, maxMs: 60000, onStream });
      recording = rec;
      rec
        .start()
        .then(async (result) => {
          if (!result || recording !== rec) return;
          running = false;
          if (!result.heard || !result.blob) return onFinal?.('', null);
          onTranscribing?.();
          const text = await toText(result.blob);
          if (recording === rec) onFinal?.(text, result.blob);
        })
        .catch((e) => {
          if (recording !== rec) return;
          running = false;
          onError?.(e);
        });
    },
    finish: () => recording?.finish(),
    stop() {
      running = false;
      const rec = recording;
      recording = null;
      rec?.cancel();
    },
    isRunning: () => running,
  };
}

/** One sentence for Practice and Fix mistakes: resolves its text, rejects if nothing was heard. */
export async function recordOnce() {
  const rec = createRecording({ silenceMs: 1200, maxMs: 30000, noSpeechMs: 8000 });
  const result = await rec.start();
  if (!result?.heard || !result.blob) throw new VoiceError('no-speech', NOTHING_HEARD);
  const text = await toText(result.blob);
  if (!text) throw new VoiceError('no-speech', NOTHING_HEARD);
  return text;
}
