// Tokyo Bay Aqua-Line helpers. Follow shots, live label, merged vertex-coloured boxes, rect slicing and the
// ship/sailboat/airliner/truck/tug props are copied from hong-kong-zhuhai-macau-bridge/lib.js; the rest is new.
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

// ---------- Aqua-Line specific ----------
// Tunnel boring machine along local +x (cutter face at +x). Shield radius R, length ~2.2R. Returns group with .head (spins about x).
export function tbm(parent, R = 6, { body = 0xf2b632, face = 0x7d848b } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 2.2 * R, 28, 1, false), new THREE.MeshStandardMaterial({ color: body, roughness: 0.55, metalness: 0.25 }));
  sh.rotation.z = Math.PI / 2; sh.position.x = -1.1 * R; sh.castShadow = sh.receiveShadow = true; g.add(sh);
  const bands = []; for (const x of [-0.3, -1.1, -1.9]) bands.push({ s: [0.35 * R / 6, 2 * R + 0.3, 2 * R + 0.3], p: [x * R, 0, 0], c: 0x3a3f47 });
  // trailing gantry
  for (let k = 0; k < 4; k++) bands.push({ s: [R * 0.9, R * 0.9, R * 1.1], p: [-2.2 * R - 0.5 - k * R, -R * 0.35, 0], c: k % 2 ? 0x4f8fd6 : 0xe8e4da });
  colorMesh(g, bands);
  const head = new THREE.Group(); head.position.x = 0.15; g.add(head);
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.98, R * 0.98, 0.6, 28), new THREE.MeshStandardMaterial({ color: face, roughness: 0.5, metalness: 0.4 }));
  disk.rotation.z = Math.PI / 2; head.add(disk);
  const L = [];
  for (let s = 0; s < 6; s++) {
    const a = s / 6 * Math.PI * 2, c = Math.cos(a), si = Math.sin(a);
    L.push({ s: [0.9, R * 1.9, 0.9], p: [0.6, 0, 0], c: 0xe86a5c, rx: a });
    for (let k = 1; k <= 5; k++) { const r = k / 5.6 * R; L.push({ s: [0.9, 0.45, 0.45], p: [1.2, c * r + si * 0.5, si * r - c * 0.5], c: 0x2d3a46 }); }
  }
  L.push({ s: [1.4, 1.6, 1.6], p: [0.9, 0, 0], c: 0x3a3f47 });
  colorMesh(head, L);
  g.userData.head = head; g.userData.R = R;
  return g;
}

// Segmental lining tube along x, length len, radius R, with dark ring seams every `seg` units.
export function liningTube(parent, len, R, seg = 3, mat) {
  const g = new THREE.Group(); parent.add(g);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(R, R, len, 28, 1, true), mat || new THREE.MeshStandardMaterial({ color: 0xcfcac0, side: THREE.DoubleSide, roughness: 0.8 }));
  tube.rotation.z = Math.PI / 2; tube.receiveShadow = true; g.add(tube);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.8 });
  const rg = new THREE.TorusGeometry(R + 0.02, 0.12, 4, 28);
  for (let x = -len / 2 + seg; x < len / 2; x += seg) { const r = new THREE.Mesh(rg, ringMat); r.rotation.y = Math.PI / 2; r.position.x = x; g.add(r); }
  return g;
}

// One Kaze no To style vent tower: elliptic tube, top cut on a slant, blue/white bands. Bottom at y=0.
export function ventTower(parent, { H = 30, rx = 7, rz = 4.5, slope = 0.55, bands = 9 } = {}) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 32, bands * 2, false).toNonIndexed();
  geo.translate(0, 0.5, 0);
  const p = geo.attributes.position, col = [], cA = new THREE.Color(0xf6f6f2), cB = new THREE.Color(0x3d7fc4);
  for (let i = 0; i < p.count; i += 3) {
    let yc = 0; for (let k = 0; k < 3; k++) yc += p.getY(i + k) / 3;
    const band = Math.floor(yc * bands * 2) % 2, c = yc > 0.999 ? cA : band ? cB : cA;
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) * rx, z = p.getZ(i) * rz, y = p.getY(i) * (H + slope * x); p.setXYZ(i, x, y, z); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}

