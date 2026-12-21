/* OG SPORTS v9 — the logo as a floating mercury body in a dark universe (Fabi 21.12.2026). Own WebGL 2 code, no
   library.

   1 The official SVG (the <img> in the h1) is rasterised once into a signed distance field (CPU, exact Euclidean
     transform) plus a "local stroke half-width" channel. Nothing is redrawn: the outline is that field's zero line.
   2 The body is a rounded extrusion of that 2D field, raymarched as a 3D distance function: every stroke is a
     rounded tube of mercury, the silhouette seen frontally is exactly the SVG (orthographic camera). It floats:
     slow bob and sway, the orientation follows the pointer / the phone's tilt sensor softly.
   3 Dragging through it tears drops off (spheres, smooth-min union with the body, a dent where the mass left, a
     viscous strand while stretched). They float freely for a moment and are pulled home by a critically damped
     spring, melting back in with soft necks. After at most ~2.6 s every drop is home.
   4 The universe (dark-matter filaments, star dust, a dark core and radial streaks that pull to the centre) is baked
     once into a texture and only sampled per frame, with a slight parallax. The mercury reflects the same sky plus
     one big soft light, so body and space belong together.
   Reduced motion: one still frame in the neutral pose, no loop, no pointer. Without WebGL 2 this file never loads. */

const PAD = 80;          // svg units of distance field around the mark
const HALF = 2;          // svg units: flat half depth of the slab before rounding
const ROUND = 42;         // svg units: maximum edge radius (fat strokes become fully round tubes)
const MAXD = 10;         // drops at once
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
  // the pull: noise that changes fast with the angle and slowly with the distance -> streaks towards the centre
  vec2 v = pc - uC;
  float rad = length(v / vec2(1., 1.45)) * S;
  vec2 dir = normalize(v + 1e-4);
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
  // star dust in three sizes, sparse; fewer near the dark core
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
uniform vec4 uDrop[${MAXD}], uHome[${MAXD}], uSeg[${MAXD}]; uniform float uSegR[${MAXD}]; uniform int uN;
int gMask = 0;                           // the drops near this pixel (bit i), chosen once per pixel
uniform float uGrainT, uMask, uTime, uWob; uniform vec2 uLook, uPar;
const float PAD = ${PAD.toFixed(1)}, HALF = ${HALF.toFixed(1)}, ROUND = ${ROUND.toFixed(1)};
${NOISE}
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }

