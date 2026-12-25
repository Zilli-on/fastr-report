/* OG SPORTS v8 — the logo as liquid metal (Fabi 21.12.2026). Own WebGL2 code, no library.

   1 The official SVG (the <img> in the h1) is rasterised once and turned into a signed distance field (CPU, exact
     Euclidean transform). The silhouette in the shader is that field's zero line, drawn exactly where the <img>
     sits, so at rest the canvas logo covers the SVG.
   2 A low-resolution displacement field (ping-pong render targets) takes splats from the pointer path. Each pixel of
     the logo samples the distance field at (p - displacement): the metal is dragged along the trace. The field
     advects itself a little (strands), spreads (viscosity) and is pulled home by a critically damped spring, so it flows back viscously in < 2 s; displaced metal swells a little.
   3 Shading: the distance field becomes a rounded height profile; its normals reflect a procedural studio (soft
     boxes, horizon) for liquid chrome on a white base. Background: near-black with film grain and faint structure.
   Reduced motion: one still frame, no loop, no pointer. Without WebGL 2 this file is never loaded. */

const OMEGA = 3.3, ZETA = 1;  // critically damped spring: the displacement flows back viscously, no overshoot, < 2 s
const SIM_DIV = 4;         // css px per displacement texel
const PAD = 44;            // svg units of distance field around the mark
const BEVEL = 40;          // svg units: wider than half the O stroke, so every stroke is domed (inflated)

