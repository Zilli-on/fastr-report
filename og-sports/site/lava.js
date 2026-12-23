/* OG SPORTS v12 — the lava lamp (own WebGL 2 code, no library, docs/V12_LAVA.md).
   A real particle fluid (double-density relaxation after Clavet et al. 2005, own implementation) runs on the CPU: many
   free bodies rise, sink, merge and part; threads and tears come out of the simulation, they are not drawn. The GPU
   splats the particles into a small field, builds a domed height from it and shades that as one thick, wet, glowing
   surface. The mass is NOT the logo. It only meets in the mark where the page asks for it, from the official SVG. */

const V = `#version 300 es
in vec2 a; out vec2 u; void main(){ u = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

/* particles → field: R density, G density·heat, BA density·velocity */
const SPLAT_V = `#version 300 es
in vec2 a; in vec4 p; in vec4 q; uniform vec2 res; uniform float R; out vec2 c; flat out vec3 d;
void main(){
  c = a; d = q.xyz;
  vec2 dir = q.yz; float sp = length(dir); dir = sp > 1. ? dir / sp : vec2(1., 0.);
  float st = 1. + min(sp / 1200., .35);                       /* fast matter draws out along its way */
  vec2 o = a * p.z * R; o = dir * dot(o, dir) * st + vec2(-dir.y, dir.x) * dot(o, vec2(-dir.y, dir.x)) / sqrt(st);
  vec2 x = (p.xy + o) / res * 2. - 1.; gl_Position = vec4(x.x, -x.y, 0., 1.);
}`;
const SPLAT_F = `#version 300 es
precision highp float; in vec2 c; flat in vec3 d; uniform float K; out vec4 o;
void main(){ float r = 1. - dot(c, c); if (r <= 0.) discard; float w = r * r * r * K; o = vec4(w, w * d.x, w * d.yz * .001); }`;

/* field → surface: the mark's distance field takes over where the mass has actually arrived */
const RESOLVE_F = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D F, L; uniform vec2 res; uniform vec4 box; uniform float logo, band; out vec4 o;
void main(){
  vec4 f = texture(F, u);
  float D = f.r, inv = 1. / max(f.r, .001); float heat = f.g * inv; vec2 v = f.ba * inv;
  if (logo > .001) {
    vec2 px = vec2(u.x, 1. - u.y) * res, m = (px - box.xy) / box.zw;
    vec2 e = smoothstep(vec2(-.03, -.22), vec2(.0, -.06), m) * (1. - smoothstep(vec2(1., 1.06), vec2(1.03, 1.22), m));
    float s = (texture(L, clamp(m, -.2, 1.2) / 1.4 + .142857).r - .5) * 2.;      /* −1..1, units of band */
    float want = clamp(.45 + s * .9, 0., 1.05) * smoothstep(.12, .5, D);
    D = mix(D, want, e.x * e.y * logo * smoothstep(-1., -.7, s));        /* whatever passes at a distance stays whole */
  }
  o = vec4(D, heat, v);
}`;
const DOWN_F = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D T; uniform float first; out vec4 o;
vec4 s(vec2 p){ vec4 t = texture(T, p); if (first > .5) { float c = smoothstep(.34, .62, t.r); return vec4(c, c * t.g, t.ba); } return t; }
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
uniform sampler2D S, B, N; uniform vec2 res, eye; uniform float t, px, dpr, mask, white; uniform vec4 box, words[6]; uniform vec3 hand; uniform vec3 pDeep, pMid, pHot; vec3 cDeep, cMid, cHot;
float field(sampler2D T, vec2 p){                             /* B-spline: no lattice in the reflections */
  vec2 sz = vec2(textureSize(T, 0)), x = p * sz - .5, f = fract(x); x = floor(x);
  vec2 f2 = f * f, f3 = f2 * f, w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3;
  vec2 a = w0 + w1, b = w2 + w3, A = (x - .5 + w1 / a) / sz, C = (x + 1.5 + w3 / b) / sz;
  return (texture(T, A).r * a.x + texture(T, vec2(C.x, A.y)).r * b.x) * a.y + (texture(T, vec2(A.x, C.y)).r * a.x + texture(T, C).r * b.x) * b.y; }
float height(vec2 p, out float d){
  d = field(S, p); float e = clamp((d - .42) / .46, 0., 1.); e = sqrt(max(0., 1. - (1. - e) * (1. - e)));
  float b = field(B, p) - .44; b = .5 * (b + sqrt(b * b + .010)); 
  vec2 a = p * res / 210.; float sw = sin(a.x + 1.3 * sin(a.y * .7 + t * .31) + t * .23) + sin(a.y * 1.3 - 1.1 * sin(a.x * .8 - t * .27) - t * .19) + .5 * sin((a.x + a.y) * 1.9 + sin(a.x * 1.4 - t * .4) * 1.2);   /* slow swell under the skin */
  return e * (.030 + b * (1.42 + .10 * sw)); }
/* the room it reflects: black, one tall soft window left, a warm-less ceiling, a violet lamp low on the right. The lights are
   near, so every body wears them differently (o = where on the screen) */
vec3 room(vec3 r, vec2 o){
  r.xy += o * vec2(.42, .30);
  float win = smoothstep(.10, .0, abs(r.x + .46 + r.y * .10) - .085) * smoothstep(.46, .06, abs(r.y - .26));
  float dot2 = smoothstep(.085, .0, length((r.xy - vec2(.30, .62)) * vec2(.8, 1.3)) - .05);
  float top = smoothstep(.45, 1., r.y) * .42;
  float low = smoothstep(.62, .05, length((r.xy - vec2(.62, -.50)) * vec2(1., .9)));
  float cool = smoothstep(.5, .0, length(r.xy - vec2(-.80, -.28)));
  return vec3(1.) * (win * 1.9 + dot2 * 1.1 + top) + cMid * low * 1.5 + mix(cMid, vec3(.20, .30, 1.), .55 * step(cMid.g, cMid.b)) * cool * .42 + vec3(.010); }
