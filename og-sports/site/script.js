/* OG SPORTS v5 — progressive enhancement only. Without JS every station, text and image stays readable. */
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
  }
  languageButton.addEventListener('click', () => translate(lang === 'de' ? 'en' : 'de'));

  /* Reveal once on scroll. */
  const revealed = document.querySelectorAll('[data-reveal]');
  if (!reduced.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
    }, { rootMargin: '0px 0px -12% 0px' });
    revealed.forEach(el => io.observe(el));
  } else revealed.forEach(el => el.classList.add('is-in'));

  /* The connection: one point active, the lavender line reaches it. */
  const nodes = document.querySelector('[data-nodes]');
  const buttons = [...nodes.querySelectorAll('.node-button')];
  function activate(button) {
    for (const b of buttons) {
      const on = b === button;
      b.setAttribute('aria-expanded', String(on));
      document.getElementById(b.getAttribute('aria-controls')).classList.toggle('is-active', on);
    }
    const dot = button.querySelector('.node-dot').getBoundingClientRect();
    const box = nodes.getBoundingClientRect();
    nodes.style.setProperty('--reach', Math.round(dot.left + dot.width / 2 - box.left) + 'px');
    nodes.style.setProperty('--reach-y', Math.round(dot.top + dot.height / 2 - box.top) + 'px');
  }
  buttons.forEach(b => b.addEventListener('click', () => activate(b)));
  activate(buttons[0]);
  addEventListener('resize', () => activate(buttons.find(b => b.getAttribute('aria-expanded') === 'true')));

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
