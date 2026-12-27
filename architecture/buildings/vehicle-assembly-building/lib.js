// Vehicle Assembly Building helpers: follow shots, instanced lattice, rocket, mobile launcher + tower,
// crawler-transporter with moving tread cleats, rain / wind streaks, palm trees, wall texture, flag.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos, look} (punch FOV still applies). Copied from copenhill/lib.js.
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

// ---------- instanced segments (lattices) ----------
export class Lattice {
  constructor() { this.list = []; }
  seg(a, b, w) { this.list.push([new THREE.Vector3(...a), new THREE.Vector3(...b), w]); return this; }
  box(c, s) { this.list.push([null, new THREE.Vector3(...c), s]); return this; }
  build(parent, material, cast = true) {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, this.list.length);
    const d = new THREE.Object3D(), Z = new THREE.Vector3(0, 0, 1);
    this.list.forEach(([A, B, w], i) => {
      if (!A) { d.position.copy(B); d.quaternion.identity(); d.scale.set(...w); }
      else {
        const len = A.distanceTo(B); d.position.copy(A).add(B).multiplyScalar(0.5);
        d.quaternion.setFromUnitVectors(Z, B.clone().sub(A).normalize()); d.scale.set(w, w, len + w);
      }
      d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    });
    m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
  }
}

const WHITE = 0xf3f1ec, BLACK = 0x1f2226;
// ---------- the rocket (~110 m, generic three-stage moon rocket, no markings) ----------
// Nested chain so stages can be lifted (stacking) or bent (tipping): st[0] holds st[1] holds st[2] holds st[3].
export function makeRocket(kit) {
  const g = new THREE.Group();
  const cyl = (p, rt, rb, h, col, y, opts = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, opts.seg || 20, 1, false, opts.t0 || 0, opts.tl || Math.PI * 2), kit.mat(col, { roughness: 0.6 }));
    m.position.y = y + h / 2; m.castShadow = true; m.receiveShadow = true; if (opts.ry) m.rotation.y = opts.ry; p.add(m); return m;
  };
  const st = [0, 1, 2, 3].map(() => new THREE.Group());
  // S-IC first stage: 42 m, r 5
  const s0 = st[0]; g.add(s0);
  cyl(s0, 5, 5, 42, WHITE, 0);
  for (let q = 0; q < 4; q++) { cyl(s0, 5.05, 5.05, 9, BLACK, 0, { tl: Math.PI / 2, t0: q * Math.PI, seg: 6 }); cyl(s0, 5.05, 5.05, 7, BLACK, 35, { tl: Math.PI / 2, t0: q * Math.PI + Math.PI / 2, seg: 6 }); }
  cyl(s0, 5.06, 5.06, 2.2, BLACK, 17);
  for (let q = 0; q < 4; q++) {
    const a = q * Math.PI / 2 + Math.PI / 4, f = kit.box(s0, [0.5, 7, 3.2], WHITE, [Math.cos(a) * 6.2, -1, Math.sin(a) * 6.2]); f.rotation.y = -a;
    const fr = kit.box(s0, [2.2, 9, 2.2], WHITE, [Math.cos(a) * 5, -1.5, Math.sin(a) * 5]); fr.rotation.y = -a;
  }
  for (const [x, z] of [[0, 0], [2.6, 2.6], [-2.6, 2.6], [2.6, -2.6], [-2.6, -2.6]]) { const e = cyl(s0, 0.9, 1.9, 5, 0x3a3d42, -5); e.position.x = x; e.position.z = z; }
  // S-II second stage: 25 m
  const s1 = st[1]; s1.position.y = 42; s0.add(s1);
  cyl(s1, 5, 5, 5, 0xd9dbdc, 0); cyl(s1, 5.05, 5.05, 1, BLACK, 4.2);
  cyl(s1, 5, 5, 20, WHITE, 5); cyl(s1, 5.05, 5.05, 0.8, BLACK, 24.2);
  // S-IVB third stage: taper + 13 m + instrument ring
  const s2 = st[2]; s2.position.y = 25; s1.add(s2);
  cyl(s2, 3.3, 5, 6, WHITE, 0); cyl(s2, 3.3, 3.3, 4, BLACK, 6); cyl(s2, 3.3, 3.3, 9, WHITE, 10); cyl(s2, 3.33, 3.33, 1, 0xb9bec4, 19);
  // spacecraft: adapter, service module, capsule, escape tower
  const s3 = st[3]; s3.position.y = 20; s2.add(s3);
  cyl(s3, 2, 3.3, 9, 0xe9e7e2, 0); cyl(s3, 2, 2, 4, 0xd6d9dc, 9); cyl(s3, 0.5, 2, 3.5, 0xeef0f2, 13);
  cyl(s3, 0.18, 0.18, 4.5, 0x8e959c, 16.5, { seg: 6 }); cyl(s3, 0.45, 0.45, 2.6, 0xe9e7e2, 21); cyl(s3, 0.05, 0.45, 1, 0xd9542f, 23.6, { seg: 10 });
  return { g, st, H: 110 };
}

