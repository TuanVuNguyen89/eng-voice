// Which speech recognizer to use: the browser's own (Web Speech API, live words as you speak)
// or Sao's server (records the turn, then transcribes it; works in every browser with a mic).

export const VOICE_INPUTS = ['auto', 'browser', 'server'];

/**
 * @param {string} pref the learner's setting: 'auto' | 'browser' | 'server'
 * @param {{ browser: boolean, server: boolean }} available
 * @returns {'browser' | 'server' | null} null when neither works (the learner can still type)
 */
export function chooseVoiceInput(pref, { browser, server }) {
  if (pref === 'server' && server) return 'server';
  if (pref === 'browser' && browser) return 'browser';
  if (browser) return 'browser';
  return server ? 'server' : null;
}
