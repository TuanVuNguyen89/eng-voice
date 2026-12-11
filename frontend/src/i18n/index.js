import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '@shared/i18n/en.json';
import vi from '@shared/i18n/vi.json';

// The app's interface language: English or Vietnamese. Learning content (Sao's replies, practice
// sentences, notebook entries) stays as it is; only the interface around it is translated.
// Keys are grouped by screen (talk.*, practice.*, ...); plurals use i18next's _one / _other.

export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Tiếng Việt' },
];

/** The saved choice, else the browser's language. */
export function resolveLanguage(pref) {
  if (pref === 'en' || pref === 'vi') return pref;
  const browser = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  return browser.toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

export function setLanguage(lang) {
  document.documentElement.lang = lang;
  return i18n.changeLanguage(lang);
}

export function initI18n(pref) {
  const lng = resolveLanguage(pref);
  document.documentElement.lang = lng;
  return i18n.use(initReactI18next).init({
    lng,
    fallbackLng: 'en',
    resources: { en: { translation: en }, vi: { translation: vi } },
    interpolation: { escapeValue: false }, // React already escapes
    returnNull: false,
  });
}

/**
 * A readable, translated sentence for a failed voice action. Voice errors carry a `code`
 * (lib/speech.js, lib/serverSpeech.js); anything else falls back to its own message.
 * @param {Function} t the translate function
 * @param {Error|{code?, message?}|string} error an error, or a bare Web Speech error code
 */
export function voiceErrorText(t, error) {
  const code = typeof error === 'string' ? error : error?.code;
  if (code && code !== 'transcribe' && i18n.exists(`voice.${code}`)) return t(`voice.${code}`);
  if (error?.message) return error.message;
  return code ? t('voice.unknown', { code }) : String(error);
}

export default i18n;
