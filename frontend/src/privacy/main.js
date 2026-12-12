// The privacy policy page (privacy.html): the app's tokens, theme and meadow, no React.
import { SCENE_ART, SCENE_DEFS } from '@shared/scene';
import { resolveLanguage } from '../i18n/language';
import { applyTheme } from '../lib/theme';
import { loadPrefs, savePrefs } from '../lib/storage';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/motion.css';
import '../components/ui/ui.css';
import '../components/brand/scene.css';
import './privacy.css';

// Day or night as chosen in the app's Settings, else as the device.
applyTheme(loadPrefs().theme);

// English or Vietnamese: ?lang= (the mobile app sends its language), else the app's choice, else
// the browser's. Both versions are in the page; CSS shows the one on <html lang>.
const TITLES = {
  en: [
    'Privacy policy · Speak English with Sao',
    'What Speak English with Sao stores, who it shares it with, and how to delete it.',
  ],
  vi: [
    'Chính sách quyền riêng tư · Speak English with Sao',
    'Speak English with Sao lưu gì, chia sẻ với ai, và cách xoá dữ liệu.',
  ],
};
function showLanguage(lang) {
  document.documentElement.lang = lang;
  [document.title] = TITLES[lang];
  document.querySelector('meta[name="description"]').setAttribute('content', TITLES[lang][1]);
  for (const b of document.querySelectorAll('[data-set-lang]')) {
    const on = b.dataset.setLang === lang;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
}
const asked = new URLSearchParams(window.location.search).get('lang');
showLanguage(resolveLanguage(asked === 'en' || asked === 'vi' ? asked : loadPrefs().uiLang));
for (const b of document.querySelectorAll('[data-set-lang]')) {
  b.addEventListener('click', () => {
    savePrefs({ ...loadPrefs(), uiLang: b.dataset.setLang }); // the app follows the same choice
    showLanguage(b.dataset.setLang);
  });
}

// The meadow at the end of the page (decorative).
document.querySelector('.scene-defs').innerHTML = SCENE_DEFS;
document.querySelector('.scene-land').innerHTML = SCENE_ART;

// The contents list marks the section being read.
const links = new Map(
  [...document.querySelectorAll('.toc a')].map((a) => [a.getAttribute('href').slice(1), a]),
);
const spy = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      for (const a of links.values()) a.removeAttribute('aria-current');
      links.get(e.target.id)?.setAttribute('aria-current', 'true');
    }
  },
  { rootMargin: '-20% 0px -70% 0px' },
);
for (const id of links.keys()) {
  const section = document.getElementById(id);
  if (section) spy.observe(section);
}