// ---------- umbilical tower (lattice) ----------
export function makeTower(kit, parent, h = 116, w = 12, color = 0xd9542f) {
  const g = new THREE.Group(); parent.add(g);
  const L = new Lattice(), s = w / 2, step = 6;
  for (const [x, z] of [[-s, -s], [s, -s], [s, s], [-s, s]]) L.seg([x, 0, z], [x, h, z], 0.9);
  for (let y = 0; y <= h; y += step) {
    const c = [[-s, -s], [s, -s], [s, s], [-s, s]];
    for (let k = 0; k < 4; k++) { const [a, b] = [c[k], c[(k + 1) % 4]]; L.seg([a[0], y, a[1]], [b[0], y, b[1]], 0.5); if (y + step <= h) L.seg([a[0], y, a[1]], [b[0], y + step, b[1]], 0.35); }
  }
  L.box([0, h + 1, 0], [w + 2, 2, w + 2]);
  L.seg([0, h + 2, 0], [0, h + 2, 14], 1.2);           // hammerhead crane
  const m = L.build(g, kit.mat(color, { roughness: 0.7 }));
  return { g, mesh: m };
}

// ---------- mobile launcher: deck 49 x 7.6 x 41 + tower + swing arms; rocket sits at local (0, 7.6, 4) ----------
export function makeML(kit, parent, withRocket = true) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [49, 7.6, 41], 0x80878e, [0, 0, 0]);
  kit.box(g, [14, 0.3, 14], 0x2a2d31, [0, 7.6, 4]);
  for (const x of [-22, 22]) for (const z of [-18, 18]) kit.box(g, [3, 1, 3], 0x5b6168, [x, 7.6, z]);
  const tw = makeTower(kit, g, 112); tw.g.position.set(0, 7.6, -16);
  const arms = [];
  for (const y of [30, 52, 70, 86, 100]) arms.push(kit.box(g, [3, 2.2, 9], 0xc94c2b, [0, 7.6 + y, -5.5]));
  let rocket = null;
  if (withRocket) { rocket = makeRocket(kit); rocket.g.position.set(0, 7.6 + 5, 4); g.add(rocket.g); kit.box(g, [10, 5, 10], 0x6b7178, [0, 7.6, 4]); }
  return { g, rocket, tower: tw, arms };
}

// ---------- crawler-transporter: 35 (x) x 40 (z), travels along z. deck group lifts with jacks ----------
export function makeCrawler(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const body = 0xbfc3c4;
  kit.box(g, [35, 3.2, 34], body, [0, 3.0, 0]);                       // chassis
  kit.box(g, [28, 1.4, 30], 0x9fa5a8, [0, 6.2, 0]);
  for (const [x, z] of [[-15.5, 18], [15.5, -18]]) {                   // operator cabs
    kit.box(g, [4, 3, 3.2], body, [x, 3.4, z]); kit.box(g, [4.1, 1.2, 3.3], 0x2d3a46, [x, 4.8, z]);
  }
  for (const x of [-9, -3, 3, 9]) kit.box(g, [0.8, 4, 0.8], 0x5b6168, [x, 6.2, -14]);   // exhaust stacks
  const jacks = [];
  for (const x of [-12, 12]) for (const z of [-14, 14]) jacks.push(kit.box(g, [2.2, 2, 2.2], 0xf2b632, [x, 6, z], { unique: true }));
  const deck = new THREE.Group(); deck.position.y = 7.6; g.add(deck);
  kit.box(deck, [33, 0.6, 38], 0x8d9399, [0, 0, 0]);
  // trucks: 4 corners, 2 tracks each
  const tracks = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const k of [-1, 1]) {
    const x = sx * 14 + k * 1.7, z = sz * 13;
    kit.box(g, [2.6, 2.8, 12], 0x2b2e31, [x, 0.3, z]);
    kit.box(g, [3, 1.4, 5], 0x6b7178, [x, 2.6, z]);
    tracks.push({ x, z });
  }
  const NC = 18, cleat = new THREE.InstancedMesh(new THREE.BoxGeometry(2.9, 0.45, 0.7), kit.mat(0x14161a), tracks.length * NC);
  cleat.castShadow = true; g.add(cleat);
  const d = new THREE.Object3D(), LEN = 12, R = 1.5;
  const setTread = phase => {
    let i = 0;
    for (const tr of tracks) for (let c = 0; c < NC; c++) {
      let u = ((c / NC + phase) % 1 + 1) % 1, y, z, rx = 0;
      if (u < 0.5) { z = tr.z - LEN / 2 + u * 2 * LEN; y = 3.0; }          // top run moves forward
      else { z = tr.z + LEN / 2 - (u - 0.5) * 2 * LEN; y = 0.25; }       // bottom run stays on ground
      d.position.set(tr.x, y, z); d.rotation.set(rx, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); cleat.setMatrixAt(i++, d.matrix);
    }
    cleat.instanceMatrix.needsUpdate = true;
  };
  setTread(0);
  const setLift = k => { deck.position.y = 7.6 + 1.6 * k; jacks.forEach(j => { j.scale.y = 1 + 0.8 * k; j.position.y = 6 + 0.8 * k; }); };
  return { g, deck, setTread, setLift, deckTop: () => deck.position.y + 0.3 };
}

