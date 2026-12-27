// Confederation Bridge helpers: follow shots, live label, merged vertex-coloured boxes and props
// (ship, truck, tug copied from oresund-bridge/lib.js), plus ferry, floating crane, girders, ice floes.
import * as THREE from 'three';

// ---------- follow shots: fn(t,u) -> {pos, look} (copied from louvre-pyramid/lib.js) ----------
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
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- text sprite whose text can change (counters) (copied from louvre-pyramid/lib.js) ----------
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- merged, vertex-coloured boxes: [{s:[w,h,d], p:[x,y,z] (centre), c:hex, ry?, rz?}] ----------
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
export function colorGeo(list) {
  const pos = [], nor = [], col = [], cc = new THREE.Color();
  for (const b of list) {
    const g = new THREE.BoxGeometry(...b.s).toNonIndexed();
    if (b.rx || b.ry || b.rz) { _e.set(b.rx || 0, b.ry || 0, b.rz || 0); g.applyMatrix4(_m.makeRotationFromEuler(_e)); }
    if (b.q) g.applyQuaternion(b.q);
    g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    cc.set(b.c); for (let i = 0; i < g.attributes.position.count; i++) col.push(cc.r, cc.g, cc.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
export const vcMat = (opts = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opts.roughness ?? 0.85, metalness: 0, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 });
export function colorMesh(parent, list, material) {
  const m = new THREE.Mesh(colorGeo(list), material || vcMat()); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// a beam box between two points a,b (centre-line), cross-section w x h
export function beam(a, b, w, h, c) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize());
  return { s: [len, h, w], p: A.clone().add(B).multiplyScalar(0.5).toArray(), c, q };
}

// ---------- props ----------
// Container ship along local +x (bow at +L/2). Waterline at y=0.
export function ship(parent, { L = 60, W = 11, hull = 0x2f3a4a, bottom = 0xb5453a, seed = 1, stack = 3, house = 0xf4f1ea } = {}) {
  const g = new THREE.Group(); parent.add(g);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const C = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xf4f1ea, 0x9b7fd1, 0xd9823b, 0x3f7d6e];
  const L2 = L / 2, list = [];
  list.push({ s: [L * 0.86, 2.2, W], p: [-L * 0.07, -1.1, 0], c: bottom });
  list.push({ s: [L * 0.86, 3.6, W], p: [-L * 0.07, 1.8, 0], c: hull });
  list.push({ s: [W * 0.72, 5.8, W * 0.72], p: [L2 - L * 0.14, 0.7, 0], c: hull, ry: Math.PI / 4 });
  list.push({ s: [L * 0.86, 0.3, W + 0.2], p: [-L * 0.07, 3.6, 0], c: 0xe8e4da });
  // containers
  for (let x = -L2 + 13; x < L2 - 9; x += 6.4) for (let zz = -1; zz <= 1; zz++) {
    const h = 1 + Math.floor(r() * stack);
    for (let k = 0; k < h; k++) list.push({ s: [6, 2.5, W / 3 - 0.4], p: [x, 3.75 + 1.25 + k * 2.55, zz * W / 3], c: C[Math.floor(r() * C.length)] });
  }
  // deckhouse at the stern
  list.push({ s: [6, 13, W - 1.5], p: [-L2 + 6, 3.6 + 6.5, 0], c: house });
  list.push({ s: [3.2, 1.4, W + 3], p: [-L2 + 7, 3.6 + 12.2, 0], c: house });
  list.push({ s: [3.3, 0.9, W - 1.4], p: [-L2 + 6, 3.6 + 10.2, 0], c: 0x2d3a46 });
  list.push({ s: [3.3, 0.9, W - 1.4], p: [-L2 + 6, 3.6 + 7.4, 0], c: 0x2d3a46 });
  list.push({ s: [3, 5, 3], p: [-L2 + 3, 3.6 + 14, 0], c: 0xe86a5c });
  colorMesh(g, list);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.4, W * 1.3), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.75, fog: true }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-L * 0.75, 0.05, 0); g.add(wake);
  const bow = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.9, W * 1.6), wake.material); bow.rotation.x = -Math.PI / 2; bow.rotation.z = Math.PI / 2; bow.position.set(L2 - 2, 0.06, 0); g.add(bow);
  g.userData.top = 3.6 + 14 + 2.5;
  return g;
}

// Truck along local +x (cab at +x), roof at y ~ 4
export function truck(parent, color = 0xf2c14e) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [
    { s: [11, 3.4, 2.5], p: [-1.6, 2.4, 0], c: 0xf4f1ea }, { s: [11.2, 0.4, 2.6], p: [-1.6, 4.2, 0], c: color },
    { s: [2.8, 2.8, 2.4], p: [5.4, 1.9, 0], c: color }, { s: [0.1, 1.1, 2.1], p: [6.8, 2.5, 0], c: 0x2d3a46 },
    { s: [14, 0.5, 2.2], p: [-0.5, 0.6, 0], c: 0x333333 },
  ]);
  for (const x of [5, 0.5, -1.2, -5.5]) for (const z of [1.1, -1.1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), new THREE.MeshStandardMaterial({ color: 0x222222 }));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w);
  }
  return g;
}

