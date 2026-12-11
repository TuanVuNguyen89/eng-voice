import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { dark, light } from '../tokens.js';

// The web's CSS variables and the shared tokens must not drift apart.
const css = readFileSync(new URL('../../frontend/src/styles/tokens.css', import.meta.url), 'utf8');
const block = (start, end) => css.slice(css.indexOf(start), end ? css.indexOf(end) : undefined);
const vars = (text) =>
  Object.fromEntries([...text.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const camel = (name) => name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

const cssLight = vars(block(':root {', "[data-theme='dark'] {"));
const cssDark = { ...cssLight, ...vars(block("[data-theme='dark'] {")) };

for (const [name, palette, source] of [
  ['light', light, cssLight],
  ['dark', dark, cssDark],
]) {
  test(`${name} tokens match tokens.css`, () => {
    for (const [key, value] of Object.entries(palette)) {
      const cssName = Object.keys(source).find((n) => camel(n) === key);
      assert.ok(cssName, `${key} has no CSS variable`);
      assert.equal(String(value), source[cssName], key);
    }
  });
}

test('both themes have the same names, and every color of the web is shared', () => {
  assert.deepEqual(Object.keys(dark), Object.keys(light));
  const webOnly = ['font', 'radius-sm', 'radius', 'radius-lg', 'shadow', 'shadow-lg', 'ease', 'nav-h'];
  const colors = Object.keys(cssLight).filter((n) => !webOnly.includes(n));
  assert.ok(colors.length > 40);
  assert.deepEqual(colors.map(camel).sort(), Object.keys(light).sort());
});