// ---------- rain / wind streaks around a centre point ----------
export function makeStreaks(kit, parent, n, size, color, opacity, seed = 3) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(color, { unique: true, transparent: true, opacity, roughness: 0.4 }), n);
  m.material.depthWrite = false; m.castShadow = false; m.frustumCulled = false; parent.add(m);
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const base = Array.from({ length: n }, () => [r(), r(), r(), r()]);
  const d = new THREE.Object3D();
  // mode 'rain': falls with slant; mode 'wind': flies along +x
  m.userData.update = (t, c, { mode = 'rain', speed = 45, slant = 0, box = [120, 80, 120] } = {}) => {
    base.forEach(([a, b, e, f], i) => {
      if (mode === 'rain') {
        const y = c.y + box[1] / 2 - ((b * box[1] + t * speed) % box[1]);
        d.position.set(c.x - box[0] / 2 + a * box[0] + (y - c.y) * -slant, y, c.z - box[2] / 2 + e * box[2]);
        d.rotation.set(0, 0, slant); d.scale.set(size[0], size[1], size[2]);
      } else {
        const x = c.x - box[0] / 2 + ((a * box[0] + t * speed * (0.7 + f * 0.6)) % box[0]);
        d.position.set(x, c.y - box[1] / 2 + b * box[1], c.z - box[2] / 2 + e * box[2]);
        d.rotation.set(0, 0, -0.08); d.scale.set(size[1], size[0], size[2]);
      }
      d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

// ---------- palm tree with a base pivot (bend with rotation.z / x) ----------
export function makePalm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const trunk = kit.mat(0x9b7d5a);
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.1, 6), trunk); m.position.set(k * 0.12, 1.05 + k * 2, 0); m.castShadow = true; g.add(m); }
  const crown = new THREE.Group(); crown.position.set(0.5, 8.2, 0); g.add(crown);
  for (let k = 0; k < 8; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 8 * Math.PI * 2 + seed; crown.add(piv);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 0.8), kit.mat(0x4f9a46)); leaf.position.x = 1.7; leaf.rotation.z = -0.45; leaf.castShadow = true; piv.add(leaf);
  }
  g.userData.crown = crown;
  return g;
}

// ---------- wall cladding texture (16 m tile) ----------
let _wallTex = null;
export function wallTexture(seed = 9) {
  if (_wallTex) return _wallTex;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#e3e5e4'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) for (let y = 0; y < 256; y += 16) { const v = 214 + Math.floor(r() * 26); g.fillStyle = `rgb(${v},${v + 2},${v + 3})`; g.fillRect(x + 1, y + 1, 30, 14); }
  g.fillStyle = '#9aa3aa'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 2, 256);
  g.fillStyle = '#b8bec3'; for (let y = 0; y < 256; y += 16) g.fillRect(0, y, 256, 1);
  g.fillStyle = '#7f8d99'; g.fillRect(112, 0, 32, 256);       // a darker vertical band of louvres
  _wallTex = new THREE.CanvasTexture(c); _wallTex.colorSpace = THREE.SRGBColorSpace; _wallTex.wrapS = _wallTex.wrapT = THREE.RepeatWrapping; _wallTex.anisotropy = 4;
  return _wallTex;
}
export function wallMat(kit, w, h) {
  const t = wallTexture().clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, w / 16), Math.max(1, h / 16));
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, transparent: true, opacity: 1 });
  return m;
}

// five-point star shape (diameter 1)
export function starGeo() {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.2 : 0.5, a = Math.PI / 2 + k * Math.PI / 5; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? s.lineTo(x, y) : s.moveTo(x, y); }
  return new THREE.ShapeGeometry(s);
}