// Umihotaru-like rest-stop building: long ship shape along x (bow at +x), length Lb, width Wb.
// Three open parking decks (y 0..10.5) + two closed floors + roof view deck. Returns group; userData.roofY.
export function restStop(parent, { Lb = 130, Wb = 30 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const L = [], H2 = Lb / 2, W2 = Wb / 2, lvl = 3.5;
  for (let k = 0; k <= 3; k++) L.push({ s: [Lb, 0.6, Wb], p: [0, k * lvl, 0], c: 0xd9dbd8 });
  for (let x = -H2 + 4; x < H2; x += 10) for (const z of [-W2 + 1, 0, W2 - 1]) L.push({ s: [0.8, lvl * 3, 0.8], p: [x, lvl * 1.5, z], c: 0xc9ccc9 });
  for (let k = 0; k < 3; k++) for (const z of [-W2, W2]) L.push({ s: [Lb, 0.9, 0.3], p: [0, k * lvl + 1.1, z], c: 0xeeeeea });
  for (let k = 0; k < 3; k++) for (let x = -H2 + 3; x < H2; x += 3.2) for (const z of [-W2 + 5, -2.5, 2.5, W2 - 5]) L.push({ s: [0.12, 0.02, 2.6], p: [x, k * lvl + 0.32, z], c: 0xf4f2ec });
  // closed floors (glass + white)
  L.push({ s: [Lb - 6, 6.6, Wb - 2], p: [-3, lvl * 3 + 3.6, 0], c: 0xf2f2ee });
  for (const y of [lvl * 3 + 2.0, lvl * 3 + 5.2]) L.push({ s: [Lb - 5.8, 1.5, Wb - 1.8], p: [-3, y, 0], c: 0x5f86a8 });
  const roofY = lvl * 3 + 7.2;
  L.push({ s: [Lb - 4, 0.5, Wb], p: [-2, roofY - 0.25, 0], c: 0xbfa98a });
  for (let x = -H2 + 1; x < H2 - 4; x += 2.5) for (const z of [-W2, W2]) L.push({ s: [0.15, 1.2, 0.15], p: [x, roofY + 0.6, z], c: 0xeeeeea });
  for (const z of [-W2, W2]) L.push({ s: [Lb - 4, 0.15, 0.2], p: [-2, roofY + 1.2, z], c: 0xeeeeea });
  // bow: a pointed nose and a small "bridge" block
  L.push({ s: [Wb * 0.72, roofY, Wb * 0.72], p: [H2 - 2, roofY / 2 - 0.3, 0], c: 0xe8e8e4, ry: Math.PI / 4 });
  L.push({ s: [16, 5, 12], p: [-H2 + 22, roofY + 2.5, 0], c: 0xf4f1ea }, { s: [16.2, 1.4, 12.2], p: [-H2 + 22, roofY + 3.2, 0], c: 0x2d3a46 });
  L.push({ s: [2, 10, 2], p: [-H2 + 22, roofY + 9, 0], c: 0xe86a5c });
  colorMesh(g, L);
  g.userData.roofY = roofY; g.userData.lvl = lvl;
  return g;
}

// Minivan along local +x
export function van(parent, color = 0xf4f1ea) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [4.8, 1.0, 1.9], p: [0, 0.75, 0], c: color }, { s: [3.9, 0.95, 1.85], p: [-0.3, 1.7, 0], c: color },
    { s: [3.95, 0.55, 1.87], p: [-0.3, 1.75, 0], c: 0x2d3a46 }, { s: [0.5, 0.7, 1.7], p: [1.75, 1.55, 0], c: 0x2d3a46, rz: -0.6 }]);
  for (const [dx, dz] of [[1.5, 0.9], [-1.5, 0.9], [1.5, -0.9], [-1.5, -0.9]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x222222 })); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.4, dz); g.add(w);
  }
  return g;
}
