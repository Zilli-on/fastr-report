/* OG SPORTS v11 — the standing liquid mass can be pulled (Leitstelle 22.12.2026, after Fabi's v9/v10 words "mitziehen …
   zurückfließen"). Own WebGL code, no library. The loop video is drawn into a canvas through a smooth displacement:
   the pointer grabs the mass where it enters it, drags it with a heavy lag and a rubber limit, and when it lets go
   (or is pulled too far) the mass flows back, underdamped, with a slight overshoot. The displacement is a Gaussian
   bump kept below 1.65 sigma, so the image is never torn or folded. Without WebGL the video is shown as it is. */

const VS = `attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; v.y = 1. - v.y; gl_Position = vec4(a, 0., 1.); }`;
const FS = `precision mediump float; varying vec2 v; uniform sampler2D uV; uniform vec2 uRes, uG, uD; uniform float uS, uCut;
void main(){
  vec2 p = v * uRes;                                    // pixels in the film box
  vec2 c = uG + uD;
  float w = exp(-dot(p - c, p - c) / (2. * uS * uS));
  w *= 1. - smoothstep(uCut - .2 * uS, uCut + .2 * uS, p.y);   // SPORTS is never pulled (v10 rule): only OG moves
  vec2 src = p - uD * w;                                // inverse warp: the mass around the grab moves with it
  vec3 col = texture2D(uV, clamp(src / uRes, 0., 1.)).rgb;
  col *= 1. + .18 * w * min(length(uD) / uS, 1.5);     // where it is pulled the body swells towards the light
  gl_FragColor = vec4(col, 1.);
}`;

export function start({ video, film, mark }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'warp';
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  const U = n => gl.getUniformLocation(pr, n);
  const uRes = U('uRes'), uG = U('uG'), uD = U('uD'), uS = U('uS'), uCut = U('uCut');

  let W = 0, H = 0, box = film.getBoundingClientRect(), S = 100;
  function size() {
    box = film.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = canvas.width = Math.round(box.width * dpr); H = canvas.height = Math.round(box.height * dpr);
    gl.viewport(0, 0, W, H);
    S = mark.getBoundingClientRect().width * .11;        // sigma as in v10 (130 of 1156 units)
  }
  size();
  addEventListener('resize', size);

  // physics, in CSS pixels of the film box
  const REACH = 1.45, LAG = .25, OM = 3.1, ZE = .42;
  const g = { G: [0, 0], D: [0, 0], V: [0, 0], held: false, to: null };
  const markHit = (x, y) => { const r = mark.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; };
  const local = (x, y) => [x - box.left, y - box.top];
  function grabAt(x, y, press = false) { if (!press && Math.hypot(...g.D) > S * .4) return; g.G = local(x, y); g.D = [0, 0]; g.V = [0, 0]; g.held = true; g.press = press; g.to = g.G.slice(); }
  function move(e) {
    const p = local(e.clientX, e.clientY);
    if (!g.held) { if (e.pointerType === 'mouse' && markHit(e.clientX, e.clientY)) grabAt(e.clientX, e.clientY); return; }
    g.to = p;
    if (!g.press && Math.hypot(p[0] - g.G[0], p[1] - g.G[1]) > S * 3.4) g.held = false;   // hovered too far: it lets go and flows back
  }
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', e => { if (markHit(e.clientX, e.clientY)) grabAt(e.clientX, e.clientY, true); }, { passive: true });
  addEventListener('pointerup', () => { if (g.press) { g.held = false; g.press = false; } }, { passive: true });   // a finger / pressed drag lets go on release
  addEventListener('pointercancel', () => { g.held = false; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { g.held = false; }, { passive: true });

  function step(dt) {
    if (g.held) {
      let vx = g.to[0] - g.G[0], vy = g.to[1] - g.G[1];
      const l = Math.hypot(vx, vy), R = REACH * S;
      if (l > 1e-6) { const k = R * Math.tanh(l / R) / l; vx *= k; vy *= k; }
      const a = 1 - Math.exp(-dt / LAG);
      const nx = g.D[0] + (vx - g.D[0]) * a, ny = g.D[1] + (vy - g.D[1]) * a;
      g.V = [(nx - g.D[0]) / dt, (ny - g.D[1]) / dt]; g.D = [nx, ny];
    } else {
      for (const i of [0, 1]) { g.V[i] += (-OM * OM * g.D[i] - 2 * ZE * OM * g.V[i]) * dt; g.D[i] += g.V[i] * dt; }
    }
  }

  const dpr = () => W / box.width;
  let last = performance.now(), fps = 0, frames = 0, acc = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    step(dt);
    if (video.readyState >= 2) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      const k = dpr();
      gl.uniform2f(uRes, W, H); gl.uniform1f(uS, S * k);
      const mr = mark.getBoundingClientRect(); gl.uniform1f(uCut, (mr.top - box.top + mr.height * .76) * k);   // between OG (216/313) and SPORTS (261/313)
      gl.uniform2f(uG, g.G[0] * k, g.G[1] * k); gl.uniform2f(uD, g.D[0] * k, g.D[1] * k);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    acc += dt; frames++; if (acc >= 1) { fps = frames / acc; acc = 0; frames = 0; }
    requestAnimationFrame(frame);
  }
  film.append(canvas);
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
  const api = { get fps() { return fps; }, get pull() { return +Math.hypot(...g.D).toFixed(1); }, get held() { return g.held; } };
  window.__filmWarp = api;
  return api;
}
