// Everything this app keeps in the browser, in one place.
// Storage can be blocked (privacy settings, some embedded browsers): reads then fall back
// to a default and writes are skipped, so the app keeps working for the current visit.

const KEYS = {
  auth: 'speakbot.auth', // { username, token }: localStorage with "Remember me", else sessionStorage
  remember: 'speakbot.remember', // the "Remember me" choice last time (ticked until the learner unticks it)
  prefs: 'speakbot.prefs.v2', // see DEFAULT_PREFS
  mastered: 'speakbot.mastered', // copy of the account's mastered sentences, see @shared/mastered
};

const DEFAULT_PREFS = {
  topicId: null,
  voiceName: '',
  rate: 0.95,
  autoListen: true,
  theme: 'system',
  voiceInput: 'auto', // speech recognizer: 'auto' | 'browser' | 'server', see @shared/voiceInput
  explainLang: 'en', // language of corrections, tips and reviews: 'en' | 'vi'
  uiLang: null, // interface language: 'en' | 'vi', or null to follow the browser
  dailyGoal: 10, // sentences a day; reaching it is celebrated (see features/goal)
  onboarded: false, // the first-visit welcome was finished or skipped on this browser
};

function read(key, fallback, store = localStorage) {
  try {
    const raw = store.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value, store = localStorage) {
  try {
    if (value === null) store.removeItem(key);
    else store.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: the value lasts until the page is reloaded */
  }
}

// ----- login -----

export function loadAuth() {
  return read(KEYS.auth, null) || read(KEYS.auth, null, sessionStorage);
}

// True when the saved login is kept across visits (it was saved with "Remember me").
export const authRemembered = () => read(KEYS.auth, null) !== null;

export function saveAuth(auth, remember = false) {
  write(KEYS.auth, null);
  write(KEYS.auth, null, sessionStorage);
  if (auth) write(KEYS.auth, auth, remember ? localStorage : sessionStorage);
}

// Ticked unless the learner unticked it: most use their own phone, and signing in every time
// breaks the daily habit. Older builds stored '1' / '0'.
export const loadRemember = () => Boolean(read(KEYS.remember, true));
export const saveRemember = (remember) => write(KEYS.remember, remember);

// ----- preferences -----

export const loadPrefs = () => ({ ...DEFAULT_PREFS, ...read(KEYS.prefs, {}) });
export const savePrefs = (prefs) => write(KEYS.prefs, prefs);

// ----- practice -----

// Raw: an old bare list, or { owner, items, pending }. @shared/mastered makes sense of it.
export const loadMasteredCache = () => read(KEYS.mastered, null);
export const saveMasteredCache = (cache) => write(KEYS.mastered, cache);
