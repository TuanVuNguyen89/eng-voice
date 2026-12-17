import { createApi } from '@shared/apiClient';
import i18n from '../i18n';

// The web app's API client: same-origin requests (/api is proxied by Vite in dev, nginx in production).
const api = createApi({
  appendAudio: (form, blob) =>
    form.append('audio', blob, blob.type.startsWith('audio/mp4') ? 'turn.m4a' : 'turn.webm'),
  limitMessage: (which) => i18n.t(`limit.${which}`),
});

export { isSessionToken } from '@shared/apiClient';
export const {
  setToken,
  setAuthLostHandler,
  register,
  signIn,
  upgradeSession,
  me,
  logout,
  changePassword,
  getDevices,
  logoutOthers,
  deleteAccount,
  sendFeedback,
  getUsage,
  getConfig,
  getTopics,
  getDrills,
  getProgress,
  getMastered,
  addMastered,
  listVocab,
  addVocab,
  deleteVocab,
  reviewVocab,
  explainVocab,
  listSessions,
  createSession,
  getScenarios,
  createRolePlay,
  getPlacementTest,
  getPlacement,
  submitPlacement,
  getSession,
  deleteSession,
  hasTurns,
  getLatestSession,
  endSession,
  getReview,
  postTurn,
  transcribe,
} = api;

// <audio src> cannot send headers, so audio is fetched with auth and played from a blob URL.
export async function fetchAudioUrl(url) {
  const res = await fetch(url, { headers: api.authHeaders() });
  if (!res.ok) throw new Error(`Could not load the recording (${res.status})`);
  return URL.createObjectURL(await res.blob());
}
