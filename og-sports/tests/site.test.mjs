import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { startServer } from '../scripts/serve.mjs';

// v7 (19.12.2026, docs/V7_FILM.md): a scroll-driven film in a box (film.js, three.js r170); every word stays DOM text.
// v6 (19.12.2026, docs/V6_HOLOBOX.md): the screen is the front wall of a box; the v5 world floats inside it.
// v5 (17.12.2026, docs/V5_KONZEPT.md): a world to discover. These tests pin the concept, the honesty rules
// (labels, statuses, credits) and the brand rules (one family, brand-kit marks), not the old temple layout.
const root = new URL('../', import.meta.url);
const html = await readFile(new URL('site/index.html', root), 'utf8');
const js = await readFile(new URL('site/script.js', root), 'utf8');
const css = await readFile(new URL('site/styles.css', root), 'utf8');
const originals = JSON.parse(await readFile(new URL('tests/original-assets.json', root), 'utf8'));
const main = html.split('<main id="main">')[1].split('</main>')[0];
const section = id => main.split(`id="${id}"`)[1].split('</section>')[0];

test('original brand assets stay byte-identical', async () => {
  for (const [name, expected] of Object.entries(originals)) {
    const bytes = await readFile(new URL(`site/assets/${name}`, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, name);
  }
  assert.match(html, /class="brand"[^>]*><img[^>]+src="assets\/og-sports-white\.svg"/, 'header logo from the kit (white on the dark box)');
});

test('v7: the film opens with the logo and the claim; the stage behind it is decoration only', () => {
  const start = section('start');
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(start, /<h1[^>]*>.*Original Grind\. Own Greatness\./s, 'the claim from the brand kit (IDENTITAET.md, Signatur)');
  assert.match(start, /Wir verbinden Sport\./);
  assert.match(html, /<div aria-hidden="true" class="stage">.*<canvas id="film-canvas"><\/canvas><\/div>/s, 'the WebGL stage is aria-hidden');
  assert.match(html, /class="poster"[^>]*fetchpriority="high"/, 'the poster is the first paint');
  assert.doesNotMatch(main, /<video|<canvas/, 'no video; the canvas sits outside main');
});

test('the scenes follow the film order, each with its words in the DOM', () => {
  const order = Array.from(main.matchAll(/<section [^>]*id="([a-z]+)"/g), m => m[1]);
  assert.deepEqual(order, ['start', 'laufen', 'event', 'sportler', 'verbindung', 'welt', 'kontakt']);
  for (const id of ['start', 'laufen', 'event', 'sportler', 'verbindung']) {
    assert.match(section(id), /data-film="title"/, id + ' title');
    assert.match(section(id), /data-film="text"/, id + ' text');
  }
  assert.match(section('laufen'), /FASTR ist unser Sprint-Club in Wien/);
  for (const line of ['die richtigen menschen', 'die richtigen marken', 'die richtigen sportler']) assert.ok(section('verbindung').toLowerCase().includes(line), line);
  assert.match(section('verbindung'), /darüber hinaus/);
  assert.match(js, /import\('\.\/film\.js'\)/, 'the 3D code loads only on demand');
});

test('every image carries a visible label next to it', () => {
  const figures = main.split('<figure').slice(1).map(f => f.split('</figure>')[0]);
  const shown = [];
  for (const figure of figures) {
    const src = figure.match(/<img\b[^>]+src="assets\/([^"]+\.(?:webp|jpg))"/)?.[1];
    if (!src) continue;
    shown.push(src);
    assert.match(figure, /<figcaption[^>]*>[^<]*(Unsplash|Pexels|Eigene Aufnahme|KI-Visualisierung|Produktvisualisierung|3D-Szene · eigene Darstellung)/, `${src} needs a visible label`);
  }
  assert.deepEqual(shown, ['v7/scene-0-1440.webp', 'v7/scene-1-1440.webp', 'v7/scene-2-1440.webp', 'v7/scene-3-1440.webp', 'v7/scene-4-1440.webp', 'pillar-meet.webp', 'practice-start.webp', 'responsive/hoodie-black-800.webp', 'stick-lime.jpg', 'meet-night.webp']);
  assert.equal((main.match(/<img\b/g) || []).length, shown.length, 'no unlabelled image outside a figure');
});

test('own footage keeps its real place and date, stock never poses as ours, the 3D is declared', () => {
  assert.match(section('welt'), /Eigene Aufnahme · Lauf in Wien, 25\.10\.2026/);
  assert.match(main, /Symbolbild · Thomas Ronveaux \/ Pexels/);
  assert.match(main, /Symbolbild · Fitsum Admasu \/ Unsplash/);
  const notes = html.split('id="notes-dialog"')[1].split('</dialog>')[0];
  assert.match(notes, /weder unser Team noch unsere Veranstaltungen/);
  assert.match(notes, /eigene 3D-Darstellung, keine Fotografie/);
  for (const credit of ['Thomas Ronveaux', 'Fitsum Admasu']) assert.ok(notes.includes(credit), credit);
});

