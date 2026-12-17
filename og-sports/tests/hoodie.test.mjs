import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = p => readFile(new URL(p, root), 'utf8');

test('hoodie colours have source-sized WebPs and no retired shop renders', async () => {
  const html = await read('site/index.html');
  const manifest = JSON.parse(await read('docs/responsive-assets.json'));
  // v5: the page shows the black hoodie only; the six colour masters stay recorded and source-sized
  for (const color of ['black', 'butter-yellow', 'cherry-red', 'cobalt-blue', 'emerald-green', 'lavender']) {
    const entry = manifest[`assets/responsive/hoodie-${color}-800.webp`];
    assert.deepEqual(entry.source_pixels, [1792, 2240]);
    assert.ok(entry.source.includes('higgsfield-hoodies'));
    assert.deepEqual(entry.variants.map(v => v.width), [480, 800, 1200, 1600, 1792]);
  }
  for (const dir of ['site/assets/', 'site/assets/responsive/']) {
    assert.ok((await readdir(new URL(dir, root))).every(n => !n.startsWith('merch-')));
  }
  for (const file of ['site/index.html', 'docs/responsive-assets.json', 'docs/asset_manifest.json', 'tests/original-assets.json']) {
    assert.doesNotMatch(await read(file), /merch-0[1-6]-/);
  }
  assert.match(html, /KI-Visualisierung/);
  assert.match(html, /Earned\.(?:<br\/>| )Not given\./);
  assert.match(html, /href="https:\/\/fastr30.com\/merch"/);
});
