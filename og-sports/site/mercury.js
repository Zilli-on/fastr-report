/* OG SPORTS v10 — the logo as one thick, slow mass of liquid metal in a dark universe (Fabi 22.12.2026). Own WebGL 2
   code, no library.

   1 The official SVG (the <img> in the h1) is rasterised once into a signed distance field (CPU, exact Euclidean
     transform) plus a "local stroke half-width" channel. Nothing is redrawn: the outline is that field's zero line.
   2 The body is a fat, pillowy extrusion of that 2D field, raymarched as a 3D distance function (orthographic camera,
     so the frontal silhouette is the SVG). It floats, and a slow wave travels through it like a snake.
   3 Dragging through it pulls the mass along like hot wax: the space around the pointer is warped (a smooth, one-to-one
     domain warp), so the metal stretches, bulges towards the viewer and thins behind, but it can never tear, drip or
     merge two letters. Let go and it flows back on a heavy, underdamped spring (slow, a small overshoot).
   4 The universe (dark-matter filaments, star dust, a dark core, a still spiral of dust) is baked once into a texture
     and only sampled per frame, with a slight parallax. The metal reflects a smooth version of the same sky plus a
     few big soft lights.
   Reduced motion: one still frame in the neutral pose, no loop, no pointer. Without WebGL 2 this file never loads. */

const PAD = 80;          // svg units of distance field around the mark
const HALF = 2;          // svg units: flat half depth of the slab before rounding
const ROUND = 58;        // svg units: maximum edge radius (fat strokes become fully round tubes)
const DEEP = 1.45;       // depth / width of the profile: deeper than wide, a pillowy, thick body
const SWELL = 24;        // svg units: how far wide parts swell beyond the tube
const MAXG = 6;          // grabs (places where the mass is being pulled) at once, plus one that reaches for the pointer
const SPLIT = 238;       // svg y between OG (pulled) and SPORTS (only the slow wave, never pulled)
const SIG = 130;         // svg units: size of the region one grab moves
const REACH = SIG * 1.45;  // svg units: the longest a grab can stretch the mass (one-to-one up to ~1.6 SIG)
const ENC = 4;           // background colours are stored ×4 in the 8-bit texture (less banding in the dark)
const VB = [1156, 313];

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0., 1.); }`;

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }`;