const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main() { vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;

const SIM = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uD; uniform vec2 uTexel, uRes; uniform float uDt, uW, uZ, uAdvect, uVisc;
uniform vec4 uSeg; uniform vec2 uVel; uniform float uRad, uGain, uMax;
void main() {              // state: xy = displacement (css px), zw = its velocity; a damped spring pulls it home
  vec2 d0 = texture(uD, vUv).xy;
  vec2 back = vUv - d0 * uAdvect / uRes;
  vec4 a = texture(uD, back);
  vec4 n = (texture(uD, back + vec2(uTexel.x, 0.)) + texture(uD, back - vec2(uTexel.x, 0.))
          + texture(uD, back + vec2(0., uTexel.y)) + texture(uD, back - vec2(0., uTexel.y))) * .25;
  vec4 st = mix(a, n, uVisc);
  vec2 vel = st.zw + (-uW * uW * st.xy - 2. * uZ * uW * st.zw) * uDt;
  vec2 v = st.xy + vel * uDt;
  vec2 p = vUv * uRes;
  vec2 ab = uSeg.zw - uSeg.xy;
  float h = clamp(dot(p - uSeg.xy, ab) / max(dot(ab, ab), 1e-4), 0., 1.);
  float r = length(p - uSeg.xy - ab * h);
  v += uVel * exp(-r * r / (uRad * uRad)) * uGain;
  float l = length(v); if (l > uMax) v *= uMax / l;
  o = vec4(v, vel);
}`;

const DRAW = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSdf, uD;
uniform vec2 uRes;        // css px
uniform float uDpr;       // device px per css px of the drawing buffer
uniform vec4 uRect;       // logo rect, css px, x/y from top-left
uniform vec2 uSdfSize;    // distance field size in svg units (incl. pad)
uniform float uK;         // svg units per css px
uniform float uTime, uIdle, uGrainT, uMask;
uniform vec2 uLook;       // -1..1, pointer for the light
const float PAD = ${PAD.toFixed(1)}, BEVEL = ${BEVEL.toFixed(1)};

uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }

vec2 disp(vec2 p) {          // p in css px, y up
  // the small SPORTS letters stay almost rigid; the big OG is the liquid
  float uy = (uRes.y - p.y - uRect.y) * uK;
  vec2 d = texture(uD, p / uRes).xy * mix(1., .28, smoothstep(222., 248., uy));
  vec2 q = p * .006 + vec2(uTime * .05, -uTime * .04);
  d += uIdle * vec2(vnoise(q) - .5, vnoise(q + 17.3) - .5) * 1.6;   // breathing, about one px
  return d;
}
vec2 fieldAt(vec2 p) {        // x: signed distance (silhouette), y: strongly smoothed distance (height); svg units
  vec2 q = p - disp(p);
  vec2 u = vec2(q.x - uRect.x, (uRes.y - q.y) - uRect.y) * uK + PAD;
  return texture(uSdf, u / uSdfSize).rg;
}
float sdAt(vec2 p) { return fieldAt(p).x; }
float hAt(vec2 p) { vec2 f = fieldAt(p); return mix(f.x, f.y, smoothstep(5., 14., -f.x)); }   // thin strokes keep the sharp field
float heightOf(float sd) { float x = clamp(-sd / BEVEL, 0., 1.); return BEVEL * sqrt(1. - (1. - x) * (1. - x)); }
float bulge(vec2 p, float sd) { return length(texture(uD, p / uRes).xy) * .16 * uK * clamp(-sd / BEVEL, 0., 1.); }
float ripple(vec2 p) {        // a slow swell on the surface, so the reflections float like on a liquid
  vec2 q = p * .0085 + vec2(uTime * .06, uTime * .045);
  return (vnoise(q) + .5 * vnoise(q * 2.1 + 3.7)) * 4.2 * uIdle;
}

vec3 env(vec3 r) {            // procedural studio, grey scale: front soft box, sky, dark horizon line, floor
  float t = uTime;
  vec2 s = r.xy + uLook * vec2(.12, .08) + vec2(sin(t * .33) * .13, sin(t * .23) * .07);
  float y = s.y;
  float sky = mix(1.05, .62, smoothstep(.05, .95, y));
  float floorv = .16 + .30 * smoothstep(-1., -.25, y);
  float v = mix(floorv, sky, smoothstep(-.04, .03, y));
  v *= 1. - .35 * exp(-pow((y - .015) / .12, 2.));             // the soft dark horizon
  v += .9 * exp(-pow((s.x - .55) / .09, 2.)) * smoothstep(-.2, .5, y);   // tall strip light right
  v += .5 * exp(-pow((s.x + .62) / .07, 2.)) * smoothstep(-.1, .6, y);  // thin strip left
  float front = smoothstep(.55, .97, r.z);                      // the face looks back into a big soft box
  v = mix(v, .86 - .1 * s.y, front);
  return vec3(v) * vec3(.985, .99, 1.);
}

void main() {
  vec2 p = gl_FragCoord.xy / uDpr;
  float sd = sdAt(p);
  float cover = clamp(.5 - sd / uK / (1. / uDpr) , 0., 1.);
  if (uMask > .5) { o = vec4(vec3(cover), 1.); return; }

  // background: near black, grain, faint structure, a dim pool of light behind the mark
  vec2 c = uRect.xy + uRect.zw * .5; c.y = uRes.y - c.y;
  float pool = exp(-pow(length((p - c) / vec2(uRect.z * .75, uRect.w * 1.9)), 2.));
  float vig = smoothstep(1.25, .25, length((p - uRes * .5) / uRes));
  float bg = .030 + .022 * pool + (fbm(p * .0045) - .5) * .040 + (fbm(p * .021 + 5.) - .5) * .022;
  bg += (fbm(p * .009 + 11.) - .5) * .028;                       // coarse blotches, 50–200 px
  vec2 dc = floor(p / 2.);                                       // static dust: sparse 2-px specks
  bg += step(.9985, hash(dc * 1.37 + 3.1)) * .05 * hash(dc + 8.);
  bg *= mix(.45, 1., vig);
  // soft contact shadow on the ground under the metal (light comes from above)
  float sh = clamp(1. - sdAt(p + vec2(0., 10.)) / 70., 0., 1.);
  bg *= 1. - .45 * sh * sh;

  vec3 col = vec3(bg);
  if (sd < 2. * uK + 2.) {
    float e = 2.0;
    vec2 ex = vec2(e, 0.), ey = vec2(0., e);
    float sx1 = hAt(p + ex), sx0 = hAt(p - ex), sy1 = hAt(p + ey), sy0 = hAt(p - ey);
    float hx = heightOf(sx1) - heightOf(sx0) + (ripple(p + ex) * clamp(-sx1 / BEVEL, 0., 1.) - ripple(p - ex) * clamp(-sx0 / BEVEL, 0., 1.))
             + bulge(p + ex, sx1) - bulge(p - ex, sx0);
    float hy = heightOf(sy1) - heightOf(sy0) + (ripple(p + ey) * clamp(-sy1 / BEVEL, 0., 1.) - ripple(p - ey) * clamp(-sy0 / BEVEL, 0., 1.))
             + bulge(p + ey, sy1) - bulge(p - ey, sy0);
    vec3 n = normalize(vec3(-hx, -hy, 2. * e * uK) );
    vec2 off = (p - c) / uRes.y;
    vec3 V = normalize(vec3(off * .55 + uLook * .06, -1.));
    vec3 r = reflect(V, n);
    vec3 m = env(r);
    float fres = pow(1. - clamp(n.z, 0., 1.), 3.);
    m += fres * .35;
    vec3 L = normalize(vec3(-.35 + uLook.x * .3, .55 + uLook.y * .2, .75));
    m += pow(max(dot(r, L), 0.), 90.) * 1.1;
    float cav = smoothstep(0., -BEVEL * .55, sd);            // slightly darker inside the rim, reads as depth
    m *= mix(.9, 1., cav);
    col = mix(col, m, cover);
  }
  // film grain over everything (integer hash, no tiling), changes 12 times a second; a few brighter specks
  uvec2 ip = uvec2(gl_FragCoord.xy); uint seed = uint(uGrainT * 12.);
  float r1 = float(pcg(ip.x + pcg(ip.y + pcg(seed)))) / 4294967295.;
  float r2 = float(pcg(ip.y * 7u + pcg(ip.x + pcg(seed + 911u)))) / 4294967295.;
  float g = (r1 + r2 - 1.) * .75 + pow(r1, 10.) * .7;
  col += g * (.06 * (1. - .6 * smoothstep(0., .6, col.r)));
  col = pow(max(col, 0.), vec3(1. / 1.08));
  o = vec4(col, 1.);
}`;

function compile(gl, src, type) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function program(gl, frag) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, VERT, gl.VERTEX_SHADER));
  gl.attachShader(p, compile(gl, frag, gl.FRAGMENT_SHADER));
  gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}

