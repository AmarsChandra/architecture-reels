// HZMB helpers. Follow shots, live label, merged vertex-coloured boxes, rect slicing and the ship/plane/truck/tug
// props are copied from oresund-bridge/lib.js; the box-girder span, road tunnel element and steel cylinder are new.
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

// ---------- rectangle minus rectangular holes -> list of rects [x0,x1,z0,z1] ----------
export function rectMinus([x0, x1, z0, z1], holes) {
  const xs = [...new Set([x0, x1, ...holes.flatMap(h => [h[0], h[1]]).filter(x => x > x0 && x < x1)])].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1], mid = (a + b) / 2;
    const cut = holes.filter(h => h[0] <= mid && h[1] >= mid).map(h => [Math.max(z0, h[2]), Math.min(z1, h[3])]).sort((p, q) => p[0] - q[0]);
    let z = z0;
    for (const [c0, c1] of cut) { if (c0 > z) out.push([a, b, z, c0]); z = Math.max(z, c1); }
    if (z < z1) out.push([a, b, z, z1]);
  }
  return out;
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

export function sailboat(parent, color = 0xffffff) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [7, 1.2, 2.4], p: [0, 0.2, 0], c: color }, { s: [0.25, 9, 0.25], p: [0.5, 5, 0], c: 0xdddddd }]);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(4.2, 0); sh.lineTo(0, 8); sh.lineTo(0, 0);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: 0xfaf8f2, side: THREE.DoubleSide, roughness: 0.9 }));
  sail.position.set(0.4, 1.2, 0); sail.castShadow = true; g.add(sail);
  return g;
}

// Airliner along local +x, length ~22
export function airliner(parent, tail = 0x2f5fa8) {
  const g = new THREE.Group(); parent.add(g);
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f6f4, roughness: 0.6 });
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 18, 14), white); fus.rotation.z = Math.PI / 2; g.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), white); nose.scale.set(1.8, 1, 1); nose.position.x = 9; g.add(nose);
  const aft = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6, 14), white); aft.rotation.z = Math.PI / 2; aft.position.x = -12; g.add(aft);
  const list = [
    { s: [4.5, 0.35, 26], p: [0.5, -0.6, 0], c: 0xe6e6e6 },
    { s: [2.4, 0.3, 9], p: [-12.5, 0.4, 0], c: 0xe6e6e6 },
    { s: [3.6, 5, 0.35], p: [-12.8, 2.8, 0], c: tail, rz: 0.35 },
    { s: [3.2, 1.4, 1.4], p: [1.5, -1.5, 5], c: 0x9aa2ab }, { s: [3.2, 1.4, 1.4], p: [1.5, -1.5, -5], c: 0x9aa2ab },
    { s: [0.2, 0.5, 2.4], p: [8.2, 0.7, 0], c: 0x2d3a46 },
    { s: [12, 0.35, 0.1], p: [0, 0.5, 1.5], c: 0x2d3a46 }, { s: [12, 0.35, 0.1], p: [0, 0.5, -1.5], c: 0x2d3a46 },
  ];
  colorMesh(g, list);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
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

// Train carriage along local +x, sitting on y=0
export function carriage(parent, front = false) {
  const g = new THREE.Group(); parent.add(g);
  const list = [
    { s: [11.6, 2.8, 2.6], p: [0, 1.75, 0], c: 0xeeeeea }, { s: [11.7, 0.8, 2.65], p: [0, 2.2, 0], c: 0x2d3a46 },
    { s: [11.7, 0.35, 2.66], p: [0, 0.9, 0], c: 0x9b7fd1 }, { s: [10, 0.4, 2.2], p: [0, 0.2, 0], c: 0x333333 },
  ];
  if (front) list.push({ s: [1.2, 2.2, 2.5], p: [6.2, 1.5, 0], c: 0xf2c14e }, { s: [0.2, 0.9, 2.0], p: [6.85, 2.2, 0], c: 0x2d3a46 });
  colorMesh(g, list);
  return g;
}

