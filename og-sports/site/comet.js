/* OG SPORTS v16 — the pointer is the FASTR icon: a full round head with exactly two tails (own 2D canvas code, no library, docs/V15_SCHNITT.md).
   The centre of the head is the exact pointer position, drawn in the same frame the browser reports it. The tails hang on a rope
   behind it: they follow the way the hand went, stretch with speed and come back to the pose of the icon when it rests. They live like
   a flame, thick places travel along them like in a lava lamp, and their tips let go of small drops that flare up and burn out. */

/* the two tails of og-fastr-icon-lime.svg (Portal-Rekonstruktion v1.0), point by point, never redrawn: from the head to the tip, one edge and
   the other edge [x, y, x, y], in units of the head's radius, origin = centre of the head, x along the tails. POSE is their angle in the icon */
const TAILS = [
  [.72,-.007,.58,.73,.986,.078,.87,.746,1.244,.156,1.15,.757,1.493,.227,1.419,.762,1.735,.29,1.678,.763,1.97,.347,1.928,.76,2.199,.397,2.169,.752,2.422,.441,2.403,.741,2.64,.479,2.629,.727,2.853,.511,2.849,.71,3.063,.536,3.062,.69,3.27,.556,3.271,.669,3.474,.57,3.476,.646,3.675,.578,3.677,.622,3.875,.579,3.876,.599,4.074,.574,4.074,.576,4.139,.57,4.139,.57],
  [.464,-.825,.545,-.13,.721,-.819,.788,-.192,.97,-.811,1.024,-.25,1.211,-.8,1.253,-.303,1.444,-.788,1.475,-.35,1.671,-.773,1.693,-.394,1.891,-.756,1.905,-.432,2.105,-.737,2.112,-.465,2.314,-.716,2.316,-.493,2.517,-.693,2.516,-.516,2.717,-.669,2.713,-.533,2.912,-.642,2.907,-.544,3.104,-.615,3.1,-.549,3.294,-.585,3.291,-.548,3.482,-.555,3.48,-.539,3.669,-.525,3.668,-.523,3.731,-.516,3.731,-.516]];
