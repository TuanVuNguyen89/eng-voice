// Light / dark theme. The preference is 'system', 'light' or 'dark'; the page always
// carries the resolved theme on <html data-theme>, so CSS needs one dark block only.
const media =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
let current = 'system';

function paint() {
  const dark = current === 'dark' || (current === 'system' && media && media.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#4aa3e0' : '#6ec6ff');
}

if (media) media.addEventListener('change', () => current === 'system' && paint());

export function applyTheme(pref) {
  current = pref === 'light' || pref === 'dark' ? pref : 'system';
  paint();
}
