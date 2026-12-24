/* OG SPORTS v14 — the pointer is the FASTR comet (own 2D canvas code, no library, docs/V14_SILBER_KOMET.md).
   The ring of the mark is the exact pointer position, drawn in the same frame the browser reports it. The flames hang on a rope
   behind it: they follow the way the hand went, stretch with speed and come back to the pose of the mark when it rests. Their tips
   dissolve into drops that stay joined by a neck for a moment (lava lamp), let go, flare up and burn out (flame). */

/* outline of FASTR_Comet_Symbol.webp, traced, never redrawn (IoU 0.99): pairs in units of the head's radius, origin = centre of the
   ring, x along the longest flame. POSE is the angle that flame has in the mark. */
const MARK = [4.91,0,3.76,-.04,1.46,-.08,.72,-.1,.71,-.09,.72,.04,.71,.12,.7,.23,.66,.32,2.08,.5,2.09,.51,1.75,.52,.52,.53,.38,.65,.23,.71,.08,.74,-.03,.74,-.15,.73,-.26,.7,-.36,.65,-.47,.57,-.56,.49,-.62,.41,-.66,.34,-.71,.2,-.74,.08,-.74,-.03,-.73,-.16,-.69,-.29,-.62,-.4,-.52,-.53,-.44,-.59,-.32,-.65,-.22,-.69,-.08,-.71,.06,-.7,.15,-.69,.24,-.66,.38,-.58,1.25,-.52,1.83,-.46,1.86,-.45,1.86,-.44,1.46,-.38,.7,-.25,.68,-.23,3,-.36,4.25,-.44,4.26,-.45,3.1,-.55,2.02,-.63,.94,-.74,.94,-.75,1.74,-.9,1.97,-.94,1.97,-.95,.55,-.96,.02,-.97,-.21,-.95,-.37,-.92,-.54,-.84,-.62,-.79,-.7,-.73,-.8,-.62,-.86,-.54,-.94,-.38,-.99,-.18,-1.01,.03,-1.01,.12,-.99,.23,-.94,.39,-.85,.56,-.73,.71,-.63,.8,-.55,.85,-.46,.91,-.35,.95,-.16,1,.06,1.02,1.81,.93,1.82,.92,1.81,.91,.92,.8,.91,.79,1,.78,1.66,.7,2.37,.63,3.09,.58,3.1,.57,3.09,.57,2.74,.53,2.08,.45,1.39,.34,1.38,.33,1.38,.32,1.8,.28,3.58,.13,4.88,.01];
const POSE = -42.73 * Math.PI / 180;
const TIPS = [[4.9, 0, 1], [4.25, -.44, .85], [3.09, .57, .4], [1.96, -.94, .22], [2.08, .51, .15]];     // the two long tails, then the small flames: [along, across, share of the drops]

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function comet({ capture = false } = {}) {
  /* long edges get points in between, so the flames can bend */
  const pts = []; for (let i = 0; i < MARK.length; i += 2) { const j = (i + 2) % MARK.length, a = MARK[i], b = MARK[i + 1], c = MARK[j], d = MARK[j + 1], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / .3)); for (let k = 0; k < n; k++) pts.push(mix(a, c, k / n), mix(b, d, k / n)); }
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'); if (!g || !canvas.showPopover) return null;
  canvas.className = 'comet'; canvas.setAttribute('aria-hidden', 'true'); canvas.popover = 'manual'; document.body.append(canvas); canvas.showPopover();
  /* an opened dialog lies in the top layer: the comet goes on top of it again */
  new MutationObserver(() => { canvas.hidePopover(); canvas.showPopover(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  let W = 1, H = 1, dpr = 1, dirty = null;
  const size = () => { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); dirty = null; };
  size(); addEventListener('resize', size);

  const JOINTS = 9, rope = Array.from({ length: JOINTS }, () => [0, 0]), drops = [], tips = TIPS.map(() => ({ x: 0, y: 0, due: Math.random(), last: null }));
  const at = { x: 0, y: 0, on: false, touch: false, life: 0, still: 0, vx: 0, vy: 0, px: 0, py: 0, over: 0, dark: 0, press: 0, gust: 0, calm: 0 };
  let time = 0, mode = 'free', paper = false, seen = false;
  const radius = () => (at.touch ? 19 : 14);

  const layRope = a => { for (let i = 0; i < JOINTS; i++) { rope[i][0] = at.x + Math.cos(a) * i * radius() * .62; rope[i][1] = at.y + Math.sin(a) * i * radius() * .62; } };
  function move(x, y, touch = false) {
    at.x = x; at.y = y; at.touch = touch; if (!at.on) { at.on = true; at.px = x; at.py = y; at.vx = at.vy = 0; if (at.life < .05) { layRope(POSE); tips.forEach(t => { t.last = null; }); } seen = false; }
  }
  const off = () => { if (at.on) { at.on = false; burst(at.touch ? 16 : 9); } };
  function burst(n) { const R = radius(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 30 + 90 * Math.random(); drop(at.x + Math.cos(a) * R * .85, at.y + Math.sin(a) * R * .85, Math.cos(a) * v, Math.sin(a) * v - 20, R * (.12 + .16 * Math.random()), .35 + .45 * Math.random()); } }
  function drop(x, y, vx, vy, r, life, prev = null) { if (drops.length > 260) drops.shift(); const d = { x, y, vx, vy, r, life, age: 0, ph: Math.random() * 6.283, prev, size: 0 }; drops.push(d); return d; }

  /* a point of the mark → screen: the head is stiff, everything behind it lies along the rope */
  let stretch = 1, dirs = new Float32Array(JOINTS), R = 14, tail = 1;
  function onto(s, n, out) {
    const f = s > .7 ? smooth((s - .7) / 3.6) : 0;
    if (f) { const v = n * 2.1 + s * 1.15; n += f * (.13 * Math.sin(v - time * 7.3) + .07 * Math.sin(v * 1.9 - time * 12.1 + 1.3)) * (.65 + .8 * at.gust); s += f * (.20 * Math.sin(time * 8.7 + n * 5.1) + .13 * Math.sin(time * 14.3 - n * 3.7)); s = .7 + (s - .7) * stretch * tail; n *= 1 - .18 * f * (stretch - 1); }
    const a0 = dirs[0]; if (s <= .7) { out[0] = at.x + (Math.cos(a0) * s - Math.sin(a0) * n) * R; out[1] = at.y + (Math.sin(a0) * s + Math.cos(a0) * n) * R; return; }
    const q = clamp((s - .7) / .62 / stretch, 0, JOINTS - 1.001), i = q | 0, k = q - i, a = dirs[i] + near(dirs[i], dirs[Math.min(i + 1, JOINTS - 1)]) * k, seg = .62 * stretch * R;
    let x = at.x + Math.cos(a0) * .7 * R, y = at.y + Math.sin(a0) * .7 * R; for (let j = 0; j < i; j++) { const b = dirs[j] + near(dirs[j], dirs[j + 1]) * .5; x += Math.cos(b) * seg; y += Math.sin(b) * seg; }
    const b = dirs[i] + near(dirs[i], a) * .5; x += Math.cos(b) * seg * k; y += Math.sin(b) * seg * k; out[0] = x - Math.sin(a) * n * R; out[1] = y + Math.cos(a) * n * R;
  }

  const o2 = [0, 0];
  function step(dt) {
    time += dt; const k = 1 - Math.exp(-dt * 14), mx = at.x - at.px, my = at.y - at.py; at.vx += (mx / dt - at.vx) * k; at.vy += (my / dt - at.vy) * k; at.px = at.x; at.py = at.y;
    const v = Math.hypot(at.vx, at.vy); at.still = v < 25 ? at.still + dt : 0; at.gust = smooth(v / 900);
    at.life += ((at.on && mode !== 'text' ? 1 : 0) - at.life) * (1 - Math.exp(-dt * (at.on && mode !== 'text' ? 16 : 9))); at.over += ((mode === 'link' ? 1 : 0) - at.over) * (1 - Math.exp(-dt * 15)); at.calm += ((mode === 'read' ? 1 : 0) - at.calm) * (1 - Math.exp(-dt * 10)); at.dark += ((paper ? 1 : 0) - at.dark) * (1 - Math.exp(-dt * 18)); at.press *= Math.exp(-dt * 9);
    R = radius(); stretch += (1 + 1.0 * smooth(v / 2200) - stretch) * (1 - Math.exp(-dt * 11)); tail = 1 - .52 * at.over;

    /* the rope: every joint keeps its distance to the one before it; at rest it turns back to the pose of the mark, tip last */
    const seg = R * .62, home = smooth((at.still - .10) / .7);
    rope[0][0] = at.x; rope[0][1] = at.y;
    for (let i = 1; i < JOINTS; i++) {
      const p = rope[i - 1], q = rope[i]; let a = Math.atan2(q[1] - p[1], q[0] - p[0]); const want = i === 1 ? POSE : dirs[i - 2];
      a += near(a, POSE) * (1 - Math.exp(-dt * home * (6.5 - i * .35))); if (i > 1) a += near(a, want) * (1 - Math.exp(-dt * 9)); q[0] = p[0] + Math.cos(a) * seg; q[1] = p[1] + Math.sin(a) * seg; dirs[i - 1] = a;
    }
    dirs[JOINTS - 1] = dirs[JOINTS - 2];

    /* drops leave the tips: a few at rest, a string of them on the way */
    tips.forEach((t, n) => {
      const [s, c, share] = TIPS[n]; onto(s * .93, c, o2); const x = o2[0], y = o2[1];
      if (at.life > .5 && at.on) {
        const way = seen ? Math.hypot(x - t.x, y - t.y) : 0; t.due += share * (dt * 5.2 + Math.min(way, 400) / (R * 1.05)) * (1 - .75 * at.over);
        const count = Math.min(9, t.due | 0); t.due -= t.due | 0;
        for (let j = 0; j < count; j++) {
          const u = (j + Math.random()) / count, a = dirs[Math.min(JOINTS - 1, 1 + s | 0)], big = Math.random() ** 1.6, jit = R * .16;
          const d = drop(mix(t.x, x, seen ? u : 1) + (Math.random() - .5) * jit, mix(t.y, y, seen ? u : 1) + (Math.random() - .5) * jit, Math.cos(a) * R * (2.2 + 2 * Math.random()) + at.vx * .10, Math.sin(a) * R * (2.2 + 2 * Math.random()) + at.vy * .10 - R * .8, R * (.19 + .27 * big) * (n > 1 ? .7 : 1), (.30 + .62 * Math.random() ** 1.5) * (at.touch ? 1.15 : 1), t.last && t.last.age < .5 ? t.last : null); t.last = d;
        }
      } else t.last = null;
      t.x = x; t.y = y;
    }); seen = true;

    const drag = Math.exp(-dt * 2.6);
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.age += dt; const u = d.age / d.life; if (u >= 1) { drops.splice(i, 1); continue; }
      d.vx = d.vx * drag + Math.sin(time * 5.1 + d.ph + d.y * .03) * dt * 120; d.vy = d.vy * drag + (Math.cos(time * 4.3 + d.ph * 1.7 + d.x * .03) * 80 - 62) * dt; d.x += d.vx * dt; d.y += d.vy * dt;      // warm drops rise
      d.size = d.r * (.55 + .45 * smooth(u / .22)) * (1 - u) ** .75 * 1.12 ; if (d.prev && (d.prev.age >= d.prev.life)) d.prev = null;
    }
  }

  /* lime = FASTR. Silver white at the head, lime in the flames, a dark ember at the very end; ink on paper */
  const tone = (r, gg, b, a) => `rgba(${r | 0},${gg | 0},${b | 0},${a.toFixed(3)})`;
  function shade(hot, a) { const k = at.dark, r = mix(227, 246, hot), gr = mix(255, 249, hot), b = mix(35, 253, hot); return tone(mix(r, 10, k), mix(gr, 10, k), mix(b, 10, k), a); }
  const halo = document.createElement('canvas'); { halo.width = halo.height = 128; const h = halo.getContext('2d'), q = h.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(227,255,35,.55)'); q.addColorStop(.35, 'rgba(227,255,35,.16)'); q.addColorStop(1, 'rgba(227,255,35,0)'); h.fillStyle = q; h.fillRect(0, 0, 128, 128); }
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0); if (dirty) g.clearRect(...dirty); dirty = null; if (at.life < .01 && !drops.length) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); let x0 = at.x - R * 3, y0 = at.y - R * 3, x1 = at.x + R * 3, y1 = at.y + R * 3; const box = (x, y, m) => { x0 = Math.min(x0, x - m); y0 = Math.min(y0, y - m); x1 = Math.max(x1, x + m); y1 = Math.max(y1, y + m); };
    const light = 1 - at.dark;

    /* a soft dark shadow keeps the lime readable on bright silver */
    const body = (grow) => {
      g.beginPath();
      for (const d of drops) {
        const r = d.size + grow; if (!grow) box(d.x, d.y, d.r * 2 + 3); if (r <= .15) continue; g.moveTo(d.x + r, d.y); g.arc(d.x, d.y, r, 0, 6.2832);
        const p = d.prev; if (p) { const dx = p.x - d.x, dy = p.y - d.y, l = Math.hypot(dx, dy) + .01, far = (d.size + p.size) * 3.1; if (l < far && l > 1) { const w = Math.min(d.size, p.size) * (1 - l / far) + grow * .6, nx = dy / l, ny = -dx / l, a = d.size + grow, b = p.size + grow, cx = (d.x + p.x) / 2, cy = (d.y + p.y) / 2;
          g.moveTo(d.x + nx * a, d.y + ny * a); g.quadraticCurveTo(cx + nx * w, cy + ny * w, p.x + nx * b, p.y + ny * b); g.lineTo(p.x - nx * b, p.y - ny * b); g.quadraticCurveTo(cx - nx * w, cy - ny * w, d.x - nx * a, d.y - ny * a); g.closePath(); } }
      }
    };
    if (light > .02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .24 * light * at.life * (1 - .4 * at.over); const q = R * 5.2; g.drawImage(halo, at.x - q, at.y - q, q * 2, q * 2); box(at.x, at.y, q);
      for (const d of drops) { const u = d.age / d.life, f = smooth((u - .45) / .25) * smooth((1 - u) / .25); g.globalAlpha = light * (.20 + .75 * f); const z = d.r * (2.6 + 2.2 * f); box(d.x, d.y, z + 1); g.drawImage(halo, d.x - z, d.y - z, z * 2, z * 2); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }

    /* the mark itself */
    const L = 4.9 * R * stretch * tail, a = dirs[2], ex = at.x + Math.cos(a) * L, ey = at.y + Math.sin(a) * L; box(ex, ey, R * 3); const open = 1 + .80 * at.over + .5 * at.press, shown = at.life;
    const path = new Path2D(); for (let i = 0; i < pts.length; i += 2) { let s = pts[i], n = pts[i + 1]; if (at.over > .01 && s * s + n * n < .64) { const wide = 1 + .20 * at.over; s *= wide; n *= wide; } onto(s, n, o2); const px = at.x + (o2[0] - at.x) * open * shown, py = at.y + (o2[1] - at.y) * open * shown; box(px, py, 4); i ? path.lineTo(px, py) : path.moveTo(px, py); } path.closePath();
    const ink = g.createLinearGradient(at.x - Math.cos(dirs[0]) * R, at.y - Math.sin(dirs[0]) * R, ex, ey), dim = shown * (1 - .74 * at.over) * (1 - .45 * at.calm), veil = light * shown * (1 - .85 * at.over) * (1 - .5 * at.calm);
    ink.addColorStop(0, shade(.62, shown)); ink.addColorStop(.28 / stretch, shade(.22, mix(shown, dim, .8))); ink.addColorStop(.52, shade(0, dim)); ink.addColorStop(1, shade(0, dim * .92));
    if (light > .02) { g.shadowColor = tone(6, 7, 8, .85 * veil); g.shadowBlur = 5 * dpr; g.fillStyle = tone(8, 9, 10, .6 * veil); g.fill(path); g.fill(path); g.lineWidth = 1.6; g.lineJoin = 'round'; g.strokeStyle = tone(8, 9, 10, .5 * veil); g.stroke(path); g.shadowBlur = 0; g.shadowColor = 'transparent'; body(.7); g.fillStyle = tone(8, 9, 10, .22 * light); g.fill(); }
    body(0); g.fillStyle = shade(.12, .96); g.fill(); g.fillStyle = ink; g.fill(path);
    /* every drop flares once before it is gone */
    for (const d of drops) { const u = d.age / d.life, f = smooth((u - .42) / .22) * smooth((1 - u) / .3); if (f < .04) continue; g.fillStyle = shade(1, f * .9); g.beginPath(); g.arc(d.x, d.y, d.size * .62, 0, 6.2832); g.fill(); }
    x0 = Math.floor((x0 - 4) * dpr); y0 = Math.floor((y0 - 4) * dpr); dirty = [x0, y0, Math.ceil((x1 + 4) * dpr) - x0, Math.ceil((y1 + 4) * dpr) - y0];
  }

  /* what lies under the pointer: links and buttons open the ring, over words the flames grow pale, text fields keep the text cursor, paper turns the comet to ink */
  function look(e) {
    const field = e?.closest?.('textarea, input:not([type=radio], [type=checkbox])'), link = e?.closest?.('a, button, label, summary, [role=button]'), wasLink = mode === 'link';
    mode = field ? 'text' : link ? 'link' : e?.closest?.('[data-solid], p, h2, h3, dl') ? 'read' : 'free'; if (mode === 'link' && !wasLink) at.press = .5;
    paper = !!e?.closest?.('.pill, .skip') || !!(e?.closest?.('dialog') && e.tagName !== 'DIALOG') && !e.closest('.button');
  }

  const api = { move, off, look, press: () => { at.press = 1; burst(7); }, advance(sec) { for (let i = Math.max(1, Math.round(sec * 60)); i > 0; i--) step(1 / 60); draw(); }, get head() { return [at.x, at.y, at.life]; }, get drops() { return drops.length; }, get mode() { return mode; }, get drawn() { return drawn; } };
  let drawn = [0, 0, 0];
  if (!capture) {
    const root = document.documentElement, mouse = matchMedia('(hover: hover) and (pointer: fine)').matches; let under = null, scan = 0;
    if (mouse) {
      addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; root.classList.add('comet-on'); if (e.clientX >= root.clientWidth) { off(); return; } move(e.clientX, e.clientY); if (e.target !== under) look(under = e.target); }, { passive: true });
      addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && e.button === 0) api.press(); }, { passive: true });
      root.addEventListener('pointerleave', off); addEventListener('blur', off);
    }
    let from = null;                                     // a finger: the comet is there while it drags, then it burns out
    addEventListener('touchstart', e => { const q = e.touches[0]; from = [q.clientX, q.clientY]; }, { passive: true });
    addEventListener('touchmove', e => { const q = e.touches[0]; if (from && Math.hypot(q.clientX - from[0], q.clientY - from[1]) > 6) { mode = 'free'; paper = !!e.target.closest?.('dialog'); move(q.clientX, q.clientY, true); } }, { passive: true });
    for (const n of ['touchend', 'touchcancel']) addEventListener(n, () => { from = null; if (at.touch) off(); }, { passive: true });
    let last = 0; const tick = now => {
      requestAnimationFrame(tick); let dt = (now - last) / 1000; last = now; if (document.hidden || !(dt > 0)) return; dt = Math.min(dt, .05);
      if (at.on && !at.touch && (scan += dt) > .12) { scan = 0; const e = document.elementFromPoint(at.x, at.y); if (e && e !== under) look(under = e); }      // the page may have scrolled under a resting pointer
      if (at.life < .01 && !at.on && !drops.length && !dirty) return; step(dt); draw(); drawn = [at.x, at.y, now];
    }; requestAnimationFrame(tick);
  }
  window.__comet = api; return api;
}