const POSE = -166.8 * Math.PI / 180;

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function comet({ capture = false } = {}) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'); if (!g || !canvas.showPopover) return null;
  canvas.className = 'comet'; canvas.setAttribute('aria-hidden', 'true'); canvas.popover = 'manual'; document.body.append(canvas); canvas.showPopover();
  /* an opened dialog lies in the top layer: the comet goes on top of it again */
  new MutationObserver(() => { canvas.hidePopover(); canvas.showPopover(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  let W = 1, H = 1, dpr = 1, dirty = null;
  const size = () => { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); dirty = null; };
  size(); addEventListener('resize', size);

  const JOINTS = 9, rope = Array.from({ length: JOINTS }, () => [0, 0]), drops = [], tips = TAILS.map(() => ({ x: 0, y: 0, due: Math.random(), last: null }));
  const at = { x: 0, y: 0, on: false, touch: false, life: 0, still: 0, vx: 0, vy: 0, px: 0, py: 0, over: 0, dark: 0, press: 0, gust: 0, calm: 0 };
  let time = 0, mode = 'free', paper = false, seen = false;
  const radius = () => (at.touch ? 15 : 12.5);                          // under a finger it is bigger: the tails must reach out from below it

  const layRope = a => { for (let i = 0; i < JOINTS; i++) { rope[i][0] = at.x + Math.cos(a) * i * radius() * .62; rope[i][1] = at.y + Math.sin(a) * i * radius() * .62; } };
  function move(x, y, touch = false) {
    at.x = x; at.y = y; at.touch = touch; if (!at.on) { at.on = true; at.px = x; at.py = y; at.vx = at.vy = 0; if (at.life < .05) { layRope(POSE); tips.forEach(t => { t.last = null; }); } seen = false; }
  }
  const off = () => { if (at.on) { at.on = false; burst(at.touch ? 16 : 9); } };
  function burst(n) { const R = radius(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 30 + 90 * Math.random(); drop(at.x + Math.cos(a) * R * .85, at.y + Math.sin(a) * R * .85, Math.cos(a) * v, Math.sin(a) * v - 20, R * (.12 + .16 * Math.random()), .35 + .45 * Math.random()); } }
  function drop(x, y, vx, vy, r, life, prev = null) { if (drops.length > 260) drops.shift(); const d = { x, y, vx, vy, r, life, age: 0, ph: Math.random() * 6.283, prev, size: 0 }; drops.push(d); return d; }

  /* a point of the icon → screen: the head is stiff, everything behind it lies along the rope */
  let stretch = 1, dirs = new Float32Array(JOINTS), R = 12.5, tail = 1, fire = 1;
  function onto(s, n, out) {
    if (s > .7) { const f = smooth((s - .7) / 3.2); s = .7 + (s - .7) * stretch * tail; n *= 1 - .22 * f * (stretch - 1); }
    const a0 = dirs[0]; if (s <= .7) { out[0] = at.x + (Math.cos(a0) * s - Math.sin(a0) * n) * R; out[1] = at.y + (Math.sin(a0) * s + Math.cos(a0) * n) * R; return; }
    const q = clamp((s - .7) / .62 / stretch, 0, JOINTS - 1.001), i = q | 0, k = q - i, a = dirs[i] + near(dirs[i], dirs[Math.min(i + 1, JOINTS - 1)]) * k, seg = .62 * stretch * R;
    let x = at.x + Math.cos(a0) * .7 * R, y = at.y + Math.sin(a0) * .7 * R; for (let j = 0; j < i; j++) { const b = dirs[j] + near(dirs[j], dirs[j + 1]) * .5; x += Math.cos(b) * seg; y += Math.sin(b) * seg; }
    const b = dirs[i] + near(dirs[i], a) * .5; x += Math.cos(b) * seg * k; y += Math.sin(b) * seg * k; out[0] = x - Math.sin(a) * n * R; out[1] = y + Math.cos(a) * n * R;
  }

  /* one station of a tail: the middle sways like a flame, the thickness breathes, both more towards the tip. The two tails never move alike */
  const o2 = [0, 0], station = [0, 0, 0, 0];
  function flame(q, i) {
    const T = TAILS[q], ax = T[i], ay = T[i + 1], bx = T[i + 2], by = T[i + 3], s = (ax + bx) / 2, f = smooth((s - .8) / 3) * fire, g = 1 + .9 * at.gust, p = q * 2.4;
    const lift = f * g * (.055 * Math.sin(s * 2.1 - time * 6.1 + p) + .035 * Math.sin(s * 3.7 - time * 10.3 + p * 1.7)), wide = 1 + fire * smooth((s - .9) / 1) * (.22 * Math.sin(s * 2.9 - time * 4.3 + p * 1.3) + .10 * at.gust), pulse = f * (.10 * Math.sin(time * 7.7 + p) + .07 * Math.sin(time * 12.9 + p * 2.2));
    const cx = s + pulse, cy = (ay + by) / 2 + lift, hx = (ax - bx) / 2 * wide, hy = (ay - by) / 2 * wide; station[0] = cx + hx; station[1] = cy + hy; station[2] = cx - hx; station[3] = cy - hy;
  }
  function step(dt) {
    time += dt; const k = 1 - Math.exp(-dt * 14), mx = at.x - at.px, my = at.y - at.py; at.vx += (mx / dt - at.vx) * k; at.vy += (my / dt - at.vy) * k; at.px = at.x; at.py = at.y;
    const v = Math.hypot(at.vx, at.vy); at.still = v < 25 ? at.still + dt : 0; at.gust = smooth(v / 900);
    at.life += ((at.on && mode !== 'text' ? 1 : 0) - at.life) * (1 - Math.exp(-dt * (at.on && mode !== 'text' ? 16 : 9))); at.over += ((mode === 'link' ? 1 : 0) - at.over) * (1 - Math.exp(-dt * 15)); at.calm += ((mode === 'read' ? 1 : 0) - at.calm) * (1 - Math.exp(-dt * 10)); at.dark += ((paper ? 1 : 0) - at.dark) * (1 - Math.exp(-dt * 18)); at.press *= Math.exp(-dt * 9);
    R = radius(); stretch += (1 + 1.0 * smooth(v / 2200) - stretch) * (1 - Math.exp(-dt * 11)); tail = 1 - .30 * at.over;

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
      const T = TAILS[n], share = 1; flame(n, T.length - 8); const s = (station[0] + station[2]) / 2; onto(s, (station[1] + station[3]) / 2, o2); const x = o2[0], y = o2[1];
      if (at.life > .5 && at.on) {
        const way = seen ? Math.hypot(x - t.x, y - t.y) : 0; t.due += share * (dt * 5.2 + Math.min(way, 400) / (R * 1.05)) * (1 - .75 * at.over);
        const count = Math.min(9, t.due | 0); t.due -= t.due | 0;
        for (let j = 0; j < count; j++) {
          const u = (j + Math.random()) / count, a = dirs[Math.min(JOINTS - 1, 1 + s | 0)], big = Math.random() ** 1.6, jit = R * .16;
          const d = drop(mix(t.x, x, seen ? u : 1) + (Math.random() - .5) * jit, mix(t.y, y, seen ? u : 1) + (Math.random() - .5) * jit, Math.cos(a) * R * (2.2 + 2 * Math.random()) + at.vx * .10, Math.sin(a) * R * (2.2 + 2 * Math.random()) + at.vy * .10 - R * .8, R * (.13 + .20 * big), (.30 + .62 * Math.random() ** 1.5) * (at.touch ? 1.15 : 1), t.last && t.last.age < .5 ? t.last : null); t.last = d;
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

  /* lime = FASTR. The icon is plain lime, only a burning drop turns white for a moment; ink on paper */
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
    const L = 4.1 * R * stretch * tail, a = dirs[2], ex = at.x + Math.cos(a) * L, ey = at.y + Math.sin(a) * L; box(ex, ey, R * 3); const open = 1 + .22 * at.over + .22 * at.press, shown = at.life;
    const path = new Path2D(), hr = R * open * shown; path.arc(at.x, at.y, hr, 0, 6.2832); box(at.x, at.y, hr + 4);
    const put = (x, y, first) => { onto(x, y, o2); const px = at.x + (o2[0] - at.x) * open * shown, py = at.y + (o2[1] - at.y) * open * shown; box(px, py, 4); first ? path.moveTo(px, py) : path.lineTo(px, py); };
    TAILS.forEach((T, q) => { const one = [], two = []; for (let i = 0; i < T.length; i += 4) { flame(q, i); one.push(station[0], station[1]); two.push(station[2], station[3]); } for (let i = 0; i < one.length; i += 2) put(one[i], one[i + 1], !i); for (let i = two.length - 2; i >= 0; i -= 2) put(two[i], two[i + 1]); path.closePath(); });
    const dim = shown * (1 - .76 * at.over) * (1 - .40 * at.calm), veil = light * shown * (1 - .85 * at.over) * (1 - .5 * at.calm), ink = shade(0, dim);
    if (light > .02) { g.shadowColor = tone(6, 7, 8, .85 * veil); g.shadowBlur = 5 * dpr; g.fillStyle = tone(8, 9, 10, .6 * veil); g.fill(path); g.fill(path); g.lineWidth = 1.6; g.lineJoin = 'round'; g.strokeStyle = tone(8, 9, 10, .5 * veil); g.stroke(path); g.shadowBlur = 0; g.shadowColor = 'transparent'; body(.7); g.fillStyle = tone(8, 9, 10, .22 * light); g.fill(); }
    body(0); g.fillStyle = shade(.12, .96); g.fill(); g.fillStyle = ink; g.fill(path); if (at.over > .02) { g.lineWidth = 1.5; g.strokeStyle = shade(0, shown * at.over); g.beginPath(); g.arc(at.x, at.y, hr, 0, 6.2832); g.stroke(); }
    /* every drop flares once before it is gone */
    for (const d of drops) { const u = d.age / d.life, f = smooth((u - .42) / .22) * smooth((1 - u) / .3); if (f < .04) continue; g.fillStyle = shade(1, f * .9); g.beginPath(); g.arc(d.x, d.y, d.size * .62, 0, 6.2832); g.fill(); }
    x0 = Math.floor((x0 - 4) * dpr); y0 = Math.floor((y0 - 4) * dpr); dirty = [x0, y0, Math.ceil((x1 + 4) * dpr) - x0, Math.ceil((y1 + 4) * dpr) - y0];
  }

  /* what lies under the pointer: over links and buttons the icon grows a little and turns to glass, over words it grows pale, text fields keep the text cursor, paper turns the comet to ink */
  function look(e) {
    const field = e?.closest?.('textarea, input:not([type=radio], [type=checkbox])'), link = e?.closest?.('a, button, label, summary, [role=button]'), wasLink = mode === 'link';
    mode = field ? 'text' : link ? 'link' : e?.closest?.('[data-solid], p, h2, h3, dl') ? 'read' : 'free'; if (mode === 'link' && !wasLink) at.press = .5;
    paper = !!e?.closest?.('.pill, .skip, .button') || !!e?.closest?.('label')?.querySelector('input:checked');      // light areas turn it to ink
  }

  const api = { move, off, look, press: () => { at.press = 1; burst(7); }, advance(sec) { for (let i = Math.max(1, Math.round(sec * 60)); i > 0; i--) step(1 / 60); draw(); }, get head() { return [at.x, at.y, at.life]; }, get drops() { return drops.length; }, get mode() { return mode; }, get drawn() { return drawn; }, set fire(v) { fire = v; }, clean() { drops.length = 0; draw(); } };
  let drawn = [0, 0, 0];
  if (!capture) {
    const root = document.documentElement, mouse = matchMedia('(hover: hover) and (pointer: fine)').matches; let under = null, scan = 0;
    if (mouse) {
      addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; root.classList.add('comet-on'); if (e.clientX >= root.clientWidth) { off(); return; } move(e.clientX, e.clientY); if (e.target !== under) look(under = e.target); }, { passive: true });
      addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && e.button === 0) api.press(); }, { passive: true });
      root.addEventListener('pointerleave', off); addEventListener('blur', off);
    }
    let id = null; const mine = e => [...e.changedTouches].find(q => q.identifier === id);      // a finger: the comet is there from the first moment, then it burns out
    addEventListener('touchstart', e => { if (e.touches.length > 1) { id = null; if (at.touch) off(); return; } if (e.target.closest?.('dialog, button, a')) return; const q = e.changedTouches[0]; id = q.identifier; mode = 'free'; paper = false; at.on = false; at.life = Math.min(at.life, .04); move(q.clientX, q.clientY, true); }, { passive: true });
    addEventListener('touchmove', e => { const q = mine(e); if (q) move(q.clientX, q.clientY, true); }, { passive: true });
    for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { if (mine(e)) { id = null; off(); } }, { passive: true });
    let last = 0; const tick = now => {
      requestAnimationFrame(tick); let dt = (now - last) / 1000; last = now; if (document.hidden || !(dt > 0)) return; dt = Math.min(dt, .05);
      if (at.on && !at.touch && (scan += dt) > .12) { scan = 0; const e = document.elementFromPoint(at.x, at.y); if (e && e !== under) look(under = e); }      // a layer may have opened under a resting pointer
      if (at.life < .01 && !at.on && !drops.length && !dirty) return; step(dt); draw(); drawn = [at.x, at.y, now];
    }; requestAnimationFrame(tick);
  }
  window.__comet = api; return api;
}