// One bridge span (length 60 along x, road surface at y=0, rail deck top at y=-6.2), merged.
export function spanGeo(SL = 60, rail = true) {
  const L = [], H = SL / 2;
  const CON = 0xd6d8d6, STL = 0xb9c2ca, ROAD = 0x4a4f55, MARK = 0xf4f2ec;
  L.push({ s: [SL, 1.0, 12.4], p: [0, -0.55, 0], c: CON });
  L.push({ s: [SL, 0.12, 11], p: [0, 0.02, 0], c: ROAD });
  for (const z of [-5.95, 5.95]) L.push({ s: [SL, 0.9, 0.35], p: [0, 0.45, z], c: 0xe8e8e4 });
  L.push({ s: [SL, 0.5, 0.5], p: [0, 0.25, 0], c: 0xbfc3c6 });
  for (let x = -H + 2; x < H; x += 6) for (const z of [-2.8, 2.8]) L.push({ s: [3, 0.04, 0.18], p: [x, 0.1, z], c: MARK });
  // truss
  for (const z of [-5.2, 5.2]) {
    L.push({ s: [SL, 0.8, 0.8], p: [0, -1.4, z], c: STL });
    L.push({ s: [SL, 0.9, 0.9], p: [0, -6.4, z], c: STL });
    const n = 6, d = SL / n;
    for (let i = 0; i < n; i++) {
      const xa = -H + i * d;
      L.push(beam([xa, -6.4, z], [xa + d / 2, -1.4, z], 0.6, 0.6, STL));
      L.push(beam([xa + d / 2, -1.4, z], [xa + d, -6.4, z], 0.6, 0.6, STL));
    }
  }
  if (rail) {
    L.push({ s: [SL, 0.7, 10], p: [0, -6.6, 0], c: CON });
    for (const z of [-2.2, 2.2]) for (const dz of [-0.7, 0.7]) L.push({ s: [SL, 0.16, 0.14], p: [0, -6.17, z + dz], c: 0x6b6f73 });
    for (const z of [-2.2, 2.2]) L.push({ s: [0.15, 0.15, 3.2], p: [0, -4.6 + 1.6 + 1.0, z], c: 0x6b6f73 });
  }
  return colorGeo(L);
}

// Tunnel element: length EL along x, centred; bottom at y=0, height 6, width 22.
// Tubes (z): rail -11..-7, rail -7..-3, gallery -3..-2, road -2..4.5, road 4.5..11.
export function tunnelElement(parent, EL, shellMat, innerMat) {
  const g = new THREE.Group(); parent.add(g);
  const shell = new THREE.Mesh(colorGeo([
    { s: [EL, 1, 22], p: [0, 5.5, 0], c: 0xcfcac0 },
    { s: [EL, 6, 0.6], p: [0, 3, -10.7], c: 0xcfcac0 }, { s: [EL, 6, 0.6], p: [0, 3, 10.7], c: 0xcfcac0 },
  ]), shellMat); shell.castShadow = shell.receiveShadow = true; g.add(shell);
  const inner = [{ s: [EL, 0.7, 22], p: [0, 0.35, 0], c: 0xbdb8ae }];
  for (const z of [-7, -3, -2, 4.5]) inner.push({ s: [EL, 4.6, 0.4], p: [0, 3.0, z], c: 0xd9d4ca });
  inner.push({ s: [EL, 0.06, 6], p: [0, 0.72, 1.25], c: 0x4a4f55 }, { s: [EL, 0.06, 6], p: [0, 0.72, 7.75], c: 0x4a4f55 });
  for (const z of [-9, -5]) for (const dz of [-0.7, 0.7]) inner.push({ s: [EL, 0.15, 0.14], p: [0, 0.78, z + dz], c: 0x6b6f73 });
  for (let x = -EL / 2 + 3; x < EL / 2; x += 8) for (const z of [-9, -5, 1.25, 7.75]) inner.push({ s: [1.6, 0.12, 0.5], p: [x, 4.95, z], c: 0xfff2b0 });
  const im = new THREE.Mesh(colorGeo(inner), innerMat); im.castShadow = im.receiveShadow = true; g.add(im);
  g.userData = { shell, inner: im };
  return g;
}

