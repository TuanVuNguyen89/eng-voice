// Renders the app icon, splash image, Android adaptive icon layers and notification icon from
// assets/src/sao.svg.
// Uses Chromium through Playwright (not an app dependency), so install it just for this:
//   cd mobile && npm install --no-save playwright && npx playwright install chromium
//   node scripts/make-icons.mjs
import { readFileSync } from 'node:fs';
// eslint-disable-next-line import/no-unresolved -- installed only to run this script
import { chromium } from 'playwright';

const assets = new URL('../assets/', import.meta.url);
const sao = readFileSync(new URL('src/sao.svg', assets), 'utf8').replace(/<!--[\s\S]*?-->/, '');
const SKY = '#6ec6ff'; // the web app's header color

// One image: a square canvas with an optional background and Sao scaled to `scale` of its width.
const IMAGES = [
  { file: 'icon.png', size: 1024, background: SKY, scale: 0.78 }, // iOS: no transparency allowed
  { file: 'splash-icon.png', size: 1024, scale: 1 },
  { file: 'favicon.png', size: 48, scale: 1 },
  // Android adaptive icon: the launcher crops to a circle/squircle, keep Sao inside the middle 66%.
  { file: 'android-icon-foreground.png', size: 512, scale: 0.6 },
  { file: 'android-icon-background.png', size: 512, background: SKY, scale: 0 },
  { file: 'android-icon-monochrome.png', size: 432, scale: 0.6, silhouette: true }, // themed icons
  { file: 'notification-icon.png', size: 96, scale: 0.92, silhouette: true }, // Android status bar
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const img of IMAGES) {
  let svg = sao;
  // Themed icons use only the shape: everything painted white.
  if (img.silhouette) {
    svg = svg.replace(/(fill|stroke)="#[0-9A-Fa-f]{6}"/g, '$1="#FFFFFF"').replace(/ opacity="[^"]*"/, '');
  }
  const box = Math.round(img.size * img.scale);
  await page.setViewportSize({ width: img.size, height: img.size });
  await page.setContent(
    `<body style="margin:0;width:${img.size}px;height:${img.size}px;display:grid;place-items:center;background:${img.background || 'transparent'}">
      ${box ? `<div style="width:${box}px;height:${box}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div>` : ''}
    </body>`,
  );
  await page.screenshot({ path: new URL(img.file, assets).pathname, omitBackground: !img.background });
  console.log(`wrote assets/${img.file} (${img.size}px)`); // eslint-disable-line no-console
}
await browser.close();
