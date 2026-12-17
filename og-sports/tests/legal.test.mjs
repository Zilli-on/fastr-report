import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const html = await readFile(new URL('site/index.html', root), 'utf8');
const sha = async rel => createHash('sha256').update(await readFile(new URL(rel, root))).digest('hex');

// Brand kit app icons, byte for byte (00_OG-SPORTS-Brand-Kit/MANIFEST.csv)
const KIT_ICONS = {
  'site/icons/og-app.svg': '719722ff0fd5229d48bd7e8d7bb4dc7740d0dbec6783b0b23ce0123cc42bf20c',
  'site/icons/og-app-192.png': '6cabf4d1636c8c2fe787d4b9609a1c30b50610e2337b315e428f52152c757721',
  'site/icons/og-app-512.png': 'e1b10152c69d2a16c19edc0d681d8cb8c903820622ed506f2af8189429a2c376',
  'site/icons/og-maskable-512.png': 'e1b10152c69d2a16c19edc0d681d8cb8c903820622ed506f2af8189429a2c376',
  'site/icons/apple-touch-icon.png': '364f04d742cd9b587f167442e4f33984f8466c6d2a88a5223a3096d62d7596b2',
};

test('favicon and app icons are the brand kit originals', async () => {
  for (const [rel, expected] of Object.entries(KIT_ICONS)) assert.equal(await sha(rel), expected, rel);
  assert.match(html, /rel="icon"[^>]*|href="favicon\.ico"/);
  assert.match(html, /href="site\.webmanifest" rel="manifest"/);
  const manifest = JSON.parse(await readFile(new URL('site/site.webmanifest', root), 'utf8'));
  for (const icon of manifest.icons) await readFile(new URL('site/' + icon.src, root));
});

test('legal notice carries only documented company facts', () => {
  const imprint = html.split('id="imprint-dialog"')[1].split('</dialog>')[0];
  for (const fact of ['OG Sports GmbH', 'Wollzeile 22/12, 1010 Wien', 'Fabien Damböck', 'Sportveranstaltungen', 'FN 694755 z, Handelsgericht Wien']) {
    assert.ok(imprint.includes(fact), fact);
  }
  assert.match(imprint, /FN 694755 z, Handelsgericht Wien/, 'register number from the court extract of 16.12.2026');
  assert.doesNotMatch(imprint, /ATU\d|geb\.|1998|Wiesenfeld|Garai/, 'no invented VAT number, no private data');
  assert.match(html, /data-dialog="imprint-dialog"/);
});
