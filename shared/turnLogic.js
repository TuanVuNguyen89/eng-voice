// When has the learner finished their turn? Shared by the web and mobile speech listeners.

// A word at the end of a sentence that usually means the speaker is still mid-thought.
const DANGLING =
  /\b(and|but|or|so|because|to|the|a|an|of|with|for|that|if|when|is|are|was|were|i|my|your|in|on|at|about|like|think|which|who)\s*$/i;

export const SILENCE_MS = 2000; // quiet time after a complete-looking phrase
export const PAUSE_MS = 4000; // quiet time after a phrase that trails off ("...because")

/**
 * How long to wait in silence before sending what has been heard so far,
 * or null while nothing has been said (then wait as long as needed).
 */
export function silenceBeforeSend(text, { silenceMs = SILENCE_MS, pauseMs = PAUSE_MS } = {}) {
  const t = text.trim();
  if (!t) return null;
  return DANGLING.test(t) ? pauseMs : silenceMs;
}
