import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { startServer } from '../scripts/serve.mjs';

// v16 (24.12.2026, docs/V16_ANKER.md): one fixed page, nothing scrolls, the logo is anchored in the middle, the other texts are layers one tap away.
// v15 (24.12.2026, docs/V15_SCHNITT.md): the pointer is the right FASTR icon (head with two tails), cuts are a smooth field, SPORTS stands still.
// v14 (24.12.2026, docs/V14_SILBER_KOMET.md): v13 in liquid silver, the pointer is the FASTR comet (comet.js).
// v13 (24.12.2026, docs/V13_LOGO.md): the official OG SPORTS mark itself is the lava. lava.js (own particle fluid + WebGL 2)
// keeps it as the resting shape; the claim under it is plain text. These tests pin the structure, the logo origin, the
// fallbacks and the honesty rules. v7-v12 assets stay in the repo but are not loaded.
const root = new URL('../', import.meta.url);
const html = await readFile(new URL('site/index.html', root), 'utf8');
const js = await readFile(new URL('site/script.js', root), 'utf8');
const lava = await readFile(new URL('site/lava.js', root), 'utf8');
const comet = await readFile(new URL('site/comet.js', root), 'utf8');
const css = await readFile(new URL('site/styles.css', root), 'utf8');
const originals = JSON.parse(await readFile(new URL('tests/original-assets.json', root), 'utf8'));
const main = html.split('id="main">')[1].split('</main>')[0];
const layer = id => html.split(`id="${id}">`)[1].split('</dialog>')[0];

test('original brand assets stay byte-identical', async () => {
  for (const [name, expected] of Object.entries(originals)) {
    const bytes = await readFile(new URL(`site/assets/${name}`, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, name);
  }
});

test('v13: one h1 with the official logo as first paint and the claim as plain text under it', () => {
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  const h1 = html.split('<h1')[1].split('</h1>')[0];
  assert.match(h1, /<img alt="OG SPORTS" class="mark-img"[^>]*fetchpriority="high"[^>]*src="assets\/og-sports-white\.svg"/);
  assert.match(h1, /<\/span> <span class="claim"[^>]*>Own Greatness\.<\/span>$/, 'after the mark, outside of it: never liquid');
  assert.doesNotMatch(lava, /Greatness/);
  for (const [img] of html.matchAll(/<img\b[^>]*>/g)) assert.match(img, /src="assets\/og-(?:mark|sports)-white\.svg"/, 'only official logo files');
  assert.doesNotMatch(html + js, /film\.js|film-warp|liquid\.js|mercury\.js|stick-viewer|<video/, 'v7-v11 effects are not loaded');
  assert.doesNotMatch(html, /Original Grind/i, 'no second claim anywhere on the page');
});

test('v16: one fixed page that cannot scroll, the mark in the exact middle', () => {
  assert.match(css, /\.js, \.js body \{ overflow: hidden; overscroll-behavior: none; touch-action: pinch-zoom; \}/, 'no scrolling, two fingers may zoom');
  assert.match(css, /\.js body \{ position: fixed; inset: 0;[^}]*user-select: none;[^}]*-webkit-touch-callout: none;/);
  assert.match(css, /\.js \.hero \.mark \{ position: absolute; left: 50%; top: 50%; transform: translate\(-50%, -50%\); \}/);
  assert.doesNotMatch(css + js, /[^r]scroll-behavior|min-height: 100svh/);
  assert.match(js, /addEventListener\('touchmove'[^\n]+preventDefault\(\); \}, \{ passive: false \}\);/);
  assert.doesNotMatch(html, /maximum-scale|user-scalable/, 'zoom stays possible');
});

test('v17: the mark melts under a hand and always comes home; page, pose and words stay where they are', () => {
  assert.doesNotMatch(lava, /nudge|pose\.|getBoundingClientRect\(\); return r\.top/, 'nothing from the scrolling story is left');
  assert.equal((lava.match(/turned\(M, /g) || []).length, 1, 'the inclination is set once and never changes');
  assert.match(lava, /turned\(LM, sway\[0\], sway\[1\]\)/, 'only the studio light turns');
  assert.match(lava, /x\.set\(hx\); y\.set\(hy\);/, 'at rest every grain sits exactly on its seat in the mark');
  assert.match(lava, /at\('\.site-header'\), f = at\('\.footer'\), c = at\('\.claim'\)/, 'the metal keeps clear of the words');
});

test('v17: the comet is 25 to 30 % smaller than in v16 (15 and 12.5 px)', () => {
  const [, touch, mouse] = comet.match(/at\.touch \? ([\d.]+) : ([\d.]+)\)/).map(Number);
  for (const [now, before] of [[touch, 15], [mouse, 12.5]]) assert.ok(now / before >= .70 && now / before <= .75, `${now}`);
});

test('v16: every text of the old sections is still there, word for word, one tap away', async () => {
  const pairs = JSON.parse(await readFile(new URL('tests/texts-v15.json', root), 'utf8')); assert.ok(pairs.length > 30);
  for (const [de, en] of pairs) assert.ok(html.includes(`data-de="${de}" data-en="${en}"`), de);
  const footer = html.split('<footer')[1].split('</footer>')[0];
  for (const id of ['about-dialog', 'fastr-dialog', 'athletes-dialog', 'contact-dialog', 'imprint-dialog']) {
    assert.ok(footer.includes(`data-dialog="${id}"`), id); assert.match(layer(id), /data-close=""/, id);
  }
  assert.match(layer('about-dialog'), /Die richtigen Menschen,.*die richtigen Marken,.*die richtigen Sportler\..*Aus Wien/s);
  assert.match(layer('fastr-dialog'), /Wir laufen schnell\..*Und zusammen\..*Sprint-Club.*Mitlaufen/s);
  assert.match(layer('athletes-dialog'), /Gesehen werden\..*Wir stehen hinter/s);
});