/* the universe, baked once per size: rgb = space colour ×ENC, a = stars (the near layer, sampled with more parallax) */
const BAKE = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uDpr; uniform vec2 uC; uniform vec4 uRect;
${NOISE}
float star(vec2 p, float cell, float keep, float size, float seed) {
  vec2 id = floor(p / cell), f = p - id * cell;
  float h = hash(id + seed);
  if (h < keep) return 0.;
  vec2 at = vec2(hash(id + seed + 3.1), hash(id + seed + 7.7)) * cell;
  float b = pow(hash(id + seed + 11.3), 3.);
  float d = length(f - at);
  return b * exp(-d * d / (size * size));
}
void main() {
  vec2 pc = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;   // css px from the top left
  float S = 1. / max(uRes.x, uRes.y);
  vec2 q = pc * S;
  // dark matter: faint filaments and clouds, hardly brighter than the black
  float n1 = fbm(q * 3.1 + 1.7);
  float ridge = 1. - abs(fbm(q * 5.2 + vec2(n1 * 1.6, 4.1)) * 2. - 1.);
  float fil = pow(ridge, 8.) * smoothstep(.38, .78, n1);
  float cloud = smoothstep(.35, .95, fbm(q * 1.5 + 9.3));
  vec2 v = pc - uC;
  float rad = length(v / vec2(1., 1.45)) * S;
  // a slow, static spiral of dust that winds into the centre (log-polar noise, twisted with the distance)
  float lr = log(rad + .02), a2 = atan(v.y, v.x) + lr * 2.3;
  float sw = fbm(vec2(cos(a2), sin(a2)) * 2.6 + vec2(lr * 1.7, 3.));
  float streak = pow(sw, 3.) * smoothstep(.03, .16, rad) * smoothstep(.8, .18, rad);
  vec3 c = vec3(.0045, .0045, .0075);
  c += vec3(.08, .074, .115) * fil + vec3(.030, .028, .045) * cloud + vec3(.27, .255, .37) * streak;
  // a dark core behind the mark and a faint ring around it, like a lens in the sky
  float e = length(v / (uRect.zw * vec2(.64, 1.55)));
  float core = smoothstep(1.5, .35, e);
  c *= .25 + 1.4 * exp(-e * e * .16);          // denser around the mark, deep black at the edges
  c *= 1. - .85 * smoothstep(1.25, .35, e);     // a black heart behind the letters: the eye falls in
  c += vec3(.016, .016, .024) * exp(-pow((e - 1.18) / .07, 2.));   // a faint, thin lens ring
  float vig = smoothstep(1.25, .15, length((pc / uRes - .5) * vec2(1., uRes.y / uRes.x)) * 1.6);
  c *= mix(.3, 1., vig);
  // star dust in four sizes, sparse; fewer near the dark core
  float st = star(pc, 3., .985, .55, 0.) * .5 + star(pc, 9., .96, .8, 17.) * .8 + star(pc, 31., .9, 1.3, 41.)
           + star(pc, 70., .82, 3.2, 91.) * .22;   // a few far, soft, blurred ones for depth
  st += star(pc, 5., .985, .6, 77.) * .4 * fil * 6.;
  st *= mix(.3, 1., vig) * (1. - .5 * core);
  o = vec4(clamp(c * ${ENC.toFixed(1)}, 0., 1.), clamp(st, 0., 1.));
}`;

const DRAW = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uSdf, uBg;
uniform vec2 uRes; uniform float uDpr;
uniform vec4 uRect; uniform vec2 uC;     // logo rect and its centre, css px from the top left
uniform float uK;                        // svg units per css px
uniform vec2 uUnits;                     // field size in svg units (incl. pad)
uniform mat3 uRot; uniform vec3 uT;      // body -> world: R * p + T (svg units, y up, viewer at -z)
uniform float uZ0;                       // world z where the ray starts (just in front of the nearest metal)
uniform vec4 uBox;                       // css px region that is raymarched (x0, y0, x1, y1)
uniform vec4 uG[${MAXG + 1}];                // grabs: centre (where the pulled mass is now) and displacement, body units
uniform float uGB[${MAXG + 1}];              // grabs: how far the pulled mass bulges towards the viewer
uniform vec3 uGS[${MAXG + 1}];               // grabs: centre on screen (css px) and reach in px, for the per-pixel choice
uniform int uN;
int gMask = 0;                           // the grabs near this pixel (bit i), chosen once per pixel
uniform float uGrainT, uMask, uTime, uWave, uBody; uniform vec2 uLook, uPar;
const float PAD = ${PAD.toFixed(1)}, HALF = ${HALF.toFixed(1)}, ROUND = ${ROUND.toFixed(1)}, DEEP = ${DEEP.toFixed(2)}, SWELL = ${SWELL.toFixed(1)};
const float INV2S2 = ${(1 / (2 * SIG * SIG)).toExponential(6)};
${NOISE}
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }

vec4 field(vec2 xy) {                    // x: OG sharp distance, y: OG smoothed distance, z: local half width, w: SPORTS distance
  vec2 s = vec2(xy.x + ${(VB[0] / 2).toFixed(1)}, ${(VB[1] / 2).toFixed(1)} - xy.y) + PAD;
  vec4 f = texture(uSdf, s / uUnits);
  vec2 q = abs(s - uUnits * .5) - uUnits * .5;
  float outside = length(max(q, 0.));
  return vec4(f.x + outside, f.y + outside, f.z, f.w + outside);
}
float slab(float sharp, float soft, float hw, float bulge, float z) {   // a fat pillow over a 2D shape
  float sd = mix(sharp, smin(soft, sharp * .4, 18.), smoothstep(2., 10., -sharp)) - 3.;   // a little bolder; inside smooth
  float R = max(3., smin(hw * .95, ROUND, 26.));                          // a soft cap, a hard one creases
  float u = max(-sd, 0.), x = min(u / R, 1.);
  float sw = max(0., -soft - R);                                            // the swell follows the smooth field
  float h = DEEP * R * sqrt(x * (2. - x)) + SWELL * (1. - exp(-sw * sw / 900.)) + HALF + bulge * smoothstep(0., 14., u);
  return max(sd, (abs(z) - h) * .5);
}
float body(vec3 p) {
  // the pull: a smooth one-to-one warp of the space around each grab (material from the anchor shows at the centre)
  vec2 dq = vec2(0.); float bulge = 0.;
  for (int i = 0; i < ${MAXG + 1}; i++) {
    if (i >= uN) break;
    if ((gMask & (1 << i)) == 0) continue;
    vec2 v = p.xy - uG[i].xy;
    float w = exp(-dot(v, v) * INV2S2);
    dq += uG[i].zw * w; bulge += uGB[i] * w;
  }
  // alive at rest: a slow wave travels through the whole body from left to right, like a snake; the thickness breathes
  vec2 w = p.xy, ws = p.xy;
  float ph = w.x * .0146 - uTime * 1.25;
  w.y -= uWave * sin(ph);                          // OG snakes; SPORTS only sways along, gently, as one line
  w.x -= uWave * .25 * sin(w.y * .02 + uTime * .8);
  ws.y -= uWave * .3 * sin(ws.x * .0052 - uTime * 1.25);
  float zs = p.z / (1. + uWave * .006 * sin(ph * 1.3 + 1.7));
  float sp = slab(field(ws).w, field(ws).w, field(ws).z, 0., p.z);   // SPORTS: never pulled
  vec4 g = field(w - dq);                          // OG: the pull on top of the wave
  return min(slab(g.x, g.y, g.z, bulge, zs), sp);
}
float map(vec3 p) { return body(p); }
vec3 normalAt(vec3 p) {
  const vec2 k = vec2(1., -1.); float e = 1.2;
  return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e));
}

vec2 bgUv(vec2 pc) { return vec2(pc.x / uRes.x, 1. - pc.y / uRes.y); }
vec3 sky(vec2 pc) {                      // the baked universe, with a slight lens around the mark and parallax
  vec2 v = pc - uC; float R = uRect.z * .5;
  float rr = length(v / vec2(1., 1.6));
  vec2 lens = v * (.09 * R * R / (rr * rr + R * R * .55));
  vec4 far = texture(uBg, bgUv(pc - lens * .5 + uPar * 3.));
  float near = texture(uBg, bgUv(pc - lens + uPar * 9.)).a;
  return far.rgb / ${ENC.toFixed(1)} + vec3(.9, .92, 1.) * near;
}
vec3 env(vec3 r) {                       // what the metal reflects: dark space, a few big soft lights, a broad horizon
  vec2 s = r.xy + uLook * vec2(.16, .11);
  float haze = vnoise(s * 2.3 + 4.1) * .6 + vnoise(s * 5.1 + 1.3) * .4;
  vec2 sc = s * 90.; vec2 id = floor(sc);
  float star = step(.994, hash(id)) * exp(-dot(sc - id - .5, sc - id - .5) * 18.);
  vec3 space = vec3(.95, .96, 1.) * (.012 + .05 * haze * haze) + vec3(1.) * star * .45;
  float key = exp(-pow(length((s - vec2(-.1, .55)) / vec2(1.2, .55)), 2.)) * smoothstep(-.3, .4, -r.z) * 1.05;   // big soft light above
  float side = exp(-pow(length((s - vec2(.95, .05)) / vec2(.32, .6)), 2.)) * .55;                     // a broad bloom from the right
  float horizon = exp(-pow((s.y + .05) / .24, 2.)) * smoothstep(1.1, .2, abs(s.x)) * .42;              // a wide, soft horizon band
  float under = .2 * smoothstep(-.05, -.8, s.y) * smoothstep(1.2, .1, abs(s.x));                       // the lower contour still reads
  return space + vec3(1.2, 1.21, 1.25) * key + vec3(.95, .96, 1.) * (side + horizon + under);
}
vec3 shade(vec3 p) {
  vec3 n = normalAt(p);
  vec3 nw = uRot * n;
  vec3 r = reflect(vec3(0., 0., 1.), nw);
  float c = clamp(-nw.z, 0., 1.);
  vec3 m = env(r) * (.62 + .2 * pow(1. - c, 5.));
  m *= mix(.62, .92, smoothstep(0., .45, c)) * vec3(.93, .95, 1.);   // dense, faintly cool grey metal; the flanks turn black
  // volume: a soft key light from the upper left models the round body, creases and the pulled necks get darker
  float dif = max(dot(nw, normalize(vec3(-.45, .62, -.64))), 0.);
  float ao = clamp(.35 + .65 * map(p + n * 10.) / 10., 0., 1.);
  m = (m + vec3(.13, .135, .15) * (.25 + .75 * dif) * dif) * mix(.55, 1., ao);   // a dense body: some light is diffuse, not only mirror
  m += vec3(.55, .6, .75) * .16 * pow(1. - c, 3.) * smoothstep(-.2, .6, nw.y + .3 * nw.x);   // a cool rim from above: the thickness reads from the front
  return m;
}

void main() {
  vec2 pc = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec3 col = uMask > .5 ? vec3(0.) : sky(pc);
  float cover = 0.; vec3 metal = vec3(0.);
  if (uBody > .5 && pc.x > uBox.x && pc.x < uBox.z && pc.y > uBox.y && pc.y < uBox.w) {   // v11: body off = the universe only
    for (int i = 0; i < ${MAXG + 1}; i++) {     // the grabs whose region reaches this pixel
      if (i >= uN) break;
      if (length(pc - uGS[i].xy) < uGS[i].z) gMask |= 1 << i;
    }
    vec3 rw = vec3((pc.x - uC.x) * uK, (uC.y - pc.y) * uK, -uZ0);
    vec3 ro = (rw - uT) * uRot, rd = vec3(0., 0., 1.) * uRot;    // into body space (R^T)
    float t = 0., dmin = 1e9, tmin = 0., pix = uK / uDpr;
    bool hit = false;
    float stepK = gMask == 0 ? .85 : .6;      // a warped field is less exact: smaller steps, no holes
    for (int i = 0; i < 80; i++) {
      float d = map(ro + rd * t);
      if (d < dmin) { dmin = d; tmin = t; }
      if (d < .4) { hit = true; break; }
      t += d * stepK;
      if (t > uZ0 * 2. + 12.) break;          // through the slab and out the back: a miss
    }
    if (hit) cover = 1.;
    else if (dmin < pix * 1.6) { cover = smoothstep(pix * 1.6, 0., dmin); t = tmin; }
    if (cover > 0. && uMask < .5) metal = shade(ro + rd * t);
    if (uMask < .5 && cover < 1.) {
      // the body hangs in the space: a faint cold light it throws below itself and a soft dark contact around it
      vec2 bxy = rw.xy - uT.xy;
      vec4 fb = field(bxy + vec2(0., 26.)), fa = field(bxy), fs = field(bxy + vec2(-14., 34.));
      float below = min(fb.x, fb.w), around = min(fa.x, fa.w), shadow = min(fs.x, fs.w);
      col = col * (1. - .12 * exp(-max(around, 0.) / 10.)) * (1. - .45 * exp(-max(shadow, 0.) / 26.)) + vec3(.72, .75, .9) * .026 * exp(-max(below, 0.) / 22.);
    }
  }
  if (uMask > .5) { o = vec4(vec3(cover > .5 ? 1. : 0.), 1.); return; }
  col = mix(col, metal, cover);
  // fine grain over everything (integer hash, no tiling), 12 times a second; it does not change the mean
  uvec2 ip = uvec2(gl_FragCoord.xy); uint seed = uint(uGrainT * 12.);
  float g = float(pcg(ip.x + pcg(ip.y + pcg(seed)))) / 4294967295. - .5;
  col += g * .018;
  col = pow(clamp(col, 0., 1.), vec3(1. / 1.06));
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
  for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(p, name); }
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
/* Raster the SVG at `scale` px per svg unit: sharp + smoothed signed distance and local half width, in svg units. */
async function distanceField(src, scale) {
  const im = new Image(); im.decoding = 'async'; im.src = src; await im.decode();
  const w = Math.ceil((VB[0] + PAD * 2) * scale), h = Math.ceil((VB[1] + PAD * 2) * scale);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(im, PAD * scale, PAD * scale, VB[0] * scale, VB[1] * scale);
  const a = cx.getImageData(0, 0, w, h).data;
  const INF = 1e20, split = Math.round((SPLIT + PAD) * scale);
  const sdf = top => {                     // signed distance of one part: OG (rows above the split) or SPORTS (below)
    const outer = new Float64Array(w * h), inner = new Float64Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const al = ((i / w | 0) < split) === top ? a[i * 4 + 3] / 255 : 0;
      outer[i] = al === 1 ? 0 : al === 0 ? INF : Math.max(0, .5 - al) ** 2;
      inner[i] = al === 1 ? INF : al === 0 ? 0 : Math.max(0, al - .5) ** 2;
    }
    edt(outer, w, h); edt(inner, w, h);
    const out = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) out[i] = (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / scale;
    return out;
  };
  const sharp = sdf(true), sports = sdf(false);
  const soft = blur(sharp.slice(), w, h, Math.max(2, Math.round(7 * scale)), 3);
  blur(sharp, w, h, Math.max(1, Math.round(1.8 * scale)), 2);
  blur(sports, w, h, Math.max(1, Math.round(1.8 * scale)), 2);
  // local half width: a smooth soft maximum of the inside distance nearby (blurred 14th powers), no ribs in the tubes
  const thick = new Float32Array(w * h), norm = 40, pw = 14;
  for (let i = 0; i < w * h; i++) thick[i] = (Math.max(0, -Math.min(sharp[i], sports[i])) / norm) ** pw;
  blur(thick, w, h, Math.max(1, Math.round(ROUND * .1 * scale)), 3);
  for (let i = 0; i < w * h; i++) thick[i] = norm * thick[i] ** (1 / pw) * 1.2;
  const rgba = new Float32Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { rgba[i * 4] = sharp[i]; rgba[i * 4 + 1] = soft[i]; rgba[i * 4 + 2] = thick[i]; rgba[i * 4 + 3] = sports[i]; }
  const sample = (x, y) => {               // OG distance, svg units, svg y down; bilinear, for the pointer logic on the CPU
    const fx = Math.min(w - 1.001, Math.max(0, (x + PAD) * scale)), fy = Math.min(h - 1.001, Math.max(0, (y + PAD) * scale));
    const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * w + i;
    return (sharp[k] * (1 - u) + sharp[k + 1] * u) * (1 - v) + (sharp[k + w] * (1 - u) + sharp[k + w + 1] * u) * v;
  };
  return { data: rgba, w, h, units: [w / scale, h / scale], sample };
}

// rotation body -> world: yaw (around y) then pitch (around x); column-major for uniformMatrix3fv
function rotation(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy];   // R = Rx(pitch) * Ry(yaw), columns
}
const apply = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];

export async function start({ img, canvas, still = false, capture = false, body = true }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: capture, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  const interactive = !still;

  const rectOf = () => { const r = img.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  let rect = rectOf();
  const dpr0 = Math.min(devicePixelRatio || 1, 2);
  const scale = Math.min(1.3, Math.max(.8, rect[2] * dpr0 / VB[0]));
  const field = await distanceField(img.currentSrc || img.src, scale);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = (w, h, internal, format, type, data) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
    return t;
  };
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const sdfTex = tex(field.w, field.h, gl.RGBA16F, gl.RGBA, gl.FLOAT, field.data);

  const draw = program(gl, DRAW);
  const bake = program(gl, BAKE);

  // drawing buffer + the baked universe at the same size
  const base = Math.min(dpr0, 1.5);
  let quality = base, W = 0, H = 0, cssW = 0, cssH = 0, bgTex = null, bgFb = null;
  function bakeSky() {
    if (bgTex) { gl.deleteTexture(bgTex); gl.deleteFramebuffer(bgFb); }
    bgTex = tex(W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null);
    bgFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, bgFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bgTex, 0);
    gl.viewport(0, 0, W, H); gl.useProgram(bake.p);
    gl.uniform2f(bake.u.uRes, cssW, cssH); gl.uniform1f(bake.u.uDpr, W / cssW);
    gl.uniform2f(bake.u.uC, rect[0] + rect[2] / 2, rect[1] + rect[3] / 2);
    gl.uniform4f(bake.u.uRect, rect[0], rect[1], rect[2], rect[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function size() {
    cssW = innerWidth; cssH = innerHeight; rect = rectOf();
    W = canvas.width = Math.round(cssW * quality); H = canvas.height = Math.round(cssH * quality);
    bakeSky();
  }
  size();

  // pointer / tilt sensor, and the grabs: where the pointer holds the mass and pulls it along
  const ptr = { lookX: 0, lookY: 0, tx: 0, ty: 0, sensor: false };
  const toBody = (cx, cy) => [(cx - rect[0] - rect[2] / 2) * VB[0] / rect[2], (rect[1] + rect[3] / 2 - cy) * VB[0] / rect[2]];
  const inside = (bx, by) => field.sample(bx + VB[0] / 2, VB[1] / 2 - by);
  const grabs = [];
  let held = null, last = null;
  // the reach: the mass leans out towards a pointer that is near it (a slow, heavy bulge), and falls back when it leaves
  const hov = { a: [0, 0], D: [0, 0], V: [0, 0], T: [0, 0], at: null, seen: -1, down: false, mouse: true };
  const sat = (vx, vy) => {                // a rubber limit: the pull follows the pointer, then saturates at REACH
    const l = Math.hypot(vx, vy); if (l < 1e-6) return [0, 0];
    const k = REACH * Math.tanh(l / REACH) / l; return [vx * k, vy * k];
  };
  function release() { if (held) { held.held = false; held.T = [0, 0]; held = null; } }
  function onMove(e) {
    const now = e.timeStamp ?? performance.now();
    hov.seen = time; hov.mouse = e.pointerType ? e.pointerType === 'mouse' : true;
    if (!ptr.sensor) { ptr.tx = (e.clientX / cssW) * 2 - 1; ptr.ty = 1 - (e.clientY / cssH) * 2; }
    const [bx, by] = toBody(e.clientX, e.clientY);
    hov.at = [bx, by];
    const moved = last ? Math.hypot(bx - last.x, by - last.y) : 0;
    if (held) {
      const vx = bx - held.a[0], vy = by - held.a[1];
      if (Math.hypot(vx, vy) > REACH * 2.3) release();          // pulled past its reach: it lets go and flows back
      else { held.T = sat(vx, vy); held.idle = 0; }
    }
    if (!held && last && moved > .5 && inside(bx, by) < -2 && by > VB[1] / 2 - SPLIT) {
      if (grabs.length >= MAXG) {                                // full: forget the calmest grab that is already let go
        let k = -1, best = Infinity;
        grabs.forEach((g, i) => { const e2 = Math.hypot(...g.D) + Math.hypot(...g.V) * .3; if (!g.held && e2 < best) { best = e2; k = i; } });
        if (k >= 0) grabs.splice(k, 1);
      }
      if (grabs.length < MAXG) { held = { a: [bx, by], D: [0, 0], V: [0, 0], T: [0, 0], held: true, idle: 0 }; grabs.push(held); }
    }
    last = { x: bx, y: by, t: now };
  }
  if (interactive && !capture) {
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', e => { hov.down = true; release(); last = null; onMove(e); }, { passive: true });
    addEventListener('pointerup', e => { hov.down = false; if (e.pointerType !== 'mouse') { release(); last = null; if (!ptr.sensor) { ptr.tx = 0; ptr.ty = 0; } } }, { passive: true });
    addEventListener('pointercancel', () => { hov.down = false; release(); last = null; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { hov.at = null; release(); last = null; }, { passive: true });
    addEventListener('deviceorientation', e => {
      if (e.gamma == null || e.beta == null) return;
      ptr.sensor = true;
      ptr.tx = Math.max(-1, Math.min(1, e.gamma / 28));
      ptr.ty = Math.max(-1, Math.min(1, (45 - e.beta) / 28));
    }, { passive: true });
  }

  function stepHover(dt) {
    const live = hov.at && time - hov.seen < 1.6 && (hov.mouse || hov.down);
    let tx = 0, ty = 0;
    if (live) {
      const [px, py] = hov.at, sx = px + VB[0] / 2, sy = VB[1] / 2 - py, e = 3;
      const sd = field.sample(sx, sy);
      if (sd > 0 && sd < SIG * 1.7 && py > VB[1] / 2 - SPLIT - 20) {
        let gx = field.sample(sx + e, sy) - field.sample(sx - e, sy), gy = -(field.sample(sx, sy + e) - field.sample(sx, sy - e));
        const gl2 = Math.hypot(gx, gy) || 1; gx /= gl2; gy /= gl2;
        const nx = px - gx * sd, ny = py - gy * sd;                    // the nearest point of the surface
        const k = .75 * Math.min(1, (SIG * 1.7 - sd) / (SIG * .5));   // fades out with the distance
        const f = 1 - Math.exp(-dt / .22);                             // the anchor glides, it never jumps
        if (Math.hypot(...hov.D) < 1) { hov.a[0] = nx; hov.a[1] = ny; }
        else { hov.a[0] += (nx - hov.a[0]) * f; hov.a[1] += (ny - hov.a[1]) * f; }
        [tx, ty] = sat((px - hov.a[0]) * k, (py - hov.a[1]) * k);
        const l = Math.hypot(tx, ty), cap = SIG * 1.15; if (l > cap) { tx *= cap / l; ty *= cap / l; }
      }
    }
    hov.T = [tx, ty];
    const om = live ? 5.5 : 3.1, ze = live ? 1 : .42;
    for (let a = 0; a < 2; a++) { const acc = om * om * (hov.T[a] - hov.D[a]) - 2 * ze * om * hov.V[a]; hov.V[a] += acc * dt; hov.D[a] += hov.V[a] * dt; }
  }
  function stepGrabs(dt) {
    stepHover(dt);
    // held: the mass follows the pull heavily (critically damped, ~0.25 s lag); let go: a slow, underdamped return
    for (let i = grabs.length - 1; i >= 0; i--) {
      const g = grabs[i];
      if (g.held && (g.idle += dt) > .4) release();             // the pointer rests: the wax slides off it
      const om = g.held ? 7.5 : 3.1, ze = g.held ? 1 : .42;
      for (let a = 0; a < 2; a++) {
        const acc = om * om * (g.T[a] - g.D[a]) - 2 * ze * om * g.V[a];
        g.V[a] += acc * dt; g.D[a] += g.V[a] * dt;
      }
      if (!g.held && Math.hypot(...g.D) < .25 && Math.hypot(...g.V) < 2) grabs.splice(i, 1);
    }
  }

  // pose: slow bob and sway, the orientation follows the pointer / sensor softly; the capture hook can hold neutral
  let time = 0, neutral = false, rot = rotation(0, 0), T = [0, 0, 0];
  function pose(dt) {
    const k = 1 - Math.exp(-dt / .9);
    ptr.lookX += (ptr.tx - ptr.lookX) * k; ptr.lookY += (ptr.ty - ptr.lookY) * k;
    if (neutral || still) { rot = rotation(0, 0); T = [0, 0, 0]; return; }
    const yaw = ptr.lookX * .32 + Math.sin(time * .31) * .11;
    const pitch = -ptr.lookY * .22 + Math.sin(time * .23 + 1.3) * .08 - .07;
    rot = rotation(yaw, pitch);
    T = [0, Math.sin(time * .5) * 7, 0];
  }

  const gBuf = new Float32Array((MAXG + 1) * 4), gbBuf = new Float32Array(MAXG + 1), gsBuf = new Float32Array((MAXG + 1) * 3);
  function render(mask = 0) {
    const list = grabs.slice(0, MAXG);
    if (Math.hypot(...hov.D) > .3 || Math.hypot(...hov.V) > 2) list.push(hov);
    const n = list.length;
    const K = VB[0] / rect[2], cx = rect[0] + rect[2] / 2, cy = rect[1] + rect[3] / 2;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = 0;
    const grow = (p, r) => { const q = apply(rot, p); z0 = Math.max(z0, -(q[2] + T[2]) + r + 6); const sx = cx + (q[0] + T[0]) / K, sy = cy - (q[1] + T[1]) / K, rr = r / K;
      x0 = Math.min(x0, sx - rr); x1 = Math.max(x1, sx + rr); y0 = Math.min(y0, sy - rr); y1 = Math.max(y1, sy + rr); };
    const depth = (HALF + ROUND * DEEP + SWELL) * 1.1 + 14;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) grow([sx * VB[0] / 2, sy * VB[1] / 2, sz * depth], 80);   // wide: the faint light / contact around the body fades out inside
    for (let i = 0; i < n; i++) {
      const g = list[i], c = [g.a[0] + g.D[0], g.a[1] + g.D[1]], len = Math.hypot(...g.D);
      const bul = Math.min(46, len * .45);
      grow([c[0], c[1], -(depth + bul)], SIG * .9);
      const q = apply(rot, [c[0], c[1], 0]);
      gsBuf.set([cx + (q[0] + T[0]) / K, cy - (q[1] + T[1]) / K, (SIG * 3.1 + 10) / K], i * 3);
      gBuf.set([c[0], c[1], g.D[0], g.D[1]], i * 4);
      gbBuf[i] = bul;
    }
    const dd = draw; gl.useProgram(dd.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sdfTex); gl.uniform1i(dd.u.uSdf, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bgTex); gl.uniform1i(dd.u.uBg, 1);
    gl.uniform2f(dd.u.uRes, cssW, cssH); gl.uniform1f(dd.u.uDpr, W / cssW);
    gl.uniform4f(dd.u.uRect, rect[0], rect[1], rect[2], rect[3]); gl.uniform2f(dd.u.uC, cx, cy);
    gl.uniform1f(dd.u.uK, K); gl.uniform2f(dd.u.uUnits, field.units[0], field.units[1]);
    gl.uniformMatrix3fv(dd.u.uRot, false, rot); gl.uniform3f(dd.u.uT, T[0], T[1], T[2]);
    gl.uniform4f(dd.u.uBox, x0 - 2, y0 - 2, x1 + 2, y1 + 2); gl.uniform1f(dd.u.uZ0, z0);
    gl.uniform4fv(dd.u.uG, gBuf); gl.uniform1fv(dd.u.uGB, gbBuf); gl.uniform3fv(dd.u.uGS, gsBuf); gl.uniform1i(dd.u.uN, n);
    gl.uniform1f(dd.u.uGrainT, still ? 0 : Math.floor(time * 12) / 12); gl.uniform1f(dd.u.uTime, time); gl.uniform1f(dd.u.uWave, still ? 0 : 13); gl.uniform1f(dd.u.uMask, mask); gl.uniform1f(dd.u.uBody, body ? 1 : 0);
    gl.uniform2f(dd.u.uLook, ptr.lookX, ptr.lookY);
    gl.uniform2f(dd.u.uPar, ptr.lookX, -ptr.lookY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // frame-rate adaptation: pixel ratio (1.5 → 0.6)
  let acc = 0, frames = 0, lastT = performance.now(), fpsSeen = null, fixed = false, good = 0;
  function adapt(dt) {
    acc += dt; frames++;
    if (acc < 2) return;
    fpsSeen = frames / acc; acc = 0; frames = 0;
    if (fixed) return;
    if (fpsSeen < 45 && quality > .6) { quality = Math.max(.6, quality - .2); good = 0; size(); }
    else if (fpsSeen > 57 && quality < base && ++good >= 3) { quality = Math.min(base, quality + .2); good = 0; size(); }
    else if (fpsSeen <= 57) good = 0;
  }
  function tick(dt) { time += dt; stepGrabs(dt); pose(dt); }

  let resizeQueued = false;
  addEventListener('resize', () => {
    if (resizeQueued) return; resizeQueued = true;
    requestAnimationFrame(() => { resizeQueued = false; size(); if (still) render(); });
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.remove('liquid-live'); }, { once: true });

  const api = {
    live: false, interactive, get quality() { return quality; }, get fps() { return fpsSeen; },
    // capture hook (?capture): deterministic frames for measurements
    pointer(x, y, down = true, t) { if (!down) { release(); last = null; hov.at = null; ptr.tx = 0; ptr.ty = 0; return; } onMove({ clientX: x, clientY: y, timeStamp: t }); },
    advance(seconds, fpsStep = 60) { const n = Math.round(seconds * fpsStep); for (let i = 0; i < n; i++) tick(1 / fpsStep); render(); },
    frame(mask = 0) { render(mask); },
    hold(q) { fixed = true; quality = q; size(); },   // measurements: a fixed pixel ratio, no adaptation
    neutral(on = true) { neutral = on; pose(0); },
    look(x, y) { ptr.tx = x; ptr.ty = y; ptr.lookX = x; ptr.lookY = y; },
    pose(yaw, pitch) { rot = rotation(yaw, pitch); T = [0, 0, 0]; },
    get time() { return time; },
    grabs() { return { hover: +Math.hypot(...hov.D).toFixed(1), active: grabs.length, held: grabs.filter(g => g.held).length, maxPull: +Math.max(0, ...grabs.map(g => Math.hypot(...g.D))).toFixed(1) }; },
    rect: () => rect.slice(),
  };
  window.__liquid = api;

  pose(0); render();
  api.live = true;
  document.documentElement.classList.add('liquid-live');
  if (still || capture) return api;

  function loop(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    tick(dt); render(); adapt(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(t => { lastT = t; requestAnimationFrame(loop); });
  return api;
}
