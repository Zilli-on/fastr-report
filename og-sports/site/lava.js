/* OG SPORTS v15 — the liquid logo in silver (own WebGL 2 code, no library, docs/V15_SCHNITT.md).
   One heavy body of liquid silver whose resting shape is the official mark, read from the official SVG and never redrawn. It is a
   smooth field, not grains: a hand bends it like a heavy skin (a damped spring sheet) and parts it. What is parted is drawn
   together by surface tension: the opening is blurred and cut at half, so every lip and every end is round, whatever way the
   cut went, and nothing thin can remain. The small letters stand still. The body has a front and a back, traced per pixel. */

const V = `#version 300 es
in vec2 a; out vec2 u; void main(){ u = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

/* sheet + opening + mark → body. R: e, linear across the edge (0 = edge, 1 = as thick as the O's stroke), G heat, B 1 = OG, 0 = the small letters, A 1 */
const RESOLVE_F = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D L, B, C; uniform vec2 res; uniform vec4 box, gridB, gridC; uniform float t, pull; out vec4 o;
const vec2 SZ = vec2(1276., 433.);
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
vec4 soft(sampler2D X, vec2 p){                                          /* B-spline: silver would show the kinks of a plain lookup */
  vec2 sz = vec2(textureSize(X, 0)), x = p * sz - .5, f = fract(x); x = floor(x);
  vec2 f2 = f * f, f3 = f2 * f, w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., a = w0 + w1, b = 1. - a;
  vec2 A = (x - .5 + w1 / a) / sz, C = (x + 1.5 + w3 / b) / sz;
  return (texture(X, A) * a.x + texture(X, vec2(C.x, A.y)) * b.x) * a.y + (texture(X, vec2(A.x, C.y)) * a.x + texture(X, C) * b.x) * b.y; }
void main(){
  vec2 p = (vec2(u.x, 1. - u.y) * res - box.xy) / (box.z / 1156.);      /* here, in units of the mark */
  if (p.x < -120. || p.x > 1276. || p.y < -120. || p.y > 340.) { o = vec4(-1., 0., 1., 1.); return; }
  if (p.y > 236.) { float e = soft(L, (p + 60.) / SZ).r; e += .004; o = vec4(e > 0. ? .62 * (1. - exp(-e * 26.)) : e, .3, 0., 1.); return; }      /* SPORTS: the mark itself, still and crisp */
  vec4 b = soft(B, (p - gridB.xy) / gridB.zw), c = soft(C, (p - gridC.xy) / gridC.zw);
  vec2 m = p - b.xy; m.x = m.x < 577. ? min(m.x + pull, 577.) : max(m.x - pull, 577.);
  float el = m.y > 234. ? -.055 * (m.y - 226.) : soft(L, (m + 60.) / SZ).r;
  vec2 a = m / vec2(150., 120.);                                      /* slow lumps travel through the thick strokes */
  float sw = sin(a.x + 1.4 * sin(a.y * 1.1 + t * .43) + t * .52) + .7 * sin(a.x * 1.9 - a.y * 1.3 - t * .61 + sin(a.y * 2.1 + t * .3)), in1 = smoothstep(-.5, .2, el);
  el += .025 * sw * in1 + max(el, 0.) * .05 * sw + .055 * in1;
  el = mix(el, smin(c.r, el + .40, .30), c.g);                                               /* near a cut the drawn-together body takes over, all of it one smooth skin */
  el = smin(el, (240. - p.y) * .055, .12);
  o = vec4(clamp(el, -1., 1.7), b.z, 1., 1.);
}`;
const DOWN_F = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D T; uniform float first; out vec4 o;
vec4 s(vec2 p){ vec4 t = texture(T, p); if (first > 1.5) { vec3 c = t.rgb * t.rgb; return vec4(c * smoothstep(.45, .95, dot(c, vec3(.3, .4, .3))), 1.); }
  if (first > .5) { float c = smoothstep(-.02, .10, t.r); return vec4(c, c * t.g, t.ba); } return t; }
void main(){ vec2 h = .5 / vec2(textureSize(T, 0));
  o = s(u) * .5 + (s(u + h * vec2(2, 2)) + s(u + h * vec2(-2, 2)) + s(u + h * vec2(2, -2)) + s(u - h * 2.)) * .125; }`;
const UP_F = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D T, S; uniform vec2 w; out vec4 o;
void main(){ vec2 h = .5 / vec2(textureSize(T, 0));
  vec4 t = (texture(T, u + h * vec2(-2, 0)) + texture(T, u + h * vec2(2, 0)) + texture(T, u + h * vec2(0, 2)) + texture(T, u + h * vec2(0, -2))) / 12.
         + (texture(T, u + h * vec2(-1, 1)) + texture(T, u + h) + texture(T, u + h * vec2(1, -1)) + texture(T, u - h)) / 6.;
  o = t * w.x + texture(S, u) * w.y; }`;

