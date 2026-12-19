/* OG SPORTS v6 — progressive enhancement only. Without JS every station, text and image stays readable. */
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

  /* v6 — the box. The screen is its front wall; moving the eye (perspective-origin) with the pointer or the
     phone's tilt approximates head-coupled perspective: look from the right and you see more of the left wall.
     Without input the eye drifts slowly. Scrolling carries the entry world towards you. Reduced motion: still. */
  if (!reduced.matches) {
    const entry = document.getElementById('start');
    let tx = 0, ty = 0, cx = 0, cy = 0, lastInput = -1e9, running = false;
    const aim = (nx, ny) => { tx = nx * innerWidth * 0.24; ty = ny * innerHeight * 0.16; lastInput = performance.now(); wake(); };
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); }, { passive: true });
    document.addEventListener('pointerleave', () => aim(0, 0));
    addEventListener('deviceorientation', e => {
      if (e.gamma == null || e.beta == null) return;
      const clamp = v => Math.max(-0.5, Math.min(0.5, v));
      aim(clamp(e.gamma / 50), clamp((e.beta - 45) / 60));
    }, { passive: true });
    function frame(now) {
      if (document.hidden) { running = false; return; }
      if (now - lastInput > 4000) { const t = now / 1000; tx = Math.sin(t * 0.21) * innerWidth * 0.07; ty = Math.cos(t * 0.17) * innerHeight * 0.05; }
      cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07;
      root.style.setProperty('--hx', cx.toFixed(1) + 'px');
      root.style.setProperty('--hy', cy.toFixed(1) + 'px');
      requestAnimationFrame(frame);
    }
    function wake() { if (!running && !document.hidden) { running = true; requestAnimationFrame(frame); } }
    document.addEventListener('visibilitychange', wake);
    wake();
    let lastP = -1;
    const dolly = () => {
      const p = Math.min(1, Math.max(0, scrollY / innerHeight));
      if (p === lastP) return;
      lastP = p;
      entry.style.setProperty('--dolly', Math.round(p * 560) + 'px');
      entry.style.setProperty('--fade', Math.max(0, 1 - p * 1.35).toFixed(3));
    };
    addEventListener('scroll', dolly, { passive: true });
    dolly();
  }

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
