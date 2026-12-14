// The interface in English or Vietnamese, with the same strings as the web app (shared/i18n).
// The phone's language is used until the learner picks one in Settings (prefs.uiLang).
import en from '@shared/i18n/en.json';
import vi from '@shared/i18n/vi.json';
import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { UiLang } from '@/lib/storage';

export const LANGUAGES: { value: UiLang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Tiếng Việt' },
];

/** The language to show: the learner's choice, else Vietnamese on a Vietnamese phone, else English. */
export function resolveLanguage(choice: UiLang | null): UiLang {
  if (choice) return choice;
  return getLocales().some((l) => l.languageCode === 'vi') ? 'vi' : 'en';
}

const i18n = createInstance();

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, vi: { translation: vi } },
  lng: resolveLanguage(null),
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React escapes already
  returnNull: false,
});

/** Switches the interface language at once. */
export function setLanguage(choice: UiLang | null): void {
  const lang = resolveLanguage(choice);
  if (i18n.language !== lang) i18n.changeLanguage(lang);
}

export default i18n;