/* tileable detail: R soft fbm, G ridges (the crust's veins), B fine grain */
const NOISE_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o;
uvec2 h2(uvec2 v){ v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16; v.x += v.y * 1664525u; v.y += v.x * 1664525u; return v ^ (v >> 16); }
vec2 g(ivec2 i, int p, uint s){ i = ((i % p) + p) % p; vec2 r = vec2(h2(uvec2(i) + s * 71u) & 65535u) / 32767.5 - 1.; return r; }
float n(vec2 x, int p, uint s){ ivec2 i = ivec2(floor(x)); vec2 f = fract(x), w = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(dot(g(i,p,s), f), dot(g(i+ivec2(1,0),p,s), f-vec2(1,0)), w.x), mix(dot(g(i+ivec2(0,1),p,s), f-vec2(0,1)), dot(g(i+ivec2(1),p,s), f-vec2(1)), w.x), w.y); }
void main(){
  vec2 q = u + .035 * vec2(n(u * 5., 5, 9u), n(u * 5., 5, 10u)); float a = 0., r = 0., amp = .5; int p = 4;
  for (int k = 0; k < 6; k++) { a += amp * n(q * float(p), p, uint(k)); float t = 1. - abs(n(q * float(p), p, uint(k) + 20u)) * 2.2; r += amp * t * t * max(t, 0.); amp *= .52; p *= 2; }
  o = vec4(a * .7 + .5, clamp(r, 0., 1.), n(u * 128., 128, 40u) * .5 + .5, 1.); }`;

const SHADE_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o;
uniform sampler2D S, B, N; uniform vec2 res; uniform float t, cell, dpr, mask, Zh; uniform vec4 box, words[6]; uniform vec3 hand; uniform mat3 M;
const vec3 AG = vec3(.945, .960, .985), LIME = vec3(.76, 1., .017);    /* sterling silver, a breath cool; the comet's light */
vec2 uv(vec2 p){ return vec2(p.x, res.y - p.y) / res; }
float hgt(float e){ return e > 0. ? Zh * sqrt(1. - exp(-1.9 * e)) * 1.06 : e * Zh * .5; }     /* full round shoulders, a calm crown: a cast body */
float H(vec2 p){ vec2 v = textureLod(S, uv(p), 0.).rb; return hgt(v.x) * mix(.24, 1., step(.5, v.y)); }      /* the small letters are low, like jewellery on the same plate */
float smoothE(vec2 p){                                        /* B-spline: no lattice in the reflections */
  vec2 sz = vec2(textureSize(S, 0)), x = uv(p) * sz - .5, f = fract(x); x = floor(x);
  vec2 f2 = f * f, f3 = f2 * f, w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3;
  vec2 a = w0 + w1, b = w2 + w3, A = (x - .5 + w1 / a) / sz, C = (x + 1.5 + w3 / b) / sz;
  return (textureLod(S, A, 0.).r * a.x + textureLod(S, vec2(C.x, A.y), 0.).r * b.x) * a.y + (textureLod(S, vec2(A.x, C.y), 0.).r * a.x + textureLod(S, C, 0.).r * b.x) * b.y; }
/* the studio it stands in, a real room with walls, so reflections slide over the body as it turns: a wide soft box overhead, a tall
   window on the left, a narrow one on the right, a pale card on the floor, black flags in between. x right, y up, z to the viewer */
float rect(vec2 p, vec2 c, vec2 h, float s){ vec2 k = smoothstep(h + s, h - s, abs(p - c)); return k.x * k.y; }
vec3 studio(vec3 q, vec3 r, float s){                                       /* cool walls, slightly warm lamps: silver takes both */
  vec3 L = vec3(.95, .985, 1.03) * mix(.012, .10, smoothstep(-.45, .95, r.y)); const vec3 W = vec3(1.02, 1., .97), K = vec3(.955, .99, 1.03);
  if (r.y > .02) { vec2 p = q.xz + r.xz * (.95 - q.y) / r.y; L += W * rect(p, vec2(0., -.05), vec2(1.45, .22), .09 + s) * 1.15 + W * rect(p, vec2(0., -.78), vec2(1.6, .07), .07 + s) * 1.2; }      /* two long lamps under the ceiling: the lines along the upper shoulders */
  else if (r.y < -.02) { vec2 p = q.xz + r.xz * (-.62 - q.y) / r.y; L += K * rect(p, vec2(.05, .22), vec2(1.35, .26), .14 + s) * .85 * (1. - .5 * abs(p.x)); }      /* a pale card on the floor lifts the belly */
  /* the main light hangs large in front, above the viewer, with a clean lower edge: bright crown, a crisp line, then the deep dark of the room */
  if (r.z > .02) { vec2 p = q.xy + r.xy * (1.25 - q.z) / r.z; float key = smoothstep(-.28 - s * .8, -.12 + s, p.y) * smoothstep(1.55 + s, .85, p.y) * smoothstep(2.35 + s, 2.0, abs(p.x));
    L += W * key * (1.60 * exp(-1.45 * max(p.y + .05, 0.)) + .18) * (1. - .16 * p.x) + W * rect(p, vec2(-2.75, .10), vec2(.26, 1.2), .06 + s) * 1.3 + K * rect(p, vec2(2.75, .10), vec2(.18, 1.3), .05 + s) * 1.0; }
  else if (r.z < -.02) { L += K * .085 * smoothstep(-.8, .7, r.y); vec2 p = q.xy + r.xy * (-1.1 - q.z) / r.z; L += K * (rect(p, vec2(1.25, .0), vec2(.10, .9), .16 + s) * .40 + rect(p, vec2(-1.3, .1), vec2(.08, .8), .16 + s) * .32); }
  return L; }
void main(){
  vec2 cp = vec2(u.x, 1. - u.y) * res, ctr = box.xy + box.zw * .5;
  if (mask > .5 && mask < 1.5) { o = vec4(vec3(step(0., texture(S, uv(cp)).r)), 1.); return; }
  float U = box.z / 1156., cam = max(box.z * 1.4, 560.), Zm = Zh * 1.05;
  vec3 rw = vec3(cp - ctr, -cam), ro = vec3(0., 0., cam) * M, rd = rw * M;     /* the ray, turned into the body's own space (y down, z to us) */

  /* the wall behind: near black, neutral, one wide soft spot; the body's shadow lies on it */
  float Zw = box.z * .105, tw = (cam + Zw) / cam; vec2 wp = rw.xy * tw, g = u - .5, sp0 = (wp + vec2(0., U * 40.)) / vec2(box.z * .78, max(box.z * .44, res.y * .30));
  float vig = 1. - dot(g, g) * 1.1, spot = exp(-dot(sp0, sp0));
  float sh = texture(B, uv(ctr + wp + vec2(-.22, -.46) * Zw)).r, gl0 = texture(B, uv(ctr + wp)).r;
  float og = 1. - .6 * smoothstep(212., 238., (wp.y + box.w * .5) / U);          /* only OG throws a deep shadow; under the small letters it would read as a second word */
  vec3 col = vec3(.0026, .0027, .0029) * vig * vig + vec3(.0118, .0122, .0130) * spot * (1. - .96 * (1. - .97 * smoothstep(206., 230., (wp.y - .46 * Zw + box.w * .5) / U)) * smoothstep(.12, .62, sh)) * (1. - .75 * og * smoothstep(.10, .9, gl0));
  col *= 1. - .80 * og * smoothstep(.14, .70, texture(B, uv(ctr + wp + vec2(-.05, -.10) * Zw)).r);
  col += vec3(.0060, .0062, .0066) * exp(-3.2 * length((u - vec2(.5, -.12)) * vec2(.9, 1.35)));
  if (res.y > res.x) { vec2 l = vec2(u.x - .5, (1. - u.y) - .02) * vec2(1.5, 1.); col += vec3(.030, .031, .033) * exp(-dot(l, l) * 9.); }      /* upright screens: the lamp above it lights the wall */
  float grit = texture(N, gl_FragCoord.xy / 256. / dpr).b - .5;

  float t0 = (Zm - ro.z) / rd.z, t1 = (-Zm - ro.z) / rd.z; vec2 pa = ctr + ro.xy + rd.xy * t0, pb = ctr + ro.xy + rd.xy * t1, pm = (pa + pb) * .5;
  float hit = 0.; vec3 P = vec3(0.);
  if (texture(B, uv(pm)).r + texture(B, uv(pa)).r + texture(B, uv(pb)).r > .004) {
    float lo = t0, hi = t1, ds = (t1 - t0) / 24., tt = t0, best = -1e9, tb = t0;
    for (int i = 0; i < 24; i++) { tt += ds; vec3 p = ro + rd * tt; float g0 = H(ctr + p.xy) - abs(p.z); if (g0 > 0.) { hit = 1.; hi = tt; lo = tt - ds; break; } if (g0 > best) { best = g0; tb = tt; } }
    if (hit < .5 && best > -Zh * .30) { float w = ds * .5; for (int i = 0; i < 5; i++) { vec3 a = ro + rd * (tb - w), b = ro + rd * (tb + w); float ga = H(ctr + a.xy) - abs(a.z), gb = H(ctr + b.xy) - abs(b.z); if (max(ga, gb) > best) { best = max(ga, gb); tb += ga > gb ? -w : w; } w *= .5; if (best > 0.) { hit = 1.; hi = tb; lo = tb - ds * .5; break; } } }      /* a ray that only grazes the edge: look closer, or the outline breaks into dots */
    if (hit > .5) { for (int i = 0; i < 6; i++) { float md = (lo + hi) * .5; vec3 p = ro + rd * md; if (abs(p.z) < H(ctr + p.xy)) hi = md; else lo = md; } P = ro + rd * hi; }
  }
  vec3 hp = vec3((hand.xy - ctr) * vec2(1., -1.), Zh * 1.9);                   /* the comet floats just in front of the silver */
  if (hit > .5) {
    vec2 q = ctr + P.xy; float e = smoothE(q), ep = mix(cell * 2.4, max(cell * mix(1.2, 3., texture(S, uv(q)).b), box.z * .0066 * texture(S, uv(q)).b), smoothstep(.10, .65, e));      /* fine at the edge, wide on the crown: broad calm lights */
    vec2 de = vec2(smoothE(q + vec2(ep, 0.)) - smoothE(q - vec2(ep, 0.)), smoothE(q + vec2(0., ep)) - smoothE(q - vec2(0., ep))) / (2. * ep);
    float tiny = 1. - texture(S, uv(q)).b, ex = exp(-1.9 * max(e, 0.)), sd = P.z < 0. ? -1. : 1.; vec2 sl = de * Zh * 1.06 * .95 * ex / sqrt(max(1. - ex, .012)) * mix(1., .15, tiny);
    /* liquid: long slow ripples travel through the skin, livelier where it was just stirred */
    vec4 s = texture(S, uv(q)); float stir = s.g; vec2 w = (q - ctr) / box.z * 9.; w += .8 * vec2(sin(w.y * .7 + t * .31), sin(w.x * .6 - t * .27));
    vec2 mg = (vec2(cos(w.x * 1.1 + w.y * .5 + t * .43), cos(w.y * 1.3 - w.x * .4 - t * .37)) + .5 * vec2(cos(w.x * 2.3 - w.y * 1.1 - t * .59), cos(w.y * 2.1 + w.x * 1.2 + t * .51))) * (.010 + .030 * max(stir - .35, 0.)) * (1. - tiny);
    vec3 no = normalize(vec3(-sl - mg * smoothstep(0., .5, e), sd)), nb = (M * no) * vec3(1., -1., 1.);         /* world, y up: the lights stand still, the body turns */
    vec3 vw = normalize(vec3(-rw.xy, cam)) * vec3(1., -1., 1.), Pw = (M * P) * vec3(1., -1., 1.), at = Pw / box.z;
    float nv = clamp(dot(nb, vw), 0., 1.), fr = pow(1. - nv, 5.); vec3 r = reflect(-vw, nb), rb = (r * vec3(1., -1., 1.)) * M;

    /* silver mirrors itself: where the reflected ray runs into the body, it shows its own dark flank instead of the lights */
    float self = 0.; { vec3 s0 = P + no * cell; float dl = Zh * .34; for (int i = 1; i <= 6; i++) { float a = dl * float(i) * (1. + .22 * float(i)); vec3 z = s0 + rb * a; self = max(self, (H(ctr + z.xy) - abs(z.z)) / (Zh * .17 * float(i) + 1.)); } self = clamp(self, 0., 1.); }
    float graze = pow(1. - nv, 2.); vec3 sharp = studio(at, r, .02 + .55 * graze), satin = studio(at, normalize(r + nb * .55), .30);
    vec3 L = mix(sharp, satin, .10); L = mix(L, .03 + satin * .22, self * .88 * (1. - tiny));
    float thick = clamp(abs(P.z) / Zh, 0., 1.), ao = mix(.42, 1., smoothstep(.0, .55, thick)) * mix(.55, 1., smoothstep(-1., .3, P.z / Zh));
    vec3 c = mix(AG, vec3(1.), fr) * L * mix(ao, 1., .35 + .65 * tiny); c += AG * tiny * (.05 + .20 * nv * nv); c *= 1. + .35 * tiny;                /* the small letters must be read */
    /* the comet is a lamp: its own small reflection wanders over the silver, and a breath of its light lies around it */
    vec3 lv = hp - Pw; float ll = length(lv), al = dot(lv, r), d2 = al > 0. ? dot(lv, lv) - al * al : 1e9, R2 = box.z * box.z;
    c += mix(LIME, vec3(1.), .45) * hand.z * (exp(-d2 / (R2 * .00050)) * 1.5 + exp(-d2 / (R2 * .0045)) * .15) * (1. - self * .8) + LIME * hand.z * .10 * max(dot(nb, lv / ll), 0.) * exp(-ll * ll / (R2 * .012));
    c *= smoothstep(-.02, .05, e) * .75 + .25; c += c * grit * .03;
    col = c;
  }
  { vec2 hv = (hand.xy - cp) / box.z; col += mix(LIME, vec3(1.), .5) * .007 * hand.z * exp(-dot(hv, hv) * 60.) * (1. - hit); }
  if (mask > 1.5) { o = vec4(vec3(hit), 1.); return; }
  col += grit * .0035;
  col = max(col * (1. + col * .10) / (1. + col * .72), 0.);     /* soft shoulder: highlights stay wet, not clipped */
  float wd = 0.; for (int i = 0; i < 6; i++) { vec2 k = smoothstep(vec2(26.), vec2(4.), max(words[i].xy - cp, cp - words[i].zw)); wd = max(wd, k.x * k.y); }
  col *= mix(1., min(1., .105 / max(dot(col, vec3(.2126, .7152, .0722)), .001)), wd);     /* words stay readable whatever is dragged behind them */
  o = vec4(pow(col, vec3(1. / 2.1)), 1.);
}`;

