/* OG SPORTS v17 — the liquid logo in silver (own WebGL 2 code, no library, docs/V17_LAVA.md).
   One heavy body of liquid silver whose resting shape is the official mark, read from the official SVG and never redrawn. A hand melts it:
   it is parted and dragged, pulls threads that tear, draws together into drops that hang and drift like in a lava lamp, and slowly flows back
   into exactly the mark. The body has a front and a back, traced per pixel, and the studio around it is the one of v16. */

const V = `#version 300 es
in vec2 a; out vec2 u; void main(){ u = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

/* mark + wave + molten metal → body. R: e, linear across the edge (0 = edge, 1 = as thick as the O's stroke), G how molten, B 1 = OG and all molten metal, 0 = the small letters, A 1 */
const RESOLVE_F = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D L, B, C, D; uniform vec2 res; uniform vec4 box, gridB, gridC, gridD; uniform float t; out vec4 o;
const vec2 SZ = vec2(1276., 433.); const float TINY = .27;
vec4 soft(sampler2D X, vec2 p){                                          /* B-spline: silver would show the kinks of a plain lookup */
  vec2 sz = vec2(textureSize(X, 0)), x = p * sz - .5, f = fract(x); x = floor(x);
  vec2 f2 = f * f, f3 = f2 * f, w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., a = w0 + w1, b = 1. - a;
  vec2 A = (x - .5 + w1 / a) / sz, C = (x + 1.5 + w3 / b) / sz;
  return (texture(X, A) * a.x + texture(X, vec2(C.x, A.y)) * b.x) * a.y + (texture(X, vec2(A.x, C.y)) * a.x + texture(X, C) * b.x) * b.y; }
void main(){
  vec2 p = (vec2(u.x, 1. - u.y) * res - box.xy) / (box.z / 1156.);      /* here, in units of the mark */
  float m = clamp(soft(D, (p - gridD.xy) / gridD.zw).r, 0., 1.), ef = m > .001 ? soft(C, (p - gridC.xy) / gridC.zw).r : -.6;
  bool far = p.x < -58. || p.x > 1214. || p.y < -58. || p.y > 371.; float el = far ? -1. : p.y > 236. ? soft(L, (p + 60.) / SZ).r : p.y > 234. ? -.055 * (p.y - 226.) : soft(L, (p + 60.) / SZ).r, og = p.y > 236. && !far ? 0. : 1.;
  if (m > .001) {                                                      /* from cast to molten: heights are mixed, not letters. The small ones have a scale of their own, so they are brought to the common one and back */
    float k = mix(mix(TINY, 1., smoothstep(0., .45, m)), 1., og), b = og > .5 ? el : el > 0. ? -log(1. - TINY * TINY * (1. - exp(-1.9 * el))) / 1.9 : el * .3, e = mix(b, ef, m);
    el = e > 0. ? -log(max(1. - (1. - exp(-1.9 * e)) / (k * k), .04)) / 1.9 : e * mix(3.33, 1., (k - TINY) / (1. - TINY)); og = (k - TINY) / (1. - TINY); }
  if (og > 0.) {
    float in1 = smoothstep(.0, .55, el) * og; vec2 a = p / vec2(150., 120.);      /* slow lumps travel through the thick strokes; the outline itself stands still */
    float sw = sin(a.x + 1.4 * sin(a.y * 1.1 + t * .43) + t * .52) + .7 * sin(a.x * 1.9 - a.y * 1.3 - t * .61 + sin(a.y * 2.1 + t * .3));
    el += in1 * (.05 * sw + .05 + .16 * (1. - m) * (far ? 0. : soft(B, (p - gridB.xy) / gridB.zw).x)); }
  o = vec4(clamp(el, -1., 1.7), m * .6, og, 1.);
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
uniform sampler2D S, B, N; uniform vec2 res; uniform float t, cell, dpr, mask, Zh, lens; uniform vec4 box; uniform vec3 hand; uniform mat3 M, LM;
const float TINY = .27; const vec3 AG = vec3(.945, .960, .985), LIME = vec3(.76, 1., .017);    /* sterling silver, a breath cool; the comet's light */
vec2 uv(vec2 p){ return vec2(p.x, res.y - p.y) / res; }
float hgt(float e){ return e > 0. ? Zh * sqrt(1. - exp(-1.9 * e)) * 1.06 : e * Zh * .5; }     /* full round shoulders, a calm crown: a cast body */
float shadow(vec2 p){ vec2 sz = vec2(textureSize(B, 0)), x = p * sz - .5, f = fract(x); x = floor(x); f = f * f * (3. - 2. * f); vec2 h = .75 / sz, q = (x + .5 + f) / sz; return (texture(B, q + h).r + texture(B, q - h).r + texture(B, q + vec2(h.x, -h.y)).r + texture(B, q + vec2(-h.x, h.y)).r) * .25; }
float H(vec2 p){ vec2 v = textureLod(S, uv(p), 0.).rb; return hgt(v.x) * mix(TINY, 1., v.y); }      /* the small letters: the same profile, scaled to their slim strokes */
float steep(float e){ float x = exp(-1.9 * max(e, 0.)); return x / sqrt(max(1. - x, .012)); }
float smoothE(vec2 p){                                        /* B-spline: no lattice in the reflections */
  vec2 sz = vec2(textureSize(S, 0)), x = uv(p) * sz - .5, f = fract(x); x = floor(x);
  vec2 f2 = f * f, f3 = f2 * f, w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3;
  vec2 a = w0 + w1, b = w2 + w3, A = (x - .5 + w1 / a) / sz, C = (x + 1.5 + w3 / b) / sz;
  return (textureLod(S, A, 0.).r * a.x + textureLod(S, vec2(C.x, A.y), 0.).r * b.x) * a.y + (textureLod(S, vec2(A.x, C.y), 0.).r * a.x + textureLod(S, C, 0.).r * b.x) * b.y; }
/* the studio it stands in, a real room with walls, so reflections slide over the body as it turns: a wide soft box overhead, a tall
   window on the left, a narrow one on the right, a pale card on the floor, black flags in between. x right, y up, z to the viewer */
float rect(vec2 p, vec2 c, vec2 h, float s){ vec2 k = smoothstep(h + s, h - s, abs(p - c)); return k.x * k.y; }
vec3 studio(vec3 q, vec3 r, float s){                                       /* cool walls, slightly warm lamps: silver takes both */
  vec3 L = vec3(.95, .985, 1.03) * mix(.006, .060, smoothstep(-.45, .95, r.y)); const vec3 W = vec3(1.02, 1., .97), K = vec3(.955, .99, 1.03);
  if (r.y > .02) { vec2 p = q.xz + r.xz * (.95 - q.y) / r.y; L += W * rect(p, vec2(0., -.05), vec2(1.45, .22), .09 + s) * 1.15 + W * rect(p, vec2(0., -.78), vec2(1.6, .07), .07 + s) * 1.2; }      /* two long lamps under the ceiling: the lines along the upper shoulders */
  else if (r.y < -.02) { vec2 p = q.xz + r.xz * (-.62 - q.y) / r.y; L += K * rect(p, vec2(.05, .22), vec2(1.35, .26), .14 + s) * .85 * (1. - .5 * abs(p.x)); }      /* a pale card on the floor lifts the belly */
  /* the main light hangs large in front, above the viewer, with a clean lower edge: bright crown, a crisp line, then the deep dark of the room */
  if (r.z > .02) { vec2 p = q.xy + r.xy * (1.25 - q.z) / r.z; float key = smoothstep(-.28 - s * .8, -.12 + s, p.y) * smoothstep(1.55 + s, .85, p.y) * smoothstep(2.35 + s, 2.0, abs(p.x));
    L += W * key * (1.75 * exp(-1.9 * max(p.y + .05, 0.)) + .16) * (1. - .16 * p.x) + W * rect(p, vec2(-2.75, .10), vec2(.26, 1.2), .06 + s) * 1.3 + K * rect(p, vec2(2.75, .10), vec2(.18, 1.3), .05 + s) * 1.0; }
  else if (r.z < -.02) { L += K * .040 * smoothstep(-.8, .7, r.y); vec2 p = q.xy + r.xy * (-1.1 - q.z) / r.z; L += K * (rect(p, vec2(1.25, .0), vec2(.10, .9), .16 + s) * .40 + rect(p, vec2(-1.3, .1), vec2(.08, .8), .16 + s) * .32); }
  return L; }
void main(){
  vec2 cp = vec2(u.x, 1. - u.y) * res, ctr = box.xy + box.zw * .5;
  if (mask > .5 && mask < 1.5) { o = vec4(vec3(step(0., texture(S, uv(cp)).r)), 1.); return; }
  float U = box.z / 1156., cam = lens, Zm = Zh * 1.05;
  vec3 rw = vec3(cp - ctr, -cam), ro = vec3(0., 0., cam) * M, rd = rw * M;     /* the ray, turned into the body's own space (y down, z to us) */

  /* the wall behind: near black, neutral, one wide soft spot; the body's shadow lies on it */
  float Zw = box.z * .105, tw = (cam + Zw) / cam; vec2 wp = rw.xy * tw, g = u - .5, sp0 = (wp + vec2(0., U * 40.)) / vec2(box.z * .78, max(box.z * .44, res.y * .30));
  float vig = 1. - dot(g, g) * 1.1, spot = exp(-dot(sp0, sp0));
  float sh = shadow(uv(ctr + wp + vec2(-.22, -.46) * Zw)), gl0 = texture(B, uv(ctr + wp)).r;
  float og = 1. - .6 * smoothstep(212., 238., (wp.y + box.w * .5) / U);          /* only OG throws a deep shadow; under the small letters it would read as a second word */
  vec3 col = vec3(.0020, .0021, .0023) * vig * vig + vec3(.0104, .0108, .0116) * spot * (1. - .96 * (1. - .97 * smoothstep(206., 230., (wp.y - .46 * Zw + box.w * .5) / U)) * smoothstep(.12, .62, sh)) * (1. - .75 * og * smoothstep(.10, .9, gl0));
  col *= 1. - .80 * og * smoothstep(.14, .70, texture(B, uv(ctr + wp + vec2(-.05, -.10) * Zw)).r);
  col += vec3(.0060, .0062, .0066) * exp(-3.2 * length((u - vec2(.5, -.12)) * vec2(.9, 1.35)));
  if (res.y > res.x * 1.15) {      /* upright screens: the lamp above it lights the wall, and its light falls on the floor in front of it: the lower half belongs to the picture */
    vec2 l = vec2(u.x - .5, (1. - u.y) - .02) * vec2(1.5, 1.), k = vec2((cp.x - ctr.x) / (res.x * .52), (cp.y - ctr.y - res.y * .27) / (res.y * .115)); col += vec3(.026, .027, .029) * exp(-dot(l, l) * 9.) + vec3(.021, .0218, .0235) * exp(-dot(k, k)) * smoothstep(-1.7, -.2, k.y); }
  float grit = texture(N, gl_FragCoord.xy / 256. / dpr).b - .5;

  float t0 = (Zm - ro.z) / rd.z, t1 = (-Zm - ro.z) / rd.z; vec2 pa = ctr + ro.xy + rd.xy * t0, pb = ctr + ro.xy + rd.xy * t1, pm = (pa + pb) * .5;
  float hit = 0.; vec3 P = vec3(0.);
  if (texture(B, uv(pm)).r + texture(B, uv(pa)).r + texture(B, uv(pb)).r > .004) {
    float lo = t0, hi = t1, ds = (t1 - t0) / 24., tt = t0, best = -1e9, tb = t0;
    for (int i = 0; i < 24; i++) { tt += ds; vec3 p = ro + rd * tt; float g0 = H(ctr + p.xy) - abs(p.z); if (g0 > 0.) { hit = 1.; hi = tt; lo = tt - ds; break; } if (g0 > best) { best = g0; tb = tt; } }
    if (hit < .5) { float tz = -ro.z / rd.z; if (H(ctr + ro.xy + rd.xy * tz) > 0.) { hit = 1.; hi = tz; lo = tz - ds; } }      /* thinner than one step: the middle plane decides, so tips and rims never break into dots */
    if (hit < .5 && best > -Zh * .30) { float w = ds * .5; for (int i = 0; i < 5; i++) { vec3 a = ro + rd * (tb - w), b = ro + rd * (tb + w); float ga = H(ctr + a.xy) - abs(a.z), gb = H(ctr + b.xy) - abs(b.z); if (max(ga, gb) > best) { best = max(ga, gb); tb += ga > gb ? -w : w; } w *= .5; if (best > 0.) { hit = 1.; hi = tb; lo = tb - ds * .5; break; } } }      /* a ray that only grazes the edge: look closer, or the outline breaks into dots */
    if (hit > .5) { for (int i = 0; i < 6; i++) { float md = (lo + hi) * .5; vec3 p = ro + rd * md; if (abs(p.z) < H(ctr + p.xy)) hi = md; else lo = md; } P = ro + rd * hi; }
  }
  vec3 hp = vec3((hand.xy - ctr) * vec2(1., -1.), Zh * 1.9);                   /* the comet floats just in front of the silver */
  if (hit > .5) {
    vec2 q = ctr + P.xy; float e = smoothE(q), big = texture(S, uv(q)).b, ep = mix(cell * mix(1.1, 2.4, big), max(cell * mix(1.2, 3., big), box.z * .0066 * big), smoothstep(.10, .65, e));      /* fine at the edge, wide on the crown: broad calm lights */
    vec2 de = vec2(smoothE(q + vec2(ep, 0.)) - smoothE(q - vec2(ep, 0.)), smoothE(q + vec2(0., ep)) - smoothE(q - vec2(0., ep))) / (2. * ep);
    float tiny = 1. - texture(S, uv(q)).b, sd = P.z < 0. ? -1. : 1.; vec2 sk = de * Zh * 1.06 * .95 * mix(1., TINY, tiny), sl = sk * steep(e);
    /* liquid: long slow ripples travel through the skin, livelier where it was just stirred */
    vec4 s = texture(S, uv(q)); float stir = s.g; vec2 w = (q - ctr) / box.z * 9.; w += .8 * vec2(sin(w.y * .7 + t * .31), sin(w.x * .6 - t * .27));
    vec2 mg = (vec2(cos(w.x * 1.1 + w.y * .5 + t * .43), cos(w.y * 1.3 - w.x * .4 - t * .37)) + .5 * vec2(cos(w.x * 2.3 - w.y * 1.1 - t * .59), cos(w.y * 2.1 + w.x * 1.2 + t * .51))) * (.010 + .030 * stir) * (1. - tiny);
    vec3 no = normalize(vec3(-sl - mg * smoothstep(0., .5, e), sd)), nb = (M * no) * vec3(1., -1., 1.);         /* world, y up: the lights stand still, the body turns */
    vec3 vw = normalize(vec3(-rw.xy, cam)) * vec3(1., -1., 1.), Pw = (M * P) * vec3(1., -1., 1.), at = LM * (Pw / box.z);
    float nv = clamp(dot(nb, vw), 0., 1.), fr = pow(1. - nv, 5.); vec3 r = reflect(-vw, nb), rb = (r * vec3(1., -1., 1.)) * M;

    /* silver mirrors itself: where the reflected ray runs into the body, it shows its own dark flank instead of the lights */
    float self = 0.; { vec3 s0 = P + no * cell; float dl = Zh * .34; for (int i = 1; i <= 6; i++) { float a = dl * float(i) * (1. + .22 * float(i)); vec3 z = s0 + rb * a; self = max(self, (H(ctr + z.xy) - abs(z.z)) / (Zh * .17 * float(i) + 1.)); } self = clamp(self, 0., 1.); }
    float graze = pow(1. - nv, 2.), rim = smoothstep(.42, .0, e) * mix(1., .4, tiny), small = tiny * clamp(1.4 - box.z / 900., 0., 1.); vec3 sharp = studio(at, LM * r, .02 + .55 * graze + .08 * rim), satin = studio(at, LM * normalize(r + nb * .55), .30);      /* LM: the studio turns, the body does not */
    if (e < .62) { float fp = length(de) / dpr * .75; for (float k = -1.; k < 2.; k += 2.) { vec3 n1 = (M * normalize(vec3(-sk * steep(e + k * fp) - mg * smoothstep(0., .5, e), sd))) * vec3(1., -1., 1.); sharp += studio(at, LM * reflect(-vw, n1), .02 + .55 * graze + .08 * rim); } sharp /= 3.; }      /* one pixel on a rim sees a whole fan of the room: three looks instead of one, or thin lines break into dots */
    vec3 L = mix(sharp, satin * (1. + .9 * small), .10 + .45 * small);      /* letters a few pixels high: a calmer polish, or they fall apart into lines */ L = mix(L, .03 + satin * .22, self * .88 * (1. - tiny));
    float thick = clamp(abs(P.z) / Zh, 0., 1.), ao = mix(.42, 1., smoothstep(.0, .55, thick)) * mix(.55, 1., smoothstep(-1., .3, P.z / Zh));
    vec3 c = mix(AG, vec3(1.), fr) * L * mix(ao, 1., .35 + .35 * tiny); c += AG * tiny * .05 * nv; c *= 1. + .30 * tiny; 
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
const SMALL = 34;                                                    // height of the small strokes: their crown reaches the same fullness as the O's
const PITCH = .11, THICK = .052, AIM = .08;                          // it stands a little inclined, always the same; half its thickness in widths of the mark; where between middle and crown a finger meets it

export function start({ canvas, logo, mark, onFirst = () => {}, onLost = () => {}, onGuide = () => {}, onBack = () => {}, resting = () => false, capture = false }) {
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
  let markTex, on, reach;
  function readMark(img) {
    const c = document.createElement('canvas'); c.width = TW; c.height = TH; const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, PAD, PAD, LW, LH); const A = cx.getImageData(0, 0, TW, TH).data; on = new Uint8Array(TW * TH); const inside = [], low = i => (i / TW | 0) > PAD + 236;
    for (let i = 0; i < on.length; i++) if (A[i * 4 + 3] > 127) { on[i] = 1; inside.push(i); }
    /* like a pillow under pressure: ∇²φ = −1 with φ = 0 at the outline. Soft everywhere, no crease along the middle */
    const e = new Float32Array(TW * TH); for (let k = 0; k < 80; k++) for (const i of inside) e[i] += 1.88 * ((e[i - 1] + e[i + 1] + e[i - TW] + e[i + TW] + 1) * .25 - e[i]);
    for (const i of inside) e[i] /= low(i) ? SMALL : 600;      // the small letters are cast like the big ones: thin strokes, but just as full
    /* outside: minus the distance (chamfer, two sweeps), continuing the slope of the edge */
    const d = new Float32Array(TW * TH).fill(1e3); for (const i of inside) d[i] = 0;
    const near = (i, j, w) => { if (d[j] + w < d[i]) d[i] = d[j] + w; };
    for (let y = 1; y < TH - 1; y++) for (let x = 1, i = y * TW + 1; x < TW - 1; x++, i++) { near(i, i - 1, 1); near(i, i - TW, 1); near(i, i - TW - 1, 1.414); near(i, i - TW + 1, 1.414); }
    for (let y = TH - 2; y > 0; y--) for (let x = TW - 2, i = y * TW + x; x > 0; x--, i--) { near(i, i + 1, 1); near(i, i + TW, 1); near(i, i + TW + 1, 1.414); near(i, i + TW - 1, 1.414); }
    reach = Float32Array.from(e, (v, i) => on[i] ? 1.7 * v * 17 : -d[i]);        // signed, inside positive, near the edge in units of the mark: enough for the opening
    for (let i = 0; i < e.length; i++) if (!on[i]) e[i] = -Math.min(1, (d[i] - .5) * ((i / TW | 0) > PAD + 238 ? .20 : .055));
    for (let i = 0; i < e.length; i++) { const a = A[i * 4 + 3]; if (a > 4 && a < 251) e[i] = (a / 255 - .5) * (low(i) ? .20 : .058); }      // the true edge runs through these pixels: no stairs in the reflections
    const b = new Float32Array(e.length); for (let k = 0; k < 3; k++) { b.set(e); for (let y = 1; y < TH - 1; y++) for (let x = 1, i = y * TW + 1; x < TW - 1; x++, i++) if (k < 2 || !low(i)) e[i] = b[i] * .25 + (b[i - 1] + b[i + 1] + b[i - TW] + b[i + TW]) * .125 + (b[i - TW - 1] + b[i - TW + 1] + b[i + TW - 1] + b[i + TW + 1]) * .0625; }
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
    cell = phone ? .5 : 1.;
    surfT = target(Math.ceil(W / cell), Math.ceil(H / cell), fine ? { fmt: gl.RGBA32F, type: gl.FLOAT } : {}); sceneT = target(canvas.width, canvas.height, { fmt: gl.RGBA8, type: gl.UNSIGNED_BYTE });
    downs = []; ups = []; const b0 = phone ? 3 : 5;
    for (let i = 0, a = Math.ceil(W / b0), b = Math.ceil(H / b0); i < 5; i++) { downs.push(target(a, b)); if (i < 4) ups.push(target(a, b)); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); }
    glow = [4, 8, 16, 8, 4].map(k => target(Math.ceil(canvas.width / k), Math.ceil(canvas.height / k)));
  }
  /* the mark stands where the page has its place for it, and nowhere else */
  let box = [0, 0, 1, 1], U = 1;
  function place() { const r = mark.getBoundingClientRect(); box = [r.left + r.width * .0013, r.top + r.width * .0005, r.width, r.width * LH / LW]; U = box[2] / LW; }

  /* ── matter ──
     A particle fluid in units of the mark (pressure and surface tension after Clavet et al. 2005, own implementation). At rest every grain
     sits on its seat in the mark. A hand melts what it touches: molten grains forget their seats, are pushed and dragged, pull threads that
     tear and draw together into drops. While they cool they drift home, trading seats on the way, so whoever is nearest closes the hole.
     The number of grains never changes: nothing vanishes, it only flows. */
  const C = 4, BL = 4, KR = 17.5, S0 = 7.7, REACH = 17.4, NS = 12, NX = 116, NY = 34, X0 = -110, Y0 = -110, FULL = 600;
  const wave = new Float32Array(NX * NY), rate = new Float32Array(NX * NY), sheet = new Float32Array(NX * NY * 4), links = new Uint8Array(NX * NY);
  let time = 40, sheetT, meltT, N = 0, hx, hy, x, y, px, py, vx, vy, warm, soft, rho, near, calm = true, washed = false;
  let GX = 0, GY = 0, ox = 0, oy = 0, BX = 0, BY = 0, dens, rest, phi, molten, want, swap, live, touched, field, inside, share, softT, edge, wall = [-200, -200, 1356, 513], solid = null;
  const hand = () => ({ x: -1e4, y: -1e4, lx: -1e4, ly: -1e4, sx: 0, sy: 0, vx: 0, vy: 0, on: 0, touch: false, still: 9 }), ptr = hand(), other = hand(), hands = [ptr, other], taps = [], sway = [0, 0], tilt = [0, 0];
  const M = new Float32Array(9), LM = new Float32Array(9), lamp = [0, 0, 0];
  const turned = (m, yaw, pitch) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sn = Math.sin(pitch); m.set([cy, 0, -sy, -sy * sn, cp, -cy * sn, sy * cp, sn, cy * cp]); };
  turned(M, 0, PITCH);
  const depth = (a, b) => { const i = a + PAD | 0, j = b + PAD | 0; return i < 0 || j < 0 || i >= TW || j >= PAD + 236 ? -40 : reach[j * TW + i]; };

  /* evenly spread seats: every grain moves to the middle of the metal that is nearest to it (Lloyd), so the rim of the seats follows the rim of the mark */
  function seats() {
    const pts = []; let area = 0; for (let j = 0; j < TH; j += 2) for (let i = 0; i < TW; i += 2) if (on[j * TW + i]) { pts.push(i - PAD + .5, j - PAD + .5); area += 4; }
    const a = [], row = S0 * .866; for (let j = 0, r = 0; r * row < LH; r++) for (let i = r & 1 ? S0 / 2 : 0; i < LW; i += S0) { const v = r * row; if (on[(v + PAD | 0) * TW + (i + PAD | 0)]) a.push(i, v); }
    const n = a.length / 2, cw = Math.ceil(LW / 14) + 3, ch = Math.ceil(LH / 14) + 3, sx = new Float32Array(n), sy = new Float32Array(n), sn = new Float32Array(n), head = new Int32Array(cw * ch), nxt = new Int32Array(n);
    for (let k = 0; k < 14; k++) {
      head.fill(-1); sx.fill(0); sy.fill(0); sn.fill(0); for (let i = 0; i < n; i++) { const c = (a[i * 2 + 1] / 14 + 1 | 0) * cw + (a[i * 2] / 14 + 1 | 0); nxt[i] = head[c]; head[c] = i; }
      for (let q = 0; q < pts.length; q += 2) { const X = pts[q], Y = pts[q + 1], c = (Y / 14 + 1 | 0) * cw + (X / 14 + 1 | 0); let b = -1, bd = 1e9;
        for (let v = -cw; v <= cw; v += cw) for (let u = -1; u < 2; u++) for (let i = head[c + u + v] ?? -1; i >= 0; i = nxt[i]) { const d = (a[i * 2] - X) ** 2 + (a[i * 2 + 1] - Y) ** 2; if (d < bd) { bd = d; b = i; } }
        if (b >= 0) { sx[b] += X; sy[b] += Y; sn[b]++; } }
      for (let i = 0; i < n; i++) if (sn[i]) { a[i * 2] = sx[i] / sn[i]; a[i * 2 + 1] = sy[i] / sn[i]; }
    }
    N = n; hx = new Float32Array(n); hy = new Float32Array(n); for (let i = 0; i < n; i++) { hx[i] = a[i * 2]; hy[i] = a[i * 2 + 1]; }
    unit = area / (n * Math.PI * KR * KR / 4);
  }
  let unit = 1, K = .10, KN = .09, rho0 = 0, rhoR = 0, nearR = 0;

  const texture = (w, h, fmt, type, data = null) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, type, gl.FLOAT, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  function build() {
    const own = (i, j) => { const a = X0 + i * NS, b = Y0 + j * NS; return depth(a, b) > -3 ? (a < 577 ? 1 : 2) : 0; };
    for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) { const o = own(i, j); if (!o) continue;      // a wave runs inside its letter and is thrown back at the edge
      links[k] = 16 | (i && own(i - 1, j) === o ? 1 : 0) | (i < NX - 1 && own(i + 1, j) === o ? 2 : 0) | (j && own(i, j - 1) === o ? 4 : 0) | (j < NY - 1 && own(i, j + 1) === o ? 8 : 0); }
    sheetT = texture(NX, NY, fine ? gl.RGBA32F : gl.RGBA16F, gl.RGBA);
    seats(); [px, py, vx, vy, warm, soft, rho, near] = Array.from({ length: 8 }, () => new Float32Array(N)); x = hx.slice(); y = hy.slice(); soft.fill(1); cellOf = new Int32Array(N); order = new Int32Array(N);
    /* the pressure at which the seats are in balance */
    pairs(); let a = 0, b = 0, m = 0, n = 0; rho.fill(0); near.fill(0); for (let k = 0; k < pn; k++) { const q = pq[k], i = pi[k], j = pj[k]; rho[i] += q * q; rho[j] += q * q; near[i] += q * q * q; near[j] += q * q * q; }
    let R = 0, Q = 0; for (let i = 0; i < N; i++) if (depth(hx[i], hy[i]) > 26) { R += rho[i]; Q += near[i]; n++; } R /= n; Q /= n;
    for (let k = 0; k < pn; k++) { const q = pq[k], r = (1 - q) * REACH; a += q * r; b += q * q * r; } rho0 = R + KN * Q * b / (K * a); rhoR = R; nearR = Q; soft.fill(0);
  }

  /* the room the metal may use: inside the picture, below the head line, above the foot line, and around the claim. Words are never covered */
  function room() {
    const at = q => document.querySelector(q)?.getBoundingClientRect(), un = (r, k, o) => (r - box[k]) / U + o, h = at('.site-header'), f = at('.footer'), c = at('.claim'), m = 20;
    const top = h && h.bottom < box[1] ? h.bottom : 0, bot = f && f.top > box[1] + box[3] ? f.top : H;
    wall = [un(0, 0, m), Math.max(un(top, 1, m), -620), un(W, 0, -m), Math.min(un(bot, 1, -m), 313 + 620)]; solid = null;
    if (c && c.height && c.top > box[1] + box[3] * .9) { const r = document.createRange(); r.selectNodeContents(document.querySelector('.claim')); const q = r.getBoundingClientRect(); solid = [un(q.left, 0, -16), un(q.top, 1, -9), un(q.right, 0, 16), un(q.bottom, 1, 9)]; }
    ox = Math.floor((Math.min(wall[0], 0) - 30) / C) * C; oy = Math.floor((Math.min(wall[1], 0) - 30) / C) * C; const gx = Math.ceil((Math.max(wall[2], LW) + 30 - ox) / C), gy = Math.ceil((Math.max(wall[3], LH) + 30 - oy) / C);
    if (gx !== GX || gy !== GY || !dens) { GX = gx; GY = gy; BX = Math.ceil(gx / BL); BY = Math.ceil(gy / BL); [dens, rest, phi, field] = Array.from({ length: 4 }, () => new Float32Array(GX * GY)); [molten, want, swap] = Array.from({ length: 3 }, () => new Float32Array(BX * BY)); live = new Uint8Array(BX * BY); touched = new Uint8Array(BX * BY); inside = new Int32Array(GX * GY); share = new Float32Array(GX * GY); }
    edge = Float32Array.from({ length: GY + 1 }, (_, j) => { const v = oy + j * C; return .5 - .16 * smooth((v - 226) / 14) * smooth((336 - v) / 18); });      // where SPORTS stands the skin holds with fewer grains: its strokes are thinner than a drop
    for (const f of [rest, phi, molten]) f.fill(0); field.fill(-.6); for (let i = 0; i < N; i++) splat(rest, hx[i], hy[i], unit); dens.set(rest); live.fill(1); surface(60);
    for (const t of [meltT, softT]) if (t) gl.deleteTexture(t); meltT = texture(GX, GY, fine ? gl.R32F : gl.R16F, gl.RED, field); softT = texture(BX, BY, fine ? gl.R32F : gl.R16F, gl.RED, molten); washed = calm;
  }
  function splat(f, X, Y, g) {
    const R = KR / C, r2 = 1 / (R * R), a = (X - ox) / C, b = (Y - oy) / C, i0 = Math.max(0, Math.ceil(a - R)), i1 = Math.min(GX - 1, a + R | 0), j0 = Math.max(0, Math.ceil(b - R)), j1 = Math.min(GY - 1, b + R | 0);
    for (let j = j0; j <= j1; j++) { const h = 1 - (j - b) * (j - b) * r2; for (let k = j * GX + i0, q = i0 - a, e = j * GX + i1; k <= e; k++, q++) { const w = h - q * q * r2; if (w > 0) f[k] += w * w * w * g; } }
    if (f === dens) for (let j = j0 >> 2; j <= j1 >> 2; j++) for (let i = i0 >> 2; i <= i1 >> 2; i++) touched[j * BX + i] = 1;
  }

  /* neighbour grid + pair list */
  let cells = new Int32Array(1), next = new Int32Array(1), order, cellOf, PM = 120000, pi = new Int32Array(PM), pj = new Int32Array(PM), pq = new Float32Array(PM), pn = 0;
  function pairs() {
    let ax = 1e9, ay = 1e9, bx = -1e9, by = -1e9; for (let i = 0; i < N; i++) { if (x[i] < ax) ax = x[i]; if (x[i] > bx) bx = x[i]; if (y[i] < ay) ay = y[i]; if (y[i] > by) by = y[i]; }
    const h = REACH, gw = ((bx - ax) / h | 0) + 3, gh = ((by - ay) / h | 0) + 3, n = gw * gh; if (cells.length < n + 1) { cells = new Int32Array(n + 1); next = new Int32Array(n + 1); } else cells.fill(0, 0, n + 1);
    for (let i = 0; i < N; i++) { const c = ((y[i] - ay) / h + 1 | 0) * gw + ((x[i] - ax) / h + 1 | 0); cellOf[i] = c; cells[c + 1]++; }
    for (let c = 0; c < n; c++) cells[c + 1] += cells[c]; next.set(cells.subarray(0, n)); for (let i = 0; i < N; i++) order[next[cellOf[i]]++] = i;
    pn = 0; const h2 = h * h;
    for (let o = 0; o < N; o++) { const i = order[o], c = cellOf[i], X = x[i], Y = y[i], idle = soft[i] === 0;
      for (let k = o + 1; k < cells[c + 2]; k++) { const j = order[k]; if (idle && soft[j] === 0) continue; const dx = x[j] - X, dy = y[j] - Y, d = dx * dx + dy * dy; if (d < h2 && pn < PM) { pi[pn] = i; pj[pn] = j; pq[pn++] = 1 - Math.sqrt(d) / h; } }
      const e = c + gw - 1; for (let k = cells[e]; k < cells[e + 3]; k++) { const j = order[k]; if (idle && soft[j] === 0) continue; const dx = x[j] - X, dy = y[j] - Y, d = dx * dx + dy * dy; if (d < h2 && pn < PM) { pi[pn] = i; pj[pn] = j; pq[pn++] = 1 - Math.sqrt(d) / h; } } }
  }

  /* surface tension over a longer reach than a grain's own: thin strands draw back into the bigger mass, loose matter becomes round */
  const Q = 12; let peak = 0, QX = 0, QY = 0, pool = new Float32Array(1), pour = new Float32Array(1);
  function gather() {
    QX = Math.ceil(GX * C / Q) + 2; QY = Math.ceil(GY * C / Q) + 2; const n = QX * QY; if (pool.length !== n) { pool = new Float32Array(n); pour = new Float32Array(n); } else pool.fill(0);
    const g = S0 * S0 * .866 / (Q * Q); for (let i = 0; i < N; i++) { const a = clamp((x[i] - ox) / Q, 0, QX - 1.01), b = clamp((y[i] - oy) / Q, 0, QY - 1.01), u = a | 0, v = b | 0, k = v * QX + u, fa = a - u, fb = b - v; pool[k] += (1 - fa) * (1 - fb) * g; pool[k + 1] += fa * (1 - fb) * g; pool[k + QX] += (1 - fa) * fb * g; pool[k + QX + 1] += fa * fb * g; }
    for (let t = 0; t < 5; t++) { for (let k = 1; k < n - 1; k++) pour[k] = pool[k] * .5 + (pool[k - 1] + pool[k + 1]) * .25; for (let k = QX; k < n - QX; k++) pool[k] = pour[k] * .5 + (pour[k - QX] + pour[k + QX]) * .25; }
  }
  /* slow cells of warm and cool, three waves that never repeat: matter gathers in them, big and small, and the necks between grow thin and tear */
  let CX = 0, tide = new Float32Array(2);
  function climate() {
    CX = Math.ceil(GX * C / 48) + 2; const h = Math.ceil(GY * C / 48) + 2; if (tide.length !== CX * h * 2) tide = new Float32Array(CX * h * 2);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < CX; i++, k += 2) { const X = ox + i * 48, Y = oy + j * 48;
      const w1 = Math.sin(X * .0270 + Y * .0060 + 1.2 * Math.sin(Y * .0070 + time * .21) + .7 + time * .13), w2 = Math.sin(X * .0140 + Y * .0300 + .9 * Math.sin(X * .0060 - time * .17) - time * .24), w3 = Math.sin(X * .0310 - Y * .0170 + 1.1 * Math.sin(X * .0043 + 2.1) - time * .16);
      tide[k] = CELL * (w1 * .62 + w2 * .28 + w3 * .55); tide[k + 1] = CELL * (w1 * .14 + w2 * .62 - w3 * .30); }
  }
  const PULL = 44000, CELL = 620;
  const palm = () => clamp((ptr.touch ? 17 : 30) / U, 36, 66);           // how wide a hand parts the metal, in units of the mark
  function flow(busy) {
    const rp = palm();
    gather(); climate(); let top = 0;
    for (let i = 0; i < N; i++) {
      let T = warm[i]; const X = x[i], Y = y[i];
      for (const { lx, ly, dx, dy, l2, hvx, hvy, go } of busy) { const u = clamp(((X - lx) * dx + (Y - ly) * dy) / l2, 0, 1), cx = X - lx - dx * u, cy = Y - ly - dy * u, d = Math.sqrt(cx * cx + cy * cy) + .01;
        if (d < rp * 3.4) {
          T = Math.max(T, Math.min(2.2, T + DT * (d < rp * 1.25 ? 40 : 12 * (3.4 - d / rp))));
          if (go > 0) T = Math.max(T, 1.95 * go * smooth((3.1 - d / rp) / 1.7));
          const s = smooth(T / .5), e = smooth((1.75 - d / rp) / 1.1) * s, k = 1 - Math.exp(-DT * 26 * e), out = Math.max(0, rp - d) * 13;      // parted, and dragged along: the nearer, the more
          if (k > 0) { vx[i] += (hvx * .80 * go + cx / d * out - vx[i]) * k; vy[i] += (hvy * .80 * go + cy / d * out - vy[i]) * k; }
        } }
      for (const w of taps) { const cx = X - w.x, cy = Y - w.y, d = Math.sqrt(cx * cx + cy * cy) + .1; if (d < 150) { const e = smooth(1 - d / 150); T = Math.max(T, 1.6 * smooth(e * 1.6)); vx[i] += cx / d * e * w.f; vy[i] += cy / d * e * w.f; } }
      if (T > 0) {
        const home = 1 - smooth((T - .30) / .80), gx = hx[i] - X, gy = hy[i] - Y, g = Math.sqrt(gx * gx + gy * gy) + .01, vh = Math.min(g * (1.3 + 3.2 * (1 - smooth(T / .5))), 430) * home / g, c = 1 - Math.exp(-DT * (home * (3.2 + 9 * (1 - smooth(T / .35)))));
        vx[i] += (gx * vh - vx[i]) * c; vy[i] += (gy * vh - vy[i]) * c;
        /* free: it hangs in the air like in a lava lamp, slow, warm matter rising */
        const f = 1 - home; if (f > 0) { const v = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i]), dr = Math.exp(-DT * (.9 + v / 210) * f), a = f * DT;
          const ca = (X - ox) / 48, cb = (Y - oy) / 48, cu = ca | 0, ck = ((cb | 0) * CX + cu) * 2, ga = ca - cu, gb = cb - (cb | 0), g0 = (1 - ga) * (1 - gb), g1 = ga * (1 - gb), g2 = (1 - ga) * gb, g3 = ga * gb;
          vx[i] = vx[i] * dr - a * (tide[ck] * g0 + tide[ck + 2] * g1 + tide[ck + CX * 2] * g2 + tide[ck + CX * 2 + 2] * g3); vy[i] = vy[i] * dr - a * (tide[ck + 1] * g0 + tide[ck + 3] * g1 + tide[ck + CX * 2 + 1] * g2 + tide[ck + CX * 2 + 3] * g3 + 26 * (T - .9)); }
        const qa = clamp((X - ox) / Q, 1, QX - 2.01), qb = clamp((Y - oy) / Q, 1, QY - 2.01), qu = qa | 0, qv = qb | 0, qk = qv * QX + qu, fa = qa - qu, fb = qb - qv, pl = soft[i] * (.45 + .55 * f) * PULL * DT / Q;
        vx[i] += pl * mix(pool[qk + 1] - pool[qk], pool[qk + QX + 1] - pool[qk + QX], fb); vy[i] += pl * mix(pool[qk + QX] - pool[qk], pool[qk + QX + 1] - pool[qk + 1], fa);
        /* nothing sticks to the edge of the picture or to the words: matter rolls off before it gets there */
        const el = smooth(1 - (X - wall[0]) / 80), er = smooth(1 - (wall[2] - X) / 80), eu = smooth(1 - (Y - wall[1]) / 80), ed = smooth(1 - (wall[3] - Y) / 80); vx[i] += (el - er) * 1500 * f * DT; vy[i] += (eu - ed) * 1500 * f * DT;
        if (solid && X > solid[0] - 20 && X < solid[2] + 20) { const m = (solid[1] + solid[3]) / 2, o = Y < m ? smooth(1 - (solid[1] - Y) / 46) : -smooth(1 - (Y - solid[3]) / 46); vy[i] -= o * 900 * f * DT; }
        T -= DT * .46; if (T < 0) T = 0;
      } else { const c = 1 - Math.exp(-DT * 12); vx[i] += ((hx[i] - X) * 5 - vx[i]) * c; vy[i] += ((hy[i] - Y) * 5 - vy[i]) * c; }
      if (T < .5 && peak > .8) { const k = ((Y - oy) / C + .5 | 0) * GX + ((X - ox) / C + .5 | 0); if (rest[k] - dens[k] > .16) T = Math.min(.5, T + DT * 2.5); }      // the end of a torn stroke goes soft too and draws up round
      if (T > top) top = T; warm[i] = T; soft[i] = smooth((T - .04) / .42);
    }
    for (let i = taps.length - 1; i >= 0; i--) taps.splice(i, 1);
    peak = top; pairs();
    const trade = (i, j) => { const ax = x[i], ay = y[i], bx = x[j], by = y[j]; if ((hx[j] - ax) ** 2 + (hy[j] - ay) ** 2 + (hx[i] - bx) ** 2 + (hy[i] - by) ** 2 < ((hx[i] - ax) ** 2 + (hy[i] - ay) ** 2 + (hx[j] - bx) ** 2 + (hy[j] - by) ** 2) * .985) { let t = hx[i]; hx[i] = hx[j]; hx[j] = t; t = hy[i]; hy[i] = hy[j]; hy[j] = t; } };
    let hot = 0; for (let i = 0; i < N; i++) if (soft[i] > .15) order[hot++] = i;
    for (let k = 0; k < pn; k++) {                    // toughness, warmth, seats
      const i = pi[k], j = pj[k], a = soft[i], b = soft[j]; if (a + b <= 0) continue; const q = pq[k], w = q * .26, ax = (vx[j] - vx[i]) * w, ay = (vy[j] - vy[i]) * w, dt = (warm[j] - warm[i]) * q * .075;
      vx[i] += ax * a; vy[i] += ay * a; vx[j] -= ax * b; vy[j] -= ay * b; warm[i] += dt; warm[j] -= dt; if (a > .15 && b > .15) trade(i, j);
    }
    for (let n = hot; n > 0; n--) { const i = order[Math.random() * hot | 0], j = order[Math.random() * hot | 0]; if (i !== j) trade(i, j); }
    for (let i = 0; i < N; i++) { px[i] = x[i]; py[i] = y[i]; x[i] += vx[i] * DT; y[i] += vy[i] * DT; rho[i] = near[i] = 0; }
    for (let k = 0; k < pn; k++) { const i = pi[k], j = pj[k]; const ax = x[j] - x[i], ay = y[j] - y[i], q = 1 - Math.sqrt(ax * ax + ay * ay) / REACH; if (q <= 0) { pq[k] = 0; continue; } pq[k] = q; const a = q * q, b = a * q; rho[i] += a; rho[j] += a; near[i] += b; near[j] += b; }
    for (let i = 0; i < N; i++) if (soft[i] === 0) { rho[i] = rhoR; near[i] = nearR; }      // a seated grain is in balance
    for (let k = 0; k < pn; k++) { const q = pq[k]; if (!q) continue; const i = pi[k], j = pj[k], a = soft[i], b = soft[j]; let ax = x[j] - x[i], ay = y[j] - y[i]; const d = Math.sqrt(ax * ax + ay * ay) + .001;
      const f = clamp((K * (rho[i] + rho[j] - 2 * rho0) * q + KN * (near[i] + near[j]) * q * q) * .5 * REACH * .5, -1.2, 2.5) / d; ax *= f; ay *= f; x[i] -= ax * a; y[i] -= ay * a; x[j] += ax * b; y[j] += ay * b; }
    let off = 0; for (let i = 0; i < N; i++) {
      if (soft[i] > 0) {
        if (x[i] < wall[0]) x[i] = wall[0]; else if (x[i] > wall[2]) x[i] = wall[2]; if (y[i] < wall[1]) y[i] = wall[1]; else if (y[i] > wall[3]) y[i] = wall[3];
        if (solid) { const a = x[i] - solid[0], b = solid[2] - x[i], c = y[i] - solid[1], d = solid[3] - y[i]; if (a > 0 && b > 0 && c > 0 && d > 0) { const m = Math.min(a, b, c, d) * .4 + .5; if (m >= c * .4 + .49) y[i] -= m; else if (m >= d * .4 + .49) y[i] += m; else x[i] += a < b ? -m : m; } }
        vx[i] = (x[i] - px[i]) / DT; vy[i] = (y[i] - py[i]) / DT;
      }
      const g = Math.abs(hx[i] - x[i]) + Math.abs(hy[i] - y[i]); if (g > off) off = g; if (warm[i] > 0) off = 9;
    }
    if (off < .12 && !busy.length) { x.set(hx); y.set(hy); vx.fill(0); vy.fill(0); calm = true; }
  }

  /* grains → surface. Density gives the outline; the thickness is that of a pillow under pressure (∇²φ = −1), just like the mark's own, so molten metal is
     as round as cast metal. Where the grains lie as they do at rest, the mark itself is shown, crisp; elsewhere the fluid, and the change is slow */
  function skin() {
    let n = 0; for (let i = 0; i < N; i++) if (Math.abs(x[i] - hx[i]) + Math.abs(y[i] - hy[i]) > .08) order[n++] = i;
    if (n > N / 2) { touched.fill(1); dens.fill(0); for (let i = 0; i < N; i++) splat(dens, x[i], y[i], unit); }      // only what has moved, or everything: whatever is less work
    else { touched.fill(0); dens.set(rest); for (let k = 0; k < n; k++) { const i = order[k]; splat(dens, x[i], y[i], unit); splat(dens, hx[i], hy[i], -unit); } }
    for (let j = 0, b = 0; j < BY; j++) for (let i = 0; i < BX; i++, b++) { let w = 0; if (touched[b]) { const lim = edge[Math.min(GY, j * BL + 2)] < .45 ? .16 : .10; for (let v = j * BL; v < Math.min(GY, j * BL + BL) && !w; v++) for (let k = v * GX + i * BL, e = Math.min(k + BL, (v + 1) * GX); k < e; k++) if (Math.abs(dens[k] - rest[k]) > lim) { w = 1; break; } } want[b] = w; }
    for (let b = 1; b < want.length - 1; b++) swap[b] = want[b - 1] + want[b] + want[b + 1]; let left = 0;
    for (let b = BX; b < want.length - BX; b++) { const w = smooth((swap[b - BX] + swap[b] + swap[b + BX]) * .36), m = molten[b], v = m + (w - m) * (w > m ? .45 : edge[(b / BX | 0) * BL] < .45 ? .10 : .035); molten[b] = v < .004 && !w ? 0 : v; if (molten[b] > left) left = molten[b]; }
    live.fill(0); let a = BX, c = 0, t = BY, d = 0; for (let j = 0, b = 0; j < BY; j++) for (let i = 0; i < BX; i++, b++) if (molten[b] > 0) { const i0 = Math.max(0, i - 2), i1 = Math.min(BX - 1, i + 2), j0 = Math.max(0, j - 2), j1 = Math.min(BY - 1, j + 2); for (let v = j0; v <= j1; v++) live.fill(1, v * BX + i0, v * BX + i1 + 1); if (i0 < a) a = i0; if (i1 > c) c = i1; if (j0 < t) t = j0; if (j1 > d) d = j1; }
    if (c >= a) { surface(8); const i = a * BL, j = t * BL, w = Math.min(GX, (c + 1) * BL) - i, h = Math.min(GY, (d + 1) * BL) - j;
      gl.bindTexture(gl.TEXTURE_2D, meltT); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, GX); gl.texSubImage2D(gl.TEXTURE_2D, 0, i, j, w, h, gl.RED, gl.FLOAT, field, j * GX + i); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); }
    gl.bindTexture(gl.TEXTURE_2D, softT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BX, BY, gl.RED, gl.FLOAT, molten);
    if (calm && !left) washed = true;
  }
  function surface(rounds) {                                           // only where something is molten
    let n = 0; for (const red of [0, 1]) {
      for (let j = 1; j < GY - 1; j++) { const T = edge[j], row = (j >> 2) * BX; for (let i = 0; i < BX; i++) if (live[row + i]) for (let k = j * GX + i * BL + ((j + red) & 1), e = Math.min(j * GX + i * BL + BL, j * GX + GX - 1); k < e; k += 2) { const r = dens[k];
        if (r <= T) { phi[k] = 0; field[k] = Math.max(-.6, (r - T) * 1.2); continue; }
        /* where a neighbour lies outside, the edge runs between the two: its exact place keeps the rim smooth */
        let g = 0; let q = dens[k - 1]; g += q > T ? 1 : 1 / Math.max(.12, (r - T) / (r - q)); q = dens[k + 1]; g += q > T ? 1 : 1 / Math.max(.12, (r - T) / (r - q)); q = dens[k - GX]; g += q > T ? 1 : 1 / Math.max(.12, (r - T) / (r - q)); q = dens[k + GX]; g += q > T ? 1 : 1 / Math.max(.12, (r - T) / (r - q));
        inside[n] = k; share[n++] = 1 / g; } } }
    const CC = C * C; for (let s = 0; s < rounds; s++) for (let q = 0; q < n; q++) { const k = inside[q]; phi[k] += ((phi[k - 1] + phi[k + 1] + phi[k - GX] + phi[k + GX] + CC) * share[q] - phi[k]) * 1.6; }
    for (let q = 0; q < n; q++) { const k = inside[q], e = Math.max(0, phi[k] / FULL); field[k] = -Math.log(1 - 1.9 * e / (1 + 1.81 * e)) / 1.9; }      // domed like a drop: wide masses never go flat on top
  }
  function stir(ax, ay, f, r) { for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) { const d2 = (X0 + i * NS - ax) ** 2 + (Y0 + j * NS - ay) ** 2; if (d2 < r * r * 9) rate[k] -= Math.exp(-d2 / (r * r)) * f; } }

  function step() {
    time += DT; const busy = [];
    for (const h of hands) {
      const mx = (h.x - box[0]) / U, my = (h.y - box[1]) / U, lx = (h.lx - box[0]) / U, ly = (h.ly - box[1]) / U, dx = mx - lx, dy = my - ly, dl = Math.hypot(dx, dy), l2 = dl * dl + 1e-6; h.lx = h.x; h.ly = h.y;
      h.still = dl > .4 ? 0 : h.still + DT; h.vx = mix(h.vx, dx / DT, .5); h.vy = mix(h.vy, dy / DT, .5); if (!h.on || !(h.touch || h.still < 2.2)) continue;      // a finger melts as long as it lies there, a mouse until it has rested for a while
      const sp = Math.hypot(h.vx, h.vy), cap = Math.min(1, 1500 / (sp + 1)); busy.push({ lx, ly, dx, dy, l2, hvx: h.vx * cap, hvy: h.vy * cap, go: smooth(sp / 260) }); if (dl > .4) stir(mx, my, Math.min(dl, 60) * .11, 20);
      if (calm) { const q = (palm() * 2.2) ** 2; for (let i = 0; i < N && calm; i++) { const u = clamp(((x[i] - lx) * dx + (y[i] - ly) * dy) / l2, 0, 1); if ((x[i] - lx - dx * u) ** 2 + (y[i] - ly - dy * u) ** 2 < q) calm = washed = false; } }
    }
    if (taps.length) calm = washed = false;
    if (!calm) flow(busy);
    const damp = Math.exp(-DT * 2.6);
    for (let k = 0; k < wave.length; k++) { const l = links[k]; if (!l) continue; const h = wave[k]; let s = 0; if (l & 1) s += wave[k - 1] - h; if (l & 2) s += wave[k + 1] - h; if (l & 4) s += wave[k - NX] - h; if (l & 8) s += wave[k + NX] - h; rate[k] = (rate[k] + (s * 1150 - h * 60) * DT) * damp; }
    for (let k = 0; k < wave.length; k++) { wave[k] = clamp(wave[k] + rate[k] * DT, -1.2, 1.2); sheet[k * 4] = wave[k]; }

    lamp[2] += ((ptr.on ? 1 : 0) - lamp[2]) * .12; if (ptr.on) { lamp[0] = ptr.sx; lamp[1] = ptr.sy; }
    /* the body stands still, the studio around it turns: slowly on its own, a little with the hand or with the phone */
    const wy = .26 * Math.sin(time * .40) + tilt[0] + (ptr.on ? (ptr.sx / W - .5) * .34 : 0), wp = .07 * Math.sin(time * .31 + 1) + tilt[1] + (ptr.on ? (ptr.sy / H - .5) * -.16 : 0), kt = 1 - Math.exp(-DT * 2.2);
    sway[0] += (wy - sway[0]) * kt; sway[1] += (wp - sway[1]) * kt; turned(LM, sway[0], sway[1]);
  }

  /* ── drawing ── */
  const upload = (t, w, h, data) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, data); };
  function render(mask = 0) {
    upload(sheetT, NX, NY, sheet); if (!washed) skin();
    let p = P.resolve; into(surfT); gl.useProgram(p.p); bind(p, 'L', markTex, 0); bind(p, 'B', sheetT, 1); bind(p, 'C', meltT, 2); bind(p, 'D', softT, 3); gl.uniform4f(p.u('gridD'), ox - C / 2, oy - C / 2, BX * BL * C, BY * BL * C);
    gl.uniform2f(p.u('res'), W, H); gl.uniform4f(p.u('box'), ...box); gl.uniform4f(p.u('gridB'), X0 - NS / 2, Y0 - NS / 2, NX * NS, NY * NS); gl.uniform4f(p.u('gridC'), ox - C / 2, oy - C / 2, GX * C, GY * C); gl.uniform1f(p.u('t'), time % 1000); draw();
    p = P.down; gl.useProgram(p.p); let src = surfT; downs.forEach((d, i) => { into(d); bind(p, 'T', src.tex, 0); gl.uniform1f(p.u('first'), i ? 0 : 1); draw(); src = d; });
    p = P.up; gl.useProgram(p.p); const wt = [[.42, .40], [.62, .42], [.80, .36], [.95, .30]];
    for (let i = 3; i >= 0; i--) { into(ups[i]); bind(p, 'T', src.tex, 0); bind(p, 'S', downs[i].tex, 1); gl.uniform2f(p.u('w'), ...wt[i]); draw(); src = ups[i]; }
    into(mask ? null : sceneT); p = P.shade; gl.useProgram(p.p); bind(p, 'S', surfT.tex, 0); bind(p, 'B', ups[0].tex, 1); bind(p, 'N', noise.tex, 2);
    gl.uniform2f(p.u('res'), W, H); gl.uniform1f(p.u('t'), time % 1000); gl.uniform1f(p.u('cell'), cell); gl.uniform1f(p.u('dpr'), dpr); gl.uniform1f(p.u('mask'), mask); gl.uniform1f(p.u('Zh'), box[2] * THICK); gl.uniform1f(p.u('lens'), lens()); gl.uniformMatrix3fv(p.u('M'), false, M); gl.uniformMatrix3fv(p.u('LM'), false, LM);
    gl.uniform4f(p.u('box'), ...box); gl.uniform3f(p.u('hand'), ...lamp); draw();
    if (mask) return;
    p = P.down; gl.useProgram(p.p); src = sceneT; for (let i = 0; i < 3; i++) { into(glow[i]); bind(p, 'T', src.tex, 0); gl.uniform1f(p.u('first'), i ? 0 : 2); draw(); src = glow[i]; }
    p = P.up; gl.useProgram(p.p); for (const i of [3, 4]) { into(glow[i]); bind(p, 'T', src.tex, 0); bind(p, 'S', glow[4 - i].tex, 1); gl.uniform2f(p.u('w'), .6, .4); draw(); src = glow[i]; }
    into(null); p = P.last; gl.useProgram(p.p); bind(p, 'C', sceneT.tex, 0); bind(p, 'T', src.tex, 1); gl.uniform2f(p.u('px'), 1 / canvas.width, 1 / canvas.height); draw();
  }

  /* nobody has touched it yet: an unseen hand melts through once or twice, so everyone sees that it can be done */
  let idle = 0, ghost = -1, shown = 0, ga = 0, gx = 0;
  function invite(dt) {
    if (ghost < 0) { idle += dt; if (shown > 1 || idle < (shown ? 11 : 3.4)) return; ghost = 0; idle = 0; gx = [.27, .73][shown++]; ga = shown % 2 ? .5 : -.5; }
    ghost += dt / .75; if (ghost >= 1) { ghost = -1; off(); onGuide(); return; }
    const u = (smooth(ghost) - .5) * box[2] * .40, ax = box[0] + box[2] * gx + u * ga, ay = box[1] + box[3] * .34 + u; move(ax, ay); onGuide(ax, ay);
  }
  const human = () => { shown = 9; if (ghost >= 0) { ghost = -1; off(); onGuide(); } };

  /* ── input: from the screen onto the body, at the height of the lips ── */
  const lens = () => Math.max(box[2] * 2.3, 700);
  const onto = (sx, sy) => { const cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2, cam = lens(), r = [sx - cx, sy - cy, -cam], o = [0, 0, cam], back = v => [0, 3, 6].map(k => v[0] * M[k] + v[1] * M[k + 1] + v[2] * M[k + 2]), O = back(o), D = back(r), t = (box[2] * THICK * AIM - O[2]) / D[2]; return [cx + O[0] + D[0] * t, cy + O[1] + D[1] * t]; };
  const move = (sx, sy, touch = false, h = ptr) => { const [a, b] = onto(sx, sy); if (!h.on) { h.lx = a; h.ly = b; h.vx = h.vy = 0; h.still = 0; } h.x = a; h.y = b; h.sx = sx; h.sy = sy; h.touch = touch; h.on = 1; };
  const tap = (sx, sy) => { const [a, b] = onto(sx, sy); const u = (a - box[0]) / U, v = (b - box[1]) / U; stir(u, v, 14, 30); taps.push({ x: u, y: v, f: 330 }); };
  const off = (h = ptr) => { h.on = 0; h.x = h.lx; h.y = h.ly; };
  if (!capture) {
    const free = e => !e.target.closest?.('dialog, button, a');
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; human(); if (e.target.closest?.('dialog')) off(); else move(e.clientX, e.clientY); }, { passive: true });
    addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && e.button === 0 && free(e)) tap(e.clientX, e.clientY); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => off());
    const ids = [null, null];      // two fingers melt at once. When the browser takes them for a zoom, it says so (touchcancel) and the hands let go
    addEventListener('touchstart', e => { human(); if (e.touches.length === e.changedTouches.length) ids.fill(null); if (!free(e)) return; for (const q of e.changedTouches) { const k = ids[0] === null ? 0 : ids[1] === null ? 1 : -1; if (k < 0) return; ids[k] = q.identifier; off(hands[k]); move(q.clientX, q.clientY, true, hands[k]); } }, { passive: true });
    addEventListener('touchmove', e => { for (const q of e.changedTouches) { const k = ids.indexOf(q.identifier); if (k >= 0) move(q.clientX, q.clientY, true, hands[k]); } }, { passive: true });
    for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { for (const q of e.changedTouches) { const k = ids.indexOf(q.identifier); if (k >= 0) { ids[k] = null; off(hands[k]); } } }, { passive: true });
    let g0 = null;   // tilt where the browser gives it without asking (Android): it moves the light, never the logo
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; g0 ||= [e.gamma, e.beta]; g0[0] += (e.gamma - g0[0]) * .004; g0[1] += (e.beta - g0[1]) * .004; tilt[0] = clamp((e.gamma - g0[0]) * .014, -.34, .34); tilt[1] = clamp((e.beta - g0[1]) * -.010, -.22, .22); }, { passive: true });
  }
  addEventListener('resize', () => { if (canvas.clientWidth !== W || canvas.clientHeight !== H) resize(); place(); room(); });

  readMark(logo); build(); resize(); place(); room(); for (let i = 0; i < 30; i++) step(); render(); onFirst();

  let last = 0, acc = 0, alive = true, slow = 0, fpsT = 0, fpsN = 0, fps = 0;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; onLost(); });      // a phone takes the graphics away from a page in the background: the still stands in, then everything starts anew
  canvas.addEventListener('webglcontextrestored', () => { if (!alive) onBack(); }, { once: true });
  function tick(now) {
    if (!alive) return; requestAnimationFrame(tick); if (document.hidden || (resting() && washed)) { last = now; return; }      // behind an open layer it rests
    const dt = Math.min(.05, (now - last) / 1000 || DT); last = now;
    if (!resting()) invite(dt); acc = Math.min(acc + dt, DT * 2.2);
    let n = 0; while (acc >= DT * .75 && n++ < 2) { step(); acc = Math.max(0, acc - DT); }
    render();
    fpsN++; fpsT += dt; if (fpsT > 1.5) { fps = fpsN / fpsT; fpsN = fpsT = 0; if (fps < 52 && !api.probe) { if (++slow > 1 && quality > .7) { quality = Math.max(.7, quality - .2); slow = 0; resize(); } } else slow = 0; }
  }
  const api = { get fps() { return fps; }, get quality() { return quality; }, get n() { return N; }, get cuts() { return calm ? 0 : 1; }, get washed() { return washed; }, get box() { return box; }, get time() { return time; }, wake() { if (alive) render(); } };      // wake: a fresh picture right before a layer closes, no browser may show an empty canvas for a moment
  const mask = (kind = 1, [x, y, w, h] = [0, 0, canvas.width, canvas.height]) => { render(kind); const b = new Uint8Array(w * h * 4); gl.readPixels(x, canvas.height - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); render(0); return { w, h, b }; };
  if (capture) Object.assign(api, {
    pointer: (a, b, on = true, touch = false) => on ? move(a, b, touch) : off(), tap, hit: () => [ptr.x, ptr.y], state: s => { if (s) { time = s[0]; sway[0] = s[1]; sway[1] = s[2]; } return [time, sway[0], sway[1]]; },
    advance(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) step(); render(); },
    mask(kind = 1) { const { w, h, b } = mask(kind); let r = ''; for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) r += b[((h - 1 - yy) * w + xx) * 4] > 127 ? 1 : 0; return { w, h, m: r }; },
    skin(n) { const t = performance.now(); for (let i = 0; i < n; i++) skin(); return (performance.now() - t) / n; },
    bench(n) { const t = performance.now(); for (let i = 0; i < n; i++) step(); return (performance.now() - t) / n; },
  });
  else { requestAnimationFrame(tick); if (/[?&]probe\b/.test(location.search)) api.probe = mask; }      // ?probe: the measuring tools read the outline from the running page
  window.__lava = api;
  return api;
}