// Small tugboat along +x
export function tug(parent, color = 0xe86a5c) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [
    { s: [11, 2.2, 4.4], p: [0, 0.3, 0], c: color }, { s: [3.1, 2.2, 3.1], p: [5.2, 0.3, 0], c: color, ry: Math.PI / 4 },
    { s: [4, 2.6, 3.4], p: [0.8, 2.6, 0], c: 0xf4f1ea }, { s: [4.1, 0.7, 3.5], p: [0.8, 3.2, 0], c: 0x2d3a46 },
    { s: [1, 2.4, 1], p: [-0.6, 4.4, 0], c: 0x3a3f47 }, { s: [11.2, 0.5, 4.6], p: [0, -0.4, 0], c: 0x222222 },
  ]);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(16, 4.5), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.8 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-12, -0.75, 0); g.add(wake);
  return g;
}


// Car ferry along local +x (bow at +L/2), waterline y=0
export function ferry(parent, L = 56) {
  const g = new THREE.Group(); parent.add(g);
  const W = 13, L2 = L / 2;
  const list = [
    { s: [L * 0.9, 2.2, W], p: [-L * 0.03, -1.1, 0], c: 0x2f3a4a },
    { s: [L * 0.9, 4, W], p: [-L * 0.03, 2, 0], c: 0xf4f1ea },
    { s: [W * 0.7, 6, W * 0.7], p: [L2 - L * 0.1, 0.9, 0], c: 0xf4f1ea, ry: Math.PI / 4 },
    { s: [L * 0.9, 0.5, W + 0.2], p: [-L * 0.03, 1.2, 0], c: 0x2a5d8f },
    { s: [L * 0.6, 4, W - 1.5], p: [-L * 0.08, 6, 0], c: 0xf4f1ea },
    { s: [L * 0.61, 1, W - 1.4], p: [-L * 0.08, 6.6, 0], c: 0x2d3a46 },
    { s: [L * 0.3, 3, W - 3], p: [0, 9.5, 0], c: 0xf4f1ea },
    { s: [L * 0.31, 0.8, W - 2.9], p: [0, 10.3, 0], c: 0x2d3a46 },
    { s: [3, 5, 3], p: [-L * 0.2, 11, 0], c: 0xe86a5c },
  ];
  for (let i = 0; i < 5; i++) list.push({ s: [5, 1.6, 2], p: [-L * 0.3 + i * 6, 4.8, 0], c: [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1][i] });
  colorMesh(g, list);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.2, W * 1.4), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.8 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-L * 0.9, 0.08, 0); g.add(wake);
  return g;
}

// Precast girder with a variable-depth soffit. Length GL along x, centred; road surface at y=0.
// depthFn(u) with u = |x|/(GL/2) in 0..1 gives the depth below the road.
export function girderGeo(GL, W, depthFn, seg = 24) {
  const g = new THREE.BoxGeometry(GL, 1, W, seg, 1, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const d = depthFn(Math.abs(x) / (GL / 2)); p.setY(i, y > 0 ? 0 : -d); }
  g.computeVertexNormals(); return g;
}
// road surface + barriers + lane marks for a deck piece of length L (along x), merged
export function roadGeo(L, W) {
  const list = [{ s: [L, 0.12, W - 0.6], p: [0, 0.06, 0], c: 0x4a4f55 }];
  for (const z of [-(W / 2 - 0.25), W / 2 - 0.25]) list.push({ s: [L, 1.0, 0.5], p: [0, 0.5, z], c: 0xe8e6e0 });
  for (let x = -L / 2 + 1.5; x < L / 2 - 1; x += 5) list.push({ s: [2.4, 0.04, 0.16], p: [x, 0.14, 0], c: 0xf2c14e });
  return colorGeo(list);
}

// Irregular flat ice floe geometry (radius ~1, thickness th), top at y=th
export function floeGeo(seed, th = 0.5, n = 7) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const sh = new THREE.Shape();
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.5, rr = 0.7 + r() * 0.35; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  return g;
}

// Twin-hull floating gantry crane along x (gantry centred), waterline y=0; hook beam at y = H
export function floatingCrane(parent, H = 62) {
  const g = new THREE.Group(); parent.add(g);
  const Y = 0xf2b632, Y2 = 0xe6a52a;
  colorMesh(g, [
    { s: [76, 5, 10], p: [-6, 0.3, -20], c: Y }, { s: [76, 5, 10], p: [-6, 0.3, 20], c: Y },
    { s: [10, 4, 50], p: [-40, 1.2, 0], c: Y }, { s: [76, 0.6, 10.2], p: [-6, -2, -20], c: 0x8a3b32 }, { s: [76, 0.6, 10.2], p: [-6, -2, 20], c: 0x8a3b32 },
    ...[-22, 22].flatMap(x => [beam([x, 2.5, -20], [x * 0.7, H, -5], 2.6, 2.6, Y2), beam([x, 2.5, 20], [x * 0.7, H, 5], 2.6, 2.6, Y2)]),
    beam([-22, 2.5, -20], [22, 2.5, -20], 1.6, 1.6, Y2), beam([-22, 2.5, 20], [22, 2.5, 20], 1.6, 1.6, Y2),
    { s: [44, 4, 14], p: [0, H + 1.5, 0], c: Y2 },
    { s: [10, 9, 10], p: [-40, 7.5, -18], c: 0xf4f1ea }, { s: [10.2, 1.4, 10.2], p: [-40, 10, -18], c: 0x2d3a46 },
  ]);
  return g;
}
