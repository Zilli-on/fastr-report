/* OG SPORTS v16 — the liquid logo in silver (own WebGL 2 code, no library, docs/V16_ANKER.md).
   One heavy body of liquid silver whose resting shape is the official mark, read from the official SVG and never redrawn. It is
   anchored: nothing drags, tilts or moves it. A hand opens a slim slit where it is, with full round lips, and sends a wave through the
   skin; behind the hand the lips meet and the seam fills up. The small letters stand still. The body has a front and a back, traced per pixel. */

const V = `#version 300 es
in vec2 a; out vec2 u; void main(){ u = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

/* mark + slit + wave → body. R: e, linear across the edge (0 = edge, 1 = as thick as the O's stroke), G heat, B 1 = OG, 0 = the small letters, A 1 */
const RESOLVE_F = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D L, B, C; uniform vec2 res; uniform vec4 box, gridB, gridC; uniform float t; out vec4 o;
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
  if (p.y > 236.) { o = vec4(soft(L, (p + 60.) / SZ).r, 0., 0., 1.); return; }      /* SPORTS: the mark itself, still and crisp, a full round body like OG (readMark) */
  vec4 b = soft(B, (p - gridB.xy) / gridB.zw), c = soft(C, (p - gridC.xy) / gridC.zw);
  float el = p.y > 234. ? -.055 * (p.y - 226.) : soft(L, (p + 60.) / SZ).r, in1 = smoothstep(.0, .55, el);
  vec2 a = p / vec2(150., 120.);                                      /* slow lumps travel through the thick strokes; the outline itself stands still */
  float sw = sin(a.x + 1.4 * sin(a.y * 1.1 + t * .43) + t * .52) + .7 * sin(a.x * 1.9 - a.y * 1.3 - t * .61 + sin(a.y * 2.1 + t * .3));
  el += in1 * (.05 * sw + .05 + .16 * b.x + .16 * c.g);
  float d = c.r, tip = smoothstep(.0, .22, c.b), lip = max(d > 0. ? .0592 * d * (1. - d / 110.) : d * .0592, mix(-1., .22, tip));      /* the slit, with the same shoulder as the edge of the mark. Slender tips only get a groove: nothing is ever cut off and left alone */
  el = mix(smin(el, lip, mix(.34, .12, tip)) - .34 * smoothstep(.95, .40, max(el, 0.) + max(lip, 0.)) * step(0., el) * (1. - tip), el, smoothstep(34., 44., d));      /* corners come out round, and no thin strip or crumb is left between a slit and the edge */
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
uniform sampler2D S, B, N; uniform vec2 res; uniform float t, cell, dpr, mask, Zh, lens; uniform vec4 box; uniform vec3 hand; uniform mat3 M, LM;
const float TINY = .27; const vec3 AG = vec3(.945, .960, .985), LIME = vec3(.76, 1., .017);    /* sterling silver, a breath cool; the comet's light */
vec2 uv(vec2 p){ return vec2(p.x, res.y - p.y) / res; }
float hgt(float e){ return e > 0. ? Zh * sqrt(1. - exp(-1.9 * e)) * 1.06 : e * Zh * .5; }     /* full round shoulders, a calm crown: a cast body */
float shadow(vec2 p){ vec2 sz = vec2(textureSize(B, 0)), x = p * sz - .5, f = fract(x); x = floor(x); f = f * f * (3. - 2. * f); vec2 h = .75 / sz, q = (x + .5 + f) / sz; return (texture(B, q + h).r + texture(B, q - h).r + texture(B, q + vec2(h.x, -h.y)).r + texture(B, q + vec2(-h.x, h.y)).r) * .25; }
float H(vec2 p){ vec2 v = textureLod(S, uv(p), 0.).rb; return hgt(v.x) * mix(TINY, 1., step(.5, v.y)); }      /* the small letters: the same profile, scaled to their slim strokes */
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
     The body never moves: no spring, no drag, no leaning. A hand does two things to it, both only where it is: it opens a slim slit
     (cells every GS units: distance to the lips) and it sends a wave through the skin of the letter it touches (nodes every NS units).
     The wave bends the reflections, never the outline. */
  const X0 = -110, Y0 = -110, NS = 12, NX = 116, NY = 34, GS = 4, GX = 345, GY = 90, FAR = 46;
  const wave = new Float32Array(NX * NY), rate = new Float32Array(NX * NY), heat = new Float32Array(NX * NY), sheet = new Float32Array(NX * NY * 4), links = new Uint8Array(NX * NY);
  const gap = new Float32Array(GX * GY), swell = new Float32Array(GX * GY), slender = new Float32Array(GX * GY), swap = new Float32Array(GX * GY), opening = new Float32Array(GX * GY * 4);
  let time = 40, sheetT, openT, quiet = false, pen = null, press = 0;
  const ptr = { x: -1e4, y: -1e4, lx: -1e4, ly: -1e4, sx: 0, sy: 0, on: 0, touch: false, still: 9 }, cuts = [], sway = [0, 0], tilt = [0, 0];
  const M = new Float32Array(9), LM = new Float32Array(9), lamp = [0, 0, 0];
  const turned = (m, yaw, pitch) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sn = Math.sin(pitch); m.set([cy, 0, -sy, -sy * sn, cp, -cy * sn, sy * cp, sn, cy * cp]); };
  turned(M, 0, PITCH);
  const HOLD = .34, SHUT = .92;                                        // behind the hand the slit stands open for a moment, then its lips meet and the seam fills up

  function build() {
    const own = (i, j) => { const x = X0 + i * NS, y = Y0 + j * NS; return depth(x, y) > -3 ? (x < 577 ? 1 : 2) : 0; };
    for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) { const o = own(i, j); if (!o) continue;      // a wave runs inside its letter and is thrown back at the edge
      links[k] = 16 | (i && own(i - 1, j) === o ? 1 : 0) | (i < NX - 1 && own(i + 1, j) === o ? 2 : 0) | (j && own(i, j - 1) === o ? 4 : 0) | (j < NY - 1 && own(i, j + 1) === o ? 8 : 0); }
    const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fine ? gl.RGBA32F : gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    for (let j = 0, k = 0; j < GY; j++) for (let i = 0; i < GX; i++, k++) {      // how full the mark is around here: 1 = a slender tip
      let m = 0; for (let v = -28; v <= 28; v += 7) for (let u = -28; u <= 28; u += 7) if (u * u + v * v <= 800) m = Math.max(m, depth(X0 + i * GS + u, Y0 + j * GS + v)); slender[k] = 1 - smooth((m / 28.9 - .30) / .17); }
    soften(slender); soften(slender); for (let k = 0; k < slender.length; k++) opening[k * 4 + 2] = slender[k];
    for (let j = 0, k = 0; j < GY; j++) for (let i = 0; i < GX; i++, k++) inner[k] = depth(X0 + i * GS, Y0 + j * GS);
    sheetT = tex(NX, NY); openT = tex(GX, GY); shape();
  }
  const upload = (t, w, h, data) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, data); };
  const depth = (px, py) => { const i = px + PAD | 0, j = py + PAD | 0; return i < 0 || j < 0 || i >= TW || j >= PAD + 236 ? -40 : reach[j * TW + i]; };

  function soften(f) {                                                 // one small box blur: no kinks where two pieces of a way meet
    for (let j = 0; j < GY; j++) { const o = j * GX; swap[o] = f[o]; swap[o + GX - 1] = f[o + GX - 1]; for (let i = 1; i < GX - 1; i++) swap[o + i] = (f[o + i - 1] + f[o + i] + f[o + i + 1]) / 3; }
    f.set(swap); for (let j = 1; j < GY - 1; j++) for (let i = 0, k = j * GX; i < GX; i++, k++) f[k] = (swap[k - GX] + swap[k] + swap[k + GX]) / 3;
  }
  /* silver holds together: a crumb that has lost its letter between several slits melts away at once. 1 firm, 2 weak (too thin to hold), 3 letter, then its seam */
  const inner = new Float32Array(GX * GY), seen = new Uint8Array(GX * GY), stack = new Int32Array(GX * GY), far = new Uint8Array(GX * GY), SIDES = [-1, 1, -GX, GX];
  function crumbs() {
    for (let k = 0; k < seen.length; k++) seen[k] = inner[k] <= 0 ? 0 : slender[k] > .15 || (gap[k] > 0 && inner[k] + gap[k] > 15) ? 1 : gap[k] > -1.5 ? 2 : 0;
    let n = 0, end = 0;
    for (let k0 = 0; k0 < seen.length; k0++) { if (seen[k0] !== 1) continue;
      const from = end; n = from; stack[end++] = k0; seen[k0] = 4; while (n < end) { const k = stack[n++]; for (const q of SIDES) if (seen[k + q] === 1) { seen[k + q] = 4; stack[end++] = k + q; } }
      if (end - from >= 130) for (let i = from; i < end; i++) { seen[stack[i]] = 3; far[stack[i]] = 0; } else end = from; }
    for (n = 0; n < end; n++) { const k = stack[n]; if (far[k] < 5) for (const q of SIDES) if (seen[k + q] === 2) { seen[k + q] = 3; far[k + q] = far[k] + 1; stack[end++] = k + q; } }
    for (let k = 0; k < seen.length; k++) opening[k * 4 + 2] = slender[k];
    for (let k = 2 * GX; k < seen.length - 2 * GX; k++) if (seen[k] === 2 || seen[k] === 4) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const q = k + u + v * GX; if (seen[q] !== 3) { gap[q] = Math.min(gap[q], -8); opening[q * 4 + 2] = 0; } }
  }
  /* the slit: capsules along the way of the hand, each with its own age. Kept as the distance to the lips, so every lip gets the same full round shoulder as the mark itself */
  function shape() {
    if (!cuts.length) { if (!quiet) { for (let k = 0; k < gap.length; k++) { opening[k * 4] = FAR; opening[k * 4 + 1] = 0; opening[k * 4 + 2] = slender[k]; } upload(openT, GX, GY, opening); } quiet = true; return; }
    quiet = false; gap.fill(FAR); swell.fill(0);
    for (const c of cuts) {
      const dx = c.x2 - c.x1, dy = c.y2 - c.y1, l2 = dx * dx + dy * dy + 1e-6, m = Math.max(c.r1, c.r2) + FAR; if (m <= 0) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(c.x1, c.x2) - m - X0) / GS)), i1 = Math.min(GX - 1, (Math.max(c.x1, c.x2) + m - X0) / GS | 0), j0 = Math.max(0, Math.ceil((Math.min(c.y1, c.y2) - m - Y0) / GS)), j1 = Math.min(GY - 1, (Math.max(c.y1, c.y2) + m - Y0) / GS | 0);
      for (let j = j0; j <= j1; j++) for (let i = i0, k = j * GX + i0; i <= i1; i++, k++) {
        const px = X0 + i * GS - c.x1, py = Y0 + j * GS - c.y1, q = clamp((px * dx + py * dy) / l2, 0, 1), r = mix(c.r1, c.r2, q), d = Math.hypot(px - dx * q, py - dy * q) - r; if (d < gap[k]) gap[k] = d;
        const b = clamp((r + 14) / 24, 0, 1) * Math.exp(-(((d - 17) / 10) ** 2)); if (b > swell[k]) swell[k] = b;      // what is pressed aside stands up along the lips
      }
    }
    soften(gap); soften(swell); crumbs(); for (let k = 0; k < gap.length; k++) { opening[k * 4] = gap[k]; opening[k * 4 + 1] = swell[k]; }
    upload(openT, GX, GY, opening);
  }
  function stir(px, py, f, r) { for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) { const d2 = (X0 + i * NS - px) ** 2 + (Y0 + j * NS - py) ** 2; if (d2 > r * r * 9) continue; const e = Math.exp(-d2 / (r * r)); rate[k] -= e * f; heat[k] = Math.min(1, heat[k] + e * Math.abs(f) * .05); } }

  const slit = () => Math.max(10, Math.min(13, 3.9 / U));               // half the width of the opening in units of the mark: slim on every screen, never thinner than a finger can see
  const shut = way => 1 - smooth((way - 90) / 130);
  const open = age => age < HOLD ? 1 : 1 - smooth((age - HOLD) / SHUT);
  function step() {
    time += DT; const mx = (ptr.x - box[0]) / U, my = (ptr.y - box[1]) / U, lx = (ptr.lx - box[0]) / U, ly = (ptr.ly - box[1]) / U, dl = Math.hypot(mx - lx, my - ly);
    ptr.still = dl > .4 ? 0 : ptr.still + DT;
    /* a finger parts the silver as long as it lies there, a mouse as long as it moves */
    const want = ptr.on && (ptr.touch || ptr.still < .5) ? 1 : 0; press += (want - press) * (1 - Math.exp(-DT * (want ? 26 : 8)));
    const R = slit() * press;
    if (ptr.on && press > .08) {
      if (!pen) { cuts.push(pen = { x1: mx, y1: my, x2: mx, y2: my, a1: 0, a2: 0, w1: R, w2: R, k1: 1, k2: 1, r1: 0, r2: 0 }); stir(mx, my, ptr.touch ? 7 : 3, 26); }
      else if (Math.hypot(mx - pen.x1, my - pen.y1) < 10) { pen.x2 = mx; pen.y2 = my; pen.a1 = Math.min(pen.a1, dl > .4 ? 9 : 0); pen.w2 = R; if (dl <= .4) pen.w1 = Math.max(pen.w1, R); }
      else for (let o = pen, x = o.x2, y = o.y2, n = Math.ceil(Math.hypot(mx - x, my - y) / 24) || 1, i = 1; i <= n; i++) { o = pen; cuts.push(pen = { x1: o.x2, y1: o.y2, x2: mix(x, mx, i / n), y2: mix(y, my, i / n), a1: 0, a2: 0, w1: o.w2, w2: R, k1: 1, k2: 1, r1: 0, r2: 0 }); }
      pen.a2 = 0; if (dl > .4) stir(mx, my, Math.min(dl, 60) * .11, 20);
    } else pen = null;
    /* only the last stretch through the metal stands open, however long and fast the way is: the letters stay letters, and their weight stays where it is */
    let way = 0; for (let i = cuts.length - 1; i >= 0; i--) {
      const c = cuts[i], l = Math.hypot(c.x2 - c.x1, c.y2 - c.y1), metal = depth((c.x1 + c.x2) / 2, (c.y1 + c.y2) / 2) > -4 ? 1 : .12, k2 = shut(way); way += l * metal; const k1 = shut(way);
      if (c !== pen) { c.a1 += DT; c.a2 += DT; } else if (dl > .4) c.a1 += DT * .5;
      c.k1 = Math.min(c.k1, k1); c.k2 = Math.min(c.k2, k2); c.r1 = (c.w1 + FAR) * Math.min(open(c.a1), c.k1) - FAR; c.r2 = (c.w2 + FAR) * Math.min(open(c.a2), c.k2) - FAR; if (Math.max(c.r1, c.r2) <= 1 - FAR) cuts.splice(i, 1);
    }

    const cool = Math.exp(-DT * 1.1), damp = Math.exp(-DT * 2.6);
    for (let k = 0; k < wave.length; k++) { const l = links[k]; if (!l) continue; const h = wave[k]; let s = 0; if (l & 1) s += wave[k - 1] - h; if (l & 2) s += wave[k + 1] - h; if (l & 4) s += wave[k - NX] - h; if (l & 8) s += wave[k + NX] - h; rate[k] = (rate[k] + (s * 1150 - h * 60) * DT) * damp; heat[k] *= cool; }
    for (let k = 0; k < wave.length; k++) { wave[k] = clamp(wave[k] + rate[k] * DT, -1.2, 1.2); sheet[k * 4] = wave[k]; sheet[k * 4 + 2] = heat[k]; }
    shape(); ptr.lx = ptr.x; ptr.ly = ptr.y;

    lamp[2] += ((ptr.on ? 1 : 0) - lamp[2]) * .12; if (ptr.on) { lamp[0] = ptr.sx; lamp[1] = ptr.sy; }
    /* the body stands still, the studio around it turns: slowly on its own, a little with the hand or with the phone */
    const wy = .26 * Math.sin(time * .40) + tilt[0] + (ptr.on ? (ptr.sx / W - .5) * .34 : 0), wp = .07 * Math.sin(time * .31 + 1) + tilt[1] + (ptr.on ? (ptr.sy / H - .5) * -.16 : 0), kt = 1 - Math.exp(-DT * 2.2);
    sway[0] += (wy - sway[0]) * kt; sway[1] += (wp - sway[1]) * kt; turned(LM, sway[0], sway[1]);
  }

  /* ── drawing ── */
  function render(mask = 0) {
    upload(sheetT, NX, NY, sheet);
    let p = P.resolve; into(surfT); gl.useProgram(p.p); bind(p, 'L', markTex, 0); bind(p, 'B', sheetT, 1); bind(p, 'C', openT, 2);
    gl.uniform2f(p.u('res'), W, H); gl.uniform4f(p.u('box'), ...box); gl.uniform4f(p.u('gridB'), X0 - NS / 2, Y0 - NS / 2, NX * NS, NY * NS); gl.uniform4f(p.u('gridC'), X0 - GS / 2, Y0 - GS / 2, GX * GS, GY * GS); gl.uniform1f(p.u('t'), time % 1000); draw();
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

  /* nobody has touched it yet: an unseen hand cuts through once or twice, so everyone sees that it can be done */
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
  const move = (sx, sy, touch = false) => { const [a, b] = onto(sx, sy); if (!ptr.on) { ptr.lx = a; ptr.ly = b; press = 0; pen = null; ptr.still = 0; } ptr.x = a; ptr.y = b; ptr.sx = sx; ptr.sy = sy; ptr.touch = touch; ptr.on = 1; };
  const tap = (sx, sy) => { const [a, b] = onto(sx, sy); stir((a - box[0]) / U, (b - box[1]) / U, 14, 30); };
  const off = () => { ptr.on = 0; ptr.x = ptr.lx; ptr.y = ptr.ly; };
  if (!capture) {
    const free = e => !e.target.closest?.('dialog, button, a');
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; human(); if (e.target.closest?.('dialog')) off(); else move(e.clientX, e.clientY); }, { passive: true });
    addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && e.button === 0 && free(e)) tap(e.clientX, e.clientY); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', off);
    let id = null; const mine = e => [...e.changedTouches].find(q => q.identifier === id);      // one finger cuts. A second one means zoom: the hand lets go
    addEventListener('touchstart', e => { human(); if (e.touches.length > 1) { id = null; off(); return; } if (!free(e)) return; const q = e.changedTouches[0]; id = q.identifier; off(); move(q.clientX, q.clientY, true); }, { passive: true });
    addEventListener('touchmove', e => { const q = mine(e); if (q) move(q.clientX, q.clientY, true); }, { passive: true });
    for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { if (mine(e)) { id = null; off(); } }, { passive: true });
    let g0 = null;   // tilt where the browser gives it without asking (Android): it moves the light, never the logo
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; g0 ||= [e.gamma, e.beta]; g0[0] += (e.gamma - g0[0]) * .004; g0[1] += (e.beta - g0[1]) * .004; tilt[0] = clamp((e.gamma - g0[0]) * .014, -.34, .34); tilt[1] = clamp((e.beta - g0[1]) * -.010, -.22, .22); }, { passive: true });
  }
  addEventListener('resize', () => { if (canvas.clientWidth !== W || canvas.clientHeight !== H) resize(); place(); });

  readMark(logo); build(); resize(); place(); for (let i = 0; i < 30; i++) step(); render(); onFirst();

  let last = 0, acc = 0, alive = true, slow = 0, fpsT = 0, fpsN = 0, fps = 0;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; onLost(); });      // a phone takes the graphics away from a page in the background: the still stands in, then everything starts anew
  canvas.addEventListener('webglcontextrestored', () => { if (!alive) onBack(); }, { once: true });
  function tick(now) {
    if (!alive) return; requestAnimationFrame(tick); if (document.hidden || (resting() && !cuts.length)) { last = now; return; }      // behind an open layer it rests
    const dt = Math.min(.05, (now - last) / 1000 || DT); last = now;
    if (!resting()) invite(dt); acc = Math.min(acc + dt, DT * 2.2);
    let n = 0; while (acc >= DT * .75 && n++ < 2) { step(); acc = Math.max(0, acc - DT); }
    render();
    fpsN++; fpsT += dt; if (fpsT > 1.5) { fps = fpsN / fpsT; fpsN = fpsT = 0; if (fps < 52 && !api.probe) { if (++slow > 1 && quality > .7) { quality = Math.max(.7, quality - .2); slow = 0; resize(); } } else slow = 0; }
  }
  const api = { get fps() { return fps; }, get quality() { return quality; }, get n() { return GX * GY; }, get cuts() { return cuts.length; }, get box() { return box; }, get time() { return time; }, wake() { if (alive) render(); } };      // wake: a fresh picture right before a layer closes, no browser may show an empty canvas for a moment
  const mask = (kind = 1, [x, y, w, h] = [0, 0, canvas.width, canvas.height]) => { render(kind); const b = new Uint8Array(w * h * 4); gl.readPixels(x, canvas.height - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); render(0); return { w, h, b }; };
  if (capture) Object.assign(api, {
    pointer: (a, b, on = true, touch = false) => on ? move(a, b, touch) : off(), tap, hit: () => [ptr.x, ptr.y], state: s => { if (s) { time = s[0]; sway[0] = s[1]; sway[1] = s[2]; } return [time, sway[0], sway[1]]; },
    advance(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) step(); render(); },
    mask(kind = 1) { const { w, h, b } = mask(kind); let r = ''; for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) r += b[((h - 1 - yy) * w + xx) * 4] > 127 ? 1 : 0; return { w, h, m: r }; },
    bench(n) { const t = performance.now(); for (let i = 0; i < n; i++) step(); return (performance.now() - t) / n; },
  });
  else { requestAnimationFrame(tick); if (/[?&]probe\b/.test(location.search)) api.probe = mask; }      // ?probe: the measuring tools read the outline from the running page
  window.__lava = api;
  return api;
}
