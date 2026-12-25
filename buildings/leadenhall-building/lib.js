// Leadenhall Building helpers: follow shots, instanced city filler, glass texture, London bus,
// flatbed lorry, a giant box cheese grater and a cheese wedge.
import * as THREE from 'three';

// ---------- layout (metres). Tower centred on the origin; west (-x) faces St Paul's, north is -z.
export const NF = 50, FH = 4.5, H = NF * FH;     // 50 levels of 4.5 m -> 225 m
export const XE = 30, XW0 = -30, XW1 = 18;        // east face x, west face x at the base / at the top
export const ZS = 26;                              // half depth (z = +-26)
export const xw = (y, k = 1) => XW0 + (XW1 - XW0) * (y / H) * k;   // west (sloping) face x at height y
// Sightline: eye on Fleet Street -> just over the top of the dome's lantern
export const EYE = new THREE.Vector3(-330, 2, 0);
export const DOME_X = -170, DOME_TOP = 108;
export const SLOPE = (DOME_TOP - EYE.y) / (DOME_X - EYE.x);
export const rayY = x => EYE.y + SLOPE * (x - EYE.x);

// Adds support for shots with fn(t, u) -> {pos, look} (punch FOV still applies).  (copied from walkie-talkie/lib.js)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}
// piecewise path through keyframes [[pos, look], ...] at u in 0..1 (smooth between keys, never stops)
export function path(keys, u) {
  const n = keys.length - 1, x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), k0 = x - i;
  const k = 0.3 * k0 + 0.7 * (k0 * k0 * (3 - 2 * k0));
  const L = (a, b) => a.map((v, j) => v + (b[j] - v) * k);
  return { pos: L(keys[i][0], keys[i + 1][0]), look: L(keys[i][1], keys[i + 1][1]) };
}

const _o = new THREE.Object3D();
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}  (adapted from lloyds-building/lib.js)
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  list.forEach((o, i) => { _o.position.set(...o.p); _o.rotation.set(0, o.r || 0, 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// City office filler: blocks with window bands and roof plant, skipping skip(cx, cz); hFn(cx, cz) -> [minH, maxH]
export function officeBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 26, seed = 1, hFn, skip = () => false }) {
  const r = rng(seed), A = [], B = [], C = [], Wn = [], Rf = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.93) continue;
    const [minH, maxH] = hFn(cx, cz);
    const w = cell * (0.7 + r() * 0.18), d = cell * (0.7 + r() * 0.18), h = minH + Math.pow(r(), 1.8) * (maxH - minH);
    const q = r(); (q < 0.4 ? A : q < 0.75 ? B : C).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 3.5; y < h - 1.5; y += 3.6) Wn.push({ p: [cx, y, cz], s: [w + 0.16, 1.4, d + 0.16] });
    Rf.push({ p: [cx - w * 0.15 + r() * w * 0.3, h + 1.2, cz], s: [w * 0.35, 2.4, d * 0.4] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xe4d9c4, { unique: true }), A);
  instBoxes(g, kit.mat(0xc9a48a, { unique: true }), B);
  instBoxes(g, kit.mat(0xc3c9d0, { unique: true }), C);
  instBoxes(g, kit.mat(0x7f97ab, { unique: true, roughness: 0.4 }), Wn, false);
  instBoxes(g, kit.mat(0xb8bcc0, { unique: true }), Rf);
  return g;
}

// Glass curtain-wall texture: blue glass with light vertical mullions
export function mullionTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#9cc4de'); gr.addColorStop(1, '#6f9cc0');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(10, 0, 16, 64);
  g.fillStyle = '#eef1f3'; g.fillRect(0, 0, 6, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// red double-decker bus (~11 m), faces +x
export function bus(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [11, 2.1, 2.5], 0xd8282a, [0, 0.45, 0]);
  kit.box(g, [11, 1.9, 2.5], 0xd8282a, [0, 2.75, 0]);
  kit.box(g, [10.4, 0.9, 2.56], 0x2d3a46, [0, 1.5, 0]);
  kit.box(g, [10.4, 0.9, 2.56], 0x2d3a46, [0, 3.5, 0]);
  kit.box(g, [11.05, 0.15, 2.55], 0xf2f2f2, [0, 2.6, 0]);
  for (const x of [3.6, -3.4]) for (const z of [1.2, -1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w);
  }
  parent.add(g); return g;
}

// flatbed lorry carrying a prefabricated steel piece (~14 m), faces +x
export function lorry(kit, parent, load = 0) {
  const g = new THREE.Group();
  kit.box(g, [2.6, 3.0, 2.5], 0xf2f2f2, [5.6, 0.7, 0]);          // cab
  kit.box(g, [0.1, 1.0, 2.2], 0x2d3a46, [6.92, 2.3, 0]);         // windscreen
  kit.box(g, [11, 0.5, 2.5], 0x3a3f47, [-1.4, 1.0, 0]);          // bed
  for (const x of [5.4, -0.5, -4.8]) for (const z of [1.15, -1.15]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w);
  }
  const steel = kit.mat(0xe2643a);
  if (load === 0) {           // big node
    kit.box(g, [4, 2.2, 2.2], 0, [-1.5, 1.5, 0], { material: steel });
    kit.box(g, [3.5, 0.9, 0.9], 0, [-4.4, 2.0, 0], { material: steel });
  } else if (load === 1) {    // floor "table": slab + columns lying down
    kit.box(g, [9.5, 0.5, 2.4], 0xb8bcc0, [-1.4, 1.5, 0]);
    for (const x of [-5.4, 2.4]) kit.box(g, [0.6, 0.6, 2.4], 0, [x, 2.0, 0], { material: steel });
  } else {                    // stack of long beams
    for (let k = 0; k < 3; k++) kit.box(g, [10, 0.6, 0.6], 0, [-1.4, 1.55 + k * 0.62, (k - 1) * 0.7], { material: steel });
  }
  parent.add(g); return g;
}

// Giant box grater (frustum with punched holes + handle). Height = h.
export function grater(kit, parent, h = 120) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#c9d1d8'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#2c333a';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.ellipse(16 + i * 32, 16 + j * 32, 9, 6, 0, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(8 + i * 32, 7 + j * 32, 16, 3);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 8); t.colorSpace = THREE.SRGBColorSpace;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.18, h * 0.3, h, 4, 1, true), new THREE.MeshStandardMaterial({ map: t, metalness: 0.5, roughness: 0.35, side: THREE.DoubleSide }));
  body.rotation.y = Math.PI / 4; body.position.y = h / 2; body.castShadow = true; g.add(body);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.18, h * 0.18, h * 0.02, 4), kit.mat(0x9aa4ad, { metalness: 0.5 })); top.rotation.y = Math.PI / 4; top.position.y = h; g.add(top);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(h * 0.13, h * 0.025, 8, 20, Math.PI), kit.mat(0x2a2d33)); handle.position.y = h * 1.01; g.add(handle);
  parent.add(g); return g;
}

// wedge of cheddar (~1 x 0.6 x 0.7 * s)
export function cheese(kit, parent, s = 1) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.2 * s, 0); sh.lineTo(0, 0.7 * s); sh.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.8 * s, bevelEnabled: false }); geo.translate(-0.4 * s, 0, -0.4 * s);
  const m = new THREE.Mesh(geo, kit.mat(0xf6c544)); m.castShadow = true; parent.add(m); return m;
}
