// Guoliang Tunnel helpers: coloured merged boxes, people/props, follow shots, caption-band guard.
// 1 unit = 1 m. Cliff face faces +Z; valley floor at y = 0.
import * as THREE from 'three';

export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const GREEN = [0x7a9a4e, 0x6b8f45, 0x8aa65a, 0x5f8240].map(h => new THREE.Color(h));

// Non-indexed box geometry with a vertex colour (top faces can take their own colour).
const _c = new THREE.Color(), _t = new THREE.Color();
export function cbox(x0, x1, y0, y1, z0, z1, col, top = null) {
  const g = new THREE.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), Math.max(0.01, z1 - z0)).toNonIndexed();
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const n = g.attributes.normal, cols = new Float32Array(n.count * 3);
  _c.set(col); if (top != null) _t.set(top);
  for (let i = 0; i < n.count; i++) { const c = top != null && n.getY(i) > 0.7 ? _t : _c; cols.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.deleteAttribute('uv');
  return g;
}
export const vcMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });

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


// Villager with a hammer. g.userData.swing(t, on)
export function worker(kit, parent, [x, y, z], rotY = 0, phase = 0) {
  const g = new THREE.Group(); kit.person(g, [0, 0, 0]);
  const arm = new THREE.Group(); arm.position.set(0, 1.25, 0.28); g.add(arm);
  kit.box(arm, [0.85, 0.07, 0.07], 0x7a5a3a, [0.42, 0, 0], { center: true });
  kit.box(arm, [0.16, 0.34, 0.16], 0x4a4f55, [0.86, 0, 0], { center: true });
  g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  g.userData.swing = (t, on = true) => { arm.rotation.z = on ? 0.2 + 1.0 * Math.abs(Math.sin(t * 5.5 + phase)) : -0.9; };
  return g;
}
// Plain flat-bed truck along +X (no branding)
export function truck(kit, parent, color = 0x4f8fd6) {
  const g = new THREE.Group();
  kit.box(g, [2.0, 2.0, 2.2], color, [1.9, 0.5, 0]);
  kit.box(g, [2.02, 0.7, 2.22], 0x2d3a46, [1.9, 1.6, 0]);
  kit.box(g, [4.0, 0.5, 2.3], 0x6b5a48, [-1.1, 0.6, 0]);
  kit.box(g, [3.6, 0.9, 2.0], 0x9c8a6a, [-1.1, 1.1, 0]);
  for (const dx of [-2.3, 1.9]) for (const dz of [1.05, -1.05]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.45, dz); g.add(w);
  }
  parent.add(g); return g;
}
// Minibus along +X
export function bus(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [8, 2.4, 2.3], color, [0, 0.45, 0]);
  kit.box(g, [8.05, 0.75, 2.35], 0x2d3a46, [0, 1.7, 0]);
  for (const dx of [-2.6, 2.6]) for (const dz of [1.1, -1.1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.45, dz); g.add(w);
  }
  parent.add(g); return g;
}
// Goat along +X
export function goat(kit, parent, color = 0xf1ece2) {
  const g = new THREE.Group();
  kit.box(g, [1.1, 0.55, 0.45], color, [0, 0.55, 0]);
  kit.box(g, [0.35, 0.4, 0.3], color, [0.62, 0.95, 0]);
  kit.box(g, [0.06, 0.3, 0.06], 0x5a4a3a, [0.6, 1.25, 0.08]); kit.box(g, [0.06, 0.3, 0.06], 0x5a4a3a, [0.6, 1.25, -0.08]);
  const legs = [];
  for (const [dx, dz] of [[0.4, 0.15], [0.4, -0.15], [-0.4, 0.15], [-0.4, -0.15]]) legs.push(kit.box(g, [0.1, 0.55, 0.1], 0x5a4a3a, [dx, 0, dz]));
  g.userData.legs = legs; parent.add(g); return g;
}
// Wheelbarrow along +X (handles at -X)
export function barrow(kit, parent) {
  const g = new THREE.Group();
  const tub = kit.box(g, [1.2, 0.5, 0.8], 0x6f7a84, [0.2, 0.45, 0]);
  kit.box(g, [1.0, 0.25, 0.6], 0x8a7a6a, [0.2, 0.95, 0]);
  kit.box(g, [1.1, 0.06, 0.06], 0x7a5a3a, [-0.75, 0.7, 0.3]); kit.box(g, [1.1, 0.06, 0.06], 0x7a5a3a, [-0.75, 0.7, -0.3]);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(0.85, 0.28, 0); g.add(w);
  parent.add(g); return g;
}