float sm(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
/* a second layer far behind, out of focus: the room has depth */
float far(vec2 p){
  float m = 9.; for (int i = 0; i < 5; i++) { float f = float(i); vec2 c = vec2(sin(t * (.050 + .011 * f) + f * 2.4) * .95, sin(t * (.071 - .009 * f) + f * 4.1) * .62);
    m = sm(m, length(p - c) - (.10 + .045 * sin(f * 5.3)), .20); }
  return m; }
void main(){
  vec2 q = u, asp = vec2(res.x / res.y, 1.);
  float d; float h = height(q, d);
  vec4 blur = texture(B, q);
  vec2 cp = vec2(q.x, 1. - q.y) * res, bm = smoothstep(vec2(box.z * .035, box.w * .30), vec2(0.), max(box.xy - cp, cp - box.xy - box.zw)); float wh = white * bm.x * bm.y;
  cDeep = mix(pDeep, vec3(.10, .10, .105), wh); cMid = mix(pMid, vec3(.62, .62, .66), wh); cHot = mix(pHot, vec3(1.), wh);
  float cov = smoothstep(.415, .415 + clamp(fwidth(d) * 1.4, .008, .2), d);
  if (mask > .5) { o = vec4(vec3(step(.43, d)), 1.); return; }

  /* ground: near black, lit only by the mass itself, a little grit */
  vec2 g = q - .5; float vig = 1. - dot(g, g) * 1.1;
  vec3 col = vec3(.0046, .0042, .0060) * vig * vig + pMid * (blur.g * blur.g * .34 + blur.r * .012) * (1. - wh * .8);
  col += pMid * .030 * exp(-3.2 * length((q - vec2(.5 + eye.x * .1, -.12)) * vec2(.9, 1.35)));       /* the lamp's warm foot */
  { vec2 fp = (q - .5) * asp * 1.25 - eye * .10; float m = far(fp), f = smoothstep(.075, -.10, m), lo = smoothstep(.5, -.5, fp.y);
    col += pMid * f * (.022 + .070 * lo) ; }
  float grit = texture(N, gl_FragCoord.xy / 256. / dpr).b - .5;

  if (cov > .001) {
    vec2 e = vec2(px * 1.5) / res; float x;
    float hx = height(q + vec2(e.x, 0.), x) - height(q - vec2(e.x, 0.), x), hy = height(q + vec2(0., e.y), x) - height(q - vec2(0., e.y), x);
    float bulk = 215.;                                        /* css px of height per unit: thick */
    vec2 sl = vec2(hx, hy) * bulk / (px * 3.);
    vec3 nb = normalize(vec3(-sl, 1.));                       /* the wet coat: smooth */
    vec2 inn = nb.xy * (26. + 60. * blur.r);                    /* css px the look inside is bent: it reads as thickness */
    vec4 s = texture(S, q - inn * vec2(1.,1.) / res); vec2 v = s.ba * 1000.; v.y = -v.y;
    /* skin that travels with the matter (two-phase flow map) */
    float ph = t * .42, p1 = fract(ph), p2 = fract(ph + .5), wb = abs(p1 * 2. - 1.);
    vec2 w = (q * res - inn) / 520., fl = v / 520. / .42;
    vec2 o1 = floor(ph) * vec2(.37, .61), o2 = floor(ph + .5) * vec2(.53, .29);
    vec2 a1 = w - fl * (p1 - .5) + o1, a2 = w - fl * (p2 - .5) + o2;
    vec3 n1 = mix(texture(N, a1).rgb, texture(N, a2).rgb, wb);
    vec3 n2 = mix(texture(N, a1 * 2.7 + .3).rgb, texture(N, a2 * 2.7 + .3).rgb, wb);
    vec2 k = vec2(1. / 512., 0.);
    vec2 mg = mix(vec2(texture(N, a1 + k.xy).r, texture(N, a1 + k.yx).r), vec2(texture(N, a2 + k.xy).r, texture(N, a2 + k.yx).r), wb) - n1.r;

    vec3 nm = normalize(vec3(-sl - mg * 15. * (1. - wh * .7), 1.));  /* the matter under it: worked */
    vec2 at = (q - .5) * asp; vec3 vw = normalize(vec3(-(at - eye * .22) * .55, 1.));
    float nv = clamp(dot(nb, vw), 0., 1.), fr = .035 + .965 * pow(1. - nv, 5.);

    /* heat glows through where the skin is thin or torn; veins open and close */
    float heat = s.g, dome = blur.r, vein = smoothstep(.50, .95, n1.g + (heat - .5) * .55 + (n2.g - .5) * .28);
    float core = smoothstep(.42, 1.10, heat + dome * .24 - (n1.r - .5) * 2.0);
    float wire = smoothstep(.74, 1.02, n1.g + (n2.g - .5) * .30 + (heat - .5) * .30);          /* thin, white-hot */
    /* cool matter leans to indigo, warm matter to rose: two colours that keep mixing inside the lavender (FASTR: green to yellow) */
    float warm = clamp(heat * .95 + (n1.r - .5) * 2.4 - .12 - .30 * nb.y, 0., 1.); vec3 lean = cMid.g > cMid.b ? mix(vec3(.50, .86, 1.), vec3(1.25, 1.02, 1.), warm) : mix(vec3(.30, .78, 1.16), vec3(1.80, 1.0, .92), warm);
    cMid *= mix(lean, vec3(1.), wh);
    float glow = core * core * .40 * (.25 + 1.5 * n1.g) + vein * (.20 + heat * 1.05) * (.45 + .8 * n2.g) + wire * (.40 + heat * 1.4);
    glow *= .30 + .70 * nv;                                    /* deep inside, darker at the flank */
    vec3 em = mix(cDeep, cMid, smoothstep(0., .62, glow)); em = mix(em, cHot, smoothstep(.70, 2.1, glow));
    em *= min(glow, 1.5) * 1.30;
    float under = clamp(-nb.y * .85 + .22 + (n1.r - .5) * .9, 0., 1.);                          /* lit from the lamp's foot: each body glows from below */
    em += (cMid * 1.05 + cHot * under * under * .16) * under * under * (.30 + heat * .85) * (.55 + .9 * n1.g) * (1. - wh);

    vec3 L1 = normalize(vec3(-.5, .62, .6)), L2 = normalize(vec3(.75, -.35, .35));
    float wrap = clamp((dot(nm, L1) + .35) / 1.35, 0., 1.), back = clamp((dot(nm, L2) + .5) / 1.5, 0., 1.);
    float ao = mix(.45, 1., smoothstep(.0, .5, h));
    vec3 body = mix(cDeep * .85 + cMid * .030, vec3(1.), wh);
    vec3 lit = body * (wrap * wrap * 1.1 + .03) + cMid * back * back * back * .20 * (1. - wh);
    float side = smoothstep(-.25, .95, dot(normalize(nb.xy + 1e-4), normalize(vec2(.62, -.78)) ));   /* only where the lamp stands: no even seam */
    lit += cMid * pow(1. - nv, 2.2) * side * (.10 + heat * heat * 1.1) * (1. - wh * .8);

    /* the hand carries a light: matter next to it lights up on the side that faces it */
    vec2 hv = (hand.xy - cp) * vec2(1., -1.); float hd = length(hv), hl = hand.z * exp(-hd * hd / 26000.);
    em += (cMid * 1.5 + cHot * .35) * hl * (.22 + .9 * pow(clamp(dot(nb, normalize(vec3(hv, 70.))), 0., 1.), 3.)) * (.45 + 1.1 * n1.g) * (1. - wh * .7);
    vec3 rc = reflect(-vw, nb), rm = reflect(-vw, nm);
    vec3 film = .5 + .5 * cos(6.2832 * (nv * 1.15 + n1.r * .55 + vec3(.0, .12, .55)));                 /* an oil-thin film, kept inside the palette */
    vec3 tint = mix(vec3(1.), mix(cMid * 1.5, cHot, film.x) + .25, (.75 * (1. - wh)));
    vec3 coat = room(rc, at) * tint * (fr * 2.2 + .026) + room(rm, at) * tint * (.010 + .20 * fr) + mix(cMid, cHot, film.y) * film.z * fr * .22 * (1. - wh);
    vec3 H1 = normalize(L1 + vw);
    float sp = pow(clamp(dot(nb, H1), 0., 1.), 420.) * 2.6 + pow(clamp(dot(nm, H1), 0., 1.), 46.) * .20;
    em += cMid * cMid * exp(-abs(d - .60) * 7.) * side * (.02 + heat * heat * .8) * (1. - wh) * (.35 + .65 * nv);   /* thin skin lets light through */
    vec3 c = (lit + mix(em, em * .4 + vec3(.52), wh)) * ao + coat + vec3(sp);
    c += c * grit * .10;
    col = mix(col, c, cov);
  }
  { vec2 hv = hand.xy - cp; col += pMid * .05 * hand.z * exp(-dot(hv, hv) / 30000.) * (1. - cov); }
  col += grit * .014;
  col = col * (1. + col * .10) / (1. + col * .72);             /* soft shoulder: highlights stay wet, not clipped */
  col = max(col, 0.);
  /* if someone drags the mass across the words it dims there: the words stay readable (at least 4.5 : 1) */
  float wd = 0.; for (int i = 0; i < 6; i++) { vec2 k = smoothstep(vec2(26.), vec2(4.), max(words[i].xy - cp, cp - words[i].zw)); wd = max(wd, k.x * k.y); }
  col *= mix(1., min(1., .105 / max(dot(col, vec3(.2126, .7152, .0722)), .001)), wd);
  o = vec4(pow(col, vec3(1. / 2.1)), 1.);
}`;

const rnd = (() => { let s = 20261223; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296; })();
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* smooth 1-D noise, never periodic in practice: the lamp must not look looped */
const wob = (t, s) => Math.sin(t + s * 7.1) * .5 + Math.sin(t * .618 + s * 3.7) * .32 + Math.sin(t * 1.732 + s * 11.3) * .18;

const PAL = {   // linear light; OG = lavender, FASTR = lime, the mark = white
  og: [[.024, .007, .078], [.44, .215, 1.08], [1.08, .86, 1.05]],
  fastr: [[.030, .042, .003], [.66, .90, .012], [.97, 1.0, .50]],
};

export function start({ canvas, scenes, solids, onFirst = () => {}, onLost = () => {}, capture = false }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  gl.getExtension('EXT_float_blend');

  const compile = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'p'); gl.bindAttribLocation(p, 2, 'q'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n'));
    const loc = {}; return { p, u: n => n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n)) };
  };
  const P = { splat: compile(SPLAT_V, SPLAT_F), resolve: compile(V, RESOLVE_F), down: compile(V, DOWN_F), up: compile(V, UP_F), noise: compile(V, NOISE_F), shade: compile(V, SHADE_F) };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const flat = gl.createVertexArray(); gl.bindVertexArray(flat); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const target = (w, h, fmt = gl.RGBA16F, type = gl.HALF_FLOAT, wrap = gl.CLAMP_TO_EDGE) => {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, gl.RGBA, type, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  };
  const free = t => { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } };
  const into = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height); };
  const bind = (prog, name, tex, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(prog.u(name), unit); };
  const draw = () => { gl.bindVertexArray(flat); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

  const noise = target(512, 512, gl.RGBA8, gl.UNSIGNED_BYTE, gl.REPEAT);
  into(noise); gl.useProgram(P.noise.p); draw();
  gl.bindTexture(gl.TEXTURE_2D, noise.tex); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  /* ── the mark: a distance field and evenly spread seats, both from the official SVG <img> ── */
  let markTex = null, seats = null, markAspect = 216 / 1156;
  function readMark(img) {
    const W = 512, pad = .2, H = Math.round(W * markAspect * 1.4 / 1.4), c = document.createElement('canvas'); c.width = W; c.height = Math.max(96, H);
    const cx = c.getContext('2d', { willReadFrequently: true }), k = 1 / (1 + 2 * pad), w = c.width, h = c.height;
    cx.drawImage(img, w * pad * k, h * pad * k, w * k, h * k);
    const A = cx.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) on[i] = A[i * 4 + 3] > 127;
    /* exact distance, brute force in a window: the band is small. Pixels are not square here, so measure in mark units */
    const sx = 1156 / (w * k), sy = 216 / (h * k), band = 36, rx = Math.ceil(band / sx), ry = Math.ceil(band / sy), out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const me = on[y * w + x]; let best = band * band;
      for (let j = -ry; j <= ry; j++) { const yy = y + j; if (yy < 0 || yy >= h) continue; const dy = j * sy * j * sy; if (dy >= best) continue;
        for (let i = -rx; i <= rx; i++) { const xx = x + i; if (xx < 0 || xx >= w || on[yy * w + xx] === me) continue; const dd = i * sx * i * sx + dy; if (dd < best) best = dd; } }
      const a = A[(y * w + x) * 4 + 3] / 255, dist = Math.max(0, Math.sqrt(best) - .5 * Math.min(sx, sy)) + (me ? a - .5 : .5 - a) * Math.min(sx, sy);
      out[y * w + x] = clamp(127.5 + (me ? 1 : -1) * dist / band * 127.5, 0, 255);
    }
    markTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, markTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, out);
    for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
    seats = n => {      // n seats on a hex lattice inside the mark, found by bisection of the pitch
      const pick = pitch => { const r = []; let row = 0; for (let y = pitch / 2; y < 216; y += pitch * .866, row++) for (let x = row % 2 ? pitch : pitch / 2; x < 1156; x += pitch) {
        const X = Math.round((x / sx) + w * pad * k), Y = Math.round((y / sy) + h * pad * k); if (on[Y * w + X] && out[Y * w + X] > 127 + 127 * Math.min(.18, pitch * .3 / band)) r.push(x / 1156, y / 216); } return r; };
      let a = 4, b = 60; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (pick(m).length / 2 > n) a = m; else b = m; } return pick(b);
    };
  }

  /* ── sizes ── */
  let W = 1, H = 1, dpr = 1, scale = 1, N = 0, s = 10, R = 1, fieldT, surfT, downs = [], ups = [];
  const phone = matchMedia('(max-width: 767px)').matches || (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600);
  let quality = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.5);
  const step3 = 3;                                             // css px per field texel
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (!w || !h) return;
    const ox = W, oy = H; W = w; H = h; dpr = quality; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    [fieldT, surfT, ...downs, ...ups].forEach(free);
    const fs = phone ? 2 : step3, fw = Math.ceil(W / fs), fh = Math.ceil(H / fs); scale = fs;
    fieldT = target(fw, fh); surfT = target(fw, fh); downs = []; ups = [];
    for (let i = 1, a = fw, b = fh; i <= 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); downs.push(target(a, b)); if (i < 5) ups.push(target(a, b)); }
    if (N && (ox !== W || oy !== H)) { const kx = W / ox, ky = H / oy; for (let i = 0; i < N; i++) { x[i] *= kx; y[i] *= ky; } measure(); sit(); }
  }

  /* ── matter ── */
  const MAX = 3200, x = new Float32Array(MAX), y = new Float32Array(MAX), px = new Float32Array(MAX), py = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX);
  const heat = new Float32Array(MAX), own = new Uint8Array(MAX), rho = new Float32Array(MAX), near = new Float32Array(MAX), seat = new Int16Array(MAX), ripe = new Float32Array(MAX), numb = new Float32Array(MAX);
  const BODIES = 14, share = [.180, .150, .092, .082, .075, .068, .062, .056, .052, .048, .044, .036, .030, .025];
  const bx = new Float32Array(BODIES), by = new Float32Array(BODIES), bvx = new Float32Array(BODIES), bvy = new Float32Array(BODIES), br = new Float32Array(BODIES), bseed = share.map((_, i) => i * 1.37 + .4);
  let hr = 1, seatXY = null, seated = 0;
  function measure() {   // the mass fills a fixed part of the screen, so a phone gets the same lamp
    s = Math.sqrt(W * H * (W > H ? .20 : .19) / N); hr = s * 2.25; R = s * 4.05;
    share.forEach((f, i) => { br[i] = s * Math.sqrt(f * N / Math.PI) * .94; });
  }

  let time = 40, logo = 0, logoWant = 0, logoBox = [0, 0, 1, 1], pal = PAL.og.map(c => [...c]), scene = { from: 'lamp', to: 'lamp', k: 0 }, slosh = 0;
  const ptr = { x: -1e4, y: -1e4, lx: -1e4, ly: -1e4, vx: 0, vy: 0, on: 0, fresh: false }, taps = [], eye = [0, 0];

  const meeting = i => i < 2 ? 1 : smooth((Math.sin(time * .16 + (i >> 1) * 2.1) + .2 * Math.sin(time * .37 + i)) * 2.0 - 1.05);
  /* where body i wants to be, per scene. Every part of the page has its own way of moving */
  function home(kind, i, o) {
    const sd = bseed[i], t = time, land = W > H, m = Math.min(W, H);
    if (kind === 'connect') {        // three masses that keep sending matter to each other
      const c = i % 3, a = -Math.PI / 2 + c * 2.0944 + Math.sin(t * .11) * .5, big = i < 3, cx = W * (land ? .68 : .5), cy = H * (land ? .5 : .33), ra = m * (land ? .30 : .27);
      if (big) { o[0] = cx + Math.cos(a) * ra * 1.12; o[1] = cy + Math.sin(a) * ra + wob(t * .5, sd) * 14; return; }
      const leg = t * .16 + sd * .9, f = leg - Math.floor(leg), n = Math.floor(leg) + c, e = smooth((f - .25) / .55);
      const p = -Math.PI / 2 + (n % 3) * 2.0944 + Math.sin(t * .11) * .5, q = p + 2.0944;
      o[0] = cx + mix(Math.cos(p), Math.cos(q), e) * ra * 1.12; o[1] = cy + mix(Math.sin(p), Math.sin(q), e) * ra; return;
    }
    if (kind === 'run') {            // a pack: fast, side by side, overtaking
      const L = W + m * .7, sp = (land ? .21 : .30) * W * (1 + .22 * wob(t * .35, sd)); run[i] += sp * DT; const lane = (i * 5 % BODIES) / (BODIES - 1);
      o[0] = ((run[i] % L) + L) % L - m * .35; o[1] = H * mix(land ? .12 : .08, land ? .90 : .62, lane) + Math.sin(o[0] / W * 5 + lane * 4 + t * .5) * H * .055; return;
    }
    if (kind === 'seen') {           // the mass steps back and opens a ring: someone stands in the light
      const a = (i * 5 % BODIES) / BODIES * 6.2832 + t * .10 + wob(t * .22, sd) * .22, b = 1 + .07 * Math.sin(t * .45 + i * 2);
      o[0] = W * .5 + Math.cos(a) * W * (land ? .37 : .44) * b; o[1] = H * .5 + Math.sin(a) * H * (land ? .39 : .40) * b; return;
    }
    if (kind === 'mark') {           // what is not in the mark waits as a few whole bodies at the rim, never as crumbs
      const g = i % REST.length, p = REST[g]; o[0] = W * p[0] + wob(t * .16, g * 1.7) * W * .05; o[1] = H * p[1] + wob(t * .21, g * 2.9 + 1) * H * .06; return;
    }
    /* lamp: rise, turn, sink; pairs meet for a while and part again */
    const j = i ^ 1, meet = meeting(i);
    const at = (n) => { const q = bseed[n], col = ((n * 7 + 2) % BODIES + .5) / BODIES;
      const X = W * mix(.05, .95, col) + wob(t * .08, q) * W * .12; let floor = H; for (let k = 0; k < rects.length; k += 4) if (rects[k + 1] > H * .5 && X > rects[k] - 60 && X < rects[k + 2] + 60) floor = Math.min(floor, rects[k + 1] + 10);   /* words at the bottom are the lamp's floor */
      if (n < 2) return [W * (.5 + (n ? .055 : -.055) * Math.cos(t * .11)) + wob(t * .09, 1) * W * .07, floor * (.47 + .13 * wob(t * .13, 2 + n * .12))];   /* the two big ones melt into one heavy mass in the middle, the rest leaves it and comes back */
      return [X, floor * (.52 + .47 * wob(t * (.125 + .035 * (n % 3)), q * 2.3))]; };
    const A = at(i), Bq = meet ? at(j) : A; o[0] = mix(A[0], (A[0] + Bq[0]) / 2, meet); o[1] = mix(A[1], (A[1] + Bq[1]) / 2, meet);
  }
  const REST = [[.10, .17], [.86, .12], [.95, .70], [.05, .66], [.95, 1.0]];
  const DT = 1 / 60, run = new Float32Array(BODIES).map((_, i) => i * 397.3);
  const apart = new Uint8Array(BODIES * BODIES), hA = [0, 0], hB = [0, 0], sx = new Float32Array(BODIES), sy = new Float32Array(BODIES);

  /* neighbour grid + pair list */
  let cells = new Int32Array(1), order = new Int32Array(MAX), cellOf = new Int32Array(MAX), pi = new Int32Array(90000), pj = new Int32Array(90000), pq = new Float32Array(90000), pn = 0;
  function pairs() {
    const M = hr * 6, gw = Math.ceil((W + 2 * M) / hr) + 2, gh = Math.ceil((H + 2 * M) / hr) + 2, n = gw * gh; if (cells.length < n + 1) cells = new Int32Array(n + 1); else cells.fill(0, 0, n + 1);
    for (let i = 0; i < N; i++) { const c = clamp(((y[i] + M) / hr) | 0, 1, gh - 2) * gw + clamp(((x[i] + M) / hr) | 0, 1, gw - 2); cellOf[i] = c; cells[c + 1]++; }
    for (let c = 0; c < n; c++) cells[c + 1] += cells[c];
    const fill = pairs.fill && pairs.fill.length >= n ? pairs.fill : (pairs.fill = new Int32Array(n)); fill.set(cells.subarray(0, n));
    for (let i = 0; i < N; i++) order[fill[cellOf[i]]++] = i;
    pn = 0; const h2 = hr * hr, off = [1, gw - 1, gw, gw + 1];
    for (let i = 0; i < N; i++) {
      const c = cellOf[i], xi = x[i], yi = y[i];
      const test = j => { const dx = x[j] - xi, dy = y[j] - yi, d2 = dx * dx + dy * dy; if (d2 < h2 && pn < 90000) { pi[pn] = i; pj[pn] = j; pq[pn++] = 1 - Math.sqrt(d2) / hr; } };
      for (let k = cells[c]; k < cells[c + 1]; k++) if (order[k] > i) test(order[k]);
      for (let o = 0; o < 4; o++) { const e = c + off[o]; for (let k = cells[e]; k < cells[e + 1]; k++) test(order[k]); }
    }
  }

  function step() {
    if (!hold) time += DT;
    /* free bodies give each other room, except a pair that is meeting: that is when two become one */
    for (let i = 0; i < BODIES; i++) { sx[i] *= .97; sy[i] *= .97; }
    if (scene.k < .5 ? scene.from === 'lamp' : scene.to === 'lamp') for (let i = 0; i < BODIES; i++) for (let j = i + 1; j < BODIES; j++) {
      const dx = bx[j] - bx[i], dy = by[j] - by[i], d = Math.hypot(dx, dy) + .1, gap = (br[i] + br[j]) * 1.45 - d; if (gap <= 0 || (i ^ 1) === j && meeting(i) > .1) continue;
      const f = gap * .075 / d; sx[i] -= dx * f; sy[i] -= dy * f; sx[j] += dx * f; sy[j] += dy * f;
    }
    /* bodies follow their scene slowly; the page's scroll sloshes everything */
    const wrapL = W + Math.min(W, H) * .7, racing = (scene.from === 'run' ? 1 - scene.k : 0) + (scene.to === 'run' ? scene.k : 0);
    const ways = logoWant && seatXY ? [...rects, logoBox[0], logoBox[1], logoBox[0] + logoBox[2], logoBox[1] + logoBox[3]] : rects;
    for (let i = 0; i < BODIES; i++) {
      home(scene.from, i, hA); if (scene.k > 0 && scene.to !== scene.from) { home(scene.to, i, hB); hA[0] = mix(hA[0], hB[0], scene.k); hA[1] = mix(hA[1], hB[1], scene.k); }
      for (let q = 0; q < ways.length; q += 4) {     // a body looks for its way around the words, early when it runs
        const m = br[i] + 26, near = Math.max(ways[q] - hA[0], hA[0] - ways[q + 2]), lead = m + 60 + racing * 160, a = ways[q + 1] - m, b = ways[q + 3] + m; if (near > lead || hA[1] < a || hA[1] > b) continue;
        const up = hA[1] - a < b - hA[1] ? a > -m * .2 : b > H + m * .2, e = smooth((lead - near) / (lead * .6)); hA[1] = mix(hA[1], up ? a : b, e);
      }
      let dx = hA[0] + sx[i] - bx[i]; const dy = hA[1] + sy[i] - by[i];
      if (racing > .98 && Math.abs(dx) > wrapL / 2) { bx[i] += Math.sign(dx) * wrapL; dx = hA[0] - bx[i]; }
      const f = 1 - Math.exp(-DT * mix(1.5, 5, racing)), sp = Math.hypot(dx, dy) * 1.5 + 1e-6, lim = Math.min(1, Math.max(W, H) * .75 / sp);
      bvx[i] = dx * f / DT * lim; bvy[i] = dy * f / DT * lim; bx[i] += bvx[i] * DT; by[i] += bvy[i] * DT;
    }
    const logoOn = logoWant && seatXY, rp = Math.min(W, H) * (phone ? .13 : .106), pdx = ptr.x - ptr.lx, pdy = ptr.y - ptr.ly, pl2 = pdx * pdx + pdy * pdy + 1e-6;
    ptr.vx = mix(ptr.vx, pdx / DT, .5); ptr.vy = mix(ptr.vy, pdy / DT, .5); const psp = Math.hypot(ptr.vx, ptr.vy), drive = ptr.on * (.30 + .70 * smooth(psp / 500));
    const goop = 1 - Math.exp(-DT * 3.8), cool = 1 - Math.exp(-DT * .75);
    for (let i = 0; i < N; i++) {
      const b = own[i]; let tx, ty, k = goop;
      if (logoOn && seat[i] >= 0) {              // on its way into the mark, each at its own moment
        const q = seat[i] * 2, gx = logoBox[0] + seatXY[q] * logoBox[2] - x[i], gy = logoBox[1] + seatXY[q + 1] * logoBox[3] - y[i];
        ripe[i] = Math.min(1, ripe[i] + DT * .8); const r = 4.2 * ripe[i], lim = Math.min(1, 1100 / (Math.hypot(gx, gy) * r + 1)); tx = gx * r * lim; ty = gy * r * lim; k = 1 - Math.exp(-DT * 7);
      } else {
        numb[i] *= .993; ripe[i] = Math.max(-.4, Math.min(ripe[i], 0) + 0);
        let dx = bx[b] - x[i]; const dy = by[b] - y[i];
        if (racing > .98) { if (dx > wrapL / 2) { x[i] += wrapL; dx -= wrapL; } else if (dx < -wrapL / 2) { x[i] -= wrapL; dx += wrapL; } }
        const d = Math.hypot(dx, dy) + 1e-3, over = Math.max(0, d - br[b] * .80), pull = Math.min(over * 1.9, 560) + Math.min(d, br[b]) * .10;
        tx = bvx[b] + dx / d * pull; ty = bvy[b] + dy / d * pull;
        k *= 1 - .95 * numb[i];   /* matter that was just pushed aside is slow to come back: the path stays open for a moment */
      }
      ty += slosh;
      for (let r = 0; r < rects.length; r += 4) {   // words are solid: the mass flows around them
        const l = rects[r] - x[i], rr = x[i] - rects[r + 2], tt = rects[r + 1] - y[i], bb = y[i] - rects[r + 3], ox = Math.max(l, rr), oy = Math.max(tt, bb), pad = s * 2.6 + 10;
        if (ox > pad || oy > pad) continue;
        const f = clamp((pad - Math.max(ox, oy)) / pad, 0, 1.6) * 520;
        if (oy > ox || (rects[r + 2] - rects[r]) > (rects[r + 3] - rects[r + 1]) * 1.4 && ox < 0) ty += tt > bb ? -f : f; else tx += l > rr ? -f : f;
        if (oy > ox - 12 && (tt > bb ? by[b] > rects[r + 3] : by[b] < rects[r + 1])) tx += (x[i] * 2 > rects[r] + rects[r + 2] ? 1 : -1) * 420;   /* its place is on the other side: go round */
        k = Math.max(k, .16);
      }
      let hot = (b < 2 ? .72 : .50) + .36 * Math.sin(time * .19 + bseed[b] * 5) + .34 * (y[i] / H - .5);
      if (drive > .02) {                              // glide through: it parts, drags along, tears open and shows its heat
        const u = clamp(((x[i] - ptr.lx) * pdx + (y[i] - ptr.ly) * pdy) / pl2, 0, 1), cx = x[i] - ptr.lx - pdx * u, cy = y[i] - ptr.ly - pdy * u, d = Math.hypot(cx, cy);
        if (d < rp * 1.5) {
          const f = smooth(1.5 - d / rp) , e = f * drive, nx = cx / (d + .01), ny = cy / (d + .01), out = Math.max(0, rp - d) * 15 * drive + e * Math.min(psp, 1600) * .16;
          tx = mix(tx, ptr.vx * .22 + nx * out, e); ty = mix(ty, ptr.vy * .22 + ny * out, e); k = Math.max(k, e * .55); numb[i] = Math.max(numb[i], smooth(e * 1.6)); heat[i] = Math.min(1.25, heat[i] + e * Math.min(psp, 1800) * DT * .0032);
        }
      }
      for (const w of taps) {                         // a tap: a hot shock ring that bursts the body into drops
        const cx = x[i] - w.x, cy = y[i] - w.y, d = Math.hypot(cx, cy) + 1, front = w.a * w.v, g = Math.exp(-(((d - front) / (w.r * .42)) ** 2)) * w.f;
        heat[i] = Math.min(1.3, heat[i] + Math.exp(-(((d - w.a * 1300) / 90) ** 2)) * DT * 6);      // and a wave of light runs on through every body
        if (g > .02) { const j = 1 + .55 * Math.sin(i * 12.9898); tx += cx / d * g * 900 * j; ty += cy / d * g * 900 * j; k = Math.max(k, g * .4); heat[i] = Math.min(1.1, heat[i] + g * DT * 4); }
      }
      vx[i] += (tx - vx[i]) * k; vy[i] += (ty - vy[i]) * k; heat[i] += (hot - heat[i]) * cool;
    }
    for (let i = taps.length - 1; i >= 0; i--) { const w = taps[i]; w.a += DT; w.f = Math.exp(-w.a * 4.2); if (w.a > 1.2) taps.splice(i, 1); }

    /* matter changes hands instead of fighting its way through a crowd: two grains swap bodies if both get closer. This is
       what lets a mass part cleanly into new bodies wherever it happens to be */
    if (racing < .5) for (let n = N * 1.5 | 0; n > 0; n--) { const i = Math.random() * N | 0, j = Math.random() * N | 0, a = own[i], b = own[j]; if (a === b) continue;
      const g = (p, q) => { const dx = x[p] - bx[q], dy = y[p] - by[q]; return dx * dx + dy * dy; };
      if (g(i, b) + g(j, a) < g(i, a) + g(j, b)) { own[i] = b; own[j] = a; } }

    if (logoOn && logo < .98) for (let n = N * 2; n > 0; n--) {     // the same for the seats in the mark: whoever is nearer takes it
      const i = Math.random() * N | 0, j = Math.random() * N | 0, a = seat[i], b = seat[j]; if (a === b) continue;
      const g = (p, q) => { if (q < 0) return 0; const dx = logoBox[0] + seatXY[q * 2] * logoBox[2] - x[p], dy = logoBox[1] + seatXY[q * 2 + 1] * logoBox[3] - y[p]; return dx * dx + dy * dy; };
      if (g(i, b) + g(j, a) < g(i, a) + g(j, b)) { seat[i] = b; seat[j] = a; }
    }

    pairs();
    for (let k = 0; k < pn; k++) {                    // viscosity + heat conduction
      const i = pi[k], j = pj[k], w = pq[k] * (own[i] === own[j] ? .24 : .10), ax = (vx[j] - vx[i]) * w, ay = (vy[j] - vy[i]) * w, ah = (heat[j] - heat[i]) * pq[k] * .012;
      vx[i] += ax; vy[i] += ay; vx[j] -= ax; vy[j] -= ay; heat[i] += ah; heat[j] -= ah;
    }
    for (let i = 0; i < N; i++) { px[i] = x[i]; py[i] = y[i]; x[i] += vx[i] * DT; y[i] += vy[i] * DT; rho[i] = 0; near[i] = 0; }
    for (let k = 0; k < pn; k++) {
      const i = pi[k], j = pj[k], dx = x[j] - x[i], dy = y[j] - y[i], q = 1 - Math.sqrt(dx * dx + dy * dy) / hr; pq[k] = q; if (q <= 0) continue;
      const a = q * q, b = a * q; rho[i] += a; rho[j] += a; near[i] += b; near[j] += b;
    }
    /* different bodies do not stick: they only melt while they are meeting */
    const loose = !logoOn && scene.from !== 'connect' && (scene.k < .3 || scene.to !== 'connect'); if (loose) for (let i = 0; i < BODIES; i++) for (let j = 0; j < BODIES; j++) apart[i * BODIES + j] = i !== j && !((i ^ 1) === j && meeting(i) > .1) ? 1 : 0;
    const K = .011 * hr, KN = .030 * hr, RHO0 = 2.15;
    for (let k = 0; k < pn; k++) {
      const q = pq[k]; if (q <= 0) continue; const i = pi[k], j = pj[k]; let dx = x[j] - x[i], dy = y[j] - y[i]; const d = Math.sqrt(dx * dx + dy * dy) + 1e-4;
      const still = logo > .5 && seat[i] >= 0 && seat[j] >= 0 ? .15 : 1;
      const alien = loose && apart[own[i] * BODIES + own[j]];
      const m = clamp((K * (rho[i] + rho[j] - 2 * RHO0) * q + KN * (near[i] + near[j]) * q * q) * .5, alien ? 0 : -hr * .021, hr * .12) * still / d; dx *= m; dy *= m;
      x[i] -= dx; y[i] -= dy; x[j] += dx; y[j] += dy;
    }
    for (let i = 0; i < N; i++) { const a = (x[i] - px[i]) / DT, b = (y[i] - py[i]) / DT; vx[i] = mix(vx[i], clamp(a, -2600, 2600), .55); vy[i] = mix(vy[i], clamp(b, -2600, 2600), .55); }
    ptr.lx = ptr.x; ptr.ly = ptr.y; slosh *= Math.exp(-DT * 5);

    /* the mark is only sharp once the mass has arrived; it lets go faster than it gathers */
    let here = 0; if (held && !logoOn) for (let i = 0; i < N; i++) if (seat[i] >= 0) heat[i] = Math.min(1.2, heat[i] + .45 + .45 * Math.random());   // it breaks open glowing, never grey
    held = logoOn; if (logoOn) { for (let i = 0; i < N; i++) if (seat[i] >= 0) { const q = seat[i] * 2; if (Math.abs(logoBox[0] + seatXY[q] * logoBox[2] - x[i]) + Math.abs(logoBox[1] + seatXY[q + 1] * logoBox[3] - y[i]) < s * 2.4) here++; } here /= seated; }
    const lw = logoOn ? smooth((here - .45) / .4) : 0; logo += (lw - logo) * (1 - Math.exp(-DT * (lw > logo ? 3.2 : 4.5)));
    const want = PAL[racing > .5 ? 'fastr' : 'og'], pk = 1 - Math.exp(-DT * 1.7);
    for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) pal[a][c] += (want[a][c] - pal[a][c]) * pk;
    const ww = logoOn ? smooth(here * 1.3 - .2) : 0; whiteness += (ww - whiteness) * (1 - Math.exp(-DT * (ww > whiteness ? 2.6 : 5.5)));
  }
  let hold = false, bare = false, whiteness = 0, held = false; const lamp = [0, 0, 0], rects = [], words = new Float32Array(24);

  function build() {
    N = phone ? 1150 : 2400; measure();
    let i = 0; share.forEach((f, b) => { const n = b === BODIES - 1 ? N - i : Math.round(f * N); home('lamp', b, hA); bx[b] = hA[0]; by[b] = hA[1];
      for (let k = 0; k < n; k++, i++) { const r = br[b] * Math.sqrt((k + .5) / n), a = k * 2.39996; x[i] = bx[b] + Math.cos(a) * r; y[i] = by[b] + Math.sin(a) * r; own[i] = b; heat[i] = .3; seat[i] = -1; } });
    
    sit();
  }
  function sit() {
    if (seats) {   // about half of the matter can sit in the mark; which one is spread over all bodies
      seat.fill(-1); const m = scenes[0].mark.getBoundingClientRect(); seatXY = seats(Math.round(Math.min(N * .5, m.width * m.width * markAspect * .6 / (s * s) * 1.75))); seated = seatXY.length / 2; const ids = [...Array(N).keys()].sort((a, b) => (a * 7919 % N) - (b * 7919 % N)).slice(0, seated);
      ids.forEach((id, k) => { seat[id] = k; });
    }
  }
  function toMark() { for (let i = 0; i < N; i++) if (seat[i] >= 0) { const q = seat[i] * 2; x[i] = logoBox[0] + seatXY[q] * logoBox[2]; y[i] = logoBox[1] + seatXY[q + 1] * logoBox[3]; vx[i] = vy[i] = 0; ripe[i] = 1; heat[i] = .4; } logo = 1; whiteness = 1; 
    const put = REST.map(() => 0);
    for (let b = 0; b < BODIES; b++) { home('mark', b, hA); bx[b] = hA[0]; by[b] = hA[1]; }
    for (let i = 0; i < N; i++) if (seat[i] < 0) { const g = own[i] % REST.length, k = put[g]++, rr = s * Math.sqrt(k / Math.PI) * .97, a = k * 2.39996; x[i] = bx[own[i]] + Math.cos(a) * rr; y[i] = by[own[i]] + Math.sin(a) * rr; vx[i] = vy[i] = 0; }
    const keep = opening; opening = 9; scene.from = scene.to = 'mark'; logoWant = 1; for (let k = 0; k < 24; k++) step(); opening = keep; logo = whiteness = 1; }

  /* ── drawing ── */
  const inst = new Float32Array(MAX * 7), instB = gl.createBuffer(), vao = gl.createVertexArray();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(1, 1);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 28, 12); gl.vertexAttribDivisor(2, 1);
  function render(mask = 0) {
    for (let i = 0, o = 0; i < N; i++) { inst[o++] = x[i]; inst[o++] = y[i]; inst[o++] = 1; inst[o++] = heat[i]; inst[o++] = vx[i]; inst[o++] = vy[i]; inst[o++] = 0; }
    gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, N * 7);
    into(fieldT); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(P.splat.p); gl.uniform2f(P.splat.u('res'), W, H); gl.uniform1f(P.splat.u('R'), R); gl.uniform1f(P.splat.u('K'), s * s / (Math.PI * R * R / 4));
    gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); gl.disable(gl.BLEND);
    into(surfT); gl.useProgram(P.resolve.p); bind(P.resolve, 'F', fieldT.tex, 0); bind(P.resolve, 'L', markTex || noise.tex, 1);
    gl.uniform2f(P.resolve.u('res'), W, H); gl.uniform4f(P.resolve.u('box'), ...logoBox); gl.uniform1f(P.resolve.u('logo'), markTex ? logo : 0); draw();
    gl.useProgram(P.down.p); let src = surfT; downs.forEach((d, i) => { into(d); bind(P.down, 'T', src.tex, 0); gl.uniform1f(P.down.u('first'), i ? 0 : 1); draw(); src = d; });
    gl.useProgram(P.up.p); const wt = [[.42, .40], [.62, .42], [.80, .36], [.95, .30]];     // small scales first: a dome, not a plate
    for (let i = 3; i >= 0; i--) { into(ups[i]); bind(P.up, 'T', src.tex, 0); bind(P.up, 'S', downs[i].tex, 1); gl.uniform2f(P.up.u('w'), ...wt[i]); draw(); src = ups[i]; }
    into(null); const p = P.shade; gl.useProgram(p.p); bind(p, 'S', surfT.tex, 0); bind(p, 'B', ups[0].tex, 1); bind(p, 'N', noise.tex, 2);
    gl.uniform2f(p.u('res'), W, H); gl.uniform2f(p.u('eye'), eye[0], eye[1]); gl.uniform1f(p.u('t'), time % 1000); gl.uniform1f(p.u('px'), scale); gl.uniform1f(p.u('dpr'), dpr);
    gl.uniform1f(p.u('mask'), mask); gl.uniform1f(p.u('white'), whiteness); lamp[2] += ((ptr.on ? 1 : 0) - lamp[2]) * .08; if (ptr.on) { lamp[0] = ptr.x; lamp[1] = ptr.y; } gl.uniform3f(p.u('hand'), ...lamp); gl.uniform4f(p.u('box'), ...logoBox); words.fill(-999); words.set(rects.slice(0, 24)); gl.uniform4fv(p.u('words'), words); gl.uniform3f(p.u('pDeep'), ...pal[0]); gl.uniform3f(p.u('pMid'), ...pal[1]); gl.uniform3f(p.u('pHot'), ...pal[2]); draw();
  }

  /* ── page: which scene is on screen, where the words and the mark are ── */
  let opening = 1.5, lastScroll = scrollY, stood = 0;
  function readPage() {
    const mid = H / 2; let best = 0, list = scenes.map(e => e.el.getBoundingClientRect());
    for (let i = 0; i < list.length; i++) if (list[i].top <= mid) best = i;
    const cur = list[best], next = list[best + 1], d = next ? (next.top - mid) / H : 9;       // hand over during the last part of a scene
    scene.from = scenes[best].kind; scene.to = next ? scenes[best + 1].kind : scene.from; scene.k = next ? smooth((.38 - d) / .38) : 0;
    const main = scene.k > .5 ? scenes[best + 1] : scenes[best];
    const target = opening > 0 ? scenes[0] : main; let m = target.mark ? target.mark.getBoundingClientRect() : null;
    if (bare) m = null;
    /* at the end the mark is a moment too: it stands, melts, and gathers again */
    if (target.kind === 'mark' && opening <= 0 && !bare) { if (stood >= 0) { stood = logo > .9 ? stood + DT : Math.max(0, stood - DT); if (stood > 9) stood = -6.5; } else { stood = Math.min(0, stood + DT); m = null; if (scene.k > .5 || !next) scene.to = 'lamp'; if (!next) scene.from = 'lamp'; } } else stood = 0;
    logoWant = !!(m && (opening > 0 || target.kind === 'mark') && m.bottom > 0 && m.top < H * .82);
    if (opening > 0 && logoWant) { scene.from = scene.to = 'mark'; scene.k = 0; }      // nobody crosses the mark while it stands
    if (m && logoWant) logoBox = [m.left, m.top, m.width, m.width * markAspect];
    rects.length = 0; let group = null; const edge = q => { if (rects[q] < 90) rects[q] = -400; if (W - rects[q + 2] < 90) rects[q + 2] = W + 400; if (H - rects[q + 3] < 90) rects[q + 3] = H + 400; };   // no slivers squeezed between words and screen edge
                             // the words of one block are one obstacle: nothing gets stuck between two lines
    for (const e of solids) { const r = e.getBoundingClientRect(); if (r.bottom < -40 || r.top > H + 40 || !r.width) continue; const g = e.closest('.copy'), n = rects.length - 4;
      if (g && g === group) { rects[n] = Math.min(rects[n], r.left); rects[n + 1] = Math.min(rects[n + 1], r.top); rects[n + 2] = Math.max(rects[n + 2], r.right); rects[n + 3] = Math.max(rects[n + 3], r.bottom); } else rects.push(r.left, r.top, r.right, r.bottom); group = g; }
    for (let q = 0; q < rects.length; q += 4) edge(q);
    slosh = clamp(slosh - (scrollY - lastScroll) * (phone ? 2.2 : 3.2), -900, 900); lastScroll = scrollY;
    return cur;
  }

  /* nobody has touched it yet: now and then an unseen hand glides through, so everyone sees that it can be done */
  let idle = 0, ghost = -1, gx = 0, gy = 0, ga = 0;
  function invite(dt) {
    if (ghost < 0) { idle += dt; if (opening > 0 || logoWant || idle < 3.2) return; ghost = 0; idle = -9;
      let b = 0, best = 1e9; for (let i = 0; i < 6; i++) { const d = Math.hypot(bx[i] - W / 2, by[i] - H * .42); if (d < best) { best = d; b = i; } }
      gx = bx[b]; gy = by[b]; ga = Math.random() * .9 - .45 + (Math.random() < .5 ? Math.PI : 0); }
    ghost += dt / 1.15; if (ghost >= 1) { ghost = -1; off(); return; }
    const u = (smooth(ghost) - .5) * Math.min(W, H) * 1.15; move(gx + Math.cos(ga) * u - Math.sin(ga) * Math.sin(ghost * 5) * 40, gy + Math.sin(ga) * u + Math.cos(ga) * Math.sin(ghost * 5) * 40);
  }
  const human = () => { idle = -1e9; if (ghost >= 0) { ghost = -1; off(); } };

  /* ── input ── */
  const move = (cx, cy) => { if (!ptr.on || ptr.x < -9e3) { ptr.lx = cx; ptr.ly = cy; } ptr.x = cx; ptr.y = cy; ptr.on = 1; };
  const tap = (cx, cy) => taps.push({ x: cx, y: cy, a: 0, f: 1, v: Math.min(W, H) * .55, r: Math.min(W, H) * .16 });
  const off = () => { ptr.on = 0; ptr.x = ptr.lx = -1e4; };
  if (!capture) {
    addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { human(); move(e.clientX, e.clientY); } }, { passive: true });
    addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && e.button === 0 && !e.target.closest('dialog, button, a')) tap(e.clientX, e.clientY); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', off);
    let t0 = null;   // touch events keep coming while the page scrolls, so the finger glides through and scrolls at once
    addEventListener('touchstart', e => { human(); const q = e.touches[0]; t0 = [q.clientX, q.clientY, performance.now()]; ptr.on = 0; move(q.clientX, q.clientY); }, { passive: true });
    addEventListener('touchmove', e => { const q = e.touches[0]; move(q.clientX, q.clientY); }, { passive: true });
    addEventListener('touchend', e => { const q = e.changedTouches[0]; if (t0 && Math.hypot(q.clientX - t0[0], q.clientY - t0[1]) < 10 && performance.now() - t0[2] < 350 && !e.target.closest('dialog, button, a')) tap(q.clientX, q.clientY); off(); }, { passive: true });
    addEventListener('touchcancel', off, { passive: true });
  }
  addEventListener('resize', () => { if (phone && canvas.clientWidth === W && Math.abs(canvas.clientHeight - H) < 120) return; resize(); });

  const img = scenes[0].mark; if (img) { markAspect = 216 / 1156; readMark(img); }
  resize(); build(); readPage(); if (seatXY && scrollY < H * .5) toMark(); else opening = 0;
  if (opening <= 0) for (let i = 0; i < 90; i++) step();
  render();
  onFirst();

  let last = 0, acc = 0, alive = true, slow = 0, fast = 0, fpsT = 0, fpsN = 0, fps = 0;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; onLost(); });
  function tick(now) {
    if (!alive) return; requestAnimationFrame(tick); if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || DT); last = now; opening -= dt;
    readPage(); invite(dt); acc = Math.min(acc + dt, DT * 2.2); eye[0] += ((ptr.on ? ptr.x / W - .5 : 0) - eye[0]) * .04; eye[1] += ((ptr.on ? .5 - ptr.y / H : 0) - eye[1]) * .04;
    let n = 0; while (acc >= DT * .75 && n++ < 2) { step(); acc = Math.max(0, acc - DT); }
    render();
    fpsN++; fpsT += dt; if (fpsT > 1.5) { fps = fpsN / fpsT; fpsN = fpsT = 0; if (fps < 50) { fast = 0; if (++slow > 1 && quality > .7) { quality = Math.max(.7, quality - .2); slow = 0; resize(); } } else slow = 0; }
  }
  const api = { get fps() { return fps; }, get quality() { return quality; }, get n() { return N; }, get logo() { return logo; }, get scene() { return { ...scene }; }, get box() { return logoBox; }, get time() { return time; } };
  if (capture) Object.assign(api, {
    pointer: (a, b, on = true) => on ? move(a, b) : off(), tap,
    advance(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { opening -= DT; readPage(); step(); } render(); },
    mask() { render(1); const w = canvas.width, h = canvas.height, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); const k = 4, W2 = w / k | 0, H2 = h / k | 0; let r = '';
      for (let yy = 0; yy < H2; yy++) for (let xx = 0; xx < W2; xx++) r += b[((h - 1 - yy * k - 2) * w + xx * k + 2) * 4] > 127 ? 1 : 0; render(0); return { w: W2, h: H2, m: r, css: k / dpr }; },
    open: v => { opening = v; }, solid: e => solids.push(e), bare: v => { bare = v; }, hold: v => { hold = v; }, bodies() { const c = [...br].map((r, i) => ({ x: bx[i] | 0, y: by[i] | 0, r: r | 0, d: 0, n: 0 })); for (let i = 0; i < N; i++) { const b = c[own[i]]; b.n++; b.d += Math.hypot(x[i] - bx[own[i]], y[i] - by[own[i]]); } return c.map(b => [b.x, b.y, b.r, b.d / b.n | 0].join(' ')); }, stats() { let r = 0; for (let i = 0; i < N; i++) r += rho[i]; return { rho: r / N, pn, s, hr }; },
  }); else requestAnimationFrame(tick);
  window.__lava = api;
  return api;
}
