// Charles Bridge helpers: follow shots + caption-band guard (adapted from the factory's example libs),
// stone / facade textures, Prague houses, carts and horses, arch bay geometry.
import * as THREE from 'three';

export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Follow shots: dir.follow(t0, (t,u) => ({pos, look}), fov)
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

// Keep overlay sprites out of the caption band (fractions of frame height, 0 = top).
export function withBandGuard(dir, scene, lo = 0.40, hi = 0.60) {
  const base = dir.apply.bind(dir), cam = dir.cam, moved = new Map();
  const v = new THREE.Vector3(), up = new THREE.Vector3(), f = new THREE.Vector3();
  dir.apply = t => {
    for (const [o, st] of moved) if (o.position.equals(st.shifted)) o.position.copy(st.orig);
    moved.clear();
    const i = base(t);
    cam.updateMatrixWorld(); up.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / cam.aspect;
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld();
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      v.copy(wp).sub(cam.position); const d = v.dot(f); if (d <= cam.near) return;
      const half = d * tanH, y = v.dot(up), h = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).y;
      const bot = y - o.center.y * h, top = bot + h;
      const toFrac = yy => (1 - yy / half) / 2;
      const fTop = toFrac(top), fBot = toFrac(bot);
      if (fBot < lo || fTop > hi) return;
      const upGap = fBot - lo, downGap = hi - fTop;
      const dy = (upGap <= downGap ? upGap : -downGap) * 2 * half;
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

// Weathered sandstone ashlar (tile = 4 m when repeat = 0.25 on metre UVs)
export function stoneTexture(seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#4b4339'; g.fillRect(0, 0, 256, 256);
  const rows = 8, rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = -hash(r, seed) * 60;
    while (x < 256) {
      const w = 40 + hash(r * 31 + Math.floor(x), seed) * 46, k = hash(Math.floor(x) + 7, r + seed);
      const tone = 150 + Math.floor(k * 55), dt = Math.floor(hash(r, Math.floor(x)) * 18);
      g.fillStyle = `rgb(${tone},${tone - 12 - dt / 2},${tone - 30 - dt})`;
      g.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      g.fillStyle = 'rgba(40,34,28,0.18)'; g.fillRect(x + 2, r * rh + rh - 9, w - 4, 7);   // soot at the bottom of each block
      x += w;
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.25, 0.25);
  return t;
}

// Facade with window grid (tinted by material colour)
export function facadeTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    g.fillStyle = '#e6e0d6'; g.fillRect(10 + k * 30, 12 + r * 29, 20, 20);
    g.fillStyle = '#3d4a58'; g.fillRect(13 + k * 30, 15 + r * 29, 14, 15);
  }
  g.fillStyle = '#d9d2c6'; g.fillRect(0, 122, 128, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const prismCache = new Map();
function roofGeo(w, d, h) {
  const k = `${w}|${d}|${h}`; if (prismCache.has(k)) return prismCache.get(k);
  const sh = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.3, 0), new THREE.Vector2(w / 2 + 0.3, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d + 0.6, bevelEnabled: false }); g.translate(0, 0, -d / 2 - 0.3);
  prismCache.set(k, g); return g;
}
// Prague house: tinted facade box + steep terracotta roof (ridge along local z)
export function house(parent, mats, roofMats, [x, y, z], w, d, h, ci, ri, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats[ci % mats.length]); b.position.y = h / 2; b.castShadow = b.receiveShadow = true;
  const r = new THREE.Mesh(roofGeo(w, d, Math.min(w, 9) * 0.6), roofMats[ri % roofMats.length]); r.position.y = h; r.castShadow = true;
  g.add(b, r); parent.add(g); return g;
}