// ---------- HZMB-specific ----------
// Box-girder road span: length SL along x, road surface at y=0, width 16 (three lanes each way).
export function girderGeo(SL = 60) {
  const L = [], H = SL / 2, CON = 0xd9dbd8, ROAD = 0x4a4f55, MARK = 0xf4f2ec;
  L.push({ s: [SL, 2.6, 9], p: [0, -1.5, 0], c: 0xc9ccc9 });
  L.push({ s: [SL, 0.6, 16.4], p: [0, -0.32, 0], c: CON });
  L.push({ s: [SL, 0.1, 15], p: [0, 0.03, 0], c: ROAD });
  for (const z of [-7.9, 7.9]) L.push({ s: [SL, 1.0, 0.4], p: [0, 0.5, z], c: 0xeeeeea });
  L.push({ s: [SL, 0.8, 0.5], p: [0, 0.4, 0], c: 0xbfc3c6 });
  for (let x = -H + 2; x < H; x += 6) for (const z of [-3.8, 3.8]) L.push({ s: [3, 0.04, 0.18], p: [x, 0.1, z], c: MARK });
  for (let x = -H + 1; x < H; x += 5) for (const z of [-7.9, 7.9]) L.push({ s: [0.25, 2.2, 0.25], p: [x, 1.1, z], c: 0xf2b632 });
  return colorGeo(L);
}
// Road tunnel element: length EL along x, centred; bottom at y=0, height 5.7, width 19. Two road tubes + gallery.
export function hzElement(parent, EL, shellMat, innerMat) {
  const g = new THREE.Group(); parent.add(g);
  const C = 0xcfcac0;
  const shell = new THREE.Mesh(colorGeo([
    { s: [EL, 0.9, 19], p: [0, 5.25, 0], c: C },
    { s: [EL, 5.7, 0.6], p: [0, 2.85, -9.2], c: C }, { s: [EL, 5.7, 0.6], p: [0, 2.85, 9.2], c: C },
    { s: [0.5, 0.5, 19.2], p: [-EL / 2 + 0.3, 5.75, 0], c: 0x9a958c }, { s: [0.5, 0.5, 19.2], p: [EL / 2 - 0.3, 5.75, 0], c: 0x9a958c },
  ]), shellMat); shell.castShadow = shell.receiveShadow = true; g.add(shell);
  const inner = [{ s: [EL, 0.7, 19], p: [0, 0.35, 0], c: 0xbdb8ae }];
  for (const z of [-1, 1]) inner.push({ s: [EL, 4.6, 0.4], p: [0, 3.0, z], c: 0xd9d4ca });
  for (const z of [-5.1, 5.1]) inner.push({ s: [EL, 0.06, 7.6], p: [0, 0.72, z], c: 0x4a4f55 });
  for (let x = -EL / 2 + 3; x < EL / 2; x += 7) for (const z of [-5.1, 5.1]) inner.push({ s: [1.6, 0.12, 0.5], p: [x, 4.75, z], c: 0xfff2b0 });
  const im = new THREE.Mesh(colorGeo(inner), innerMat); im.castShadow = im.receiveShadow = true; g.add(im);
  g.userData = { shell, inner: im };
  return g;
}
// Steel cylinder (island wall), radius R, height H, bottom at y=0, with a darker rim band.
export function cylGeo(R = 3.2, H = 22) {
  const g = new THREE.CylinderGeometry(R, R, H, 18, 1, false); g.translate(0, H / 2, 0); return g;
}
