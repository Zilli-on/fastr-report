/* OG SPORTS v8 — progressive enhancement only. Without JS the logo (SVG) and the legal notice stay visible. */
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

  /* v8 — the liquid logo (liquid.js, own WebGL 2 code). With reduced motion one still frame, no loop, no pointer;
     without WebGL 2 the SVG logo stays on the grain background. Loads after the page, so the SVG is the first paint. */
  const webgl2 = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (webgl2) {
    const capture = /[?&]capture\b/.test(location.search);
    const boot = () => import('./liquid.js').then(m => m.start({
      img: document.querySelector('.mark-img'), canvas: document.getElementById('liquid-canvas'), still: reduced.matches, capture
    })).catch(error => {
      console.warn('OG SPORTS liquid logo unavailable, SVG shown', error);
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