test('the canvas is decoration only and the effect loads on demand', () => {
  assert.match(html, /<div aria-hidden="true" class="stage"><canvas id="lava-canvas"><\/canvas><\/div>/);
  assert.doesNotMatch(main, /<canvas/);
  assert.match(js, /import\('\.\/lava\.js'\)/);
  assert.doesNotMatch(html, /<script[^>]+lava\.js/);
  assert.match(lava, /cx\.drawImage\(img,/, 'the mark is read from the official <img>, never redrawn');
  assert.doesNotMatch(lava, /\bimport\b.*from/, 'no library');
});

test('reduced motion and no WebGL 2 get a rendered still, the normal pointer, and never load lava.js or comet.js', async () => {
  assert.match(js, /if \(reduced\.matches \|\| !webgl2\) stills\(\);\n  else \{/);
  assert.match(js, /onLost: stills/, 'a lost context falls back to the still');
  const bytes = await readFile(new URL('site/assets/v16/logo.webp', root)); assert.ok(bytes.length < 120e3, `${bytes.length}`);
  assert.match(css, /\.js \.claim \{ position: absolute; z-index: 1;/, 'the still reaches over the claim, the words stay in front');
});

test('the mass is neutral silver and lime belongs to FASTR only', () => {
  assert.match(css, /--lime: #e3ff23/);
  assert.deepEqual([...css.matchAll(/([^\n{}]*)\{[^{}]*var\(--lime\)/g)].map(m => m[1].trim()), ['.pill.lime']);
  assert.equal((html.match(/class="pill lime"/g) || []).length, 1);
  assert.ok(layer('fastr-dialog').includes('pill lime'));
  const silver = lava.match(/const vec3 AG = vec3\(([^)]+)\)/)[1].split(',').map(Number); assert.ok(Math.max(...silver) - Math.min(...silver) <= .05, 'no colour in the metal');
  assert.doesNotMatch(lava, /LAV\b|pMid|pHot|violet|lavender/i, 'nothing violet is left'); assert.doesNotMatch(css, /111, 101, 146/);
  for (const line of lava.split('\n')) if (/LIME/.test(line) && !/const vec3/.test(line)) assert.match(line, /hand\.z/, 'lime light only where the FASTR comet is');
});

test('the footer reaches contact and the legal notice; the legal notice stays reachable without JavaScript', () => {
  const footer = html.split('<footer')[1].split('</footer>')[0];
  assert.match(footer, /data-dialog="contact-dialog"/);
  assert.match(footer, /data-dialog="imprint-dialog"/);
  assert.match(footer, /© 2026 OG Sports GmbH · Wien/);
  assert.match(css, /html:not\(\.js\) dialog \{ display: block;/);
});

test('the contact flow is labelled as a local draft and sends nothing', () => {
  const contact = html.split('id="contact-dialog"')[1].split('</dialog>')[0];
  assert.match(contact, /Nichts wird versendet oder gespeichert/);
  assert.doesNotMatch(contact, /\baction="/);
  assert.doesNotMatch(js + lava + comet, /fetch\(|XMLHttpRequest|sendBeacon/);
});

test('v14: the comet replaces the mouse only where it can, text fields keep the text cursor', () => {
  assert.match(js.split('else {')[1], /import\('\.\/comet\.js'\)/, 'only in the branch with motion and WebGL 2');
  assert.match(css, /\.comet-on, \.comet-on \* \{ cursor: none !important; \}/);
  assert.match(css, /\.comet-on :is\(textarea, input:not\(\[type='radio'\]\)\) \{ cursor: text !important; \}/);
  assert.match(css, /\.comet \{[^}]*pointer-events: none;/);
  assert.match(comet, /\(hover: hover\) and \(pointer: fine\)/); assert.match(comet, /aria-hidden/); assert.doesNotMatch(comet, /\bimport\b.*from/);
});

test('v14: nothing waits forever for the mass, the still takes over', () => {
  assert.match(js, /wait\(6500\)\.then\(\(\) => \{ if \(!root\.classList\.contains\('lava-on'\)\) stills\(\); \}\)/);
});

test('browser JavaScript is syntactically valid', () => {
  assert.doesNotThrow(() => new Script(js));
  assert.doesNotThrow(() => new Script(comet.replace(/^export /m, ''), { filename: 'comet.js' }));
  assert.doesNotThrow(() => new Script(lava.replace(/^export /m, ''), { filename: 'lava.js' }));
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
  for (const h of hexes) assert.ok(['#f0efea', '#0a0a0a', '#5e6159', '#bdb4dc', '#e3ff23'].includes(h), h);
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
  assert.doesNotMatch(lava, /https?:\/\//);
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
    const script = await fetch(`${base}/lava.js`); assert.equal(script.status, 200); assert.match(script.headers.get('content-type'), /javascript/);
    const asset = await fetch(`${base}/assets/og-sports-white.svg`); assert.equal(asset.status, 200); assert.match(asset.headers.get('content-type'), /image\/svg\+xml/);
    assert.equal((await fetch(`${base}/.git/config`)).status, 403);
    assert.equal((await fetch(`${base}/package.json`)).status, 404);
    assert.equal((await fetch(base, { method: 'POST' })).status, 405);
    assert.equal((await fetch(`${base}/%E0%A4%A`)).status, 400);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