test('responsive images never upscale and use srcset, sizes and lazy loading', async () => {
  const manifest = JSON.parse(await readFile(new URL('docs/responsive-assets.json', root), 'utf8'));
  for (const [tag] of main.matchAll(/<img\b[^>]*>/g)) {
    const src = tag.match(/\bsrc="([^"]+)"/)[1];
    assert.match(tag, /width="\d+"/); assert.match(tag, /height="\d+"/);
    assert.match(tag, /loading="lazy"/);
    if (src.endsWith('.svg') || src.includes('stick-')) continue;
    assert.match(tag, /sizes="[^"]+"/);
    for (const [, file, w] of tag.match(/srcset="([^"]+)"/)[1].matchAll(/(\S+) (\d+)w/g)) {
      const bytes = await readFile(new URL('site/' + file, root));
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', file);
      const entry = Object.values(manifest).flatMap(e => [...(e.variants || []), ...(e.mobile || [])]).find(v => v.file === file);
      if (entry) assert.equal(entry.width, Number(w), `${file} declares its real width`);
    }
  }
});

test('the projects are part of the world, with honest statuses and their links', () => {
  const world = section('welt');
  const keys = Array.from(world.matchAll(/<details class="entry-row" data-key="([a-z]+)"/g), m => m[1]);
  assert.deepEqual(keys, ['fastr', 'challenge', 'apparel', 'stick', 'live']);
  for (const status of ['Challenge-Konzept', 'Pre-Order unverbindlich', 'noch kein Termin', 'Prototyp, kein Serienprodukt']) assert.ok(world.includes(status), status);
  for (const link of ['https://fastr30.com/merch', 'https://fastr30.com/shop']) assert.ok(world.includes(`href="${link}"`), link);
  assert.doesNotMatch(html + js, /CAD-Entwurf|CAD draft/);
  assert.doesNotMatch(main, /jedes Tempo|egal wie schnell|OG FASTR/, 'FASTR is a sprint club and is called FASTR');
});

test('keeps the seven FASTR30 standards in their fixed order', () => {
  const rules = Array.from(section('welt').split('class="standards"')[1].split('</ol>')[0].matchAll(/<li>([^<]+)<\/li>/g), m => m[1]);
  assert.deepEqual(rules, ['RECOVER', 'OWN YOUR MORNING', 'MOVE', 'READ', 'GET FASTR', 'FUEL', 'REFLECT']);
});

test('the contact flow is labelled as a local draft and sends nothing', () => {
  const contact = section('kontakt');
  assert.match(contact, /Nichts wird versendet oder gespeichert/);
  assert.doesNotMatch(contact, /\baction="/);
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon/);
});

test('browser JavaScript is syntactically valid', () => assert.doesNotThrow(() => new Script(js)));

test('all local artwork referenced by the source exists', async () => {
  const refs = new Set((html + css + js).match(/(?:assets|fonts|icons)\/[A-Za-z0-9_./-]+\.(?:svg|webp|png|jpg|woff2)/g));
  assert.ok(refs.size >= 8);
  for (const file of refs) await access(new URL(`site/${file}`, root));
});

test('German and English travel together', () => {
  const de = (html.match(/data-de="/g) || []).length;
  const en = (html.match(/data-en="/g) || []).length;
  assert.equal(de, en);
  assert.ok(de > 40);
  for (const [tag] of main.matchAll(/<img\b[^>]*>/g)) {
    assert.match(tag, /data-alt-de="[^"]+"/); assert.match(tag, /data-alt-en="[^"]+"/);
  }
});

test('ships one stylesheet with motion preference support', async () => {
  assert.deepEqual(Array.from(html.matchAll(/<link [^>]*rel="stylesheet"[^>]*>/g)).length, 1);
  const files = await readdir(new URL('site/', root));
  assert.deepEqual(files.filter(f => f.endsWith('.css')), ['styles.css']);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(js, /prefers-reduced-motion: reduce/);
});

test('uses only brand-kit colours and keeps lime for FASTR', () => {
  const hexes = new Set(css.match(/#[0-9a-fA-F]{6}\b/g).map(h => h.toLowerCase()));
  for (const h of hexes) assert.ok(['#f0efea', '#e6e5df', '#0a0a0a', '#5e6159', '#6f6592', '#bdb4dc', '#e3ff23'].includes(h), h);
  const limeRules = css.split('}').filter(rule => rule.includes('var(--lime)'));
  for (const rule of limeRules) assert.match(rule, /fastr/, 'lime only on FASTR');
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
  for (const [, target] of html.matchAll(/aria-controls="([^"]+)"/g)) assert.ok(ids.includes(target), target);
  for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(target), target);
});

test('self-hosts only OFL fonts and loads nothing from third parties', async () => {
  assert.doesNotMatch(html + css, /fonts\.(?:googleapis|gstatic)\.com|https?:\/\/[^"')]+\.(?:woff2?|ttf|otf)/);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  const fonts = await readdir(new URL('site/fonts/', root));
  const binaries = fonts.filter(f => /\.(?:woff2?|ttf|otf)$/.test(f));
  assert.deepEqual(binaries.sort(), ['archivo-italic-latin.woff2', 'archivo-var-latin.woff2']); // RC21: one family (Fabi 05.11.)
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
    assert.match(await home.text(), /Wir verbinden Sport/);
    const script = await fetch(`${base}/script.js`); assert.equal(script.status, 200); assert.match(script.headers.get('content-type'), /javascript/);
    const asset = await fetch(`${base}/assets/photo-ritual.webp`); assert.equal(asset.status, 200); assert.equal(asset.headers.get('content-type'), 'image/webp');
    assert.equal((await fetch(`${base}/.git/config`)).status, 403);
    assert.equal((await fetch(`${base}/package.json`)).status, 404);
    assert.equal((await fetch(base, { method: 'POST' })).status, 405);
    assert.equal((await fetch(`${base}/%E0%A4%A`)).status, 400);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