/* last pass: smooth edges (after Lottes' FXAA, short form) and a little bloom */
const LAST_F = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D C, T; uniform vec2 px; out vec4 o;
float l(vec3 c){ return dot(c, vec3(.3, .5, .2)); }
void main(){
  vec3 m = texture(C, u).rgb; float a = l(texture(C, u + px * vec2(-1, 1)).rgb), b = l(texture(C, u + px).rgb), c = l(texture(C, u - px).rgb), d = l(texture(C, u + px * vec2(1, -1)).rgb), e = l(m);
  float lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d)));
  if (hi - lo > .035) { vec2 r = vec2((c + d) - (a + b), (a + c) - (b + d)); r.x = -((a + b) - (c + d)); float k = max((a + b + c + d) * .03125, .0078);
    r /= min(abs(r.x), abs(r.y)) + k; r = clamp(r, -6., 6.) * px;
    vec3 A = .5 * (texture(C, u - r * .1667).rgb + texture(C, u + r * .1667).rgb), Z = A * .5 + .25 * (texture(C, u - r * .5).rgb + texture(C, u + r * .5).rgb); float z = l(Z); m = z < lo || z > hi ? A : Z; }
  vec3 g = texture(T, u).rgb; o = vec4(sqrt(m * m + g * .30), 1.);
}`;

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const LW = 1156, LH = 313, PAD = 60, TW = LW + 2 * PAD, TH = LH + 2 * PAD, DT = 1 / 60;   // mark units = units of the official SVG

export function start({ canvas, logo, scenes, solids, onFirst = () => {}, onLost = () => {}, onGuide = () => {}, capture = false }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const fine = !!gl.getExtension('EXT_color_buffer_float') && !!gl.getExtension('OES_texture_float_linear');      // a mirror shows every rounding step: full floats for the surface where the device has them
  gl.getExtension('EXT_float_blend');

  const compile = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n'));
    const loc = {}; return { p, u: n => n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n)) };
  };
  const P = { resolve: compile(V, RESOLVE_F), down: compile(V, DOWN_F), up: compile(V, UP_F), noise: compile(V, NOISE_F), shade: compile(V, SHADE_F), last: compile(V, LAST_F) };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const flat = gl.createVertexArray(); gl.bindVertexArray(flat); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const target = (w, h, { fmt = gl.RGBA16F, type = gl.HALF_FLOAT, wrap = gl.CLAMP_TO_EDGE, n = 1 } = {}) => {
    const fb = gl.createFramebuffer(), all = []; gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (let i = 0; i < n; i++) {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, gl.RGBA, type, null); all.push(tex);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
    }
    gl.drawBuffers(all.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return { tex: all[0], all, fb, w, h };
  };
  const free = t => { if (t) { t.all.forEach(x => gl.deleteTexture(x)); gl.deleteFramebuffer(t.fb); } };
  const into = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height); };
  const bind = (prog, name, tex, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(prog.u(name), unit); };
  const draw = () => { gl.bindVertexArray(flat); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

  const noise = target(512, 512, { fmt: gl.RGBA8, type: gl.UNSIGNED_BYTE, wrap: gl.REPEAT });
  into(noise); gl.useProgram(P.noise.p); draw();
  gl.bindTexture(gl.TEXTURE_2D, noise.tex); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  /* ── the mark, from the official SVG <img>: an inflated height and evenly spread seats ── */
  let markTex, on, markE, reach;
  function readMark(img) {
    const c = document.createElement('canvas'); c.width = TW; c.height = TH; const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, PAD, PAD, LW, LH); const A = cx.getImageData(0, 0, TW, TH).data; on = new Uint8Array(TW * TH); const inside = [];
    for (let i = 0; i < on.length; i++) if (A[i * 4 + 3] > 127) { on[i] = 1; inside.push(i); }
    /* like a pillow under pressure: ∇²φ = −1 with φ = 0 at the outline. Soft everywhere, no crease along the middle */
    const e = new Float32Array(TW * TH); for (let k = 0; k < 80; k++) for (const i of inside) e[i] += 1.88 * ((e[i - 1] + e[i + 1] + e[i - TW] + e[i + TW] + 1) * .25 - e[i]);
    for (const i of inside) e[i] /= 600;
    markE = Float32Array.from(e);
    /* outside: minus the distance (chamfer, two sweeps), continuing the slope of the edge */
    const d = new Float32Array(TW * TH).fill(1e3); for (const i of inside) d[i] = 0;
    const near = (i, j, w) => { if (d[j] + w < d[i]) d[i] = d[j] + w; };
    for (let y = 1; y < TH - 1; y++) for (let x = 1, i = y * TW + 1; x < TW - 1; x++, i++) { near(i, i - 1, 1); near(i, i - TW, 1); near(i, i - TW - 1, 1.414); near(i, i - TW + 1, 1.414); }
    for (let y = TH - 2; y > 0; y--) for (let x = TW - 2, i = y * TW + x; x > 0; x--, i--) { near(i, i + 1, 1); near(i, i + TW, 1); near(i, i + TW + 1, 1.414); near(i, i + TW - 1, 1.414); }
    reach = Float32Array.from(e, (v, i) => on[i] ? 1.7 * v * 17 : -d[i]);        // signed, inside positive, near the edge in units of the mark: enough for the opening
    for (let i = 0; i < e.length; i++) if (!on[i]) e[i] = -Math.min(1, (d[i] - .5) * ((i / TW | 0) > PAD + 238 ? .024 : .055));
    const b = new Float32Array(e.length); for (let k = 0; k < 2; k++) { b.set(e); for (let y = 1; y < TH - 1; y++) for (let x = 1, i = y * TW + 1; x < TW - 1; x++, i++) e[i] = b[i] * .25 + (b[i - 1] + b[i + 1] + b[i - TW] + b[i + TW]) * .125 + (b[i - TW - 1] + b[i - TW + 1] + b[i + TW - 1] + b[i + TW + 1]) * .0625; }
    markTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, markTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, fine ? gl.R32F : gl.R16F, TW, TH, 0, gl.RED, gl.FLOAT, e);
    for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
  }
  /* ── sizes ── */
  let W = 1, H = 1, dpr = 1, cell = 1, surfT, sceneT, downs = [], ups = [], glow = [];
  const phone = matchMedia('(max-width: 767px)').matches || (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600);
  let quality = Math.min(devicePixelRatio || 1, phone ? 2 : 1.5);
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (!w || !h) return;
    W = w; H = h; dpr = quality; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    [surfT, sceneT, ...downs, ...ups, ...glow].forEach(free);
    cell = phone ? .8 : 1.1;
    surfT = target(Math.ceil(W / cell), Math.ceil(H / cell), fine ? { fmt: gl.RGBA32F, type: gl.FLOAT } : {}); sceneT = target(canvas.width, canvas.height, { fmt: gl.RGBA8, type: gl.UNSIGNED_BYTE });
    downs = []; ups = []; const b0 = phone ? 3 : 5;
    for (let i = 0, a = Math.ceil(W / b0), b = Math.ceil(H / b0); i < 5; i++) { downs.push(target(a, b)); if (i < 4) ups.push(target(a, b)); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); }
    glow = [4, 8, 16, 8, 4].map(k => target(Math.ceil(canvas.width / k), Math.ceil(canvas.height / k)));
  }

  /* ── matter: a heavy skin (nodes every NS units: displacement, velocity, heat) and an opening (cells every GS units) ── */
  const X0 = -110, Y0 = -110, NS = 12, NX = 116, NY = 34, GS = 5, GX = 276, GY = 74, SPRING = 30, DAMP = 4.4;      // heavy: one and a half swings, then it rests
  const ux = new Float32Array(NX * NY), uy = new Float32Array(NX * NY), vx = new Float32Array(NX * NY), vy = new Float32Array(NX * NY), heat = new Float32Array(NX * NY).fill(.3), sheet = new Float32Array(NX * NY * 4), way = new Float32Array(NX * NY * 3);
  const part = new Float32Array(GX * GY), bodyO = new Float32Array(GX * GY), bodyG = new Float32Array(GX * GY), wide = new Float32Array(GX * GY), swap = new Float32Array(GX * GY), opening = new Float32Array(GX * GY * 4);
  const pose = { connect: 0, run: 0, seen: 0 };                       // how much of each part's own way of moving is on
  let box = [0, 0, 1, 1], U = 1, time = 40, pull = 0, work = 0, hold = false, side = 1, pen = null, sheetT, openT;
  const ptr = { x: -1e4, y: -1e4, lx: -1e4, ly: -1e4, vx: 0, vy: 0, on: 0, still: 9 }, cuts = [], turn = [0, 0], tilt = [0, 0], M = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const rects = [], words = new Float32Array(24), lamp = [0, 0, 0];
  const LIFE = 1.90, HOLD = .80, SHUT = .85;                           // a cut stands open, then its lips meet

  function build() {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {        // which way the stroke runs here (structure tensor of the height), and how clearly
      const cx = Math.round(X0 + i * NS + PAD), cy = Math.round(Y0 + j * NS + PAD); let a = 0, b = 0, c = 0;
      for (let v = -36; v <= 36; v += 4) for (let u = -36; u <= 36; u += 4) { const xx = cx + u, yy = cy + v, k = yy * TW + xx; if (xx < 1 || yy < 1 || xx >= TW - 1 || yy >= PAD + 236 || !on[k]) continue; const dx = markE[k + 1] - markE[k - 1], dy = markE[k + TW] - markE[k - TW]; a += dx * dx; b += dx * dy; c += dy * dy; }
      const l = Math.hypot(a - c, 2 * b), q = .5 * Math.atan2(2 * b, a - c) + Math.PI / 2, o = (j * NX + i) * 3; way[o] = Math.cos(q); way[o + 1] = Math.sin(q); way[o + 2] = l / (a + c + 1e-9); }
    const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fine ? gl.RGBA32F : gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    sheetT = tex(NX, NY); openT = tex(GX, GY); hold = true; pour(); match(); hold = false; pour(); shape();
  }
  const upload = (t, w, h, data) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, data); };
  const nudge = (dx, dy) => { for (let k = 0; k < ux.length; k++) { ux[k] = clamp(ux[k] + dx, -50, 50); uy[k] = clamp(uy[k] + dy, -50, 50); } };
  const depth = (px, py) => { const i = px + PAD | 0, j = py + PAD | 0; return i < 0 || j < 0 || i >= TW || j >= PAD + 236 ? -40 : reach[j * TW + i]; };

  /* the sheet as the picture sees it: what the hand did plus the slow swell and each part's own movement. Towards SPORTS it stands firmer */
  function pour() {
    const t = time, a = hold ? 0 : 1, lean = pose.run * .24, beat = pose.run * 11, br = pose.seen * .045 * Math.sin(t * .9); pull = a * pose.connect * (22 + 25 * Math.sin(t * 1.1));
    for (let j = 0, k = 0; j < NY; j++) { const Y = Y0 + j * NS, base = 1 - smooth((Y - 60) / 85);      // the lower strokes give way upwards only, as a whole: never squeezed flat against SPORTS
      for (let i = 0; i < NX; i++, k++) { const X = X0 + i * NS;
        sheet[k * 4] = ux[k] * (.45 + .55 * base) + a * ((X - 578) * br - (Y - 232) * lean + 1.8 * (Math.sin(Y / 62 + t * .83) + .6 * Math.sin(X / 118 - t * .57)));
        const dy = uy[k] + a * ((Y - 200) * br + beat * Math.sin(X / 105 + t * 5.2) * (.35 + .65 * base) + 2.3 * (Math.sin(X / 142 + t * .71) + .55 * Math.sin(X / 71 - t * .93 + Y / 90)));
        sheet[k * 4 + 1] = dy > 0 ? dy * (.10 + .90 * base) : dy; sheet[k * 4 + 2] = heat[k]; } }
  }

  /* three box blurs, close to a Gaussian of r + ½ cells */
  function blur(f, r) {
    const n = 2 * r + 1, inv = 1 / n;
    for (let pass = 0; pass < 3; pass++) {
      for (let j = 0; j < GY; j++) { const o = j * GX; let s = f[o] * (r + 1); for (let i = 1; i <= r; i++) s += f[o + i]; for (let i = 0; i < GX; i++) { swap[o + i] = s * inv; s += f[o + Math.min(GX - 1, i + r + 1)] - f[o + Math.max(0, i - r)]; } }
      for (let i = 0; i < GX; i++) { let s = swap[i] * (r + 1); for (let j = 1; j <= r; j++) s += swap[i + j * GX]; for (let j = 0; j < GY; j++) { f[i + j * GX] = s * inv; s += swap[i + Math.min(GY - 1, j + r + 1) * GX] - swap[i + Math.max(0, j - r) * GX]; } }
    }
  }
  /* the opening: capsules along the way of the hand, each with its own age. Then surface tension: blur the parted body, cut at half */
  const like = new Float32Array(GX * GY).fill(1);                      // slim strokes are lower than broad ones: the drawn-together body keeps the height the mark has here
  function match() {
    cuts.push({ x1: -9e3, y1: 0, x2: -9e3, y2: 0, r1: -9, r2: -9 }); shape(); cuts.length = 0; const own = bodyO, all = bodyG;
    for (let j = 0, k = 0; j < GY; j++) for (let i = 0; i < GX; i++, k++) { const x = X0 + i * GS + PAD, y = Y0 + j * GS + PAD, e = x < 0 || y < 0 || x >= TW || y >= PAD + 236 ? 0 : markE[y * TW + x], g = e > 0 ? Math.max(0, opening[k * 4] - .035) : 0; own[k] = e; all[k] = g; }
    blur(own, 4); blur(all, 4); for (let k = 0; k < like.length; k++) like[k] = clamp((own[k] + .004) / (all[k] + .004), .45, 1.15); }
  const spread = r => GS * Math.sqrt(((2 * r + 1) ** 2 - 1) / 4), SO = 4, SG = 3; let quiet = false;       // the G has slimmer strokes and a slot: less tension
  function shape() {
    if (!cuts.length) { if (!quiet) for (let k = 0; k < part.length; k++) { opening[k * 4] = opening[k * 4 + 1] = 0; } quiet = true; return; }
    quiet = false; part.fill(1);
    for (const c of cuts) {
      const dx = c.x2 - c.x1, dy = c.y2 - c.y1, l2 = dx * dx + dy * dy + 1e-6, m = Math.max(c.r1, c.r2) + 9; if (m <= 0) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(c.x1, c.x2) - m - X0) / GS)), i1 = Math.min(GX - 1, (Math.max(c.x1, c.x2) + m - X0) / GS | 0), j0 = Math.max(0, Math.ceil((Math.min(c.y1, c.y2) - m - Y0) / GS)), j1 = Math.min(GY - 1, (Math.max(c.y1, c.y2) + m - Y0) / GS | 0);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = X0 + i * GS - c.x1, py = Y0 + j * GS - c.y1, q = clamp((px * dx + py * dy) / l2, 0, 1), d = Math.hypot(px - dx * q, py - dy * q) - mix(c.r1, c.r2, q), v = smooth(d / 16 + .5), k = j * GX + i; if (v < part[k]) part[k] = v; }
    }
    for (let j = 0, k = 0; j < GY; j++) { const Y = Y0 + j * GS, nj = Math.min(NY - 2, j * GS / NS | 0), fy = j * GS / NS - nj;
      for (let i = 0; i < GX; i++, k++) { const ni = Math.min(NX - 2, i * GS / NS | 0), fx = i * GS / NS - ni, o = (nj * NX + ni) * 4, q = o + NX * 4, at = n => (sheet[o + n] * (1 - fx) + sheet[o + 4 + n] * fx) * (1 - fy) + (sheet[q + n] * (1 - fx) + sheet[q + 4 + n] * fx) * fy;
        let px = X0 + i * GS - at(0); const py = Y - at(1); px = px < 577 ? Math.min(px + pull, 577) : Math.max(px - pull, 577);
        const v = smooth(depth(px, py) / 10 + .5) * part[k], o1 = X0 + i * GS < 577; bodyO[k] = o1 ? v : 0; bodyG[k] = o1 ? 0 : v; wide[k] = 1 - part[k]; } }
    blur(bodyO, SO); blur(bodyG, SG); blur(wide, 6);      // O and G apart: they never melt into each other
    for (let k = 0; k < wide.length; k++) {
      const b = clamp(Math.max(bodyO[k], bodyG[k]), .002, .998), d = Math.min(35.5, Math.log(b / (1 - b)) * spread(bodyO[k] > bodyG[k] ? SO : SG) / 1.7), near = smooth(wide[k] * 4);
      opening[k * 4] = (d > 0 ? d * (71 - d) / 1200 * like[k] : d * .0592) + .035; opening[k * 4 + 1] = near;
    }
  }

  function burst(px, py) { cuts.push({ x1: px, y1: py, x2: px, y2: py, a1: 0, a2: 0, w1: 56, w2: 56, r1: 0, r2: 0 });      // a tap: a round hole and a wave
    for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) { const dx = X0 + i * NS - px, dy = Y0 + j * NS - py, d = Math.hypot(dx, dy) + 1, f = Math.exp(-d * d / 16000) * Math.min(1, d / 40) * 330; vx[k] += dx / d * f; vy[k] += dy / d * f; heat[k] += Math.exp(-d * d / 20000) * .5; } }

  const open = age => age < .09 ? smooth(age / .09) : 1 - 1.22 * smooth((age - HOLD) / SHUT);
  function step() {
    time += DT; const mx = (ptr.x - box[0]) / U, my = (ptr.y - box[1]) / U, lx = (ptr.lx - box[0]) / U, ly = (ptr.ly - box[1]) / U, dx = mx - lx, dy = my - ly, dl = Math.hypot(dx, dy);
    ptr.vx = mix(ptr.vx, dx / DT, .5); ptr.vy = mix(ptr.vy, dy / DT, .5); const sp = Math.hypot(ptr.vx, ptr.vy); work += ((ptr.on ? Math.min(sp, 5000) : 0) - work) * .03; ptr.still = sp > 30 ? 0 : ptr.still + DT;
    const drive = ptr.on ? smooth((sp - 40) / 420) * (1 - .45 * smooth((work - 1500) / 2000)) : 0, nx = dl > .01 ? dx / dl : 0, ny = dl > .01 ? dy / dl : 0; let along = 0;
    if (drive > .02 && dl > .3) {
      /* a hand that runs along a stroke would split it into two thin bands. Heavy matter goes aside in one piece, to the side where more of it lies */
      const i = clamp(Math.round((mx - X0) / NS), 0, NX - 1), j = clamp(Math.round((my - Y0) / NS), 0, NY - 1), o = (j * NX + i) * 3; along = smooth(((nx * way[o] + ny * way[o + 1]) ** 2 * way[o + 2] - .34) / .34);
      const g = 14, lat = (depth(mx - ny * g, my + nx * g) - depth(mx + ny * g, my - nx * g)); if (my > 140 && Math.abs(nx) > .3) side = nx > 0 ? -1 : 1; else if (Math.abs(lat) > 5) side = lat > 0 ? 1 : -1;
      for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) {
        const qx = X0 + i * NS - lx, qy = Y0 + j * NS - ly, u = clamp((qx * dx + qy * dy) / (dl * dl), 0, 1), d2 = (qx - dx * u) ** 2 + (qy - dy * u) ** 2; if (d2 > 26000) continue;
        const f = Math.exp(-d2 / 4000) * drive, tx = mix(nx * 18, -ny * side * 30, along), ty = mix(ny * 18, nx * side * 30, along), r = Math.min(1, f * .34);
        vx[k] += ((tx - ux[k]) * 13 - vx[k]) * r; vy[k] += ((ty - uy[k]) * 13 - vy[k]) * r; heat[k] = Math.min(1, heat[k] + f * DT * 5);
      }
    }
    /* the opening follows the hand; a new piece every few units, the last one always reaches the hand */
    const R = Math.max(25.5, Math.min(32, 11 / U)) * drive * (1 - .96 * smooth((along - .15) / .5)) * (1 - .17 * smooth((mx - 640) / 120));      // the right half of the G is slim: a slimmer cut
    if (drive > .05 && dl > .3) {
      if (!pen) pen = { x: lx, y: ly, w: R * .7, c: null };
      const c = pen.c; if (c && Math.hypot(mx - c.x1, my - c.y1) < 9) { c.x2 = mx; c.y2 = my; c.w2 = R; c.a2 = 0; } else { if (c) { pen.x = c.x2; pen.y = c.y2; pen.w = c.w2; } cuts.push(pen.c = { x1: pen.x, y1: pen.y, x2: mx, y2: my, a1: c ? c.a2 : 0, a2: 0, w1: pen.w, w2: R, r1: 0, r2: 0 }); }
    } else pen = null;
    /* a long way through the mark: the older openings close faster while new ones appear, so O and G stay O and G */
    let way1 = 0; for (let i = cuts.length - 1; i >= 0; i--) { const c = cuts[i], hurry = DT * (1 + 2.6 * smooth((way1 - 380) / 280)); if (c.r2 > 6 && depth((c.x1 + c.x2) / 2, (c.y1 + c.y2) / 2) > -12) way1 += Math.hypot(c.x2 - c.x1, c.y2 - c.y1) * 2.2; way1 += Math.hypot(c.x2 - c.x1, c.y2 - c.y1) * .45; c.a1 += hurry; c.a2 += c === pen?.c ? DT : hurry; c.r1 = c.w1 * open(c.a1) - (c.a1 > .5 ? 2 : 0); c.r2 = c.w2 * open(c.a2) - (c.a2 > .5 ? 2 : 0); if (Math.min(c.a1, c.a2) > LIFE) cuts.splice(i, 1); }

    const cool = 1 - Math.exp(-DT * 1.1);
    for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) {      // spring to its place, drag along with its neighbours
      const l = i ? k - 1 : k, r = i < NX - 1 ? k + 1 : k, a = j ? k - NX : k, b = j < NY - 1 ? k + NX : k;
      vx[k] += (-ux[k] * SPRING - vx[k] * DAMP) * DT + (vx[l] + vx[r] + vx[a] + vx[b] - 4 * vx[k]) * .10 + (ux[l] + ux[r] + ux[a] + ux[b] - 4 * ux[k]) * 1.6;
      vy[k] += (-uy[k] * SPRING - vy[k] * DAMP) * DT + (vy[l] + vy[r] + vy[a] + vy[b] - 4 * vy[k]) * .10 + (uy[l] + uy[r] + uy[a] + uy[b] - 4 * uy[k]) * 1.6;
      heat[k] += (.3 - heat[k]) * cool;
    }
    for (let k = 0; k < ux.length; k++) { ux[k] = clamp(ux[k] + vx[k] * DT, -52, 52); uy[k] = clamp(uy[k] + vy[k] * DT, -52, 52); }
    pour(); shape(); ptr.lx = ptr.x; ptr.ly = ptr.y;

    lamp[2] += ((ptr.on ? 1 : 0) - lamp[2]) * .08; if (ptr.on) { lamp[0] = ptr.sx; lamp[1] = ptr.sy; }
    /* it leans towards the hand (or with the phone) and sways a little on its own */
    const wy = (.20 + pose.seen * .20) * Math.sin(time * .46) + tilt[0] + (ptr.on ? (ptr.sx / W - .5) * .62 : 0), wp = .15 + .06 * Math.sin(time * .37 + 1) + tilt[1] + (ptr.on ? (ptr.sy / H - .5) * -.34 : 0), kt = 1 - Math.exp(-DT * 3.2);
    turn[0] += (wy - turn[0]) * kt; turn[1] += (wp - turn[1]) * kt;
    const cy = Math.cos(turn[0]), sy = Math.sin(turn[0]), cp = Math.cos(turn[1]), sn = Math.sin(turn[1]); M.set([cy, 0, -sy, -sy * sn, cp, -cy * sn, sy * cp, sn, cy * cp]);
  }

  /* ── drawing ── */
  function render(mask = 0) {
    upload(sheetT, NX, NY, sheet); upload(openT, GX, GY, opening);
    let p = P.resolve; into(surfT); gl.useProgram(p.p); bind(p, 'L', markTex, 0); bind(p, 'B', sheetT, 1); bind(p, 'C', openT, 2);
    gl.uniform2f(p.u('res'), W, H); gl.uniform4f(p.u('box'), ...box); gl.uniform4f(p.u('gridB'), X0 - NS / 2, Y0 - NS / 2, NX * NS, NY * NS); gl.uniform4f(p.u('gridC'), X0 - GS / 2, Y0 - GS / 2, GX * GS, GY * GS); gl.uniform1f(p.u('t'), time % 1000); gl.uniform1f(p.u('pull'), pull); draw();
    p = P.down; gl.useProgram(p.p); let src = surfT; downs.forEach((d, i) => { into(d); bind(p, 'T', src.tex, 0); gl.uniform1f(p.u('first'), i ? 0 : 1); draw(); src = d; });
    p = P.up; gl.useProgram(p.p); const wt = [[.42, .40], [.62, .42], [.80, .36], [.95, .30]];
    for (let i = 3; i >= 0; i--) { into(ups[i]); bind(p, 'T', src.tex, 0); bind(p, 'S', downs[i].tex, 1); gl.uniform2f(p.u('w'), ...wt[i]); draw(); src = ups[i]; }
    into(mask ? null : sceneT); p = P.shade; gl.useProgram(p.p); bind(p, 'S', surfT.tex, 0); bind(p, 'B', ups[0].tex, 1); bind(p, 'N', noise.tex, 2);
    words.fill(-999); words.set(rects.slice(0, 24));
    gl.uniform2f(p.u('res'), W, H); gl.uniform1f(p.u('t'), time % 1000); gl.uniform1f(p.u('cell'), cell); gl.uniform1f(p.u('dpr'), dpr); gl.uniform1f(p.u('mask'), mask); gl.uniform1f(p.u('Zh'), box[2] * .074); gl.uniformMatrix3fv(p.u('M'), false, M);
    gl.uniform4f(p.u('box'), ...box); gl.uniform3f(p.u('hand'), ...lamp); gl.uniform4fv(p.u('words'), words); draw();
    if (mask) return;
    p = P.down; gl.useProgram(p.p); src = sceneT; for (let i = 0; i < 3; i++) { into(glow[i]); bind(p, 'T', src.tex, 0); gl.uniform1f(p.u('first'), i ? 0 : 2); draw(); src = glow[i]; }
    p = P.up; gl.useProgram(p.p); for (const i of [3, 4]) { into(glow[i]); bind(p, 'T', src.tex, 0); bind(p, 'S', glow[4 - i].tex, 1); gl.uniform2f(p.u('w'), .6, .4); draw(); src = glow[i]; }
    into(null); p = P.last; gl.useProgram(p.p); bind(p, 'C', sceneT.tex, 0); bind(p, 'T', src.tex, 1); gl.uniform2f(p.u('px'), 1 / canvas.width, 1 / canvas.height); draw();
  }

  /* ── page: where the mark belongs right now, where the words are ── */
  function readPage() {
    /* centre of one part to the centre of the next: in between the mass flows from place to place */
    const mid = H / 2, list = scenes.map(e => { const r = e.el.getBoundingClientRect(); return r.top + r.height / 2; }); let best = 0;
    for (let i = 0; i < list.length; i++) if (list[i] <= mid + 1) best = i;
    const slot = i => { const r = scenes[i].mark.getBoundingClientRect(); return [r.left, r.top, r.width]; }, a = slot(best), nxt = best + 1 < list.length;
    const at = nxt ? smooth(((mid - list[best]) / (list[best + 1] - list[best]) - .12) / .76) : 0, b = nxt ? slot(best + 1) : a, to = a.map((v, i) => mix(v, b[i], at));
    /* the matter travels along with its place and lags behind a little: it sloshes, but it never loses the mark */
    const was = box, dx = clamp((to[0] + to[2] / 2 - was[0] - was[2] / 2) * .16, -60, 60), dy = clamp((to[1] - was[1]) * .16, -60, 60); box = [to[0], to[1], to[2], to[2] * LH / LW]; U = box[2] / LW;
    if (dx || dy) nudge(-dx / U, -dy / U);
    for (const n in pose) { const want = (scenes[best].kind === n ? 1 - at : 0) + (nxt && scenes[best + 1].kind === n ? at : 0); pose[n] += (want - pose[n]) * .05; }
    rects.length = 0; let group = null;
    for (const e of solids) { const r = e.getBoundingClientRect(); if (r.bottom < -40 || r.top > H + 40 || !r.width) continue; const g = e.closest('.copy'), n = rects.length - 4;
      if (g && g === group) { rects[n] = Math.min(rects[n], r.left); rects[n + 1] = Math.min(rects[n + 1], r.top); rects[n + 2] = Math.max(rects[n + 2], r.right); rects[n + 3] = Math.max(rects[n + 3], r.bottom); } else rects.push(r.left, r.top, r.right, r.bottom); group = g; }
  }

  /* nobody has touched it yet: an unseen hand cuts through once or twice, so everyone sees that it can be done */
  let idle = 0, ghost = -1, shown = 0, ga = 0, gx = 0;
  function invite(dt) {
    if (ghost < 0) { idle += dt; if (shown > 2 || idle < (shown ? 11 : 3.4)) return; ghost = 0; idle = 0; gx = [.27, .73, .42][shown++]; ga = shown % 2 ? .5 : -.5; }
    ghost += dt / .75; if (ghost >= 1) { ghost = -1; off(); onGuide(); return; }
    const u = (smooth(ghost) - .5) * box[2] * .40; { const ax = box[0] + box[2] * gx + u * ga, ay = box[1] + box[3] * .34 + u; move(ax, ay); onGuide(ax, ay); }
  }
  const human = () => { shown = 9; if (ghost >= 0) { ghost = -1; off(); onGuide(); } };

  /* ── input: from the screen onto the turned plane of the mark ── */
  const onto = (sx, sy) => { const cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2, cam = Math.max(box[2] * 1.4, 560), r = [sx - cx, sy - cy, -cam], o = [0, 0, cam], back = v => [0, 3, 6].map(k => v[0] * M[k] + v[1] * M[k + 1] + v[2] * M[k + 2]), O = back(o), D = back(r), t = -O[2] / D[2]; return [cx + O[0] + D[0] * t, cy + O[1] + D[1] * t]; };
  const move = (sx, sy) => { const [a, b] = onto(sx, sy); if (!ptr.on) { ptr.lx = a; ptr.ly = b; ptr.vx = ptr.vy = 0; } ptr.x = a; ptr.y = b; ptr.sx = sx; ptr.sy = sy; ptr.on = 1; };
  const tap = (sx, sy) => { const [a, b] = onto(sx, sy); burst((a - box[0]) / U, (b - box[1]) / U); };
  const off = () => { ptr.on = 0; ptr.x = ptr.lx; ptr.y = ptr.ly; };
  if (!capture) {
    addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { human(); move(e.clientX, e.clientY); } }, { passive: true });
    addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && e.button === 0 && !e.target.closest('dialog, button, a')) tap(e.clientX, e.clientY); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', off);
    let t0 = null;   // touch events keep coming while the page scrolls, so the finger cuts and scrolls at once
    addEventListener('touchstart', e => { human(); const q = e.touches[0]; t0 = [q.clientX, q.clientY, performance.now()]; ptr.on = 0; move(q.clientX, q.clientY); }, { passive: true });
    addEventListener('touchmove', e => { const q = e.touches[0]; move(q.clientX, q.clientY); }, { passive: true });
    addEventListener('touchend', e => { const q = e.changedTouches[0]; if (t0 && Math.hypot(q.clientX - t0[0], q.clientY - t0[1]) < 10 && performance.now() - t0[2] < 350 && !e.target.closest('dialog, button, a')) tap(q.clientX, q.clientY); off(); }, { passive: true });
    addEventListener('touchcancel', off, { passive: true });
    let g0 = null;   // tilt where the browser gives it without asking (Android); iOS would need a permission dialog, so there it only sways
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; g0 ||= [e.gamma, e.beta]; g0[0] += (e.gamma - g0[0]) * .004; g0[1] += (e.beta - g0[1]) * .004; tilt[0] = clamp((e.gamma - g0[0]) * .014, -.34, .34); tilt[1] = clamp((e.beta - g0[1]) * -.010, -.22, .22); }, { passive: true });
  }
  addEventListener('resize', () => { if (phone && canvas.clientWidth === W && Math.abs(canvas.clientHeight - H) < 120) return; resize(); readPage(); });

  readMark(logo); build(); resize(); readPage(); for (let i = 0; i < 30; i++) step(); render(); onFirst();

  let last = 0, acc = 0, alive = true, slow = 0, fpsT = 0, fpsN = 0, fps = 0;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; onLost(); });
  function tick(now) {
    if (!alive) return; requestAnimationFrame(tick); if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || DT); last = now;
    readPage(); invite(dt); acc = Math.min(acc + dt, DT * 2.2);
    let n = 0; while (acc >= DT * .75 && n++ < 2) { step(); acc = Math.max(0, acc - DT); }
    render();
    fpsN++; fpsT += dt; if (fpsT > 1.5) { fps = fpsN / fpsT; fpsN = fpsT = 0; if (fps < 52) { if (++slow > 1 && quality > .7) { quality = Math.max(.7, quality - .2); slow = 0; resize(); } } else slow = 0; }
  }
  const api = { get fps() { return fps; }, get quality() { return quality; }, get n() { return GX * GY; }, get cuts() { return cuts.length; }, get box() { return box; }, get time() { return time; } };
  if (capture) Object.assign(api, {
    pointer: (a, b, on = true) => on ? move(a, b) : off(), tap, hold: v => { hold = v; }, hit: () => [ptr.x, ptr.y],
    advance(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { readPage(); step(); } render(); },
    mask(kind = 1) { render(kind); const w = canvas.width, h = canvas.height, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); let r = '';
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) r += b[((h - 1 - yy) * w + xx) * 4] > 127 ? 1 : 0; render(0); return { w, h, m: r }; },
    bench(n) { const t = performance.now(); for (let i = 0; i < n; i++) step(); return (performance.now() - t) / n; },
  }); else requestAnimationFrame(tick);
  window.__lava = api;
  return api;
}