vec3 field(vec2 xy) {                    // x: sharp signed distance, y: smoothed distance, z: local half width
  vec2 s = vec2(xy.x + ${(VB[0] / 2).toFixed(1)}, ${(VB[1] / 2).toFixed(1)} - xy.y) + PAD;
  vec3 f = texture(uSdf, s / uUnits).rgb;
  vec2 q = abs(s - uUnits * .5) - uUnits * .5;
  float outside = length(max(q, 0.));
  return vec3(f.x + outside, f.y + outside, f.z);
}
float body(vec3 p) {                     // a pillow over the 2D shape: round rim, every stroke a tube, wide parts swell
  vec3 f = field(p.xy);
  float sd = mix(f.x, smin(f.y, f.x * .4, 18.), smoothstep(2., 10., -f.x));   // exact at the rim; inside smooth, no holes at spikes
  float R = max(3., smin(f.z * .9, ROUND, 24.));                              // a soft cap, a hard one creases
  float u = max(-sd, 0.), x = min(u / R, 1.);
  float sw = max(0., -f.y - R);                                               // the swell follows the smooth field: no cone, no nub
  float h = R * sqrt(x * (2. - x)) + 9. * (1. - exp(-sw * sw / 900.)) + HALF;   // circle at the rim, then a gentle swell
  float wob = uWob * sin(p.x * .021 + uTime * .9) * sin(p.y * .034 - uTime * .7 + p.x * .006) * smoothstep(2., 14., f.z);
  return max(sd, (abs(p.z) - h) * .6) + wob * .9;   // a slow heavy wobble at rest
}
float capsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0., 1.);
  return length(pa - ba * h) - r;
}
float map(vec3 p) {
  float d = body(p);
  for (int i = 0; i < ${MAXD}; i++) {    // where a drop left, the body has a dent that fills again as it returns
    if (i >= uN) break;
    if ((gMask & (1 << i)) == 0) continue;
    vec4 D = uDrop[i], H = uHome[i];
    float dr = D.w * .5 * clamp(length(D.xyz - H.xyz) / (D.w * 2.2), 0., 1.);
    if (dr > .5) d = -smin(-d, length(p - H.xyz) - dr, dr * 1.4);   // a smooth hollow, never a rough pit
  }
  for (int i = 0; i < ${MAXD}; i++) {    // the drops, melted in with soft necks; a viscous strand while stretched
    if (i >= uN) break;
    if ((gMask & (1 << i)) == 0) continue;
    vec4 D = uDrop[i], H = uHome[i];
    float s = length(p - D.xyz) - D.w;
    if (H.w > .3) s = smin(s, capsule(p, H.xyz, D.xyz, H.w), D.w * 1.1);
    d = smin(d, s, D.w * .75);
  }
  return d;
}
vec3 normalAt(vec3 p) {
  const vec2 k = vec2(1., -1.); float e = 1.1;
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
vec3 env(vec3 r) {                       // what the mercury reflects: dark space, a few big soft lights, a broad horizon
  vec2 s = r.xy + uLook * vec2(.16, .11);
  // the sky, procedural and smooth (no 8-bit bands): faint haze and a few stars of the same universe
  float haze = vnoise(s * 2.3 + 4.1) * .6 + vnoise(s * 5.1 + 1.3) * .4;
  vec2 sc = s * 90.; vec2 id = floor(sc);
  float star = step(.994, hash(id)) * exp(-dot(sc - id - .5, sc - id - .5) * 18.);
  vec3 space = vec3(.95, .96, 1.) * (.012 + .05 * haze * haze) + vec3(1.) * star * .45;
  float key = exp(-pow(length((s - vec2(-.1, .5)) / vec2(1.05, .32)), 4.)) * smoothstep(-.3, .4, -r.z) * 1.25;   // big soft light above
  float side = exp(-pow(length((s - vec2(.95, .05)) / vec2(.32, .6)), 2.)) * .55;                     // a broad bloom from the right
  float horizon = exp(-pow((s.y + .05) / .1, 2.)) * smoothstep(1.1, .2, abs(s.x)) * .6;              // a wide, soft horizon band
  float under = .2 * smoothstep(-.05, -.8, s.y) * smoothstep(1.2, .1, abs(s.x));                       // the lower contour still reads
  return space + vec3(1.2, 1.21, 1.25) * key + vec3(.95, .96, 1.) * (side + horizon + under);
}
vec3 shade(vec3 p, vec3 rdB) {
  vec3 n = normalAt(p);
  vec3 nw = uRot * n;
  vec3 r = reflect(vec3(0., 0., 1.), nw);
  float c = clamp(-nw.z, 0., 1.);
  vec3 m = env(r) * (.78 + .22 * pow(1. - c, 5.));
  m *= mix(.4, .94, smoothstep(0., .35, c)) * vec3(.93, .95, 1.);   // dense, faintly cool grey metal; the flanks turn black     // the flanks turn towards the black, the body reads as volume
  return m;
}

void main() {
  vec2 pc = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec3 col = uMask > .5 ? vec3(0.) : sky(pc);
  float cover = 0.; vec3 metal = vec3(0.);
  if (pc.x > uBox.x && pc.x < uBox.z && pc.y > uBox.y && pc.y < uBox.w) {
    for (int i = 0; i < ${MAXD}; i++) {     // 2D test against each drop's projected path home -> drop (css px)
      if (i >= uN) break;
      vec2 a = uSeg[i].xy, b = uSeg[i].zw, pa = pc - a, ba = b - a;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0., 1.);
      if (length(pa - ba * h) < uSegR[i]) gMask |= 1 << i;
    }
    vec3 rw = vec3((pc.x - uC.x) * uK, (uC.y - pc.y) * uK, -uZ0);
    vec3 ro = (rw - uT) * uRot, rd = vec3(0., 0., 1.) * uRot;    // into body space (R^T)
    float t = 0., dmin = 1e9, tmin = 0., pix = uK / uDpr;
    bool hit = false;
    for (int i = 0; i < 64; i++) {
      float d = map(ro + rd * t);
      if (d < dmin) { dmin = d; tmin = t; }
      if (d < .4) { hit = true; break; }
      t += d * (gMask == 0 ? .9 : .7);      // near drops the field is less exact: smaller steps, no holes
      if (t > uZ0 * 2. + 12.) break;          // through the slab and out the back: a miss
    }
    if (hit) cover = 1.;
    else if (dmin < pix * 1.6) { cover = smoothstep(pix * 1.6, 0., dmin); t = tmin; }
    if (cover > 0. && uMask < .5) metal = shade(ro + rd * t, rd);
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
  const INF = 1e20, outer = new Float64Array(w * h), inner = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const al = a[i * 4 + 3] / 255;
    outer[i] = al === 1 ? 0 : al === 0 ? INF : Math.max(0, .5 - al) ** 2;
    inner[i] = al === 1 ? INF : al === 0 ? 0 : Math.max(0, al - .5) ** 2;
  }
  edt(outer, w, h); edt(inner, w, h);
  const sharp = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) sharp[i] = (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / scale;
  const soft = blur(sharp.slice(), w, h, Math.max(2, Math.round(7 * scale)), 3);
  blur(sharp, w, h, Math.max(1, Math.round(1.8 * scale)), 2);
  // local half width: the deepest inside distance nearby (max filter), smoothed so the tubes have no ribs
  // (a smooth soft maximum: blurred 6th powers, so there are no square plateaus that would crease the tubes)
  const thick = new Float32Array(w * h), norm = 40, pw = 14;
  for (let i = 0; i < w * h; i++) thick[i] = (Math.max(0, -sharp[i]) / norm) ** pw;
  blur(thick, w, h, Math.max(1, Math.round(ROUND * .14 * scale)), 3);
  for (let i = 0; i < w * h; i++) thick[i] = norm * thick[i] ** (1 / pw) * 1.2;
  const rgba = new Float32Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { rgba[i * 4] = sharp[i]; rgba[i * 4 + 1] = soft[i]; rgba[i * 4 + 2] = thick[i]; rgba[i * 4 + 3] = 0; }
  const sample = (x, y) => {               // svg units, svg y down; nearest texel, for the drop logic on the CPU
    const i = Math.round((x + PAD) * scale), j = Math.round((y + PAD) * scale);
    if (i < 0 || j < 0 || i >= w || j >= h) return [PAD, 0];
    return [sharp[j * w + i], thick[j * w + i]];
  };
  return { data: rgba, w, h, units: [w / scale, h / scale], sample };
}

