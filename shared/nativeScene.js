// The meadow for react-native-svg, which knows neither CSS variables nor SVG filters:
// colours are filled in from a palette (shared/tokens.js), the painterly filters are dropped,
// and the clouds come out as separate layers so the app can let them drift.
import { SCENE_ART, SCENE_DEFS } from './scene.js';

const VIEWBOX = '0 0 1440 560';
const camel = (name) => name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

// style="fill:var(--x);opacity:.5" -> fill="#..." opacity=".5" (animation styles are dropped).
function resolveStyles(markup, palette) {
  const value = (v) =>
    v.replace(/var\(--([a-z0-9-]+)\)/g, (_, name) => String(palette[camel(name)] ?? 'none'));
  return markup.replace(/ style="([^"]*)"/g, (_, css) =>
    css
      .split(';')
      .map((rule) => rule.split(':').map((part) => part.trim()))
      .filter(([prop, v]) => prop && v && !prop.startsWith('animation'))
      .map(([prop, v]) => ` ${prop}="${value(v)}"`)
      .join(''),
  );
}

const plain = (markup) =>
  markup
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<filter[\s\S]*?<\/filter>/g, '')
    .replace(/ filter="[^"]*"/g, '')
    .replace(/ class="[^"]*"/g, '');

// The top-level <g class="sc-cloud ..."> groups, each with the <g> groups nested inside it.
function cutClouds(markup) {
  const clouds = [];
  let rest = markup;
  for (;;) {
    const start = rest.indexOf('<g class="sc-cloud');
    if (start < 0) break;
    let depth = 0;
    let i = start;
    do {
      const open = rest.indexOf('<g', i + 1);
      const close = rest.indexOf('</g>', i + 1);
      if (open >= 0 && open < close) {
        depth += 1;
        i = open;
      } else {
        depth -= 1;
        i = close;
      }
    } while (depth >= 0);
    const end = i + '</g>'.length;
    clouds.push({ markup: rest.slice(start, end), slow: rest.slice(start, start + 40).includes('slow') });
    rest = rest.slice(0, start) + rest.slice(end);
  }
  return { rest, clouds };
}

const svg = (body) => `<svg viewBox="${VIEWBOX}" preserveAspectRatio="xMidYMax slice">${body}</svg>`;

/**
 * The meadow in one palette, as complete SVG documents:
 * base (sky, hills, trees, barn), and each cloud on its own ({ xml, slow }), same viewBox.
 */
export function nativeScene(palette) {
  const { rest, clouds } = cutClouds(SCENE_ART);
  const defs = resolveStyles(plain(SCENE_DEFS), palette);
  return {
    viewBox: VIEWBOX,
    base: svg(defs + resolveStyles(plain(rest), palette)),
    clouds: clouds.map((c) => ({ xml: svg(resolveStyles(plain(c.markup), palette)), slow: c.slow })),
  };
}
