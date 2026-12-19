/* OG SPORTS v7 — progressive enhancement only. Without JS every scene, text and image stays readable. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('js');
  if (!reduced.matches) root.classList.add('motion');

  /* Language: every translatable node carries data-de / data-en (labels and alt texts likewise). */
  let lang = 'de';
  const languageButton = document.querySelector('.site-header .language');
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

  /* v7 — the film. Only with WebGL 2 and without reduced motion; otherwise the calm version (stills + text).
     The 3D code (film.js + three.js) loads after the page has loaded, so the poster stays the first paint. */
  const webgl2 = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (!reduced.matches && webgl2) {
    root.classList.add('film');
    const cue = () => { if (scrollY > 40) { root.classList.add('film-moved'); removeEventListener('scroll', cue); } };
    addEventListener('scroll', cue, { passive: true });
    const boot = () => import('./film.js').then(m => m.start({ lang: () => lang })).catch(error => {
      console.warn('OG SPORTS film unavailable, calm version shown', error);
      root.classList.remove('film', 'film-live', 'film-past');
    });
    if (document.readyState === 'complete') setTimeout(boot, 0);
    else addEventListener('load', () => setTimeout(boot, 0), { once: true });
  }

  /* Dialogs: legal notice and image credits. */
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
