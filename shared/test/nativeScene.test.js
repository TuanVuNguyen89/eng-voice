import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nativeScene } from '../nativeScene.js';
import { dark, light } from '../tokens.js';

for (const [name, palette] of [
  ['day', light],
  ['night', dark],
]) {
  test(`nativeScene (${name}): plain SVG with the palette's colours`, () => {
    const scene = nativeScene(palette);
    for (const xml of [scene.base, ...scene.clouds.map((c) => c.xml)]) {
      assert.match(xml, /^<svg viewBox="0 0 1440 560"/);
      assert.ok(xml.endsWith('</svg>'));
      assert.doesNotMatch(xml, /var\(|style=|class=|filter|<!--/);
      // every group opened is closed
      assert.equal((xml.match(/<g[\s>]/g) || []).length, (xml.match(/<\/g>/g) || []).length);
    }
    assert.ok(scene.base.includes(`fill="${palette.barn}"`));
    assert.ok(scene.base.includes(`stop-color="${palette.sky1}"`));
    assert.ok(scene.base.includes(`opacity="${palette.starOp}"`));
  });
}

test('nativeScene cuts out the four clouds, two of them slow', () => {
  const { base, clouds } = nativeScene(light);
  assert.equal(clouds.length, 4);
  assert.equal(clouds.filter((c) => c.slow).length, 2);
  assert.ok(clouds.every((c) => c.xml.includes(`fill="${light.cloud}"`)));
  assert.ok(!base.includes(`fill="${light.cloudShade}"`));
});