// Horse + two-wheel cart. Returns group with userData.anim(t, moving)
export function cart(kit, parent, color = 0x8a5a36) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3.0, 0.7, 1.7], color, [-0.6, 0.85, 0]);
  kit.box(g, [3.0, 0.5, 0.12], 0x6e4527, [-0.6, 1.5, 0.82]); kit.box(g, [3.0, 0.5, 0.12], 0x6e4527, [-0.6, 1.5, -0.82]);
  kit.box(g, [0.12, 0.5, 1.7], 0x6e4527, [-2.05, 1.5, 0]);
  const wheels = [];
  for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 10), kit.mat(0x4a3220)); w.rotation.x = Math.PI / 2; w.position.set(-0.6, 0.62, 0.95 * s); w.castShadow = true;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.14), kit.mat(0x2e2016)); w.add(sp);
    g.add(w); wheels.push(w);
  }
  kit.rod(g, [0.9, 0.95, 0.5], [2.6, 1.1, 0.4], 0.05, 0x5a3a22); kit.rod(g, [0.9, 0.95, -0.5], [2.6, 1.1, -0.4], 0.05, 0x5a3a22);
  // horse
  const horse = new THREE.Group(); horse.position.set(2.9, 0, 0); g.add(horse);
  kit.box(horse, [1.9, 0.8, 0.7], 0x6b4a33, [0, 1.15, 0]);
  const neck = kit.box(horse, [0.45, 0.9, 0.45], 0x6b4a33, [0.95, 1.5, 0]); neck.rotation.z = -0.5;
  kit.box(horse, [0.75, 0.38, 0.38], 0x5e402b, [1.4, 2.0, 0]);
  kit.box(horse, [0.12, 0.6, 0.5], 0x2a1e16, [0.6, 1.75, 0]);
  const legs = [];
  for (const [dx, dz] of [[0.7, 0.22], [0.7, -0.22], [-0.7, 0.22], [-0.7, -0.22]]) { const l = kit.box(horse, [0.18, 0.8, 0.18], 0x5e402b, [dx, 0, dz]); legs.push(l); }
  g.userData.bed = new THREE.Vector3(-0.6, 1.2, 0);
  g.userData.anim = (t, moving = true) => {
    wheels.forEach(w => (w.rotation.y = moving ? -t * 4 : 0));
    legs.forEach((l, i) => (l.rotation.z = moving ? Math.sin(t * 9 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.45 : 0));
    horse.position.y = moving ? Math.abs(Math.sin(t * 9)) * 0.06 : 0;
  };
  return g;
}

// A heap of eggs (InstancedMesh) sitting in a cart bed; returns the mesh
export function eggHeap(parent, n, [x, y, z], spread = [1.3, 0.7], seed = 3, color = 0xf3ead8) {
  const geo = new THREE.SphereGeometry(0.16, 10, 8); geo.scale(1, 1.3, 1);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), n);
  m.castShadow = true; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed), b = hash(seed, i * 3 + 1), lay = Math.floor(i / (n / 4));
    const sx = (a - 0.5) * 2 * spread[0] * (1 - lay * 0.2), sz = (b - 0.5) * 2 * spread[1] * (1 - lay * 0.2);
    q.setFromEuler(new THREE.Euler(hash(i, 9) * 3, hash(i, 11) * 3, Math.PI / 2 + hash(i, 5)));
    M.compose(new THREE.Vector3(x + sx, y + lay * 0.2, z + sz), q, new THREE.Vector3(1, 1, 1)); m.setMatrixAt(i, M);
    c.setHex(color).multiplyScalar(0.9 + hash(i, 21) * 0.12); if (hash(i, 23) < 0.35) c.setHex(0xdcbf99); m.setColorAt(i, c);
  }
  parent.add(m); return m;
}

// Arch bay outline (local x across span, y up), extruded along z (bridge width)
export function bayGeometry(B, a, spring, rise, deck, width, bottom = -3) {
  const sh = new THREE.Shape(), h = B / 2;
  sh.moveTo(-h, bottom); sh.lineTo(-h, deck); sh.lineTo(h, deck); sh.lineTo(h, bottom); sh.lineTo(a, bottom); sh.lineTo(a, spring);
  const R = (a * a + rise * rise) / (2 * rise), cy = spring + rise - R, th0 = Math.atan2(spring - cy, a);
  const n = 20;
  for (let i = 1; i < n; i++) { const th = th0 + (Math.PI - 2 * th0) * i / n; sh.lineTo(R * Math.cos(th), cy + R * Math.sin(th)); }
  sh.lineTo(-a, spring); sh.lineTo(-a, bottom); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: false }); g.translate(0, 0, -width / 2);
  return { geo: g, R, cy, th0 };
}
