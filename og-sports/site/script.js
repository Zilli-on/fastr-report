/* OG SPORTS v12 — progressive enhancement only. Without JS all words, the logo and the legal notice stay visible. */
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

  /* v12 — the lava lamp (lava.js, own WebGL 2 code). It loads after the page, so the SVG mark and the words are the first
     paint. Reduced motion or no WebGL 2: every section shows its own rendered still, and lava.js is never loaded. */
  function stills() {
    root.classList.remove('lava-on'); root.classList.add('stills');
    for (const el of document.querySelectorAll('.still:empty')) {
      const base = `assets/v12/${el.dataset.still}`, source = document.createElement('source'), img = new Image();
      source.media = '(max-aspect-ratio: 1/1)'; source.srcset = `${base}-phone.webp`;
      img.alt = ''; img.decoding = 'async'; img.loading = 'lazy'; el.append(source, img); img.src = `${base}.webp`;
    }
  }
  const webgl2 = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (reduced.matches || !webgl2) stills();
  else {
    const mark = document.querySelector('.hero .mark-img');
    const boot = () => import('./lava.js').then(m => {
      const on = m.start({
        canvas: document.getElementById('lava-canvas'), solids: [...document.querySelectorAll('[data-solid]')],
        scenes: [...document.querySelectorAll('[data-lava]')].map(el => ({ el, kind: el.dataset.lava, mark: el.querySelector('.mark-img') })),
        onFirst: () => root.classList.add('lava-on'), onLost: stills, capture: /[?&]capture\b/.test(location.search)
      });
      if (!on) stills();
    }).catch(error => { console.warn('OG SPORTS lava unavailable, stills shown', error); stills(); });
    const ready = () => mark.decode().catch(() => {}).then(() => setTimeout(boot, 0));
    if (document.readyState === 'complete') ready(); else addEventListener('load', ready, { once: true });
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
