// Everything the app keeps on the phone, in one place (the mobile twin of frontend/src/storage.js).
// The login goes to the encrypted SecureStore (Keychain / Keystore); everything else to AsyncStorage.
// A failed read falls back to a default and a failed write is skipped, so the app keeps working.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import type { ExplainLang } from '@shared/apiClient';
import type { MasteredCache } from '@shared/mastered';

const KEYS = {
  auth: 'speakbot.auth', // { username, token }: SecureStore, only with "Remember me"
  remember: 'speakbot.remember', // last state of the "Remember me" box
  prefs: 'speakbot.prefs.v2', // see DEFAULT_PREFS
  mastered: 'speakbot.mastered', // copy of the account's mastered sentences, see @shared/mastered
};

export type ThemePref = 'system' | 'light' | 'dark';
export type UiLang = 'en' | 'vi';

export interface Prefs {
  topicId: string | null;
  voiceName: string; // '' = the phone's default voice
  rate: number; // speech rate, 1 = normal
  autoListen: boolean; // start listening after Sao speaks
  theme: ThemePref;
  explainLang: ExplainLang; // language of corrections and tips (the conversation stays English)
  uiLang: UiLang | null; // language of the interface; null follows the phone
  reminder: boolean; // a daily practice reminder
  reminderMinutes: number; // its time, in minutes after midnight
}

export const DEFAULT_PREFS: Prefs = {
  topicId: null,
  voiceName: '',
  rate: 0.95,
  autoListen: true,
  theme: 'system',
  explainLang: 'en',
  uiLang: null,
  reminder: false, // asked for in Settings; notification permission is requested only then
  reminderMinutes: 20 * 60,
};

export interface Auth {
  username: string;
  token: string; // a session token ("sao_…"); older builds saved base64("username:password")
}

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

async function write(key: string, value: unknown): Promise<void> {
  try {
    if (value === null) await AsyncStorage.removeItem(key);
    else await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the value lasts until the app is closed */
  }
}

// ----- login -----

export async function loadAuth(): Promise<Auth | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEYS.auth);
    return raw ? (JSON.parse(raw) as Auth) : null;
  } catch {
    return null;
  }
}

// Without "Remember me" the login is not saved at all: it lasts until the app is closed.
export async function saveAuth(auth: Auth | null, remember = false): Promise<void> {
  try {
    if (auth && remember) await SecureStore.setItemAsync(KEYS.auth, JSON.stringify(auth));
    else await SecureStore.deleteItemAsync(KEYS.auth);
  } catch {
    /* keychain unavailable: the learner signs in again next time */
  }
}

export const loadRemember = () => read(KEYS.remember, true);
export const saveRemember = (remember: boolean) => write(KEYS.remember, remember);

// ----- preferences -----

export const loadPrefs = async (): Promise<Prefs> => ({
  ...DEFAULT_PREFS,
  ...(await read<Partial<Prefs>>(KEYS.prefs, {})),
});
export const savePrefs = (prefs: Prefs) => write(KEYS.prefs, prefs);

// ----- practice -----

// Raw: an old bare list, or { owner, items, pending }. @shared/mastered makes sense of it.
export const loadMasteredCache = () => read<unknown>(KEYS.mastered, null);
export const saveMasteredCache = (cache: MasteredCache | null) => write(KEYS.mastered, cache);