/* Exact Euclidean distance transform (Felzenszwalb & Huttenlocher), 1D pass. */
function edt1d(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s;
    do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1);
    k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  for (let q = 0, j = 0; q < n; q++) { while (z[j + 1] < q) j++; const r = v[j]; d[q] = (q - r) * (q - r) + f[r]; }
}
function edt(grid, w, h) {
  const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x];
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x++) grid[y * w + x] = d[x];
  }
}

/* Raster the SVG at `scale` px per svg unit and return the signed distance in svg units (positive outside). */
async function distanceField(src, vbW, vbH, scale) {
  const im = new Image(); im.decoding = 'async'; im.src = src; await im.decode();
  const w = Math.ceil((vbW + PAD * 2) * scale), h = Math.ceil((vbH + PAD * 2) * scale);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(im, PAD * scale, PAD * scale, vbW * scale, vbH * scale);
  const a = cx.getImageData(0, 0, w, h).data;
  const INF = 1e20, outer = new Float64Array(w * h), inner = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const al = a[i * 4 + 3] / 255;
    outer[i] = al === 1 ? 0 : al === 0 ? INF : Math.max(0, .5 - al) ** 2;
    inner[i] = al === 1 ? INF : al === 0 ? 0 : Math.max(0, al - .5) ** 2;
  }
  edt(outer, w, h); edt(inner, w, h);
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / scale;
  // separable box passes smooth the pixel steps of the raster out of the field (otherwise the rounded rim shows
  // ribs); a blurred distance field keeps its zero line where the edge is, to well under a pixel. The silhouette
  // uses the lightly smoothed field, the height (shading) a strongly smoothed one, so concave corners and the
  // medial ridges of the strokes stay round instead of creasing.
  const soft = blur(out.slice(), w, h, Math.max(2, Math.round(7 * scale)), 3);
  blur(out, w, h, Math.max(1, Math.round(1.5 * scale)), 2);
  const rg = new Float32Array(w * h * 2);
  for (let i = 0; i < w * h; i++) { rg[i * 2] = out[i]; rg[i * 2 + 1] = soft[i]; }
  return { data: rg, w, h, units: [w / scale, h / scale] };
}
function blur(f, w, h, r, passes) {       // sliding-window box blur, clamped at the borders
  const tmp = new Float32Array(Math.max(w, h)), n = 2 * r + 1;
  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < h; y++) {
      const o = y * w; let a = 0;
      for (let k = -r; k <= r; k++) a += f[o + Math.min(w - 1, Math.max(0, k))];
      for (let x = 0; x < w; x++) { tmp[x] = a / n; a += f[o + Math.min(w - 1, x + r + 1)] - f[o + Math.max(0, x - r)]; }
      for (let x = 0; x < w; x++) f[o + x] = tmp[x];
    }
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let k = -r; k <= r; k++) a += f[Math.min(h - 1, Math.max(0, k)) * w + x];
      for (let y = 0; y < h; y++) { tmp[y] = a / n; a += f[Math.min(h - 1, y + r + 1) * w + x] - f[Math.max(0, y - r) * w + x]; }
      for (let y = 0; y < h; y++) f[y * w + x] = tmp[y];
    }
  }
  return f;
}

