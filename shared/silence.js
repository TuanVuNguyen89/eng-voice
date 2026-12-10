// Voice activity from microphone loudness, for recording a turn when there is no speech
// recognizer to say when the learner has finished (the server transcribes the recording instead).

/** Loudness of 8-bit audio samples (128 = silence), scaled so normal speech fills most of 0..1. */
export function loudness(samples) {
  let sum = 0;
  for (const s of samples) {
    const v = (s - 128) / 128;
    sum += v * v;
  }
  return samples.length ? Math.min(1, Math.sqrt(sum / samples.length) * 4) : 0;
}

export const SPEECH_LEVEL = 0.12; // louder than this is the learner talking
export const QUIET_LEVEL = 0.06; // quieter than this is silence (between the two: keep waiting)

/**
 * Feed it loudness readings; it says when to stop recording.
 * push(level, now) returns null (keep going), 'done' (speech heard, then silenceMs of quiet,
 * or maxMs reached) or 'nothing' (no speech within noSpeechMs, or by maxMs).
 */
export function createSilenceDetector({ silenceMs, maxMs, noSpeechMs = Infinity, startedAt }) {
  let heard = false;
  let lastSound = startedAt;
  return {
    heard: () => heard,
    push(level, now) {
      if (level >= SPEECH_LEVEL) {
        heard = true;
        lastSound = now;
      } else if (heard && level >= QUIET_LEVEL) {
        lastSound = now; // soft sound after speech: probably still talking
      }
      if (now - startedAt >= maxMs) return heard ? 'done' : 'nothing';
      if (heard) return now - lastSound >= silenceMs ? 'done' : null;
      return now - startedAt >= noSpeechMs ? 'nothing' : null;
    },
  };
}
