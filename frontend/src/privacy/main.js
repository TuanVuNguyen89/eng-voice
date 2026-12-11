// The privacy policy page (privacy.html): the app's tokens, theme and meadow, no React.
import { SCENE_ART, SCENE_DEFS } from '@shared/scene';
import { applyTheme } from '../lib/theme';
import { loadPrefs } from '../lib/storage';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/motion.css';
import '../components/ui/ui.css';
import '../components/brand/scene.css';
import './privacy.css';

// Day or night as chosen in the app's Settings, else as the device.
applyTheme(loadPrefs().theme);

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