// rotation body -> world: yaw (around y) then pitch (around x); column-major for uniformMatrix3fv
function rotation(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // R = Rx(pitch) * Ry(yaw)
  const m = [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy];   // columns
  return m;
}
const apply = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];

export async function start({ img, canvas, still = false, capture = false }) {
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
    const w = Math.round(cssW * quality), h = Math.round(cssH * quality);
    W = canvas.width = w; H = canvas.height = h;
    bakeSky();
  }
  size();

  // pointer / tilt sensor
  const ptr = { x: 0, y: 0, has: false, lookX: 0, lookY: 0, tx: 0, ty: 0, sensor: false };
  const toBody = (cx, cy) => [(cx - rect[0] - rect[2] / 2) * VB[0] / rect[2], (rect[1] + rect[3] / 2 - cy) * VB[0] / rect[2]];
  let last = null, travel = 0;
  const drops = [];
  let seed = 1;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  function onMove(e) {
    const now = e.timeStamp ?? performance.now();
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.has = true;
    if (!ptr.sensor) { ptr.tx = (e.clientX / cssW) * 2 - 1; ptr.ty = 1 - (e.clientY / cssH) * 2; }
    const [bx, by] = toBody(e.clientX, e.clientY);
    if (last) {
      const dt = Math.max(1 / 240, (now - last.t) / 1000);
      const vx = (bx - last.x) / dt, vy = (by - last.y) / dt, dist = Math.hypot(bx - last.x, by - last.y);
      const [sd, half] = field.sample(bx + VB[0] / 2, VB[1] / 2 - by);
      const speed = Math.hypot(vx, vy);
      if (sd < -2 && speed > 120) {
        travel += dist;
        const spacing = speed > 900 ? 38 : 52;
        while (travel > spacing && drops.length < MAXD) { travel -= spacing; spawn(bx, by, vx, vy, half, sd); }
        if (drops.length >= MAXD) travel = 0;
      }
    }
    last = { x: bx, y: by, t: now };
  }
  function spawn(x, y, vx, vy, half, sd) {
    // the drop is flung out of the stroke: along the outward normal of the nearest edge, plus a part of the drag
    const sp = Math.min(1, Math.hypot(vx, vy) / 1200);
    const r = Math.max(8, Math.min(30, half * .8)) * (.6 + rand() * .8);   // a few big, many small
    const k = Math.min(1, 900 / Math.max(1, Math.hypot(vx, vy)));
    const e = 3, gx = field.sample(x + e + VB[0] / 2, VB[1] / 2 - y)[0] - field.sample(x - e + VB[0] / 2, VB[1] / 2 - y)[0];
    const gy = field.sample(x + VB[0] / 2, VB[1] / 2 - y - e)[0] - field.sample(x + VB[0] / 2, VB[1] / 2 - y + e)[0];
    let gl2 = Math.hypot(gx, gy); let nx = gx / (gl2 || 1), ny = gy / (gl2 || 1);
    if (gl2 < 1e-3) { const a = rand() * 6.283; nx = Math.cos(a); ny = Math.sin(a); }
    const out = (400 + 360 * sp) * (.75 + rand() * .5);
    const v = [vx * k * .3 + nx * out, vy * k * .3 + ny * out, -(30 + rand() * 50)];
    drops.push({ h: [x, y, 0], p: [x, y, 0], v, r, age: 0, free: .7 + rand() * .35 });
  }
  if (interactive && !capture) {
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', e => { last = null; travel = 0; onMove(e); }, { passive: true });
    addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { last = null; ptr.has = false; if (!ptr.sensor) { ptr.tx = 0; ptr.ty = 0; } } }, { passive: true });
    addEventListener('deviceorientation', e => {
      if (e.gamma == null || e.beta == null) return;
      ptr.sensor = true;
      ptr.tx = Math.max(-1, Math.min(1, e.gamma / 28));
      ptr.ty = Math.max(-1, Math.min(1, (45 - e.beta) / 28));
    }, { passive: true });
  }

  function stepDrops(dt) {
    const W0 = 6.2;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.age += dt;
      if (d.age < d.free) {
        const damp = Math.exp(-1.9 * dt);
        for (let a = 0; a < 3; a++) { d.v[a] *= damp; d.p[a] += d.v[a] * dt; }
      } else {
        for (let a = 0; a < 3; a++) {
          const acc = -W0 * W0 * (d.p[a] - d.h[a]) - 2 * W0 * d.v[a];
          d.v[a] += acc * dt; d.p[a] += d.v[a] * dt;
        }
      }
      const dist = Math.hypot(d.p[0] - d.h[0], d.p[1] - d.h[1], d.p[2] - d.h[2]);
      if ((d.age > d.free + .4 && dist < .8) || d.age > 2.6) drops.splice(i, 1);
    }
  }

  // pose: slow bob and sway, the orientation follows the pointer / sensor softly; the capture hook can hold neutral
  let time = 0, neutral = false, rot = rotation(0, 0), T = [0, 0, 0];
  function pose(dt) {
    const k = 1 - Math.exp(-dt / .7);
    ptr.lookX += (ptr.tx - ptr.lookX) * k; ptr.lookY += (ptr.ty - ptr.lookY) * k;
    if (neutral || still) { rot = rotation(0, 0); T = [0, 0, 0]; return; }
    const yaw = ptr.lookX * .30 + Math.sin(time * .37) * .07;
    const pitch = -ptr.lookY * .20 + Math.sin(time * .29 + 1.3) * .05;
    rot = rotation(yaw, pitch);
    T = [0, Math.sin(time * .55) * 7, 0];
  }

  const dropBuf = new Float32Array(MAXD * 4), homeBuf = new Float32Array(MAXD * 4), segBuf = new Float32Array(MAXD * 4), segR = new Float32Array(MAXD);
  function render(mask = 0) {
    const n = Math.min(MAXD, drops.length);
    // css box that may contain metal: the projected slab plus every drop
    const K = VB[0] / rect[2], cx = rect[0] + rect[2] / 2, cy = rect[1] + rect[3] / 2;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = 0;
    const grow = (p, r) => { const q = apply(rot, p); z0 = Math.max(z0, -(q[2] + T[2]) + r + 6); const sx = cx + (q[0] + T[0]) / K, sy = cy - (q[1] + T[1]) / K, rr = r / K;
      x0 = Math.min(x0, sx - rr); x1 = Math.max(x1, sx + rr); y0 = Math.min(y0, sy - rr); y1 = Math.max(y1, sy + rr); };
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) grow([sx * VB[0] / 2, sy * VB[1] / 2, sz * (HALF + ROUND)], 8);
    for (let i = 0; i < n; i++) {
      const d = drops[i], dist = Math.hypot(d.p[0] - d.h[0], d.p[1] - d.h[1], d.p[2] - d.h[2]);
      grow(d.p, d.r + 4);
      const a = apply(rot, d.h), q = apply(rot, d.p);
      segBuf.set([cx + (a[0] + T[0]) / K, cy - (a[1] + T[1]) / K, cx + (q[0] + T[0]) / K, cy - (q[1] + T[1]) / K], i * 4);
      segR[i] = (d.r * 1.7 + 6) / K;          // drop + neck + dent + the normal/AO probes
      dropBuf.set([d.p[0], d.p[1], d.p[2], d.r], i * 4);
      const strand = d.r * .45 * Math.max(0, 1 - dist / (d.r * 4.));   // the strand thins and snaps
      homeBuf.set([d.h[0], d.h[1], d.h[2], strand], i * 4);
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
    gl.uniform4fv(dd.u.uDrop, dropBuf); gl.uniform4fv(dd.u.uHome, homeBuf); gl.uniform4fv(dd.u.uSeg, segBuf); gl.uniform1fv(dd.u.uSegR, segR); gl.uniform1i(dd.u.uN, n);
    gl.uniform1f(dd.u.uGrainT, still ? 0 : Math.floor(time * 12) / 12); gl.uniform1f(dd.u.uTime, time); gl.uniform1f(dd.u.uWob, still ? 0 : 1); gl.uniform1f(dd.u.uMask, mask);
    gl.uniform2f(dd.u.uLook, ptr.lookX, ptr.lookY);
    gl.uniform2f(dd.u.uPar, ptr.lookX, -ptr.lookY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // frame-rate adaptation: pixel ratio first (1.5 → 0.6)
  let acc = 0, frames = 0, lastT = performance.now(), fpsSeen = null, held = false, good = 0;
  function adapt(dt) {
    acc += dt; frames++;
    if (acc < 2) return;
    fpsSeen = frames / acc; acc = 0; frames = 0;
    // lower only on a clear shortfall, come back after three good windows (the drops cost only while they fly)
    if (held) return;
    if (fpsSeen < 45 && quality > .6) { quality = Math.max(.6, quality - .2); good = 0; size(); }
    else if (fpsSeen > 57 && quality < base && ++good >= 3) { quality = Math.min(base, quality + .2); good = 0; size(); }
    else if (fpsSeen <= 57) good = 0;
  }
  function tick(dt) { time += dt; stepDrops(dt); pose(dt); }

  let resizeQueued = false;
  addEventListener('resize', () => {
    if (resizeQueued) return; resizeQueued = true;
    requestAnimationFrame(() => { resizeQueued = false; size(); if (still) render(); });
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.remove('liquid-live'); }, { once: true });

  const api = {
    live: false, interactive, get quality() { return quality; }, get fps() { return fpsSeen; },
    // capture hook (?capture): deterministic frames for measurements
    pointer(x, y, down = true, t) { if (!down) { last = null; ptr.has = false; ptr.tx = 0; ptr.ty = 0; return; } onMove({ clientX: x, clientY: y, timeStamp: t }); },
    advance(seconds, fpsStep = 60) { const n = Math.round(seconds * fpsStep); for (let i = 0; i < n; i++) tick(1 / fpsStep); render(); },
    frame(mask = 0) { render(mask); },
    hold(q) { held = true; quality = q; size(); },   // measurements: a fixed pixel ratio, no adaptation
    neutral(on = true) { neutral = on; pose(0); },
    look(x, y) { ptr.tx = x; ptr.ty = y; ptr.lookX = x; ptr.lookY = y; },
    pose(yaw, pitch) { rot = rotation(yaw, pitch); T = [0, 0, 0]; },
    get time() { return time; },
    drops() {                                  // a drop is "detached" when there is a visible gap to the body
      return { active: drops.length, detached: drops.filter(d => {
        const [sd, half] = field.sample(d.p[0] + VB[0] / 2, VB[1] / 2 - d.p[1]);
        const tube = Math.min(ROUND, half * .86) + HALF;
        const gap = Math.max(sd, Math.abs(d.p[2]) - tube) - d.r;
        return gap > 3;
      }).length };
    },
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
