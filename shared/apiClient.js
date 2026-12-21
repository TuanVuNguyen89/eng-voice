// The backend API, for both the web app and the mobile app.
// Each platform calls createApi() once with the bits that differ between them.

const JSON_HEADERS = { 'Content-Type': 'application/json' };

// Calls whose 401 means "wrong password typed", not "this device was signed out".
const CHECKS_TYPED_PASSWORD = new Set(['/auth/register', '/auth/session', '/auth/password']);

// Session tokens (from register / signIn) start with this. Anything else saved as a login is the
// old Basic token, base64("username:password"), which upgradeSession() swaps for a session token.
export const isSessionToken = (token) => typeof token === 'string' && token.startsWith('sao_');

// The old Basic token, UTF-8 safe (btoa alone fails on non-Latin characters). Only for tests and
// for reading logins saved before session tokens.
export function makeToken(username, password) {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

/**
 * @param {object} options
 * @param {string} [options.origin] Where the server lives: '' on the web (same origin),
 *   'https://eng.example.com' in the mobile app.
 * @param {(form: FormData, audio: unknown) => void} options.appendAudio Adds a recording to a
 *   turn's form. The web passes a Blob, the mobile app a file { uri, name, type }.
 * @param {(which: string) => string} [options.limitMessage] The learner's-language text for a
 *   429 from the AI limits (which: 'minute', 'day', 'dayFree' or 'register'); else the server's
 *   English. 'dayFree' is the day limit of the free plan.
 */
export function createApi({ origin = '', appendAudio, limitMessage }) {
  let token = null; // kept in memory; each app decides where to save it
  let onAuthLost = null;

  const authHeaders = (extra = {}) =>
    token
      ? { ...extra, Authorization: `${isSessionToken(token) ? 'Bearer' : 'Basic'} ${token}` }
      : { ...extra };

  async function request(path, options = {}) {
    const res = await fetch(`${origin}/api${path}`, {
      ...options,
      headers: authHeaders(options.headers || {}),
    });
    if (!res.ok) {
      // A 401 means the saved login is no longer valid (ended on another device, expired, a new
      // password), except where the 401 is about a password the learner just typed.
      if (res.status === 401 && token && !CHECKS_TYPED_PASSWORD.has(path) && onAuthLost) onAuthLost();
      let message = `Error ${res.status}`;
      try {
        const data = await res.json();
        if (typeof data.detail === 'string') message = data.detail;
      } catch {
        /* non-JSON error body */
      }
      // 429 from the AI limits: X-Limit says which one, so each app can say it in its language.
      const limit = res.status === 429 ? res.headers.get('X-Limit') || 'minute' : undefined;
      const plan = limit ? res.headers.get('X-Plan') : null;
      const which = limit === 'day' && plan === 'free' ? 'dayFree' : limit;
      if (limit && limitMessage) message = limitMessage(which) || message;
      const error = new Error(message);
      error.status = res.status; // lets callers tell a refused login (401) from a network failure
      if (limit) error.limit = limit;
      if (plan) error.plan = plan;
      throw error;
    }
    return res.status === 204 ? null : res.json();
  }

  const postJson = (path, body) =>
    request(path, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) });

  return {
    setToken: (value) => {
      token = value;
    },
    setAuthLostHandler: (fn) => {
      onAuthLost = fn;
    },
    authHeaders,
    // audio_url and other server paths start with /api/: this makes them absolute where needed.
    absoluteUrl: (path) => `${origin}${path}`,

    // Both return { username, token }: keep the token (setToken, and save it to stay signed in).
    // device: where the learner signs in, e.g. 'web Chrome/147' or 'ios 0.2.0'.
    register: (username, password, device = '') => postJson('/auth/register', { username, password, device }),
    signIn: (username, password, device = '') => postJson('/auth/session', { username, password, device }),
    // Swaps the old Basic token set with setToken() for a session token: { username, token }.
    upgradeSession: (device = '') => postJson('/auth/session', { device }),
    // Who the token belongs to; 401 when it no longer works.
    me: () => request('/auth/me'),
    // Ends this device's session on the server.
    logout: () => request('/auth/logout', { method: 'POST' }),
    // A new password: every other device is signed out, this one stays. { ended }.
    changePassword: (currentPassword, newPassword) =>
      postJson('/auth/password', { current_password: currentPassword, new_password: newPassword }),
    // The devices signed in to this account (current: this one), most recently used first.
    getDevices: () => request('/auth/sessions'),
    logoutOthers: () => request('/auth/logout-others', { method: 'POST' }),
    // Deletes the signed-in account, its conversations and recordings. Cannot be undone.
    deleteAccount: () => request('/account', { method: 'DELETE' }),
    // kind: 'bug' | 'idea' | 'other'; app: where it came from, e.g. 'web Chrome/131' or 'ios 0.2.0'.
    sendFeedback: (kind, message, app = '') => postJson('/feedback', { kind, message, app }),

    getConfig: () => request('/config'),
    // Before sign-in too: error reports and the oldest mobile app version still accepted.
    getClientConfig: () => request('/client-config'),
    getUsage: () => request('/usage'),
    getTopics: () => request('/topics'),
    getDrills: () => request('/drills'),
    getProgress: () => request(`/progress?tz=${new Date().getTimezoneOffset()}`),

    // Practice sentences read at 100%, kept per account so every device agrees.
    getMastered: () => request('/mastered'),
    addMastered: (sentences) => postJson('/mastered', { sentences }),

    // The vocabulary notebook and its spaced-repetition reviews.
    listVocab: () => request('/vocab'),
    addVocab: (item) => postJson('/vocab', item),
    deleteVocab: (id) => request(`/vocab/${id}`, { method: 'DELETE' }),
    // grade: 'again' | 'hard' | 'good' | 'easy'. The time zone puts later reviews at local midnight.
    reviewVocab: (id, grade) =>
      postJson(`/vocab/${id}/review`, { grade, tz: new Date().getTimezoneOffset() }),
    explainVocab: (id) => request(`/vocab/${id}/explain`, { method: 'POST' }),

    // Placement test: its content, the latest result, and rating a finished test.
    // answers: { [part id]: what the learner said }; lang: language of the written feedback.
    getPlacementTest: () => request('/placement/test'),
    getPlacement: () => request('/placement'),
    submitPlacement: (answers, lang) => postJson('/placement', { answers, ...(lang ? { lang } : {}) }),

    listSessions: () => request('/sessions'),
    createSession: (topicId) => postJson('/sessions', { topic_id: topicId }),
    // Role-plays: Sao plays a part and the learner has goals to reach (see backend/app/content/scenarios.json).
    getScenarios: () => request('/scenarios'),
    createRolePlay: (scenarioId) => postJson('/sessions', { scenario_id: scenarioId }),
    getSession: (id) => request(`/sessions/${id}`),
    deleteSession: (id) => request(`/sessions/${id}`, { method: 'DELETE' }),
    hasTurns: (id) => request(`/sessions/${id}/has-turns`),
    /** The unfinished conversation to offer on the start screen, or null (204) when there is none. */
    getLatestSession: () => request('/sessions/latest'),
    /** The learner is done with a conversation: it is no longer offered on the start screen. */
    endSession: (id) => request(`/sessions/${id}/end`, { method: 'POST' }),
    // What went well and what to practise next, for the conversation so far.
    // lang: 'en' or 'vi', the language of the coach's explanations (the server's default is English).
    getReview: (id, lang) => request(`/sessions/${id}/review${lang ? `?lang=${lang}` : ''}`),

    // typed: the learner typed the sentence instead of saying it, so Sao gives no pronunciation tips.
    postTurn(sessionId, text, audio, lang, typed = false) {
      const form = new FormData();
      form.append('text', text);
      if (audio) appendAudio(form, audio);
      if (lang) form.append('lang', lang);
      if (typed) form.append('typed', 'true');
      return request(`/sessions/${sessionId}/turns`, { method: 'POST', body: form });
    },

    // Speech-to-text on the server, for browsers that cannot recognise speech themselves.
    transcribe(audio) {
      const form = new FormData();
      appendAudio(form, audio);
      return request('/transcribe', { method: 'POST', body: form });
    },
  };
}
