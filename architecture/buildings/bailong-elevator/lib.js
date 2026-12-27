// Bailong Elevator helpers: faceted sandstone blocks, pillars, instanced forest/bushes, follow shots, caption-band guard.
// 1 unit = 1 m. Cliff face faces +Z; valley floor at y = 0.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const ROCK = [0xc9a982, 0xb8977a, 0xd3b893, 0xa88a70, 0xbf9c7c].map(h => new THREE.Color(h));
export const GREEN = [0x6fa552, 0x5e9748, 0x7cb35c, 0x4f8a42].map(h => new THREE.Color(h));

// inward relief of a cliff face (0..4.5 m): vertical ribs + fissures, the Zhangjiajie look
export const relief = (a, y, seed = 0) => clamp(2.2 + 1.3 * Math.sin(a * 0.23 + seed) + 0.9 * Math.sin(a * 0.61 + y * 0.02 + seed * 2) + 0.5 * Math.sin(y * 0.09 + a * 0.05), 0, 4.5);

// Faceted sandstone block. Faces are pushed INWARD only, so the bounding box stays a safe "solid" for camera checks.
export function rockBlock(parent, [x0, x1], [y0, y1], [z0, z1], seed = 0, seg = 8) {
  const W = x1 - x0, H = y1 - y0, D = z1 - z0;
  const geo = new THREE.BoxGeometry(W, H, D, Math.max(1, Math.round(W / seg)), Math.max(1, Math.round(H / seg)), Math.max(1, Math.round(D / (seg * 3))));
  geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = geo.attributes.position, e = 1e-3;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < y0 + e || y > y1 - e) { /* top/bottom rim vertices still move with their side faces */ }
    const onF = Math.abs(z - z1) < e, onL = Math.abs(x - x0) < e, onR = Math.abs(x - x1) < e;
    if (y > y0 + e) {
      if (onF) z -= relief(x, y, seed);
      if (onL) x += relief(z, y, seed + 3) * 0.8;
      if (onR) x -= relief(z, y, seed + 5) * 0.8;
    }
    p.setXYZ(i, x, y, z);
  }
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const pos = g.attributes.position, n = g.attributes.normal, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let f = 0; f < pos.count; f += 3) {
    const y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3, x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3;
    const hh = hash(Math.floor((x + 3000) / 11), Math.floor((y + 3000) / 30) + seed);
    if (n.getY(f) > 0.7) c.copy(GREEN[Math.floor(hh * 4)]);
    else c.copy(ROCK[(Math.floor(y / 7) + (hh > 0.72 ? 1 : 0) + 50) % 5]).multiplyScalar(0.93 + 0.12 * hh);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Sandstone pillar with a green cap. Returns {mesh, top:[x,y,z], r}
export function pillar(parent, x, z, y0, h, r, seed) {
  let s = seed * 9973 + 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const geo = new THREE.CylinderGeometry(r * 0.8, r, h, 7, Math.max(3, Math.round(h / 22)));
  const p = geo.attributes.position, jit = [];
  for (let i = 0; i < 64; i++) jit.push(0.8 + R() * 0.4);
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), a = Math.atan2(pz, px);
    const k = jit[(Math.round((a + Math.PI) / (Math.PI * 2) * 7) % 7) + 7 * (Math.round((py / h + 0.5) * 6) % 8)];
    p.setX(i, px * k); p.setZ(i, pz * k);
  }
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let f = 0; f < pos.count; f += 3) {
    const y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    c.copy(ROCK[(Math.floor((y + h) / 9) + seed) % 5]);
    if (y > h / 2 - 2) c.copy(GREEN[seed % 4]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.position.set(x, y0 + h / 2, z); m.castShadow = m.receiveShadow = true; parent.add(m);
  const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.95, 1), new THREE.MeshStandardMaterial({ color: GREEN[(seed + 1) % 4], flatShading: true, roughness: 0.95 }));
  cap.scale.y = 0.35; cap.position.set(x, y0 + h, z); cap.castShadow = true; parent.add(cap);
  return { mesh: m, cap, top: [x, y0 + h, z], r: r * 1.2 };
}

// Instanced low-poly forest: list of [x,y,z,scale]
export function forest(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.9 }), n);
  const crownGeo = new THREE.IcosahedronGeometry(1.3, 0).translate(0, 2.4, 0); crownGeo.scale(1, 1.25, 1);
  const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x5f9a48, 0x6faa55, 0x4e8740, 0x7bb35d, 0x3f7a3a];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % (Math.PI * 2), 0); Q.setFromEuler(E); S.set(s, s, s); P.set(x, y - 0.2, z);
    M.compose(P, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M);
    crown.setColorAt(i, c.setHex(TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { trunk, crown };
}

// Instanced bushes clinging to rock: list of [x,y,z,r]
export function bushes(parent, list) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), list.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  list.forEach(([x, y, z, r], i) => {
    E.set(i * 0.7, i * 1.3, 0); Q.setFromEuler(E); S.set(r, r * 0.75, r); P.set(x, y, z);
    M.compose(P, Q, S); m.setMatrixAt(i, M); m.setColorAt(i, c.copy(GREEN[i % 4]));
  });
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots: fn(t, u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Keep overlay sprites (labels, bubbles) out of the caption band (42-58 % of frame height, plus a small margin).
export function withBandGuard(dir, scene, lo = 0.39, hi = 0.61) {
  const base = dir.apply.bind(dir), cam = dir.cam, moved = new Map();
  const v = new THREE.Vector3(), up = new THREE.Vector3(), f = new THREE.Vector3();
  dir.apply = t => {
    for (const [o, st] of moved) if (o.position.equals(st.shifted)) o.position.copy(st.orig);
    moved.clear();
    const i = base(t);
    cam.updateMatrixWorld(); up.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld();
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      v.copy(wp).sub(cam.position); const d = v.dot(f); if (d <= cam.near) return;
      const half = d * tanH, y = v.dot(up), h = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).y;
      const bot = y - o.center.y * h, top = bot + h;              // world units in camera plane
      const toFrac = yy => (1 - yy / half) / 2;                     // 0 = top of frame, 1 = bottom
      const fTop = toFrac(top), fBot = toFrac(bot);
      if (fBot < lo || fTop > hi) return;                           // clear of the band
      const upGap = fBot - lo, downGap = hi - fTop;                 // fraction to move up / down
      const dy = (upGap <= downGap ? upGap : -downGap) * 2 * half;  // world units (+ = up)
      const st = { orig: o.position.clone() };
      const off = up.clone().multiplyScalar(dy);
      if (o.parent && o.parent !== scene) { const pinv = new THREE.Matrix4().copy(o.parent.matrixWorld).invert(); o.position.copy(wp.clone().add(off).applyMatrix4(pinv)); }
      else o.position.add(off);
      st.shifted = o.position.clone(); moved.set(o, st); o.updateMatrixWorld();
    });
    return i;
  };
  return dir;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(1, Math.max(len, 1e-3), 1);
}

// Tour bus along +X
export function bus(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [11, 2.6, 2.5], color, [0, 0.5, 0]);
  kit.box(g, [11.05, 0.8, 2.55], 0x2d3a46, [0, 1.9, 0]);
  for (const dx of [-3.6, 3.4]) for (const dz of [1.2, -1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w);
  }
  parent.add(g); return g;
}
