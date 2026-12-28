// Golconda Fort helpers: follow-camera shots with a post hook, screen-space overlays, instancing
// (withFollow / screenPlace / toScreen / inst copied from isfahan-pigeon-towers/lib.js), terrain, elephant.
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox in -1..1 (fraction of half width), oy in -1.78..1.78, frac = height / frame width.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y]; }

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// ---------- terrain: one granite hill ----------
export const HILL = { R: 95, H: 58 };
export function hillH(x, z) {
  const r = Math.hypot(x, z), k = Math.max(0, 1 - r / HILL.R);
  if (k <= 0) return 0;
  let h = HILL.H * Math.pow(k, 1.4);
  h += k * (2.2 * Math.sin(x * 0.13) * Math.cos(z * 0.11) + 1.3 * Math.sin(x * 0.31 + z * 0.27));
  return Math.min(h, HILL.H * 0.9);
}
export function terrainMesh(size = 240, seg = 120) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, cols = [];
  const ground = new THREE.Color(0xcdb68c), rock = new THREE.Color(0xa59a8f), rock2 = new THREE.Color(0xb7a18f), scrub = new THREE.Color(0x9aa064), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = hillH(x, z); p.setY(i, h);
    const n = (Math.sin(x * 0.7) * Math.cos(z * 0.9) + 1) / 2;
    if (h < 0.05) c.copy(ground).lerp(scrub, 0.25 * n);
    else c.copy(n > 0.5 ? rock : rock2).lerp(scrub, h < 8 ? 0.35 * (1 - h / 8) : 0.12 * n);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  const tex = speckTex('#c8c0b4', ['#8f857a', '#6f665e', '#e4dccd', '#7d8a4a', '#a3978a'], { n: 700, rmin: 3, rmax: 12, seed: 4 }); tex.repeat.set(size / 10, size / 10);
  const m = new THREE.Mesh(g.toNonIndexed(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, map: tex }));
  m.geometry.computeVertexNormals(); m.receiveShadow = true; m.castShadow = true;
  return m;
}

// Point to polyline distance (xz)
export function distToPoly(x, z, P) {
  let best = 1e9;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k));
  }
  return best;
}

// Elephant facing +z, ~3 m tall. userData.walk(t, on)
export function elephant(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const skin = kit.mat(0x8f8a90), dark = kit.mat(0x6f6a70), ivory = kit.mat(0xf3ead6), cloth = kit.mat(0xe0a23a), cloth2 = kit.mat(0x3f6fb0);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), skin); body.scale.set(1.25, 1.15, 1.9); body.position.y = 2.15; body.castShadow = true; g.add(body);
  const head = new THREE.Group(); head.position.set(0, 2.7, 1.85); g.add(head);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), skin); hd.castShadow = true; head.add(hd);
  for (const s of [1, -1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 1.0), dark); ear.position.set(0.85 * s, 0, -0.25); ear.rotation.y = 0.5 * s; ear.castShadow = true; head.add(ear);
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.9, 8), ivory); tusk.position.set(0.3 * s, -0.6, 0.75); tusk.rotation.x = 1.9; head.add(tusk);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), kit.mat(0x111111)); eye.position.set(0.55 * s, 0.2, 0.55); head.add(eye);
  }
  const trunk = []; let prev = head;
  for (let k = 0; k < 6; k++) {
    const seg = new THREE.Group(); seg.position.set(0, k === 0 ? -0.3 : -0.38, k === 0 ? 0.7 : 0); prev.add(seg);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.26 - k * 0.03, 0.28 - k * 0.03, 0.42, 8), skin); m.position.y = -0.19; m.castShadow = true; seg.add(m);
    trunk.push(seg); prev = seg;
  }
  const legs = [];
  for (const [x, z] of [[0.7, 1.1], [-0.7, 1.1], [0.7, -1.1], [-0.7, -1.1]]) {
    const l = new THREE.Group(); l.position.set(x, 1.7, z); g.add(l);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 1.7, 10), skin); m.position.y = -0.85; m.castShadow = true; l.add(m);
    legs.push(l);
  }
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 2.0), cloth); blanket.position.set(0, 3.25, -0.1); g.add(blanket);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.6, 0.1), cloth2); trim.position.set(0, 2.95, 0.9); g.add(trim);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), dark); tail.position.set(0, 2.0, -2.0); tail.rotation.x = 0.3; g.add(tail);
  g.userData = {
    head, trunk, legs,
    walk(t, on = true, sp = 5) {
      legs.forEach((l, k) => (l.rotation.x = on ? Math.sin(t * sp + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.35 : 0));
      trunk.forEach((s, k) => (s.rotation.x = 0.12 + Math.sin(t * 2.2 - k * 0.5) * 0.12));
    },
  };
  return g;
}

// ---------- textures (stoneTex / speckTex adapted from carcassonne/lib.js) ----------
const rnd = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
export function stoneTex(base, seed = 3, rows = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rnd(seed), bh = 256 / rows, bw = bh * 1.6;
  g.fillStyle = '#6a5e50'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < rows; row++) for (let b = -1; b < 256 / bw + 1; b++) {
    const x = b * bw + (row % 2 ? bw / 2 : 0), y = row * bh, v = (r() - 0.5) * 44;
    g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.9 | 0})`; g.fillRect(x + 4, y + 4, bw - 8, bh - 8);
    for (let s = 0; s < 5; s++) { g.fillStyle = `rgba(80,70,60,${0.1 + r() * 0.15})`; g.fillRect(x + 6 + r() * (bw - 20), y + 6 + r() * (bh - 20), 3 + r() * 8, 2 + r() * 5); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export function speckTex(base, cols, { n = 600, rmin = 4, rmax = 16, seed = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < n; k++) {
    const x = r() * 256, y = r() * 256, rad = rmin + r() * (rmax - rmin); g.fillStyle = cols[k % cols.length];
    for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rad, rad * 0.7, r() * 3, 0, 6.3); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