export async function start({ img, canvas, still = false, capture = false }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: capture, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  const floatRT = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const interactive = !still && floatRT;

  const vb = [1156, 313];
  const rectOf = () => { const r = img.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  let rect = rectOf();
  const dpr0 = Math.min(devicePixelRatio || 1, 2);
  const scale = Math.min(1.6, Math.max(.8, rect[2] * dpr0 / vb[0]));
  const field = await distanceField(img.currentSrc || img.src, vb[0], vb[1], scale);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = (w, h, internal, format, type, data, filter = gl.LINEAR) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
    return t;
  };
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const sdfTex = tex(field.w, field.h, gl.RG16F, gl.RG, gl.FLOAT, field.data);

  const draw = program(gl, DRAW);
  const sim = interactive ? program(gl, SIM) : null;

  // displacement field: two RGBA16F targets, swapped every step
  let simW = 0, simH = 0, rt = [];
  const zero = tex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  function makeTargets() {
    for (const t of rt) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
    rt = [];
    if (!interactive) return;
    simW = Math.max(16, Math.ceil(innerWidth / SIM_DIV)); simH = Math.max(16, Math.ceil(innerHeight / SIM_DIV));
    for (let i = 0; i < 2; i++) {
      const t = tex(simW, simH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      rt.push({ tex: t, fb });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // drawing buffer size, adapted to the measured frame rate
  let quality = Math.min(dpr0, 1.5), W = 0, H = 0, cssW = 0, cssH = 0;
  function size() {
    cssW = innerWidth; cssH = innerHeight; rect = rectOf();
    const w = Math.round(cssW * quality), h = Math.round(cssH * quality);
    if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; }
  }
  size(); makeTargets();

  // pointer: segment since the last step, in css px with y up
  const ptr = { x: 0, y: 0, px: 0, py: 0, has: false, moved: false, lookX: 0, lookY: 0 };
  function onMove(e) {
    const x = e.clientX, y = cssH - e.clientY;
    if (!ptr.has) { ptr.px = x; ptr.py = y; ptr.has = true; }
    ptr.x = x; ptr.y = y; ptr.moved = true;
  }
  if (interactive && !capture) {
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', e => { ptr.has = false; onMove(e); }, { passive: true });
    addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') ptr.has = false; }, { passive: true });
  }

  let cur = 0, time = 0;
  function step(dt) {
    if (!interactive) return;
    const dx = ptr.moved ? ptr.x - ptr.px : 0, dy = ptr.moved ? ptr.y - ptr.py : 0;
    const s = sim; gl.useProgram(s.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt[1 - cur].fb); gl.viewport(0, 0, simW, simH);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rt[cur].tex); gl.uniform1i(s.u.uD, 0);
    gl.uniform2f(s.u.uTexel, 1 / simW, 1 / simH); gl.uniform2f(s.u.uRes, cssW, cssH);
    gl.uniform1f(s.u.uDt, dt); gl.uniform1f(s.u.uW, OMEGA); gl.uniform1f(s.u.uZ, ZETA); gl.uniform1f(s.u.uAdvect, Math.min(1, dt * 2.5)); gl.uniform1f(s.u.uVisc, Math.min(.9, dt * 20));
    const big = Math.min(cssW, cssH);
    gl.uniform4f(s.u.uSeg, ptr.px, ptr.py, ptr.x, ptr.y); gl.uniform2f(s.u.uVel, dx, dy);
    gl.uniform1f(s.u.uRad, Math.max(34, big * .085)); gl.uniform1f(s.u.uGain, .48); gl.uniform1f(s.u.uMax, big * .22);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    cur = 1 - cur; ptr.px = ptr.x; ptr.py = ptr.y; ptr.moved = false;
    // the light follows the pointer softly
    const tx = ptr.has ? (ptr.x / cssW) * 2 - 1 : 0, ty = ptr.has ? (ptr.y / cssH) * 2 - 1 : 0;
    const k = 1 - Math.exp(-dt / .6); ptr.lookX += (tx - ptr.lookX) * k; ptr.lookY += (ty - ptr.lookY) * k;
  }

  function render(mask = 0) {
    const d = draw; gl.useProgram(d.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sdfTex); gl.uniform1i(d.u.uSdf, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, interactive ? rt[cur].tex : zero); gl.uniform1i(d.u.uD, 1);
    gl.uniform2f(d.u.uRes, cssW, cssH); gl.uniform1f(d.u.uDpr, W / cssW);
    gl.uniform4f(d.u.uRect, rect[0], rect[1], rect[2], rect[3]);
    gl.uniform2f(d.u.uSdfSize, field.units[0], field.units[1]); gl.uniform1f(d.u.uK, vb[0] / rect[2]);
    gl.uniform1f(d.u.uTime, time); gl.uniform1f(d.u.uIdle, still ? 0 : 1);
    gl.uniform1f(d.u.uGrainT, still ? 0 : Math.floor(time * 12) / 12); gl.uniform1f(d.u.uMask, mask);
    gl.uniform2f(d.u.uLook, ptr.lookX, ptr.lookY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // frame-rate adaptation: pixel ratio first (1.5 → 0.6)
  let acc = 0, frames = 0, last = performance.now(), fpsSeen = null;
  function adapt(dt) {
    acc += dt; frames++;
    if (acc < 2) return;
    fpsSeen = frames / acc; acc = 0; frames = 0;
    if (fpsSeen < 50 && quality > .6) { quality = Math.max(.6, quality - .2); size(); }
  }

  let resizeQueued = false;
  addEventListener('resize', () => {
    if (resizeQueued) return; resizeQueued = true;
    requestAnimationFrame(() => { resizeQueued = false; size(); makeTargets(); if (still) render(); });
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.remove('liquid-live'); }, { once: true });

  const api = {
    live: false, interactive, get quality() { return quality; }, get fps() { return fpsSeen; },
    // capture hook (?capture): deterministic frames for measurements
    pointer(x, y, down = true) { if (!down) { ptr.has = false; return; } onMove({ clientX: x, clientY: y }); },
    advance(seconds, fpsStep = 60) { const n = Math.round(seconds * fpsStep); for (let i = 0; i < n; i++) { time += 1 / fpsStep; step(1 / fpsStep); } render(); },
    frame(mask = 0) { render(mask); },
    rect: () => rect.slice(),
  };
  window.__liquid = api;

  render();
  api.live = true;
  document.documentElement.classList.add('liquid-live');
  if (still || capture) return api;

  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    time += dt; step(dt); render(); adapt(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
  return api;
}
