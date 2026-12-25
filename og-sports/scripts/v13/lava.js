/* OG SPORTS v13 — the liquid logo (own WebGL 2 code, no library, docs/V13_LOGO.md).
   One heavy mass of lava whose resting shape is the official mark. A particle fluid on the CPU (viscosity and pressure after
   Clavet et al. 2005, own implementation) carries it; every grain knows its seat in the mark. On the GPU the grains' offsets
   from their seats are averaged into a field, and the mark — read from the official SVG, never redrawn — is looked up through
   that field: it bends and wobbles with the matter and stays sharp. Where the grains have parted there is no density, so the
   body is open. The result is a solid with a front and a back, traced per pixel, so it turns, covers and shades itself. */

const V = `#version 300 es
in vec2 a; out vec2 u; void main(){ u = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

/* grains → two fields. o0: density, ·heat, ·velocity   o1: ·offset (mark units), ·offset² / σ², ·σ */
const SPLAT_V = `#version 300 es
in vec2 a; in vec4 p; in vec4 q; in vec3 r; uniform vec2 res; out vec2 c; flat out vec3 d; flat out vec4 m; flat out float K, L;
void main(){
  L = p.w; c = a; d = q.xyz; float R = p.z * (1. + .70 * L), sg = q.w; K = r.z / (1. + .80 * L);
  vec2 of = r.xy; float l = length(of); of *= min(1., 500. / max(l, 1.)); m = vec4(of, dot(of, of) / (sg * sg), sg);
  vec2 x = (p.xy + a * R) / res * 2. - 1.; gl_Position = vec4(x.x, -x.y, 0., 1.);
}`;
const SPLAT_F = `#version 300 es
precision highp float; in vec2 c; flat in vec3 d; flat in vec4 m; flat in float K, L; layout(location=2) out vec4 o2; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ float r = 1. - dot(c, c); if (r <= 0.) discard; float w = r * r * r * K; o0 = vec4(w, w * d.x, w * d.yz * .001); o1 = w * m; o2 = vec4(w * L); }`;

/* fields → body. R: e, linear across the edge (0 = edge, 1 = as thick as the O's stroke), G heat, BA velocity */
const RESOLVE_F = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D F, G, T, L, Q; uniform vec2 res, mean; uniform vec4 box; uniform float t; out vec4 o;
const vec2 SZ = vec2(1276., 433.);
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
void main(){
  vec4 f = texture(F, u), g = texture(G, u); float D = f.r;
  if (D < .012) { o = vec4(-1., 0., 0., 0.); return; }
  float inv = 1. / D, U = box.z / 1156., sg = g.w * inv; vec2 of = g.xy * inv;
  float var = max(0., g.z * inv - dot(of, of) / (sg * sg));          /* do the grains here agree on where they belong? */
  vec2 p = vec2(u.x, 1. - u.y) * res, m = (p - box.xy) / U - of - mean, q = (m + 60.) / SZ;
  float el = texture(L, q).r, D0 = texture(Q, vec2(q.x, 1. - q.y)).r, big = smoothstep(9., 20., sg);
  float full = D / max(D0, .09);                                      /* 1 = as full as at rest, 0 = parted */
  vec2 a = m / vec2(150., 120.);                                      /* slow lumps travel through the thick strokes */
  float sw = sin(a.x + 1.4 * sin(a.y * 1.1 + t * .43) + t * .52) + .7 * sin(a.x * 1.9 - a.y * 1.3 - t * .61 + sin(a.y * 2.1 + t * .3));
  el += step(-.4, el) * big * (.045 * sw * smoothstep(-.5, .2, el) + max(el, 0.) * .22 * sw);
  el += (1. - big) * .030 * step(-.4, el);
  /* boils: heavy matter is never an even tube */
  vec2 k = m / 40.; k += .9 * vec2(sin(k.y * .61 + t * .37), sin(k.x * .53 - t * .31)); k += .5 * vec2(sin(k.y * 1.3 - t * .44), cos(k.x * 1.1 + t * .39));
  float n = sin(k.x * .9 + t * .29) * sin(k.y * 1.05 - t * .53) + .45 * sin(k.x * 1.7 - k.y * 1.2 + t * .41);
  el += big * max(el, 0.) * .46 * n / (1. + .25 * n * n);
  el *= mix(1., 1. + .55 * clamp(full - 1., -.6, 1.1), step(0., el));
  float whole = smin(el, (full - .40) * 1.5, .30), loose = (D - .27) * 1.35;
  float c = (1. - smoothstep(.25, 1.05, var)) * (1. - smoothstep(.15, .62, texture(T, u).r * inv));      /* torn off, it forgets the letter and draws together, round and thick */
  o = vec4(clamp(mix(loose, whole, c), -1., 1.7), f.g * inv, f.ba * inv);
}`;
const DOWN_F = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D T; uniform float first; out vec4 o;
vec4 s(vec2 p){ vec4 t = texture(T, p); if (first > 1.5) { vec3 c = t.rgb * t.rgb; return vec4(c * smoothstep(.16, .75, dot(c, vec3(.3, .4, .3))), 1.); }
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
uniform sampler2D S, B, N; uniform vec2 res; uniform float t, cell, dpr, mask, Zh; uniform vec4 box, words[6]; uniform vec3 hand, pDeep, pMid, pHot; uniform mat3 M;
vec2 uv(vec2 p){ return vec2(p.x, res.y - p.y) / res; }
float hgt(float e){ return e > 0. ? Zh * pow(e, .47) : e * Zh * .5; }
float H(vec2 p){ return hgt(texture(S, uv(p)).r); }
float smoothE(vec2 p){                                        /* B-spline: no lattice in the reflections */
  vec2 sz = vec2(textureSize(S, 0)), x = uv(p) * sz - .5, f = fract(x); x = floor(x);
  vec2 f2 = f * f, f3 = f2 * f, w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3;
  vec2 a = w0 + w1, b = w2 + w3, A = (x - .5 + w1 / a) / sz, C = (x + 1.5 + w3 / b) / sz;
  return (texture(S, A).r * a.x + texture(S, vec2(C.x, A.y)).r * b.x) * a.y + (texture(S, vec2(A.x, C.y)).r * a.x + texture(S, C).r * b.x) * b.y; }
/* the room it reflects: black, one tall soft window left, a ceiling, a violet lamp low on the right */
vec3 room(vec3 r, vec2 o){
  r.xy += o * vec2(.42, .30);
  float win = smoothstep(.10, .0, abs(r.x + .46 + r.y * .10) - .085) * smoothstep(.46, .06, abs(r.y - .26));
  float strip = smoothstep(.17, .03, abs(r.y - .58 - .05 * r.x)) * smoothstep(1., .55, abs(r.x + .05)), strip2 = smoothstep(.16, .0, abs(r.y + .52)) * smoothstep(.95, .3, abs(r.x - .1));
  float top = smoothstep(.45, 1., r.y) * .34;
  float low = smoothstep(.62, .05, length((r.xy - vec2(.62, -.50)) * vec2(1., .9)));
  float cool = smoothstep(.5, .0, length(r.xy - vec2(-.80, -.28)));
  return vec3(1.) * (win * 1.5 + strip * 2.7 + top) + pMid * strip2 * 1.5 + pMid * low * 1.5 + mix(pMid, vec3(.20, .30, 1.), .55) * cool * .42 + vec3(.010); }
float sm(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float far(vec2 p){                                            /* a second layer far behind, out of focus */
  float m = 9.; for (int i = 0; i < 5; i++) { float f = float(i); vec2 c = vec2(sin(t * (.050 + .011 * f) + f * 2.4) * .95, sin(t * (.071 - .009 * f) + f * 4.1) * .62);
    m = sm(m, length(p - c) - (.10 + .045 * sin(f * 5.3)), .20); }
  return m; }
void main(){
  vec2 cp = vec2(u.x, 1. - u.y) * res, ctr = box.xy + box.zw * .5, asp = vec2(res.x / res.y, 1.);
  if (mask > .5) { o = vec4(vec3(step(0., texture(S, uv(cp)).r)), 1.); return; }
  float U = box.z / 1156., cam = max(box.z * 1.4, 560.), Zm = Zh * 1.34;
  vec3 rw = vec3(cp - ctr, -cam), ro = vec3(0., 0., cam) * M, rd = rw * M;     /* the ray, turned into the body's own space (y down, z to us) */

  /* the wall behind: dark, one soft spot, the body's shadow and its glow lie on it */
  float Zw = box.z * .105, tw = (cam + Zw) / cam; vec2 wp = rw.xy * tw;
  vec2 g = u - .5; float vig = 1. - dot(g, g) * 1.1;
  float spot = exp(-dot((wp + vec2(0., U * 40.)) / vec2(box.z * .72, box.z * .40), (wp + vec2(0., U * 40.)) / vec2(box.z * .72, box.z * .40)));
  vec4 sh = texture(B, uv(ctr + wp + vec2(-.24, -.36) * Zw)), gl0 = texture(B, uv(ctr + wp));
  vec3 col = vec3(.0046, .0042, .0060) * vig * vig + (vec3(.0040, .0032, .0070) + pMid * .005) * spot * (1. - .92 * smoothstep(.16, .75, sh.r)) * (1. - .75 * smoothstep(.10, .9, gl0.r));
  col *= 1. - .62 * smoothstep(.22, .85, texture(B, uv(ctr + wp + vec2(-.05, -.10) * Zw)).r);
  col += pMid * gl0.g * gl0.g * .30;
  col += pMid * .030 * exp(-3.2 * length((u - vec2(.5, -.12)) * vec2(.9, 1.35)));
  { vec2 fp = (u - .5) * asp * 1.25 + M[2].xy * vec2(-.25, .25); float m = far(fp), f = smoothstep(.075, -.10, m), lo = smoothstep(.5, -.5, fp.y);
    col += pMid * f * (.011 + .036 * lo) * (1. - .8 * spot); }
  float grit = texture(N, gl_FragCoord.xy / 256. / dpr).b - .5;

  float t0 = (Zm - ro.z) / rd.z, t1 = (-Zm - ro.z) / rd.z; vec2 pa = ctr + ro.xy + rd.xy * t0, pb = ctr + ro.xy + rd.xy * t1, pm = (pa + pb) * .5;
  float hit = 0.; vec3 P = vec3(0.);
  if (texture(B, uv(pm)).r + texture(B, uv(pa)).r + texture(B, uv(pb)).r > .004) {
    float lo = t0, hi = t1, ds = (t1 - t0) / 15., tt = t0;
    for (int i = 0; i < 15; i++) { tt += ds; vec3 p = ro + rd * tt; if (abs(p.z) < H(ctr + p.xy)) { hit = 1.; hi = tt; lo = tt - ds; break; } }
    if (hit > .5) { for (int i = 0; i < 6; i++) { float md = (lo + hi) * .5; vec3 p = ro + rd * md; if (abs(p.z) < H(ctr + p.xy)) hi = md; else lo = md; } P = ro + rd * hi; }
  }
  if (hit > .5) {
    vec2 q = ctr + P.xy; float ep = cell * 1.0;
    float e = smoothE(q), hx = hgt(smoothE(q + vec2(ep, 0.))) - hgt(smoothE(q - vec2(ep, 0.))), hy = hgt(smoothE(q + vec2(0., ep))) - hgt(smoothE(q - vec2(0., ep)));
    vec2 sl = vec2(hx, hy) / (2. * ep); float sd = P.z < 0. ? -1. : 1.;
    vec3 no = normalize(vec3(-sl, sd)), nw = M * no, nb = nw * vec3(1., -1., 1.);         /* world, y up: the lights stand still, the body turns */
    vec3 vw = normalize(vec3(-rw.xy, cam)) * vec3(1., -1., 1.);
    vec4 blur = texture(B, uv(q));
    vec2 inn = no.xy * (.010 + .022 * clamp(e, 0., 1.)) * box.z;             /* the look inside is bent: it reads as thickness */
    vec4 s = texture(S, uv(q - inn * .5)); vec2 v = s.ba * 1000.;
    float ph = t * .42, p1 = fract(ph), p2 = fract(ph + .5), wb = abs(p1 * 2. - 1.), sc = box.z * .52;
    vec2 creep = vec2(sin(q.y / box.z * 9. + t * .21), .55 * cos(q.x / box.z * 7. - t * .17)) * box.z * .020;
    vec2 w = (q - ctr - inn) / sc, fl = (v + creep) / sc / .42;
    vec2 o1 = floor(ph) * vec2(.37, .61), o2 = floor(ph + .5) * vec2(.53, .29);
    vec2 a1 = w - fl * (p1 - .5) + o1, a2 = w - fl * (p2 - .5) + o2;
    vec3 n1 = mix(texture(N, a1).rgb, texture(N, a2).rgb, wb);
    vec3 n2 = mix(texture(N, a1 * 2.7 + .3).rgb, texture(N, a2 * 2.7 + .3).rgb, wb);
    vec2 k = vec2(1. / 512., 0.);
    vec2 mg = mix(vec2(texture(N, a1 + k.xy).r, texture(N, a1 + k.yx).r), vec2(texture(N, a2 + k.xy).r, texture(N, a2 + k.yx).r), wb) - n1.r;
    vec3 nm = normalize(nb + vec3(-mg.x, mg.y, 0.) * 11.);                    /* the matter under the wet coat: worked */
    vec2 at = (cp - ctr) / box.z;
    float nv = clamp(dot(nb, vw), 0., 1.), fr = .035 + .965 * pow(1. - nv, 5.);

    /* heat glows through; veins open and close; cool matter leans to indigo, warm matter to rose */
    float heat = s.g, vein = smoothstep(.50, .95, n1.g + (heat - .5) * .55 + (n2.g - .5) * .28);
    float core = smoothstep(.42, 1.10, heat + clamp(e, 0., 1.2) * .20 - (n1.r - .5) * 2.0);
    float wire = smoothstep(.74, 1.02, n1.g + (n2.g - .5) * .30 + (heat - .5) * .30);
    float warm = clamp(heat * .95 + (n1.r - .5) * 1.3 - .06 - .34 * nb.y, 0., 1.);
    vec3 cMid = pMid * mix(vec3(.30, .78, 1.16), vec3(1.80, 1.0, .92), warm), cHot = pHot;
    float glow = core * core * .40 * (.25 + 1.5 * n1.g) + vein * (.20 + heat * 1.05) * (.45 + .8 * n2.g) + wire * (.40 + heat * 1.4);
    glow *= .30 + .70 * nv;
    float thick = clamp(P.z / Zh, 0., 1.25), deep = exp(-1.15 * thick * thick * nv);                     /* light dies on its way through: dark and full in the middle, bright at the thin rim */
    glow *= mix(.72, 1.25, deep); vec3 em = mix(pDeep, cMid, smoothstep(0., .62, glow)); em = mix(em, cHot, smoothstep(.70, 2.1, glow));
    em *= min(glow, 1.15) * mix(.62, 1.35, smoothstep(.40, .85, heat));
    float under = clamp(-nb.y * .85 + .10 + (n1.r - .5) * .35, 0., 1.);
    em += (cMid * 1.05 + cHot * under * under * .16) * under * under * (.30 + heat * .85) * (.55 + .9 * n1.g);

    /* light from the upper left; the body throws its shadow on itself */
    float body_ = 0.; { float tiny = smoothstep(236., 246., (q.y - box.y) / U) * (1. - smoothstep(.10, .3, e)); em += (pMid * .20 + vec3(.20, .17, .28)) * tiny * (.35 + .65 * nv * nv); body_ = tiny; }        /* the small letters glow a little more: they must be read */
    vec3 L1 = normalize(vec3(-.50, .66, .56)), L2 = normalize(vec3(.75, -.35, .35)), Lo = (L1 * vec3(1., -1., 1.)) * M;
    float dark = 0.; { vec3 sp = P + no * (cell * 1.5); float dl = Zh * .30; for (int i = 1; i <= 7; i++) { vec3 z = sp + Lo * dl * float(i); dark = max(dark, (H(ctr + z.xy) - abs(z.z)) / (Zh * .10 * float(i) + 1.)); } }
    float lightOn = 1. - .88 * clamp(dark, 0., 1.);
    float wrap = clamp((dot(nm, L1) + .22) / 1.22, 0., 1.) * lightOn, back = clamp((dot(nm, L2) + .5) / 1.5, 0., 1.);
    float ao = mix(.26, 1., smoothstep(-.9, .5, P.z / Zh)) * mix(1., .72, smoothstep(.55, 1.05, blur.r) * (1. - clamp(e, 0., 1.)));
    vec3 body = pDeep * 1.5 + cMid * (.026 + .15 * deep);
    vec3 lit = body * (pow(wrap, 2.6) * (3.0 + 5.0 * body_) + .015) + cMid * back * back * back * .10;
    float side = smoothstep(-.25, .95, dot(normalize(nb.xy + 1e-4), normalize(vec2(.62, -.78))));
    lit += cMid * pow(1. - nv, 2.2) * side * (.10 + heat * heat * 1.1);

    vec2 hv = (hand.xy - cp) * vec2(1., -1.); float hd = length(hv) / box.z, hl = hand.z * exp(-hd * hd * 34.);
    em += (cMid * 1.5 + cHot * .35) * hl * (.22 + .9 * pow(clamp(dot(nb, normalize(vec3(hv, box.z * .07))), 0., 1.), 3.)) * (.45 + 1.1 * n1.g);
    vec3 rc = reflect(-vw, nb), rm = reflect(-vw, nm);
    vec3 film = .5 + .5 * cos(6.2832 * (nv * 1.15 + n1.r * .55 + vec3(.0, .12, .55)));
    vec3 tint = mix(vec3(1.), mix(cMid * 1.5, cHot, film.x) + .25, .62);
    float ro2 = mix(.45, 1., lightOn);
    vec3 coat = (room(rc, at) * tint * (fr * 2.1 + .070) + room(rm, at) * tint * (.008 + .20 * fr)) * ro2 + mix(cMid, cHot, film.y) * film.z * fr * .22;
    vec3 H1 = normalize(L1 + vw);
    float spc = (pow(clamp(dot(nb, H1), 0., 1.), 260.) * 2.4 + pow(clamp(dot(nm, H1), 0., 1.), 38.) * .26) * lightOn;
    float rim = smoothstep(.0, .05, e); coat *= mix(.35, 1., rim); spc *= rim;
    vec3 c = (lit + em * mix(.62, 1., lightOn)) * ao + coat + vec3(spc);
    c += c * grit * .08;
    col = c;
  }
  { vec2 hv = (hand.xy - cp) / box.z; col += pMid * .035 * hand.z * exp(-dot(hv, hv) * 26.) * (1. - hit); }
  col += grit * .006;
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
  vec3 g = texture(T, u).rgb; o = vec4(sqrt(m * m + g * .55), 1.);
}`;

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const LW = 1156, LH = 313, PAD = 60, TW = LW + 2 * PAD, TH = LH + 2 * PAD, DT = 1 / 60;   // mark units = units of the official SVG
const LAV = [[.024, .007, .078], [.44, .215, 1.08], [1.08, .86, 1.05]];                   // linear light: deep, lavender, hot

export function start({ canvas, logo, scenes, solids, onFirst = () => {}, onLost = () => {}, capture = false }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  gl.getExtension('EXT_float_blend');

  const compile = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    ['a', 'p', 'q', 'r'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n'));
    const loc = {}; return { p, u: n => n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n)) };
  };
  const P = { splat: compile(SPLAT_V, SPLAT_F), resolve: compile(V, RESOLVE_F), down: compile(V, DOWN_F), up: compile(V, UP_F), noise: compile(V, NOISE_F), shade: compile(V, SHADE_F), last: compile(V, LAST_F) };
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
  let markTex, on;
  function readMark(img) {
    const c = document.createElement('canvas'); c.width = TW; c.height = TH; const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, PAD, PAD, LW, LH); const A = cx.getImageData(0, 0, TW, TH).data; on = new Uint8Array(TW * TH); const inside = [];
    for (let i = 0; i < on.length; i++) if (A[i * 4 + 3] > 127) { on[i] = 1; inside.push(i); }
    /* like a pillow under pressure: ∇²φ = −1 with φ = 0 at the outline. Soft everywhere, no crease along the middle */
    const e = new Float32Array(TW * TH); for (let k = 0; k < 80; k++) for (const i of inside) e[i] += 1.88 * ((e[i - 1] + e[i + 1] + e[i - TW] + e[i + TW] + 1) * .25 - e[i]);
    for (const i of inside) e[i] /= 600;
    /* outside: minus the distance (chamfer, two sweeps), continuing the slope of the edge */
    const d = new Float32Array(TW * TH).fill(1e3); for (const i of inside) d[i] = 0;
    const near = (i, j, w) => { if (d[j] + w < d[i]) d[i] = d[j] + w; };
    for (let y = 1; y < TH - 1; y++) for (let x = 1, i = y * TW + 1; x < TW - 1; x++, i++) { near(i, i - 1, 1); near(i, i - TW, 1); near(i, i - TW - 1, 1.414); near(i, i - TW + 1, 1.414); }
    for (let y = TH - 2; y > 0; y--) for (let x = TW - 2, i = y * TW + x; x > 0; x--, i--) { near(i, i + 1, 1); near(i, i + TW, 1); near(i, i + TW + 1, 1.414); near(i, i + TW - 1, 1.414); }
    for (let i = 0; i < e.length; i++) if (!on[i]) e[i] = -Math.min(1, (d[i] - .5) * ((i / TW | 0) > PAD + 238 ? .024 : .055));
    const b = new Float32Array(e.length); for (let k = 0; k < 2; k++) { b.set(e); for (let y = 1; y < TH - 1; y++) for (let x = 1, i = y * TW + 1; x < TW - 1; x++, i++) e[i] = b[i] * .25 + (b[i - 1] + b[i + 1] + b[i - TW] + b[i + TW]) * .125 + (b[i - TW - 1] + b[i - TW + 1] + b[i + TW - 1] + b[i + TW + 1]) * .0625; }
    markTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, markTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, TW, TH, 0, gl.RED, gl.FLOAT, e);
    for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
  }
  function lattice(n, y0, y1) {      // about n seats on a hex lattice inside a part of the mark; the pitch is found by bisection
    const pick = g => { const r = [], m = g * .3, ok = (x, y) => on[Math.round(y + PAD) * TW + Math.round(x + PAD)]; let row = 0;
      for (let y = y0 + g / 2; y < y1; y += g * .866, row++) for (let x = row % 2 ? g : g / 2; x < LW; x += g) if (ok(x - m, y) && ok(x + m, y) && ok(x, y - m) && ok(x, y + m)) r.push(x, y); return r; };
    let a = 2, b = 40; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (pick(m).length / 2 > n) a = m; else b = m; } return { at: pick(b), s: b * .931 };
  }

  /* ── sizes ── */
  let W = 1, H = 1, dpr = 1, cell = 1, fieldT, surfT, sceneT, downs = [], ups = [], glow = [];
  const phone = matchMedia('(max-width: 767px)').matches || (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600);
  let quality = Math.min(devicePixelRatio || 1, phone ? 2 : 1.5);
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (!w || !h) return;
    W = w; H = h; dpr = quality; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    [fieldT, surfT, sceneT, ...downs, ...ups, ...glow].forEach(free);
    const fs = phone ? 2 : 4; cell = phone ? .8 : 1.5;
    fieldT = target(Math.ceil(W / fs), Math.ceil(H / fs), { n: 3 }); surfT = target(Math.ceil(W / cell), Math.ceil(H / cell)); sceneT = target(canvas.width, canvas.height, { fmt: gl.RGBA8, type: gl.UNSIGNED_BYTE });
    downs = []; ups = []; const b0 = phone ? 3 : 5;
    for (let i = 0, a = Math.ceil(W / b0), b = Math.ceil(H / b0); i < 5; i++) { downs.push(target(a, b)); if (i < 4) ups.push(target(a, b)); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); }
    glow = [4, 8, 16, 8, 4].map(k => target(Math.ceil(canvas.width / k), Math.ceil(canvas.height / k)));
  }

  /* ── matter ── */
  let N = 0, nBig = 0, x, y, px, py, vx, vy, heat, rho, near, seat, numb, lost, home, fx, fy, rest, sB = 8, sS = 6;
  const pose = { connect: 0, run: 0, seen: 0 };                       // how much of each part's own way of moving is on
  let box = [0, 0, 1, 1], U = 1, time = 40, meanX = 0, meanY = 0, torn = 0, work = 0, hold = false;
  const ptr = { x: -1e4, y: -1e4, lx: -1e4, ly: -1e4, vx: 0, vy: 0, on: 0, still: 9 }, taps = [], turn = [0, 0], tilt = [0, 0], M = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const rects = [], words = new Float32Array(24), lamp = [0, 0, 0];

  function build() {
    const big = lattice(phone ? 1000 : 1900, 0, 230), small = lattice(phone ? 380 : 520, 240, LH); sB = big.s; sS = small.s; nBig = big.at.length / 2; home = new Float32Array([...big.at, ...small.at]); N = home.length / 2;
    [x, y, px, py, vx, vy, heat, rho, near, numb, lost, fx, fy] = Array.from({ length: 13 }, () => new Float32Array(N)); seat = Int32Array.from({ length: N }, (_, i) => i); order = new Int32Array(N); cellOf = new Int32Array(N); inst = new Float32Array(N * 11);
    gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
    /* how full the field is at rest, in mark units: later every place is compared with it */
    box = [PAD, PAD, LW, LH]; U = 1; settle(); rest = target(Math.ceil(TW / 3), Math.ceil(TH / 3), { n: 3 }); splat(rest, TW, TH);
  }
  function settle() { place(); for (let i = 0; i < N; i++) { x[i] = fx[seat[i]]; y[i] = fy[seat[i]]; vx[i] = vy[i] = numb[i] = lost[i] = 0; heat[i] = .42; } meanX = meanY = 0; }

  /* where every seat is right now: the mark never stands quite still, a slow swell goes through it */
  function place() {
    U = box[2] / LW; const t = time, a = hold || U === 1 && box[0] === PAD ? 0 : 1;
    const pull = pose.connect * (22 + 25 * Math.sin(t * 1.1)), lean = pose.run * .24, beat = pose.run * 11, br = 1 + pose.seen * .045 * Math.sin(t * .9);
    for (let i = 0; i < N; i++) { const X0 = home[i * 2], Y0 = home[i * 2 + 1], k = a * (i < nBig ? 1 : .28);
      const X = 578 + (X0 - 578) * br + (X0 < 577 ? -pull : pull) * a - (Y0 - 156) * lean * a, Y = 156 + (Y0 - 156) * br + beat * a * Math.sin(X0 / 105 + t * 5.2) * (i < nBig ? 1 : .4);   // apart and together / leaning into the run / breathing
      fx[i] = box[0] + U * (X + k * 3.4 * (Math.sin(Y / 62 + t * .83) + .6 * Math.sin(X / 118 - t * .57)));
      fy[i] = box[1] + U * (Y + k * 4.6 * (Math.sin(X / 142 + t * .71) + .55 * Math.sin(X / 71 - t * .93 + Y / 90))); }
  }

  /* neighbour grid + pair list */
  let cells = new Int32Array(1), next = new Int32Array(1), order, cellOf, pi = new Int32Array(90000), pj = new Int32Array(90000), pq = new Float32Array(90000), pn = 0, hr = 1;
  function pairs() {
    const m = hr * 6, gw = Math.ceil((W + 2 * m) / hr) + 2, gh = Math.ceil((H + 2 * m) / hr) + 2, n = gw * gh; if (cells.length < n + 1) { cells = new Int32Array(n + 1); next = new Int32Array(n + 1); } else cells.fill(0, 0, n + 1);
    for (let i = 0; i < N; i++) { const c = clamp(((y[i] + m) / hr) | 0, 1, gh - 2) * gw + clamp(((x[i] + m) / hr) | 0, 1, gw - 2); cellOf[i] = c; cells[c + 1]++; }
    for (let c = 0; c < n; c++) cells[c + 1] += cells[c];
    next.set(cells.subarray(0, n)); for (let i = 0; i < N; i++) order[next[cellOf[i]]++] = i;
    pn = 0; const h2 = hr * hr, off = [1, gw - 1, gw, gw + 1];
    for (let i = 0; i < N; i++) {
      const c = cellOf[i], xi = x[i], yi = y[i], b = i < nBig;
      const test = j => { if (b !== j < nBig) return; const dx = x[j] - xi, dy = y[j] - yi, d2 = dx * dx + dy * dy; if (d2 < h2 && pn < 90000) { pi[pn] = i; pj[pn] = j; pq[pn++] = 1 - Math.sqrt(d2) / hr; } };
      for (let k = cells[c]; k < cells[c + 1]; k++) if (order[k] > i) test(order[k]);
      for (let o = 0; o < 4; o++) { const e = c + off[o]; for (let k = cells[e]; k < cells[e + 1]; k++) test(order[k]); }
    }
  }

  const SPRING = 14, DAMP = 2.8;                                       // heavy: one and a half swings, then it rests
  function step() {
    time += DT; place(); hr = 2.25 * sB * U;
    const rp = Math.max(17, U * 50), pdx = ptr.x - ptr.lx, pdy = ptr.y - ptr.ly, pl2 = pdx * pdx + pdy * pdy + 1e-6;
    ptr.vx = mix(ptr.vx, pdx / DT, .5); ptr.vy = mix(ptr.vy, pdy / DT, .5); const psp = Math.hypot(ptr.vx, ptr.vy); work += ((ptr.on ? Math.min(psp / U, 5000) : 0) - work) * .045; ptr.still = psp > 30 ? 0 : ptr.still + DT;
    /* the more is torn already, the tougher it gets: fast circling kneads it, it cannot be shredded */
    const drive = ptr.on * (.30 * (1 - smooth(ptr.still / .7)) + .70 * smooth(psp / (U * 500))) * (1 - .75 * smooth((torn - .13) / .24)) * (1 - .72 * smooth((work - 900) / 1500)), vmax = U * 1200, vk = Math.min(1, vmax / (psp + 1));
    const cool = 1 - Math.exp(-DT * .9); let away = 0, mx = 0, my = 0;
    for (let i = 0; i < N; i++) {
      const h = seat[i], gx = fx[h] - x[i], gy = fy[h] - y[i], g = Math.hypot(gx, gy), far = g / U; mx -= gx; my -= gy; if (far > 24) away++; lost[i] += (smooth((far - 20) / 50) - lost[i]) * .16;
      const free = 1 - smooth(numb[i]), pull = (i < nBig ? SPRING : 60) * free * Math.min(1, 210 / (far + 1)), dp = i < nBig ? DAMP : 9;
      vx[i] += (gx * pull - vx[i] * dp) * DT; vy[i] += (gy * pull - vy[i] * dp) * DT; numb[i] = Math.max(0, numb[i] - DT * (i < nBig ? 1.05 : 1.8));
      for (let r = 0; r < rects.length; r += 4) {   // words are solid: what is dragged there is pushed back out
        const ox = Math.max(rects[r] - x[i], x[i] - rects[r + 2]), tt = rects[r + 1] - y[i], bb = y[i] - rects[r + 3], oy = Math.max(tt, bb), pad = U * 14 + 6;
        if (numb[i] > .02 && ox < pad && oy < pad) { const f = clamp((pad - Math.max(ox, oy)) / pad, 0, 1.6) * 60 * U; vy[i] += tt > bb ? -f : f; }
      }
      const hot = .30 + .15 * Math.sin(time * .31 + home[h * 2] * .011) + .09 * Math.sin(time * .47 - home[h * 2] * .023 + home[h * 2 + 1] * .02);
      if (drive > .02) {                              // glide through: it parts, drags along, tears open and shows its heat
        const u = clamp(((x[i] - ptr.lx) * pdx + (y[i] - ptr.ly) * pdy) / pl2, 0, 1), cx = x[i] - ptr.lx - pdx * u, cy = y[i] - ptr.ly - pdy * u, d = Math.hypot(cx, cy);
        if (d < rp * 1.5) {
          const e = smooth(1.5 - d / rp) * drive * (i < nBig ? 1 : .50) * (1 - .97 * smooth((far - (i < nBig ? 42 : 6)) / (i < nBig ? 58 : 16))), nx = cx / (d + .01), ny = cy / (d + .01), out = Math.max(0, rp * 1.15 - d) * 15 * drive + e * Math.min(psp, vmax) * .12;
          const k = Math.min(1, e * .60); vx[i] += (ptr.vx * vk * .20 + nx * out - vx[i]) * k; vy[i] += (ptr.vy * vk * .20 + ny * out - vy[i]) * k;
          numb[i] = Math.max(numb[i], smooth(e * (i < nBig ? 1.7 : 1))); heat[i] = Math.min(1.2, heat[i] + e * DT * 7);
        }
      }
      for (const w of taps) {                         // a tap: a hot shock ring that bursts the body open, and a wave of light
        const cx = x[i] - w.x, cy = y[i] - w.y, d = Math.hypot(cx, cy) + 1, G = Math.exp(-(((d - w.a * U * 620) / (U * 95)) ** 2)) * w.f;
        heat[i] = Math.min(1.3, heat[i] + Math.exp(-(((d - w.a * U * 1500) / (U * 100)) ** 2)) * DT * 5);
        if (G > .02) { const j = 1 + .15 * Math.sin(i * 12.9898), k = Math.min(1, G * .4); vx[i] += (cx / d * U * 620 * j - vx[i]) * k; vy[i] += (cy / d * U * 620 * j - vy[i]) * k; numb[i] = Math.max(numb[i], G * .7); }
      }
      heat[i] += (hot - heat[i]) * cool;
    }
    torn = away / N; meanX = mx / N / U; meanY = my / N / U;
    for (let i = taps.length - 1; i >= 0; i--) { const w = taps[i]; w.a += DT; w.f = Math.exp(-w.a * 4.2); if (w.a > 1.2) taps.splice(i, 1); }

    pairs();
    /* whoever is nearer takes the seat: a cut closes from its lips, nobody has to travel through the crowd */
    const trade = (i, j) => { const a = seat[i], b = seat[j], ax = x[i], ay = y[i], bx = x[j], by = y[j];
      if ((fx[b] - ax) ** 2 + (fy[b] - ay) ** 2 + (fx[a] - bx) ** 2 + (fy[a] - by) ** 2 < ((fx[a] - ax) ** 2 + (fy[a] - ay) ** 2 + (fx[b] - bx) ** 2 + (fy[b] - by) ** 2) * .98) { seat[i] = b; seat[j] = a; } };
    if (torn > .004) { for (let k = 0; k < pn; k++) trade(pi[k], pj[k]); for (let n = N; n > 0; n--) { const i = Math.random() * N | 0, j = Math.random() * N | 0; if (i < nBig === j < nBig) trade(i, j); } }
    for (let k = 0; k < pn; k++) {                    // viscosity + heat conduction
      const i = pi[k], j = pj[k], w = pq[k] * (i < nBig ? .17 : .035), ax = (vx[j] - vx[i]) * w, ay = (vy[j] - vy[i]) * w, ah = (heat[j] - heat[i]) * pq[k] * .012;
      vx[i] += ax; vy[i] += ay; vx[j] -= ax; vy[j] -= ay; heat[i] += ah; heat[j] -= ah;
    }
    for (let i = 0; i < N; i++) { px[i] = x[i]; py[i] = y[i]; x[i] += vx[i] * DT; y[i] += vy[i] * DT; rho[i] = 0; near[i] = 0; }
    for (let k = 0; k < pn; k++) {
      const i = pi[k], j = pj[k]; if (i >= nBig) { pq[k] = 0; continue; }
      const dx = x[j] - x[i], dy = y[j] - y[i], q = 1 - Math.sqrt(dx * dx + dy * dy) / hr; pq[k] = q; if (q <= 0) continue;
      const a = q * q, b = a * q; rho[i] += a; rho[j] += a; near[i] += b; near[j] += b;
    }
    const K = .011 * hr, KN = .030 * hr, RHO0 = 2.15, lim = 26 * U, off = i => { const h = seat[i]; return Math.min(1, (Math.abs(fx[h] - x[i]) + Math.abs(fy[h] - y[i])) / lim); };
    for (let i = 0; i < nBig; i++) px[i] = x[i] - px[i], py[i] = y[i] - py[i];                        // px, py now hold the free step
    for (let k = 0; k < pn; k++) {
      const q = pq[k]; if (q <= 0) continue; const i = pi[k], j = pj[k], dx = x[j] - x[i], dy = y[j] - y[i], d = Math.sqrt(dx * dx + dy * dy) + 1e-4;
      const m = clamp((K * (rho[i] + rho[j] - 2 * RHO0) * q + KN * (near[i] + near[j]) * q * q) * .5, -hr * (.026 + .030 * Math.max(lost[i], lost[j])), hr * .12) * (.06 + .94 * Math.max(off(i), off(j))) / d;
      x[i] -= dx * m; y[i] -= dy * m; x[j] += dx * m; y[j] += dy * m; px[i] -= dx * m; py[i] -= dy * m; px[j] += dx * m; py[j] += dy * m;
    }
    const vm = U * 2600; for (let i = 0; i < nBig; i++) { vx[i] = mix(vx[i], clamp(px[i] / DT, -vm, vm), .55); vy[i] = mix(vy[i], clamp(py[i] / DT, -vm, vm), .55); }
    ptr.lx = ptr.x; ptr.ly = ptr.y;

    /* it leans towards the hand (or with the phone) and sways a little on its own */
    const wy = (.17 + pose.seen * .22) * Math.sin(time * .46) + tilt[0] + (ptr.on ? (ptr.sx / W - .5) * .62 : 0), wp = .10 + .06 * Math.sin(time * .37 + 1) + tilt[1] + (ptr.on ? (ptr.sy / H - .5) * -.34 : 0), kt = 1 - Math.exp(-DT * 3.2);
    turn[0] += (wy - turn[0]) * kt; turn[1] += (wp - turn[1]) * kt;
    const cy = Math.cos(turn[0]), sy = Math.sin(turn[0]), cp = Math.cos(turn[1]), sp = Math.sin(turn[1]); M.set([cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp]);
  }

  /* ── drawing ── */
  let inst; const instB = gl.createBuffer(), vao = gl.createVertexArray();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, instB);
  [[1, 4, 0], [2, 4, 16], [3, 3, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 44, o); gl.vertexAttribDivisor(l, 1); });
  function splat(to, w, h) {
    const RB = 3.9 * sB * U, RS = 3.4 * sS * U, KB = 4 / (Math.PI * 3.9 * 3.9), KS = 4 / (Math.PI * 3.4 * 3.4);
    for (let i = 0, o = 0; i < N; i++) { const b = i < nBig, s = seat[i] * 2;
      inst[o++] = x[i]; inst[o++] = y[i]; inst[o++] = b ? RB : RS; inst[o++] = lost[i]; inst[o++] = heat[i]; inst[o++] = vx[i]; inst[o++] = vy[i]; inst[o++] = b ? 26 : 7;
      inst[o++] = (x[i] - box[0]) / U - home[s] - meanX; inst[o++] = (y[i] - box[1]) / U - home[s + 1] - meanY; inst[o++] = b ? KB : KS; }
    gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst);
    into(to); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(P.splat.p); gl.uniform2f(P.splat.u('res'), w, h); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); gl.disable(gl.BLEND);
  }
  function render(mask = 0) {
    splat(fieldT, W, H);
    let p = P.resolve; into(surfT); gl.useProgram(p.p); bind(p, 'F', fieldT.all[0], 0); bind(p, 'G', fieldT.all[1], 1); bind(p, 'L', markTex, 2); bind(p, 'Q', rest.tex, 3); bind(p, 'T', fieldT.all[2], 4);
    gl.uniform2f(p.u('res'), W, H); gl.uniform2f(p.u('mean'), meanX, meanY); gl.uniform4f(p.u('box'), ...box); gl.uniform1f(p.u('t'), time); draw();
    p = P.down; gl.useProgram(p.p); let src = surfT; downs.forEach((d, i) => { into(d); bind(p, 'T', src.tex, 0); gl.uniform1f(p.u('first'), i ? 0 : 1); draw(); src = d; });
    p = P.up; gl.useProgram(p.p); const wt = [[.42, .40], [.62, .42], [.80, .36], [.95, .30]];
    for (let i = 3; i >= 0; i--) { into(ups[i]); bind(p, 'T', src.tex, 0); bind(p, 'S', downs[i].tex, 1); gl.uniform2f(p.u('w'), ...wt[i]); draw(); src = ups[i]; }
    into(mask ? null : sceneT); p = P.shade; gl.useProgram(p.p); bind(p, 'S', surfT.tex, 0); bind(p, 'B', ups[0].tex, 1); bind(p, 'N', noise.tex, 2);
    lamp[2] += ((ptr.on ? 1 : 0) - lamp[2]) * .08; if (ptr.on) { lamp[0] = ptr.sx; lamp[1] = ptr.sy; } words.fill(-999); words.set(rects.slice(0, 24));
    gl.uniform2f(p.u('res'), W, H); gl.uniform1f(p.u('t'), time % 1000); gl.uniform1f(p.u('cell'), cell); gl.uniform1f(p.u('dpr'), dpr); gl.uniform1f(p.u('mask'), mask); gl.uniform1f(p.u('Zh'), box[2] * .062); gl.uniformMatrix3fv(p.u('M'), false, M);
    gl.uniform4f(p.u('box'), ...box); gl.uniform3f(p.u('hand'), ...lamp); gl.uniform4fv(p.u('words'), words); ['pDeep', 'pMid', 'pHot'].forEach((n, i) => gl.uniform3f(p.u(n), ...LAV[i])); draw();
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
    const was = box, z = to[2] / was[2], dx = clamp((to[0] + to[2] / 2 - was[0] - was[2] / 2) * .16, -60, 60), dy = clamp((to[1] - was[1]) * .16, -60, 60); box = [to[0], to[1], to[2], to[2] * LH / LW];
    if (x && (z !== 1 || dx || dy)) for (let i = 0; i < N; i++) { const e = i < nBig ? 1 : .3; x[i] = box[0] + (x[i] - was[0]) * z - dx * e; y[i] = box[1] + (y[i] - was[1]) * z - dy * e; }
    for (const n in pose) { const want = (scenes[best].kind === n ? 1 - at : 0) + (nxt && scenes[best + 1].kind === n ? at : 0); pose[n] += (want - pose[n]) * .05; }
    rects.length = 0; let group = null;
    for (const e of solids) { const r = e.getBoundingClientRect(); if (r.bottom < -40 || r.top > H + 40 || !r.width) continue; const g = e.closest('.copy'), n = rects.length - 4;
      if (g && g === group) { rects[n] = Math.min(rects[n], r.left); rects[n + 1] = Math.min(rects[n + 1], r.top); rects[n + 2] = Math.max(rects[n + 2], r.right); rects[n + 3] = Math.max(rects[n + 3], r.bottom); } else rects.push(r.left, r.top, r.right, r.bottom); group = g; }
  }

  /* nobody has touched it yet: an unseen hand cuts through once or twice, so everyone sees that it can be done */
  let idle = 0, ghost = -1, shown = 0, ga = 0, gx = 0;
  function invite(dt) {
    if (ghost < 0) { idle += dt; if (shown > 2 || idle < (shown ? 11 : 3.4)) return; ghost = 0; idle = 0; gx = [.27, .73, .42][shown++]; ga = shown % 2 ? .5 : -.5; }
    ghost += dt / .75; if (ghost >= 1) { ghost = -1; off(); return; }
    const u = (smooth(ghost) - .5) * box[2] * .40; move(box[0] + box[2] * gx + u * ga, box[1] + box[3] * .34 + u);
  }
  const human = () => { shown = 9; if (ghost >= 0) { ghost = -1; off(); } };

  /* ── input: from the screen onto the turned plane of the mark ── */
  const onto = (sx, sy) => { const cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2, cam = Math.max(box[2] * 1.4, 560), r = [sx - cx, sy - cy, -cam], o = [0, 0, cam], back = v => [0, 3, 6].map(k => v[0] * M[k] + v[1] * M[k + 1] + v[2] * M[k + 2]), O = back(o), D = back(r), t = -O[2] / D[2]; return [cx + O[0] + D[0] * t, cy + O[1] + D[1] * t]; };
  const move = (sx, sy) => { const [a, b] = onto(sx, sy); if (!ptr.on) { ptr.lx = a; ptr.ly = b; ptr.vx = ptr.vy = 0; } ptr.x = a; ptr.y = b; ptr.sx = sx; ptr.sy = sy; ptr.on = 1; };
  const tap = (sx, sy) => { const [a, b] = onto(sx, sy); taps.push({ x: a, y: b, a: 0, f: 1 }); };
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
  addEventListener('resize', () => { if (phone && canvas.clientWidth === W && Math.abs(canvas.clientHeight - H) < 120) return; resize(); readPage(); settle(); });

  readMark(logo); resize(); build(); readPage(); settle(); for (let i = 0; i < 30; i++) step(); render(); onFirst();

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
  const api = { get fps() { return fps; }, get quality() { return quality; }, get n() { return N; }, get torn() { return torn; }, get box() { return box; }, get time() { return time; } };
  if (capture) Object.assign(api, {
    pointer: (a, b, on = true) => on ? move(a, b) : off(), tap, hold: v => { hold = v; }, hit: () => [ptr.x, ptr.y],
    advance(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { readPage(); step(); } render(); },
    mask() { render(1); const w = canvas.width, h = canvas.height, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); let r = '';
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) r += b[((h - 1 - yy) * w + xx) * 4] > 127 ? 1 : 0; render(0); return { w, h, m: r }; },
    bench(n) { const t = performance.now(); for (let i = 0; i < n; i++) step(); return (performance.now() - t) / n; }, stats() { let r = 0; for (let i = 0; i < nBig; i++) r += rho[i]; return { rho: r / nBig, pn, sB, sS, nBig, N, U, torn }; },
  }); else requestAnimationFrame(tick);
  window.__lava = api;
  return api;
}
