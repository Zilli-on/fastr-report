/* OG SPORTS v7 — the film in the box (Fabi 19.12.2026). three.js r170, self-hosted, MIT.
   Scroll drives one timeline per scene: the world on the box floor is built → the words come forward out of the
   depth → they are read → they go back → the next scene. Every model is built here from primitives (no external
   assets). Colours are the brand kit only; lime only for the FASTR runners. The words are drawn from the page's own
   DOM text, so the canvas never says anything the page does not say. */
import * as THREE from './vendor/three-r170/three.module.min.js';
import { RoomEnvironment } from './vendor/three-r170/RoomEnvironment.js';

const HEX = { night: 0x0a0a0a, paper: 0xf0efea, stone: 0xe6e5df, grey: 0x5e6159, lav: 0x6f6592, lavLight: 0xbdb4dc, lime: 0xe3ff23 };
const CSS = { night: '#0a0a0a', paper: '#f0efea', stone: '#e6e5df', grey: '#5e6159', lavLight: '#bdb4dc' };
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (x, a, b) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutBack = t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
function rng(seed) { let s = seed % 2147483647; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

const W = 12, H = 7.5, D = 16, T = 0.5; // box interior (x ±6, y 0..7.5, z 0..-16), wall thickness
const CENTER = new THREE.Vector3(0, 0, -7.5); // the world plate's centre

export async function start({ lang }) {
  const params = new URLSearchParams(location.search);
  const capture = params.has('capture');
  const noText = params.has('notext');
  const fixedTime = capture ? Number(params.get('t') || 14) : null;
  const root = document.documentElement;
  const canvas = document.getElementById('film-canvas');
  const mobile = matchMedia('(pointer: coarse)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: capture });
  let dpr = Math.min(devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.32;
  scene.background = new THREE.Color(HEX.night);
  scene.fog = new THREE.Fog(HEX.night, 10, 34);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);

  /* ── materials ─────────────────────────────────────────────────────────────── */
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, ...o });
  const M = {
    night: std(HEX.night, { roughness: 0.26, metalness: 0.35 }),
    metal: std(HEX.stone, { roughness: 0.25, metalness: 0.9 }),
    clay: std(HEX.paper),
    stone: std(HEX.stone, { roughness: 0.95 }),
    grey: std(HEX.grey, { roughness: 0.9 }),
    lav: std(HEX.lav, { roughness: 0.9 }),
    lavLight: std(HEX.lavLight),
    lime: std(HEX.lime, { roughness: 0.6, emissive: HEX.lime, emissiveIntensity: 0.08 }),
    dark: std(HEX.night, { roughness: 0.7 }),
    seam: new THREE.MeshBasicMaterial({ color: HEX.lavLight }),
    glow: new THREE.MeshBasicMaterial({ color: HEX.paper }),
  };

  /* sand floor: a self-baked speckle + ripple texture (no external texture, no licence question) */
  function sandTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d'); g.fillStyle = CSS.stone; g.fillRect(0, 0, 512, 512);
    const r = rng(7);
    for (let i = 0; i < 16000; i++) {
      g.fillStyle = r() < 0.55 ? 'rgba(94,97,89,0.16)' : 'rgba(240,239,234,0.6)';
      const s = 1 + r() * 2.2; g.fillRect(r() * 512, r() * 512, s, s);
    }
    g.strokeStyle = 'rgba(94,97,89,0.1)'; g.lineWidth = 3;
    for (let y = 0; y < 512; y += 22) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x / 40 + y) * 5); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 4);
    t.anisotropy = 4; return t;
  }
  M.stone.map = sandTexture(); M.stone.envMapIntensity = 0.25; M.stone.color.setHex(HEX.stone).multiplyScalar(0.82);

  /* interior walls: dark lining with a faint lavender grid; the converging lines carry the depth */
  function gridTexture(rx, ry) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = CSS.grey; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(189,180,220,0.45)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
    return t;
  }
  const lining = (rx, ry) => std(HEX.grey, { map: gridTexture(rx, ry), roughness: 0.95 });

  /* ── the box ────────────────────────────────────────────────────────────────── */
  const box = new THREE.Group(); scene.add(box);
  const slab = (w, h, d, x, y, z, m, parent = box) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); return o; };
  const rounded = (w, h, r, cx = 0, cy = 0) => { const sh = new THREE.Shape(); const x = cx - w / 2, y = cy - h / 2;
    sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh; };
  {
    const outer = rounded(W + 2 * T, H + 2 * T, 0.55, 0, H / 2); outer.holes.push(rounded(W + 0.14, H + 0.14, 0.08, 0, H / 2));
    const shellG = new THREE.ExtrudeGeometry(outer, { depth: D + T - 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 10 });
    const shell = new THREE.Mesh(shellG, M.night); shell.position.z = -(D + T) + 0.06; box.add(shell);
    slab(W + 2 * T - 0.4, H + 2 * T - 0.4, T, 0, H / 2, -D - T / 2, M.night);
  }
  const plane = (w, h, m, pos, rot) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.copy(pos); o.rotation.set(...rot); box.add(o); return o; };
  const floor = plane(W, D, M.stone, new THREE.Vector3(0, 0.001, -D / 2), [-Math.PI / 2, 0, 0]); floor.receiveShadow = true;
  plane(D, H, lining(D, H), new THREE.Vector3(-W / 2 + 0.001, H / 2, -D / 2), [0, Math.PI / 2, 0]).receiveShadow = true;
  plane(D, H, lining(D, H), new THREE.Vector3(W / 2 - 0.001, H / 2, -D / 2), [0, -Math.PI / 2, 0]).receiveShadow = true;
  plane(W, D, lining(W, D), new THREE.Vector3(0, H - 0.001, -D / 2), [Math.PI / 2, 0, 0]);
  plane(W, H, lining(W, H), new THREE.Vector3(0, H / 2, -D + 0.001), [0, 0, 0]).receiveShadow = true;
  // seams: the frame of the opening and the four long interior edges (perspective lines into the depth)
  const s = 0.035;
  // the seal: a soft lavender gasket around the opening, like the rubber of a fridge door
  const gasket = std(HEX.lavLight, { roughness: 0.55, emissive: HEX.lavLight, emissiveIntensity: 0.18 });
  for (const [w, h, x, y] of [[W + 0.18, 0.09, 0, -0.02], [W + 0.18, 0.09, 0, H + 0.02], [0.09, H, -W / 2 - 0.02, H / 2], [0.09, H, W / 2 + 0.02, H / 2]]) slab(w, h, 0.12, x, y, 0.02, gasket);
  // faint depth lines where the floor meets the walls: enough to read the room, not a wireframe
  for (const x of [-W / 2 + 0.02, W / 2 - 0.02]) { const l = slab(0.02, 0.02, D, x, 0.02, -D / 2, M.seam); l.material = M.seam; }
  // the ground the box stands on, with a soft contact shadow under it
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), std(HEX.night, { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -T - 0.001; scene.add(ground);
  {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128); grd.addColorStop(0, 'rgba(111,101,146,0.4)'); grd.addColorStop(0.45, 'rgba(111,101,146,0.1)'); grd.addColorStop(1, 'rgba(111,101,146,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(0, -T + 0.001, -D / 2); scene.add(pool);
  }
  {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 30, 128, 128, 128); grd.addColorStop(0, 'rgba(0,0,0,0.9)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, D * 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(0, -T + 0.002, -D / 2); scene.add(sh);
  }

  /* the door: hinged on the left, it swings open towards you like a fridge door */
  const hinge = new THREE.Group(); hinge.position.set(-W / 2 - T, 0, 0.2); scene.add(hinge);
  const DW = W + 2 * T, DH = H + 2 * T;
  {
    const doorG = new THREE.ExtrudeGeometry(rounded(DW, DH, 0.55, DW / 2, H / 2), { depth: 0.32, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 10 });
    const door = new THREE.Mesh(doorG, M.night); door.position.z = -0.16; hinge.add(door);
    const inner = new THREE.Mesh(new THREE.ShapeGeometry(rounded(DW - 1.0, DH - 1.0, 0.35, DW / 2, H / 2)), std(HEX.grey, { roughness: 0.7 })); inner.position.z = -0.23; inner.rotation.y = Math.PI; inner.position.x = DW; hinge.add(inner);
    for (const [w, h, x, y] of [[W + 0.1, 0.1, DW / 2, -0.05], [W + 0.1, 0.1, DW / 2, H + 0.05], [0.1, H + 0.1, DW / 2 - W / 2, H / 2], [0.1, H + 0.1, DW / 2 + W / 2, H / 2]]) slab(w, h, 0.1, x, y, -0.27, gasket, hinge);
    for (const y of [0.9, H - 0.9]) { const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 16), M.metal); hg.position.set(-0.02, y, 0.1); hinge.add(hg); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 20), M.metal); bar.position.set(DW - 0.8, H / 2, 0.52); hinge.add(bar);
    for (const dy of [-1.05, 1.05]) { const so = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 12), M.metal); so.rotation.x = Math.PI / 2; so.position.set(DW - 0.8, H / 2 + dy, 0.34); hinge.add(so); }
  }

  async function svgTexture(url, px) {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * img.naturalHeight / img.naturalWidth);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return { texture: t, aspect: c.height / c.width };
  }
  const [mark, logo] = await Promise.all([svgTexture('assets/og-mark-white.svg', 1024), svgTexture('assets/og-sports-white.svg', 2048)]);
  {
    const wMark = 3.4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wMark, wMark * mark.aspect), new THREE.MeshBasicMaterial({ map: mark.texture, transparent: true, toneMapped: false }));
    m.position.set(DW / 2, H / 2 + 0.3, 0.235); hinge.add(m);
  }

  const glowTex = (inner, outer) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128); grd.addColorStop(0, inner); grd.addColorStop(1, outer); g.fillStyle = grd; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); };
  const spillMat = new THREE.MeshBasicMaterial({ map: glowTex('rgba(240,239,234,0.55)', 'rgba(240,239,234,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false });
  const spillPool = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), spillMat); spillPool.rotation.x = -Math.PI / 2; spillPool.position.set(1.5, -T + 0.004, 5.5); scene.add(spillPool);
  const shadowTex = glowTex('rgba(0,0,0,0.8)', 'rgba(0,0,0,0)');
  const blobMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const blobG = new THREE.PlaneGeometry(1, 1); blobG.rotateX(-Math.PI / 2);
  const blob = (parent, w, d, y = 0.012) => { const b = new THREE.Mesh(blobG, blobMat); b.scale.set(w, 1, d); b.position.y = y; b.renderOrder = 1; parent.add(b); return b; };

  /* ── lights ─────────────────────────────────────────────────────────────────── */
  scene.add(new THREE.HemisphereLight(HEX.paper, HEX.night, 0.55));
  // the fridge light: a strip under the ceiling and the light it throws on walls, ceiling and floor
  const room = new THREE.PointLight(HEX.paper, 0, 26, 1.1); room.position.set(0, H - 0.7, -3.2); scene.add(room);
  const strip = slab(W - 1.2, 0.06, 0.34, 0, H - 0.05, -1.4, M.glow.clone()); strip.material.color.setHex(HEX.grey);
  const key = new THREE.DirectionalLight(HEX.paper, 1.3); key.position.set(-9, 12, 16); scene.add(key);
  const fill = new THREE.DirectionalLight(HEX.paper, 0); fill.position.set(2, 7, 14); fill.target.position.copy(CENTER); scene.add(fill, fill.target);
  const spot = new THREE.SpotLight(HEX.paper, 0, 0, 1.08, 0.75, 0);
  spot.position.set(0.8, H - 0.2, -5.5); spot.target.position.set(0, 0, -8); spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.02; spot.shadow.camera.near = 2; spot.shadow.camera.far = 14;
  scene.add(spot, spot.target);
  const hero = new THREE.SpotLight(HEX.lavLight, 0, 0, 0.22, 0.5, 0); hero.position.set(0, H - 0.3, -7.2); hero.target.position.set(0, 0, -7.6); scene.add(hero, hero.target);

  /* ── the miniature worlds ───────────────────────────────────────────────────── */
  class World {
    constructor() { this.group = new THREE.Group(); this.group.position.copy(CENTER); scene.add(this.group); this.items = []; this.b = -1; }
    add(obj, delay, mode = 'all') { obj.userData.base = obj.scale.clone(); this.items.push({ obj, delay: Math.min(delay, 0.72), mode }); this.group.add(obj); return obj; }
    build(b) {
      if (Math.abs(b - this.b) < 1e-4) return; this.b = b; this.group.visible = b > 0.001;
      for (const { obj, delay, mode } of this.items) {
        const l = clamp01((b - delay) / 0.28); const k = Math.max(l <= 0 ? 0 : easeOutBack(l), 1e-3); const base = obj.userData.base;
        obj.visible = l > 0;
        if (mode === 'y') obj.scale.set(base.x, base.y * k, base.z); else obj.scale.set(base.x * k, base.y * k, base.z * k);
      }
    }
  }
  const shadowy = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
  const G = {
    torso: new THREE.CapsuleGeometry(0.075, 0.2, 3, 8), head: new THREE.SphereGeometry(0.075, 10, 8),
    limb: new THREE.CapsuleGeometry(0.032, 0.15, 2, 6), box: new THREE.BoxGeometry(1, 1, 1),
    roof: new THREE.ConeGeometry(0.72, 0.5, 4, 1), crown: new THREE.ConeGeometry(1, 1.4, 7, 1), trunk: new THREE.CylinderGeometry(0.03, 0.04, 0.3, 5),
  };
  G.box.translate(0, 0.5, 0); G.roof.rotateY(Math.PI / 4); G.roof.translate(0, 0.25, 0);
  function figure(body, head = M.clay) {
    const g = new THREE.Group(); const k = 1.25;
    const torso = new THREE.Mesh(G.torso, body); torso.position.y = 0.47 * k; torso.scale.set(k * 1.05, k * 0.82, k * 0.8); g.add(torso);
    const hips = new THREE.Mesh(G.box, M.dark); hips.scale.set(0.15 * k, 0.09 * k, 0.1 * k); hips.position.y = 0.3 * k; g.add(hips);
    const h = new THREE.Mesh(G.head, head); h.position.y = 0.7 * k; h.scale.setScalar(k * 0.92); g.add(h);
    const limbs = [];
    for (const [x, y, len, leg] of [[-0.04, 0.33, 0.15, 1], [0.04, 0.33, 0.15, 1], [-0.105, 0.56, 0.11, 0], [0.105, 0.56, 0.11, 0]]) {
      const pivot = new THREE.Group(); pivot.position.set(x * k, y * k, 0);
      const l = new THREE.Mesh(G.limb, leg ? head : body); l.position.y = -len * k; l.scale.set(k, k * (leg ? 1.25 : 1), k); pivot.add(l);
      if (leg) { const shoe = new THREE.Mesh(G.box, M.dark); shoe.scale.set(0.06 * k, 0.04 * k, 0.11 * k); shoe.position.set(0, -0.31 * k, 0.025 * k); pivot.add(shoe); }
      g.add(pivot); limbs.push(pivot);
    }
    g.userData.limbs = limbs; shadowy(g); blob(g, 0.42, 0.42, 0.01); return g;
  }
  const stride = (f, phase, amp) => { const [l1, l2, a1, a2] = f.userData.limbs; const s = Math.sin(phase) * amp; l1.rotation.x = s; l2.rotation.x = -s; a1.rotation.x = -s * 0.8; a2.rotation.x = s * 0.8; };

  /* 1 — Laufen: a road paves itself, houses grow along it like a village, the FASTR crew runs */
  const run = new World();
  const roadCurve = new THREE.CatmullRomCurve3([[-6.4, 3.6], [-3.6, 2.2], [-1.2, 2.6], [1.2, 0.6], [3, -2.2], [4.4, -5.6], [5.2, -8.2]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const roadPts = roadCurve.getSpacedPoints(160);
  {
    const pos = [], idx = []; const n = roadPts.length;
    for (let i = 0; i < n; i++) {
      const t = roadCurve.getTangentAt(i / (n - 1)); const nx = -t.z, nz = t.x; const p = roadPts[i];
      pos.push(p.x + nx * 0.62, 0.018, p.z + nz * 0.62, p.x - nx * 0.62, 0.018, p.z - nz * 0.62);
      if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const ac = document.createElement('canvas'); ac.width = ac.height = 256; const ag = ac.getContext('2d'); ag.fillStyle = CSS.grey; ag.fillRect(0, 0, 256, 256);
    const ar = rng(3); for (let k = 0; k < 5000; k++) { ag.fillStyle = ar() < 0.5 ? 'rgba(10,10,10,0.25)' : 'rgba(230,229,223,0.18)'; ag.fillRect(ar() * 256, ar() * 256, 1.5, 1.5); }
    const at = new THREE.CanvasTexture(ac); at.colorSpace = THREE.SRGBColorSpace; at.wrapS = at.wrapT = THREE.RepeatWrapping;
    const uv = []; for (let i = 0; i < n; i++) uv.push(0, i / 4, 1, i / 4); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const road = new THREE.Mesh(geo, std(HEX.grey, { map: at, roughness: 0.95 })); road.receiveShadow = true; run.group.add(road); run.road = road; run.roadIndex = idx.length;
    for (let i = 4; i < n - 4; i += 6) {
      const d = new THREE.Mesh(G.box, M.clay); const p = roadPts[i]; const t = roadCurve.getTangentAt(i / (n - 1));
      d.position.set(p.x, 0.02, p.z); d.scale.set(0.05, 0.006, 0.28); d.rotation.y = Math.atan2(t.x, t.z); run.add(d, 0.05 + (i / n) * 0.45);
    }
  }
  const nearRoad = (x, z, r) => roadPts.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r);
  const placed = [];
  {
    const r = rng(21);
    for (let i = 6; i < roadPts.length - 4; i += 7) {
      for (const side of [-1, 1]) {
        if (r() < 0.18) continue;
        const u = i / (roadPts.length - 1); const t = roadCurve.getTangentAt(u); const p = roadPts[i];
        const off = 1.25 + r() * 1.3; const x = p.x - t.z * off * side, z = p.z + t.x * off * side;
        if (Math.abs(x) > 5.4 || z > 6.5 || z < -7.6 || nearRoad(x, z, 1.0) || placed.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 0.8)) continue;
        placed.push({ x, z });
        const house = new THREE.Group(); const w = 0.55 + r() * 0.45, d = 0.5 + r() * 0.35, h = 0.45 + r() * 0.65;
        const body = new THREE.Mesh(G.box, M.clay); body.scale.set(w, h, d); house.add(body);
        const roof = new THREE.Mesh(G.roof, r() < 0.5 ? M.lavLight : M.grey); roof.position.y = h; roof.scale.set(w * 0.98, 0.6 + r() * 0.5, d * 1.02); house.add(roof);
        const win = new THREE.Mesh(G.box, M.dark); win.scale.set(w * 0.62, Math.min(0.12, h * 0.2), 0.02); win.position.set(0, h * 0.58, d / 2); house.add(win);
        const dr = new THREE.Mesh(G.box, M.dark); dr.scale.set(0.12, Math.min(0.22, h * 0.4), 0.02); dr.position.set(w * 0.22, 0, d / 2); house.add(dr);
        if (r() < 0.4) { const ch = new THREE.Mesh(G.box, M.grey); ch.scale.set(0.09, 0.3, 0.09); ch.position.set(-w * 0.25, h + 0.12, 0); house.add(ch); }
        shadowy(house); blob(house, w * 2.1, d * 2.1);
        house.position.set(x, 0, z); house.rotation.y = Math.atan2(t.x, t.z) + (r() - 0.5) * 0.3;
        run.add(house, 0.12 + u * 0.5 + r() * 0.05, 'y');
      }
    }
    for (let k = 0; k < 60 && placed.length < 90; k++) {
      const x = (r() - 0.5) * 11, z = 6 - r() * 13.5;
      if (nearRoad(x, z, 0.9) || placed.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 0.5)) continue;
      placed.push({ x, z });
      const tree = new THREE.Group(); const sc = 0.22 + r() * 0.2;
      const tr = new THREE.Mesh(G.trunk, M.grey); tr.position.y = 0.15; tree.add(tr);
      const tone = r() < 0.65 ? M.clay : M.lavLight;
      for (let k = 0; k < 3; k++) { const cr = new THREE.Mesh(G.crown, tone); const f = 1 - k * 0.24; cr.position.y = 0.32 + sc * (0.55 + k * 0.62); cr.scale.set(sc * f, sc * 0.75, sc * f); cr.rotation.y = r() * 3; tree.add(cr); }
      shadowy(tree); blob(tree, sc * 3.2, sc * 3.2); tree.position.set(x, 0, z); run.add(tree, 0.3 + r() * 0.35);
    }
  }
  {
    const r = rng(77);
    for (let k = 0; k < 14; k++) {
      const q = placed[Math.floor(r() * placed.length)]; const f = figure(r() < 0.5 ? M.clay : M.lavLight); const a = r() * Math.PI * 2;
      f.position.set(q.x + Math.cos(a) * 0.5, 0, q.z + Math.sin(a) * 0.5); f.rotation.y = r() * Math.PI * 2; f.scale.setScalar(0.9); run.add(f, 0.55 + r() * 0.15);
    }
  }
  const runners = new THREE.Group(); run.add(runners, 0.62);
  const crew = Array.from({ length: 9 }, (_, i) => { const f = figure(M.lime); f.userData.lane = ((i % 3) - 1) * 0.26 + (i % 2) * 0.05; f.userData.lag = Math.floor(i / 3) * 0.04 + (i % 3) * 0.013; runners.add(f); return f; });
  run.tick = t => {
    const head = (t * 0.03) % 1;
    for (const [i, f] of crew.entries()) {
      const u = (head - f.userData.lag + 1) % 1; const v = 0.03 + u * 0.94;
      const p = roadCurve.getPointAt(v); const tg = roadCurve.getTangentAt(v);
      f.position.set(p.x - tg.z * f.userData.lane, Math.abs(Math.sin(t * 11 + i)) * 0.04, p.z + tg.x * f.userData.lane);
      f.rotation.y = Math.atan2(tg.x, tg.z); f.rotation.x = 0.12;
      f.scale.setScalar(smooth(u, 0, 0.05) * (1 - smooth(u, 0.95, 1)) + 1e-3);
      stride(f, t * 11 + i, 0.9);
    }
    if (run.road) run.road.geometry.setDrawRange(0, Math.floor(clamp01(run.b / 0.45) * run.roadIndex / 6) * 6);
  };

  /* 2 — Sportevent: a pitch rises, lines are drawn, stands fill, the floodlights come on, a match is played */
  const event = new World();
  {
    const pc = document.createElement('canvas'); pc.width = 512; pc.height = 64; const pg = pc.getContext('2d');
    for (let k = 0; k < 12; k++) { pg.fillStyle = k % 2 ? '#6f6592' : 'rgb(124,114,160)'; pg.fillRect(k * 512 / 12, 0, 512 / 12 + 1, 64); }
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace;
    const pitch = new THREE.Mesh(G.box, std(HEX.paper, { map: pt, roughness: 0.92 })); pitch.scale.set(7.4, 0.08, 4.6); pitch.position.z = -0.6; pitch.receiveShadow = true; event.add(pitch, 0, 'y');
    const line = (w, d, x, z, delay) => { const l = new THREE.Mesh(G.box, M.clay); l.scale.set(w, 0.012, d); l.position.set(x, 0.081, z - 0.6); event.add(l, delay); };
    line(7.0, 0.04, 0, 2.1, 0.12); line(7.0, 0.04, 0, -2.1, 0.14); line(0.04, 4.24, 3.5, 0, 0.16); line(0.04, 4.24, -3.5, 0, 0.16); line(0.04, 4.24, 0, 0, 0.18);
    for (const sx of [-1, 1]) { line(0.04, 2.2, sx * 2.7, 0, 0.2); line(0.8, 0.04, sx * 3.1, 1.1, 0.2); line(0.8, 0.04, sx * 3.1, -1.1, 0.2); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.6, 40), M.clay); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.088, -0.6); event.add(ring, 0.2);
    for (const sx of [-1, 1]) {
      const goal = new THREE.Group();
      for (const [w, h, d, x, y, z] of [[0.04, 0.45, 0.04, 0, 0.22, 0.6], [0.04, 0.45, 0.04, 0, 0.22, -0.6], [0.04, 0.04, 1.24, 0, 0.45, 0]]) { const p = new THREE.Mesh(G.box, M.clay); p.scale.set(w, h, d); p.position.set(x, y - h / 2, z); goal.add(p); }
      goal.position.set(sx * 3.55, 0.08, -0.6); event.add(shadowy(goal), 0.26);
    }
    const r = rng(5); const crowdMeshes = [];
    for (const sz of [-1, 1]) {
      const stand = new THREE.Group();
      for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(G.box, M.grey); st.scale.set(7.6, 0.22 + k * 0.22, 0.42); st.position.set(0, 0, sz * k * 0.42); stand.add(st); }
      stand.position.set(0, 0, -0.6 + sz * 2.75); event.add(shadowy(stand), 0.3 + (sz > 0 ? 0.04 : 0), 'y');
      const n = 3 * 34; const crowd = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 7, 5), new THREE.MeshStandardMaterial({ roughness: 0.85 }), n);
      const palette = [HEX.paper, HEX.lavLight, HEX.stone, HEX.paper, HEX.lav].map(h => new THREE.Color(h));
      const seats = [];
      for (let k = 0; k < 3; k++) for (let i = 0; i < 34; i++) { seats.push(new THREE.Vector3(-3.6 + i * 0.218 + (r() - 0.5) * 0.04, 0.3 + k * 0.22, sz * k * 0.42)); crowd.setColorAt(seats.length - 1, palette[Math.floor(r() * palette.length)]); }
      crowd.userData.seats = seats; crowd.castShadow = true; crowd.position.copy(stand.position); event.add(crowd, 0.5); crowdMeshes.push(crowd);
    }
    event.crowd = crowdMeshes;
    const heads = [];
    for (const [x, z] of [[-4.3, 3.3], [4.3, 3.3], [-4.3, -4.5], [4.3, -4.5]]) {
      const mast = new THREE.Group(); const pole = new THREE.Mesh(G.box, M.grey); pole.scale.set(0.08, 3, 0.08); mast.add(pole);
      const head = new THREE.Mesh(G.box, M.glow.clone()); head.scale.set(0.6, 0.3, 0.12); head.position.y = 3; head.lookAt(0, 0, 0); mast.add(head); heads.push(head);
      mast.position.set(x, 0, z); event.add(shadowy(mast), 0.38, 'y');
    }
    event.heads = heads;
    event.cones = [];
    for (const [x, z] of [[-4.3, 3.3], [4.3, 3.3], [-4.3, -4.5], [4.3, -4.5]]) {
      const len = Math.hypot(x, z + 0.6, 3); const cg = new THREE.ConeGeometry(1.1, len, 28, 1, true); cg.translate(0, -len / 2, 0);
      const cone = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: HEX.paper, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      cone.position.set(x, 3, z); cone.lookAt(0, 0, -0.6); cone.rotateX(-Math.PI / 2); event.add(cone, 0.45); event.cones.push(cone);
    }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), M.clay); ball.castShadow = true; event.add(ball, 0.7); event.ball = ball;
    const homes = [[-2.6, 0], [-1.4, 1.2], [-1.4, -1.2], [-0.5, 0.4], [-0.6, -0.6], [2.6, 0], [1.4, 1.2], [1.4, -1.2], [0.5, -0.4], [0.6, 0.7]];
    event.players = homes.map(([x, z], i) => { const f = figure(i < 5 ? M.clay : M.dark, i < 5 ? M.clay : M.lavLight); f.position.set(x, 0.08, z - 0.6); f.userData.home = new THREE.Vector3(x, 0.08, z - 0.6); f.userData.v = new THREE.Vector3(); event.add(f, 0.55 + (i % 5) * 0.03); return f; });
  }
  const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  event.tick = (t, dt) => {
    const b = event.ball; b.position.set(Math.sin(t * 0.62) * 2.7, 0.14 + Math.abs(Math.sin(t * 2.4)) * 0.1, -0.6 + Math.sin(t * 1.04) * 1.5);
    let chaser = null, best = 1e9;
    for (const f of event.players) { const d = f.position.distanceToSquared(b.position); if (d < best) { best = d; chaser = f; } }
    for (const [i, f] of event.players.entries()) {
      const target = f === chaser ? b.position : tmpV.copy(f.userData.home).lerp(b.position, 0.32);
      const dx = target.x - f.position.x, dz = target.z - f.position.z; const dist = Math.hypot(dx, dz); const speed = Math.min(dist * 2.2, 1.6);
      if (dist > 0.02) { f.position.x += (dx / dist) * speed * dt; f.position.z += (dz / dist) * speed * dt; f.rotation.y = Math.atan2(dx, dz); }
      stride(f, t * 12 + i, Math.min(speed, 1) * 0.9);
    }
    for (const crowd of event.crowd) {
      const seats = crowd.userData.seats;
      for (let i = 0; i < seats.length; i++) { tmpV.copy(seats[i]); tmpV.y += Math.max(0, Math.sin(t * 5 + i * 0.7)) * 0.05; tmpM.compose(tmpV, tmpQ, one); crowd.setMatrixAt(i, tmpM); }
      crowd.instanceMatrix.needsUpdate = true;
    }
  };

  /* 3 — Sportler: a track is laid, a podium grows, the athlete steps up into a cone of light, photographers flash */
  const athlete = new World();
  const trackCurve = (() => {
    const L = 2.5, R = 2.05; const pts = [];
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; const x = Math.cos(a) * R + (Math.cos(a) > 0 ? L : -L); pts.push(new THREE.Vector3(x, 0.06, Math.sin(a) * R - 0.8)); }
    return new THREE.CatmullRomCurve3(pts, true);
  })();
  {
    const stadium = (L, R) => { const sh = new THREE.Shape(); sh.moveTo(-L, -R); sh.lineTo(L, -R); sh.absarc(L, 0, R, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(-L, R); sh.absarc(-L, 0, R, Math.PI / 2, Math.PI * 1.5, false); return sh; };
    const ring = (L, Ro, Ri, m, y, delay) => {
      const sh = stadium(L, Ro); sh.holes.push(stadium(L, Ri)); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 24 });
      g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set(0, y, -0.8); o.receiveShadow = true; athlete.add(o, delay, 'y'); return o;
    };
    ring(2.5, 2.5, 1.55, M.lavLight, 0, 0); ring(2.5, 2.05, 2.02, M.clay, 0.012, 0.1); ring(2.5, 1.82, 1.79, M.clay, 0.012, 0.12); ring(2.5, 2.28, 2.25, M.clay, 0.012, 0.14);
    for (const [x, h, d] of [[-0.62, 0.36, 0.3], [0, 0.56, 0.24], [0.62, 0.26, 0.34]]) { const p = new THREE.Mesh(G.box, M.clay); p.scale.set(0.58, h, 0.5); p.position.set(x, 0, -0.8); athlete.add(shadowy(p), d, 'y'); }
    const star = figure(M.lav, M.clay); star.position.set(0, 0.56, -0.8); const [, , a1, a2] = star.userData.limbs; a1.rotation.set(0, 0, -2.6); a2.rotation.set(0, 0, 2.6); athlete.add(star, 0.46);
    const coneG = new THREE.ConeGeometry(0.85, 6.2, 40, 1, true); coneG.translate(0, -3.1, 0);
    const cone = new THREE.Mesh(coneG, new THREE.MeshBasicMaterial({ color: HEX.lavLight, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.position.set(0, 6.8, -0.8); athlete.add(cone, 0.56);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40), new THREE.MeshBasicMaterial({ color: HEX.lavLight, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(0, 0.03, -0.8); athlete.add(disc, 0.56);
    athlete.flashes = [];
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.2 + (i / 6) * 0.6); const f = figure(M.grey, M.clay);
      f.position.set(Math.cos(a) * 1.25, 0, -0.8 + Math.sin(a) * 1.25); f.lookAt(0, 0, -0.8); athlete.add(f, 0.5 + i * 0.02);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M.glow.clone()); fl.position.set(0, 0.52, 0.12); f.add(fl); athlete.flashes.push(fl);
    }
    athlete.runners = Array.from({ length: 3 }, (_, i) => { const f = figure(M.clay); athlete.add(f, 0.62 + i * 0.03); return f; });
  }
  athlete.tick = t => {
    for (const [i, f] of athlete.runners.entries()) { const u = (t * 0.045 + i * 0.07) % 1; const p = trackCurve.getPointAt(u); const tg = trackCurve.getTangentAt(u); f.position.copy(p); f.rotation.y = Math.atan2(tg.x, tg.z); stride(f, t * 12 + i, 0.9); }
    for (const [i, fl] of athlete.flashes.entries()) { const on = Math.sin(t * 3.1 + i * 2.7) > 0.93; fl.scale.setScalar(on ? 1.6 : 0.001); }
  };

  /* 4 — Die Verbindung: the three worlds move together; one lavender line joins them */
  const spots = [-3.9, 0, 3.9];
  const linkCurve = new THREE.CatmullRomCurve3([[-3.9, 0.2, -6.9], [-2, 1.2, -7.8], [0, 0.2, -7.3], [2, 1.2, -7.8], [3.9, 0.2, -6.9]].map(a => new THREE.Vector3(...a)));
  const link = new THREE.Mesh(new THREE.TubeGeometry(linkCurve, 260, 0.075, 8), new THREE.MeshBasicMaterial({ color: HEX.lavLight, toneMapped: false })); scene.add(link);
  const linkCount = link.geometry.index.count;
  const dots = spots.map(x => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), M.seam); d.position.set(x, 0.2, x === 0 ? -7.3 : -6.9); scene.add(d); return d; });
  const worlds = [run, event, athlete];
  const travellers = Array.from({ length: 6 }, () => { const f = figure(M.lime); f.scale.setScalar(0.001); scene.add(f); return f; });

  /* ── words in the depth: textures drawn from the page's DOM text ───────────────── */
  // a canvas-only family from the upright file alone, so the canvas can never pick the italic face
  const filmFont = new FontFace('ArchivoFilm', 'url(fonts/archivo-var-latin.woff2)', { weight: '100 900', stretch: '62% 125%' });
  document.fonts.add(await filmFont.load());
  const scenes = [...document.querySelectorAll('.scene[data-scene]')];
  const textMat = map => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
  function wordsCanvas(title, text, narrow, isClaim) {
    const cw = narrow ? 1400 : 2048, maxW = cw * 0.9; const c = document.createElement('canvas'); c.width = cw; const g = c.getContext('2d');
    const tSize = isClaim ? (narrow ? 150 : 168) : narrow ? 118 : 124, bSize = narrow ? 64 : 56;
    const setT = () => { g.font = `normal 800 ${tSize}px ArchivoFilm`; g.fontStretch = 'normal'; g.letterSpacing = `${-tSize * 0.03}px`; };
    const setB = () => { g.font = `normal 400 ${bSize}px ArchivoFilm`; g.fontStretch = 'normal'; g.letterSpacing = '0px'; };
    const wrap = (str, max) => { const out = []; let line = ''; for (const w of str.split(/\s+/)) { const tryL = line ? line + ' ' + w : w; if (g.measureText(tryL).width > max && line) { out.push(line); line = w; } else line = tryL; } if (line) out.push(line); return out; };
    setT(); const tl = wrap(title, maxW); setB(); const bl = text ? wrap(text, maxW * 0.78) : [];
    const pad = 90; c.height = Math.ceil(pad * 2 + tl.length * tSize * 1.02 + (bl.length ? 44 + bl.length * bSize * 1.38 : 0));
    { g.save(); g.translate(cw / 2, c.height / 2); g.scale(1, c.height / cw); const r = g.createRadialGradient(0, 0, 0, 0, 0, cw / 2); r.addColorStop(0, 'rgba(10,10,10,0.5)'); r.addColorStop(0.6, 'rgba(10,10,10,0.3)'); r.addColorStop(1, 'rgba(10,10,10,0)'); g.fillStyle = r; g.fillRect(-cw / 2, -cw / 2, cw, cw); g.restore(); }
    g.textAlign = 'center'; g.textBaseline = 'top'; g.shadowColor = 'rgba(10,10,10,0.92)'; g.shadowBlur = 44;
    let y = pad; setT(); g.fillStyle = CSS.paper; for (const l of tl) { g.fillText(l, cw / 2, y); y += tSize * 1.02; }
    y += 44; setB(); g.fillStyle = 'rgba(240,239,234,0.84)'; for (const l of bl) { g.fillText(l, cw / 2, y); y += bSize * 1.38; }
    return c;
  }
  const cards = []; // { mesh, aspect, scene, role, rest }
  function addCard(role, i, rest) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), textMat(null)); mesh.renderOrder = 10; mesh.visible = false; scene.add(mesh);
    // the words cast a soft shadow on the world below them: the clearest cue for how far back they float
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, opacity: 0 }));
    shade.rotation.x = -Math.PI / 2; shade.renderOrder = 5; shade.visible = false; scene.add(shade);
    const card = { mesh, shade, role, scene: i, rest, aspect: 1 }; cards.push(card); return card;
  }
  const logoCard = addCard('logo', 0, new THREE.Vector3(0, 4.0, -11.6));
  const endCard = addCard('end', 4, new THREE.Vector3(0, 3.4, -11.6)); endCard.mesh.material.map = logo.texture; endCard.aspect = logo.aspect;
  logoCard.mesh.material.map = logo.texture; logoCard.aspect = logo.aspect;
  const restFor = [new THREE.Vector3(0, 2.8, -9.6), new THREE.Vector3(-1.2, 3.4, -8.6), new THREE.Vector3(1.2, 3.5, -8.6), new THREE.Vector3(0, 3.6, -8.8), new THREE.Vector3(0, 3.4, -8.6)];
  const wordCards = scenes.map((_, i) => addCard('words', i, restFor[i] || restFor[4]));
  let narrow = false;
  function drawWords() {
    for (const card of wordCards) {
      const el = scenes[card.scene]; const title = el.querySelector('[data-film="title"]')?.textContent.replace(/^OG SPORTS:\s*/, '').trim() || '';
      const text = el.querySelector('[data-film="text"]')?.textContent.trim() || '';
      const c = wordsCanvas(title, text, narrow, card.scene === 0);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      card.mesh.material.map?.dispose(); card.mesh.material.map = tex; card.mesh.material.needsUpdate = true; card.aspect = c.height / c.width;
    }
  }
  document.addEventListener('og:lang', drawWords);

  /* ── tilt-shift + vignette pass (the miniature look); focus follows the words when they come forward ── */
  const halfFloat = renderer.extensions.has('EXT_color_buffer_float');
  let samples = 2;
  const rt = new THREE.WebGLRenderTarget(2, 2, { samples, type: halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType });
  const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: rt.texture }, res: { value: new THREE.Vector2(2, 2) }, focusY: { value: 0.42 }, focusH: { value: 0.12 }, amount: { value: 8 }, time: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float focusY, focusH, amount, time; varying vec2 vUv;
      void main(){
        float d = max(0.0, abs(vUv.y - focusY) - focusH);
        float r = amount * smoothstep(0.0, 0.32, d);
        vec4 c = texture2D(tDiffuse, vUv);
        if (r > 0.4) { vec4 acc = c; for (int i = 0; i < 12; i++) { float fi = float(i); float a = fi * 2.39996; float rr = sqrt((fi + 0.5) / 12.0);
          acc += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * rr * r / res); } c = acc / 13.0; }
        vec2 q = vUv - 0.5; c.rgb *= 1.0 - dot(q, q) * 0.7;
        c.rgb += (fract(sin(dot(vUv * res + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.01;
        gl_FragColor = c;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  }));
  post.frustumCulled = false; const postScene = new THREE.Scene(); postScene.add(post); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /* ── camera keyframes (base pose, before parallax) ──────────────────────────── */
  const K = (px, py, pz, lx, ly, lz) => ({ p: new THREE.Vector3(px, py, pz), l: new THREE.Vector3(lx, ly, lz) });
  const keys = { out: K(9.5, 7.2, 17.5, 0, 3.0, -4), open: K(0.6, 4.4, 12.4, 0, 3.4, -6), inside: K(0, 4.9, 5.4, 0, 0.9, -7.8),
    s: [null, K(-0.8, 4.5, 5.0, 0.3, 0.5, -7.2), K(1.0, 5.1, 5.0, 0, 0.2, -7.4), K(0, 4.0, 4.2, 0, 1.0, -7.8), K(0, 4.8, 5.2, 0, 0.4, -7.2)] };
  const base = { p: new THREE.Vector3(), l: new THREE.Vector3() };
  const blend = (k, t) => { base.p.lerp(k.p, t); base.l.lerp(k.l, t); };

  /* ── layout + scroll ────────────────────────────────────────────────────────── */
  let vw = 1, vh = 1, tops = [], lens = [], filmEnd = 0, pullBack = 1;
  const after = document.getElementById('welt');
  function layout() {
    vw = innerWidth; vh = innerHeight; const aspect = vw / vh;
    narrow = aspect < 0.9; pullBack = narrow ? 1.85 : aspect < 1.3 ? 1.2 : 1;
    camera.fov = narrow ? 50 : 40; camera.aspect = aspect; camera.updateProjectionMatrix();
    renderer.setSize(vw, vh, false); const bw = Math.floor(vw * dpr), bh = Math.floor(vh * dpr);
    rt.setSize(bw, bh); post.material.uniforms.res.value.set(bw, bh);
    tops = scenes.map(el => el.getBoundingClientRect().top + scrollY); lens = scenes.map(el => el.offsetHeight);
    filmEnd = after.getBoundingClientRect().top + scrollY;
    drawWords();
  }
  layout();
  let resizeTimer; addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); });

  /* parallax: pointer on desktop, tilt on phones, a slow drift without input */
  let tx = 0, ty = 0, ox = 0, oy = 0, lastInput = -1e9;
  const aim = (nx, ny) => { tx = nx; ty = ny; lastInput = performance.now(); };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim(e.clientX / vw - 0.5, e.clientY / vh - 0.5); }, { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma == null || e.beta == null) return; aim(Math.max(-0.5, Math.min(0.5, e.gamma / 45)), Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 50))); }, { passive: true });

  /* ── per-frame state ────────────────────────────────────────────────────────── */
  const fwd = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3(), read = new THREE.Vector3(), proj = new THREE.Vector3();
  const prog = i => clamp01((scrollY - tops[i]) / Math.max(1, lens[i] - vh));
  let clock = 0, last = performance.now(), frames = 0, live = false, fpsT0 = 0, fpsN = 0, adapted = 0;
  const stats = { frames: 0, live: false };
  window.__film = stats;

  function update(t, dt) {
    const q = scenes.map((_, i) => prog(i));
    // the door, the light
    const open = smooth(q[0], 0.03, 0.25);
    hinge.rotation.y = -open * 2.0;
    let lightOn = smooth(q[0], 0.06, 0.17); if (lightOn > 0 && lightOn < 1) lightOn *= Math.sin(t * 47) > -0.3 ? 1 : 0.35;
    // camera
    base.p.copy(keys.out.p); base.l.copy(keys.out.l);
    blend(keys.open, smooth(q[0], 0.0, 0.3)); blend(keys.inside, smooth(q[0], 0.72, 1));
    for (let i = 1; i < scenes.length; i++) blend(keys.s[i] || keys.s[4], smooth(q[i], 0, 0.32));
    const inside = smooth(q[0], 0.7, 1); const pb = lerp(pullBack, narrow ? 0.92 : 1, inside) * (narrow ? lerp(1, 1.75, smooth(q[4] ?? 0, 0, 0.38)) : 1);
    if (pb !== 1) { base.p.sub(base.l).multiplyScalar(pb).add(base.l); if (narrow) { base.l.y += -0.2 * (1 - inside) + 0.5 * inside; } }
    const fov = narrow ? lerp(50, 60, inside) : 40; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // worlds
    const fin = smooth(q[4] ?? 0, 0.0, 0.38);
    for (const [k, w] of worlds.entries()) {
      const i = k + 1; const inB = smooth(q[i], 0, 0.42); const outB = k < 2 ? smooth(q[i + 1], 0, 0.22) : 0;
      // finale: the last world shrinks to its place; the earlier two come back already small, at their places
      const own = inB * (1 - outB); const small = k === 2 ? fin : fin > 0 ? 1 : 0;
      w.build(k === 2 ? Math.max(own, fin) : Math.max(own, smooth(q[4] ?? 0, 0.12 + k * 0.08, 0.4 + k * 0.08)));
      w.group.scale.setScalar(lerp(1, 0.34, small));
      w.group.position.set(lerp(0, spots[k], small), 0, lerp(CENTER.z, -7.2, small));
      if (w.group.visible) w.tick(t, dt);
    }
    const linkOn = smooth(q[4] ?? 0, 0.3, 0.52); link.visible = linkOn > 0; link.geometry.setDrawRange(0, Math.floor(linkOn * linkCount / 3) * 3);
    for (const [k, f] of travellers.entries()) {
      const u = (t * 0.06 + k / travellers.length) % 1; const p = linkCurve.getPointAt(u); const tg = linkCurve.getTangentAt(u);
      f.position.set(p.x, p.y + 0.02, p.z); f.rotation.y = Math.atan2(tg.x, tg.z); f.scale.setScalar(Math.max(1e-3, linkOn * 0.45 * smooth(u, 0, 0.04) * (1 - smooth(u, 0.96, 1)))); stride(f, t * 12 + k, 0.9);
    }
    for (const [k, d] of dots.entries()) { const v = smooth(q[4] ?? 0, 0.3 + k * 0.08, 0.38 + k * 0.08); d.visible = v > 0; d.scale.setScalar(v + 1e-3); }
    for (const h of event.heads) h.material.color.setHex(event.b > 0.45 ? HEX.paper : HEX.grey);
    for (const c of event.cones) c.material.opacity = 0.07 * smooth(event.b, 0.5, 0.8);
    spillMat.opacity = lightOn * (1 - smooth(q[0], 0.4, 0.75)) * smooth(open, 0.02, 0.5);
    const heroOn = athlete.group.visible && fin < 0.5 ? smooth(athlete.b, 0.5, 0.75) * (1 - fin * 2) : 0;
    // words: forwardness F per card
    let focusF = 0, focusY = 0.42;
    const wordsF = i => (i === 0 ? smooth(q[0], 0.4, 0.54) - smooth(q[0], 0.76, 0.92) : i === 4 ? smooth(q[4], 0.36, 0.48) - smooth(q[4], 0.64, 0.76) : smooth(q[i], 0.4, 0.54) - smooth(q[i], 0.78, 0.94));
    const endF = smooth(q[4] ?? 0, 0.8, 0.93); root.classList.toggle('film-end', endF > 0.6);
    const restVis = i => (i === 0 ? smooth(q[0], 0.3, 0.4) * (1 - smooth(q[1] ?? 0, 0, 0.14)) : smooth(q[i], 0.02, 0.16) * (1 - (i + 1 < scenes.length ? smooth(q[i + 1], 0, 0.14) : smooth(q[4] ?? 0, 0.78, 0.86))));
    let lookUp = easeInOut(endF); for (let i = 1; i < scenes.length; i++) lookUp = Math.max(lookUp, easeInOut(clamp01(wordsF(i))));
    base.l.y += lookUp * (narrow ? 1.0 : 1.5); base.p.y += lookUp * 0.25;
    camera.position.copy(base.p); camera.lookAt(base.l); camera.updateMatrixWorld();
    camera.getWorldDirection(fwd); up.copy(camera.up).applyQuaternion(camera.quaternion); right.crossVectors(fwd, up).normalize(); up.crossVectors(right, fwd).normalize();
    const dRead = 4.6; const visH = 2 * dRead * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); const visW = visH * camera.aspect;
    for (const card of cards) {
      const i = card.scene; const isEnd = card.role === 'end'; const isLogo = card.role === 'logo' || isEnd;
      const F = isEnd ? endF : isLogo ? smooth(q[0], 0.2, 0.36) - smooth(q[0], 0.74, 0.9) : wordsF(i);
      const vis = isEnd ? smooth(q[4] ?? 0, 0.7, 0.8) : isLogo ? smooth(q[0], 0.06, 0.18) * (1 - smooth(q[1] ?? 0, 0, 0.14)) : restVis(i);
      const m = card.mesh; m.visible = vis > 0.003 && !noText && !!m.material.map; card.shade.visible = false;
      if (!m.visible) continue;
      const e = easeInOut(clamp01(F));
      const width = isLogo ? Math.min(visW * (narrow ? 0.86 : 0.62), visH * 2.4) : Math.min(visW * (narrow ? 0.94 : 0.66), visH * 2.0);
      const grow = lerp(isLogo ? 1.3 : 1.7, 1, e); m.scale.set(width * grow, width * grow * card.aspect, 1);
      const yOff = isEnd ? visH * 0.12 : isLogo ? visH * (narrow ? 0.13 : 0.17) : i === 0 ? -visH * (narrow ? 0.1 : 0.16) : visH * (narrow ? 0.2 : 0.24);
      read.copy(base.p).addScaledVector(fwd, dRead).addScaledVector(up, yOff);
      m.position.copy(card.rest).lerp(read, e); m.position.y += Math.sin(Math.PI * e) * 0.5;
      // upright in the world, turned towards the eye; tilted half-way to the view only while it is read
      m.material.depthTest = e < 0.3;
      m.rotation.set(0, Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z), 0, 'YXZ');
      if (e > 0) m.quaternion.slerp(camera.quaternion, e); // read flat to the eye: no keystone on the letters
      m.material.opacity = vis * lerp(0.78, 1, e);
      const sh = card.shade; const inBox = m.position.z < -0.6 && m.position.z > -D + 0.5;
      if (inBox && false) { // off: the canvas scrim made the floor shadow read as a grey slab
        sh.visible = true; sh.material.map = m.material.map; sh.position.set(m.position.x + 0.25, 0.03, m.position.z + 0.5);
        sh.scale.set(width * grow * 1.05, width * grow * card.aspect * 0.9, 1); sh.material.opacity = vis * 0.4 * (1 - 0.6 * e) * clamp01(1.4 - m.position.y / 6);
      }
      if (e > focusF || (focusF === 0 && vis > 0.5)) { focusF = Math.max(e, 0.35 * vis); proj.copy(m.position).project(camera); focusY = proj.y * 0.5 + 0.5; }
    }
    // lights follow the story; the world dims a little while words are read
    spot.intensity = 2.4 * lightOn * (1 - focusF * 0.42); fill.intensity = 0.7 * lightOn; hero.intensity = 6 * heroOn;
    key.intensity = lerp(1.3, 0.5, open);
    scene.fog.near = Math.max(4, base.p.z + 3); scene.fog.far = scene.fog.near + 34;
    room.intensity = 22 * lightOn; strip.material.color.setHex(lightOn > 0.5 ? HEX.paper : HEX.grey);
    const u = post.material.uniforms; u.focusY.value = lerp(lerp(0.36, 0.5, open), focusY, focusF); u.focusH.value = lerp(0.11, 0.2, focusF);
    u.amount.value = lerp(6, 3, focusF) * dpr * smooth(q[0], 0.15, 0.4); u.time.value = t;
    // parallax on top of the base pose
    if (!capture) {
      if (performance.now() - lastInput > 4000) { tx = Math.sin(t * 0.21) * 0.22; ty = Math.cos(t * 0.17) * 0.14; }
      ox += (tx - ox) * Math.min(1, dt * 4); oy += (ty - oy) * Math.min(1, dt * 4);
      camera.position.addScaledVector(right, ox * 1.4).addScaledVector(up, -oy * 0.8); camera.lookAt(base.l);
    }
  }

  function draw(t, dt) {
    update(t, dt);
    renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  }
  // capture hook: render one exact frame at a given film time (used for the poster, the stills and the video)
  stats.renderAt = (t, steps = 1) => { for (let i = 0; i < steps; i++) draw(t - (steps - 1 - i) / 60, 1 / 60); return true; };
  function frame(now) {
    requestAnimationFrame(frame);
    const past = scrollY >= filmEnd; root.classList.toggle('film-past', past);
    if (past || document.hidden) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    if (capture && stats.manual) return;
    draw(fixedTime ?? clock, fixedTime != null ? 0.016 : dt);
    stats.frames = ++frames;
    if (!live) { live = true; stats.live = true; root.classList.add('film-live'); }
    // adapt once to the machine: lower the pixel ratio, then MSAA and shadows, if the frame rate stays low
    // adapt to the machine while the film runs: pixel ratio first, then MSAA, then shadow resolution
    if (!capture && frames > 30 && adapted < 3) {
      if (!fpsT0) { fpsT0 = now; fpsN = 0; } else fpsN++;
      if (now - fpsT0 > 2000) {
        const fps = (fpsN * 1000) / (now - fpsT0); stats.adaptFps = Math.round(fps); fpsT0 = 0;
        if (fps < 52) {
          if (dpr > 1) { dpr = 1; renderer.setPixelRatio(1); layout(); }
          else if (rt.samples > 0) { rt.samples = 0; rt.dispose(); }
          else { spot.shadow.mapSize.set(512, 512); spot.shadow.map?.dispose(); spot.shadow.map = null; adapted = 3; }
          stats.adapted = (stats.adapted || 0) + 1;
        }
      }
    }
  }
  // warm-up: build every world once, render it off-screen and compile every shader (shadow passes included),
  // so no scene stalls the first time it appears; then reset to the start of the film
  for (const w of worlds) w.build(1); link.visible = true; for (const f of travellers) f.scale.setScalar(0.4);
  for (const c of cards) c.mesh.visible = c.shade.visible = !!c.mesh.material.map;
  renderer.compile(scene, camera); spot.intensity = 1; hero.intensity = 1;
  renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
  for (const w of worlds) { w.b = -1; w.build(0); }
  requestAnimationFrame(frame);
}
