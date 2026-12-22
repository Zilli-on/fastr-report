/* OG SPORTS v9 — progressive enhancement only. Without JS the logo (SVG) and the legal notice stay visible. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('js');
  if (!reduced.matches) root.classList.add('motion');

  /* Language: every translatable node carries data-de / data-en (labels and alt texts likewise). */
  let lang = 'de';
  const languageButton = document.querySelector('.footer .language');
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

  /* v9 — the mercury logo (mercury.js, own WebGL 2 code). With reduced motion one still frame, no loop, no pointer;
     without WebGL 2 the SVG logo stays on the CSS universe. Loads after the page, so the SVG is the first paint. */
  /* v11 — the liquid-logo film (own Blender/Cycles render): an intro that pours the mark in, then a seamless 4 s loop
     of the standing mass, both in screen blend over the universe (black = transparent). Phones get a square cut.
     Reduced motion: the last frame as a still. If autoplay is refused, the still; if nothing loads, the SVG. */
  const film = document.querySelector('.film');
  const cut = matchMedia('(max-width: 767px)').matches ? 'sq' : '1080';
  const A = 'assets/v11/og-liquid-';
  const filmOff = () => { root.classList.remove('film-on', 'film-shown'); root.classList.add('film-off'); };
  function still() {
    const im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = `${A}still-${cut}.jpg`; film.append(im);
    im.decode().then(() => root.classList.add('film-on', 'film-shown'), filmOff);
  }
  function clip(name, loop) {
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = loop; v.preload = 'auto'; v.disablePictureInPicture = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.className = name;
    for (const [ext, type] of [['webm', 'video/webm; codecs="vp9"'], ['mp4', 'video/mp4']]) {
      const s = document.createElement('source'); s.src = `${A}${name}-${cut}.${ext}`; s.type = type; v.append(s);
    }
    film.append(v);
    return v;
  }
  if (reduced.matches) still();
  else {
    root.classList.add('film-on');
    const intro = clip('intro', false), loop = clip('loop', true);
    loop.preload = 'none';   // the loop loads only once the intro plays, so it never competes with it on a slow line
    // the standing mass can be pulled (film-warp.js, own WebGL). It is loaded while the intro plays; with it the loop is
    // shown only through the warp canvas (the video element stays the texture), without it the loop plays as it is
    let warp = null;
    intro.addEventListener('playing', () => {
      root.classList.add('film-shown'); loop.preload = 'auto'; loop.load();
      warp = import('./film-warp.js').catch(error => { console.warn('OG SPORTS film warp unavailable, plain loop shown', error); return null; });
    }, { once: true });
    intro.addEventListener('ended', () => {
      loop.play().then(async () => {
        const m = await warp;
        const on = m && m.start({ video: loop, film, mark: document.querySelector('.mark-img') });
        if (on) root.classList.add('film-warp');
        loop.classList.add('on');
        requestAnimationFrame(() => requestAnimationFrame(() => { intro.hidden = true; }));   // the warp has drawn its first frame
      }, () => {});
    }, { once: true });
    intro.addEventListener('error', filmOff, true);
    intro.play().catch(() => { intro.remove(); loop.remove(); still(); });
    setTimeout(() => { if (!root.classList.contains('film-shown')) { intro.remove(); loop.remove(); filmOff(); } }, 7000);   // stalled network: the SVG
  }

  const webgl2 = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (webgl2) {
    const capture = /[?&]capture\b/.test(location.search);
    const boot = () => import('./mercury.js').then(m => m.start({
      img: document.querySelector('.mark-img'), canvas: document.getElementById('liquid-canvas'), still: true, body: false, capture
    })).catch(error => {
      console.warn('OG SPORTS mercury logo unavailable, SVG shown', error);
      root.classList.remove('liquid-live');
    });
    const ready = () => document.querySelector('.mark-img').decode().catch(() => {}).then(() => setTimeout(boot, 0));
    if (document.readyState === 'complete') ready();
    else addEventListener('load', ready, { once: true });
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
