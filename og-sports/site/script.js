/* OG SPORTS v14 — progressive enhancement only. Without JS all words, the logo and the legal notice stay visible. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('js');
  if (!reduced.matches) root.classList.add('motion');

  /* Language: every translatable node carries data-de / data-en (labels and alt texts likewise). */
  let lang = 'de';
  const languageButton = document.querySelector('.language');
  function translate(next) {
    lang = next;
    root.lang = next;
    for (const el of document.querySelectorAll('[data-de]')) el.textContent = el.dataset[next];
    for (const el of document.querySelectorAll('[data-label-de]')) el.setAttribute('aria-label', el.dataset['label' + (next === 'de' ? 'De' : 'En')]);
    for (const el of document.querySelectorAll('[data-alt-de]')) el.alt = el.dataset['alt' + (next === 'de' ? 'De' : 'En')];
    languageButton.querySelector('.lang-de').classList.toggle('active', next === 'de');
    languageButton.querySelector('.lang-en').classList.toggle('active', next === 'en');
    languageButton.setAttribute('aria-label', next === 'de' ? 'Switch to English' : 'Auf Deutsch wechseln');
    document.dispatchEvent(new CustomEvent('og:lang', { detail: next }));
  }
  languageButton.addEventListener('click', () => translate(lang === 'de' ? 'en' : 'de'));

  /* v14 — the liquid silver logo (lava.js, own WebGL 2 code) and the FASTR comet as the pointer (comet.js). They load after the
     page, so the SVG mark and the words are the first paint. Reduced motion or no WebGL 2: a rendered still of the same logo
     takes its place, the normal mouse pointer stays, and neither file is ever loaded. */
  const mark = document.querySelector('.hero .mark-img');
  function stills() {
    root.classList.remove('lava-on');
    if (document.querySelector('.still')) return;
    for (const el of document.querySelectorAll('.hero .mark, .you .mark')) {
      const img = new Image(); img.alt = ''; img.className = 'still'; img.decoding = 'async';
      img.onload = () => root.classList.add('stills'); img.src = 'assets/v14/logo.webp'; el.append(img);
    }
  }
  const webgl2 = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (reduced.matches || !webgl2) stills();
  else {
    const wait = ms => new Promise(done => setTimeout(done, ms)), capture = /[?&]capture\b/.test(location.search);
    let begun = false, pointer = null;
    const boot = m => {
      if (begun) return; begun = true;
      const on = m.start({
        canvas: document.getElementById('lava-canvas'), logo: mark, solids: [...document.querySelectorAll('[data-solid]')],
        scenes: [...document.querySelectorAll('[data-lava]')].map(el => ({ el, kind: el.dataset.lava, mark: el.querySelector('.mark') })),
        onFirst: () => root.classList.add('lava-on'), onLost: stills, capture,
        onGuide: (x, y) => { if (x == null) pointer?.off(); else pointer?.move(x, y); }
      });
      if (!on) { stills(); return; }
      import('./comet.js').then(c => { pointer = c.comet({ capture }); }).catch(error => console.warn('OG SPORTS comet unavailable, normal pointer', error));
    };
    const failed = error => { console.warn('OG SPORTS lava unavailable, still shown', error); stills(); };
    /* nothing here may wait forever: a hanging image, load event or file gets a second chance, then the still takes over */
    const loaded = new Promise(done => { if (document.readyState === 'complete') done(); else addEventListener('load', done, { once: true }); });
    Promise.race([loaded, wait(3000)]).then(() => Promise.race([mark.decode().catch(() => {}), wait(1000)])).then(() => {
      import('./lava.js').then(boot).catch(failed);
      wait(2500).then(() => { if (!begun) import('./lava.js?again').then(boot).catch(() => {}); });
    });
    wait(6500).then(() => { if (!root.classList.contains('lava-on')) stills(); });
  }

  /* Dialogs: contact (local draft) and legal notice. */
  const openers = new WeakMap();
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const opener = target.closest('[data-dialog]');
    if (opener) {
      const dialog = document.getElementById(opener.dataset.dialog);
      openers.set(dialog, opener);
      dialog.showModal();
      return;
    }
    if (target.closest('[data-close]')) target.closest('dialog').close();
  });
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('close', () => openers.get(dialog)?.focus());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  }

  /* Contact: a local draft only. Nothing is sent or stored. */
  const form = document.getElementById('contact-form');
  const result = form.querySelector('.contact-result');
  const fallback = document.getElementById('draft-fallback');
  const kinds = { de: { athlete: 'Sportler', brand: 'Marke', community: 'Dabei sein' }, en: { athlete: 'Athlete', brand: 'Brand', community: 'Join in' } };
  let draft = '';
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    draft = `OG SPORTS — ${kinds[lang][data.get('type')] || ''}\n${data.get('name')}\n\n${data.get('message')}`;
    result.hidden = false;
    fallback.hidden = true;
  });
  document.getElementById('copy-draft').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(draft); }
    catch { fallback.value = draft; fallback.hidden = false; fallback.select(); }
  });
})();
