// Which interface language to show. Kept apart from index.js so a page without i18next (the
// privacy policy) can use it too.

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
