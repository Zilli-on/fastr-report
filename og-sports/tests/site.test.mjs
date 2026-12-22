import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { startServer } from '../scripts/serve.mjs';

// v11 (22.12.2026, docs/V11_LIQUID.md): the mark is a rendered liquid-logo film over the v10 universe.
// v9 (21.12.2026, docs/V9_MERCURY.md): one screen, the OG SPORTS mark very large as a floating mercury body
// (mercury.js, own WebGL 2 raymarching) in a dark universe; a quiet claim and a small footer (contact draft, legal
// notice). These tests pin the structure, the logo origin, the fallbacks and the honesty rules. v7/v8 files
// (film.js, liquid.js) may stay in the repo but are no longer loaded.
const root = new URL('../', import.meta.url);
const html = await readFile(new URL('site/index.html', root), 'utf8');
const js = await readFile(new URL('site/script.js', root), 'utf8');
const liquid = await readFile(new URL('site/mercury.js', root), 'utf8');
const css = await readFile(new URL('site/styles.css', root), 'utf8');
const originals = JSON.parse(await readFile(new URL('tests/original-assets.json', root), 'utf8'));
const main = html.split('<main id="main">')[1].split('</main>')[0];

test('original brand assets stay byte-identical', async () => {
  for (const [name, expected] of Object.entries(originals)) {
    const bytes = await readFile(new URL(`site/assets/${name}`, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, name);
  }
});

test('v9: the only image is the official white wordmark, inside the single h1, and it is the first paint', () => {
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  const h1 = main.split('<h1')[1].split('</h1>')[0];
  assert.match(h1, /<img alt="OG SPORTS" class="mark-img"[^>]*fetchpriority="high"[^>]*src="assets\/og-sports-white\.svg"/);
  assert.equal((main.match(/<img\b/g) || []).length, 1, 'nothing but the mark');
  assert.doesNotMatch(html + js, /film\.js|liquid\.js|stick-viewer|<video/, 'v7 film, v8 liquid and viewers are not loaded');
  assert.match(main, />Own Greatness\.</, 'one line only (Fabi 22.12.2026)');
  assert.doesNotMatch(html, /Original Grind/i, 'no second claim anywhere on the page');
});

test('the canvas is decoration only and the effect loads on demand', () => {
  assert.match(html, /<div aria-hidden="true" class="stage"><canvas id="liquid-canvas"><\/canvas><\/div>/);
  assert.doesNotMatch(main, /<canvas/);
  assert.match(js, /import\('\.\/mercury\.js'\)/);
  assert.match(js, /still: true, body: false/, 'v11: mercury.js draws only the still universe; the film draws the mark');
  assert.match(js, /getContext\('webgl2'\)/, 'without WebGL 2 the SVG stays');
  assert.match(liquid, /img\.currentSrc \|\| img\.src/, 'the mercury mark is built from the same SVG, never redrawn');
  assert.match(liquid, /neutral\(on = true\)/, 'the capture hook can hold the neutral, frontal pose (silhouette = SVG)');
  assert.doesNotMatch(liquid, /\bimport\b.*from/, 'no library');
});

test('the logo stays black/white: no lavender or lime near the mark', () => {
  assert.doesNotMatch(liquid, /#[0-9a-f]{3,6}\b/i, 'the shader has no brand colour');
  // the metal itself is grey: every colour constant in the reflection is (nearly) neutral, within 6 %
  const env = liquid.split('vec3 env(')[1].split('\n}')[0];
  for (const [, a, b, c] of env.matchAll(/vec3\((\.?\d*\.?\d+), (\.?\d*\.?\d+), (\.?\d*\.?\d+)\)/g)) {
    const v = [a, b, c].map(Number); assert.ok(Math.max(...v) / Math.min(...v) < 1.06, `neutral metal ${v}`);
  }
  assert.doesNotMatch(css, /--lime|e3ff23/i);
});

test('the footer reaches contact and the legal notice; the legal notice stays reachable without JavaScript', () => {
  const footer = html.split('<footer')[1].split('</footer>')[0];
  assert.match(footer, /data-dialog="contact-dialog"/);
  assert.match(footer, /data-dialog="imprint-dialog"/);
  assert.match(footer, /© 2026 OG Sports GmbH · Wien/);
  assert.match(css, /html:not\(\.js\) #imprint-dialog \{ display: block;/);
});

test('the contact flow is labelled as a local draft and sends nothing', () => {
  const contact = html.split('id="contact-dialog"')[1].split('</dialog>')[0];
  assert.match(contact, /Nichts wird versendet oder gespeichert/);
  assert.doesNotMatch(contact, /\baction="/);
  assert.doesNotMatch(js + liquid, /fetch\(|XMLHttpRequest|sendBeacon/);
});

test('browser JavaScript is syntactically valid', () => {
  assert.doesNotThrow(() => new Script(js));
  assert.doesNotThrow(() => new Script(liquid.replace(/^export /m, ''), { filename: 'mercury.js' }));
});

test('v11: the liquid-logo film is muted, inline, has a still for reduced motion, and the phone cut stays under 3 MB', async () => {
  assert.match(html, /<span aria-hidden="true" class="film"><\/span><\/h1>/);
  assert.match(js, /v\.muted = true/); assert.match(js, /playsinline/);
  assert.match(js, /if \(reduced\.matches\) still\(\)/, 'reduced motion: one still image, no video');
  assert.match(css, /mix-blend-mode: screen/);
  let phone = 0;
  for (const cut of ['1080', 'sq']) {
    for (const name of ['intro', 'loop']) for (const ext of ['webm', 'mp4']) {
      const bytes = await readFile(new URL(`site/assets/v11/og-liquid-${name}-${cut}.${ext}`, root));
      if (cut === 'sq' && ext === 'webm') phone += bytes.length;
    }
    await access(new URL(`site/assets/v11/og-liquid-still-${cut}.jpg`, root));
  }
  assert.ok(phone < 3e6, `phone film ${phone} bytes`);
});

test('all local artwork referenced by the source exists', async () => {
  const refs = new Set((html + css + js).match(/(?:assets|fonts|icons)\/[A-Za-z0-9_./-]+\.(?:svg|webp|png|jpg|woff2)/g));
  assert.ok(refs.size >= 4);
  for (const file of refs) await access(new URL(`site/${file}`, root));
});

test('German and English travel together', () => {
  const de = (html.match(/data-de="/g) || []).length;
  const en = (html.match(/data-en="/g) || []).length;
  assert.equal(de, en);
  assert.ok(de > 20);
});

test('ships one stylesheet with motion preference support', async () => {
  assert.deepEqual(Array.from(html.matchAll(/<link [^>]*rel="stylesheet"[^>]*>/g)).length, 1);
  const files = await readdir(new URL('site/', root));
  assert.deepEqual(files.filter(f => f.endsWith('.css')), ['styles.css']);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(js, /prefers-reduced-motion: reduce/);
});

test('uses only brand-kit colours', () => {
  const hexes = new Set(css.match(/#[0-9a-fA-F]{6}\b/g).map(h => h.toLowerCase()));
  for (const h of hexes) assert.ok(['#f0efea', '#0a0a0a', '#5e6159', '#bdb4dc'].includes(h), h);
});

test('retains preview indexing restrictions', async () => {
  assert.match(html, /noindex,nofollow,noarchive/);
  const robots = await readFile(new URL('site/robots.txt', root), 'utf8');
  assert.match(robots, /Disallow: \//);
});

test('keeps an accessible page outline and unique static IDs', () => {
  const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), m => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  assert.match(html, /class="skip"/);
  for (const [, label] of html.matchAll(/aria-labelledby="([^"]+)"/g)) assert.ok(ids.includes(label), label);
  for (const [, target] of html.matchAll(/data-dialog="([^"]+)"/g)) assert.ok(ids.includes(target), target);
  for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(target), target);
});

test('self-hosts only OFL fonts and loads nothing from third parties', async () => {
  assert.doesNotMatch(html + css, /fonts\.(?:googleapis|gstatic)\.com|https?:\/\/[^"')]+\.(?:woff2?|ttf|otf)/);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  assert.doesNotMatch(liquid, /https?:\/\//);
  const fonts = await readdir(new URL('site/fonts/', root));
  const binaries = fonts.filter(f => /\.(?:woff2?|ttf|otf)$/.test(f));
  assert.deepEqual(binaries.sort(), ['archivo-italic-latin.woff2', 'archivo-var-latin.woff2']);
  const licence = await readFile(new URL('site/fonts/OFL-Archivo.txt', root), 'utf8');
  assert.match(licence, /SIL Open Font License, Version 1\.1/);
  for (const file of binaries) assert.ok(css.includes(`fonts/${file}`), file);
  assert.doesNotMatch(css, /font-family:(?!\s*(?:'Archivo'|var\(--sans\)|inherit))/, 'one family');
});

test('serves the site with correct MIME types without exposing repo files', async () => {
  const server = await startServer({ port: 0 });
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const home = await fetch(base); assert.equal(home.status, 200); assert.match(home.headers.get('content-type'), /text\/html/);
    assert.match(await home.text(), />Own Greatness\.</);
    const script = await fetch(`${base}/mercury.js`); assert.equal(script.status, 200); assert.match(script.headers.get('content-type'), /javascript/);
    const asset = await fetch(`${base}/assets/og-sports-white.svg`); assert.equal(asset.status, 200); assert.match(asset.headers.get('content-type'), /image\/svg\+xml/);
    assert.equal((await fetch(`${base}/.git/config`)).status, 403);
    assert.equal((await fetch(`${base}/package.json`)).status, 404);
    assert.equal((await fetch(base, { method: 'POST' })).status, 405);
    assert.equal((await fetch(`${base}/%E0%A4%A`)).status, 400);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
