// Montreal Olympic Stadium helpers: follow-camera shots (copied from copenhill/lib.js), tower spine maths,
// unit-rod placement for live cables, elliptical lathe shells and an umbrella prop.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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

// Stadium: ellipse semi-axes (x = long axis), roof opening and field as fractions of the outer ellipse.
export const ST = { A: 105, B: 85, open: 0.6, field: 0.5, rim: 46 };
export const ell = (f, th, y = 0) => new THREE.Vector3(ST.A * f * Math.cos(th), y, ST.B * f * Math.sin(th));

// Tower spine in tower-local coords (origin = foot, leans toward +x). s in 0..1.
export const TW = { H: 150, run: 150, base: [-140, 0, 0] };
export const spine = s => new THREE.Vector3(TW.run * (s - 0.15 * s * s), TW.H * s, 0);
export const tangent = s => new THREE.Vector3(TW.run * (1 - 0.3 * s), TW.H, 0).normalize();
export const normal = s => { const T = tangent(s); return new THREE.Vector3(-T.y, T.x, 0); }; // points up/back (the funicular side)
export const thick = s => 24 - 10 * s;
export const width = s => 30 - 12 * s;

// unit cylinder along +y (for cables that are re-posed every frame)
const _up = new THREE.Vector3(0, 1, 0);
export const unitRodGeo = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 6); g.translate(0, 0.5, 0); return g; })();
export function setSeg(m, A, B, r) {
  const len = A.distanceTo(B);
  m.position.copy(A); m.quaternion.setFromUnitVectors(_up, B.clone().sub(A).normalize()); m.scale.set(r, Math.max(1e-3, len), r);
}

// Elliptical lathe shell from a (f, y) profile
export function shell(profile, material, segs = 68) {
  const g = new THREE.LatheGeometry(profile.map(([f, y]) => new THREE.Vector2(f, y)), segs);
  const m = new THREE.Mesh(g, material); m.scale.set(ST.A, 1, ST.B); m.castShadow = true; m.receiveShadow = true; return m;
}

// Elliptical fan sector (roof piece) between angles a0..a1, centre raised by `dome`
export function sectorGeo(a0, a1, f, dome = 0, n = 8) {
  const pos = [];
  for (let k = 0; k < n; k++) {
    const t0 = a0 + (a1 - a0) * k / n, t1 = a0 + (a1 - a0) * (k + 1) / n;
    pos.push(0, dome, 0, ST.A * f * Math.cos(t1), 0, ST.B * f * Math.sin(t1), ST.A * f * Math.cos(t0), 0, ST.B * f * Math.sin(t0));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

// Giant umbrella prop: returns {group, set(k)} with k = 0 closed .. 1 open
export function umbrella(kit, parent, R = 50, H = 62, color = 0xff6b3d) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.6, H, 1.6], 0x3a3f47, [0, 0, 0]);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(3, 0.8, 8, 16, Math.PI), kit.mat(0x3a3f47)); hook.position.set(3, 0.5, 0); hook.rotation.z = Math.PI; g.add(hook);
  const can = new THREE.Group(); can.position.y = H; g.add(can);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(R, 16, 12, 1, true), kit.mat(color, { unique: true }));
  cone.material.side = THREE.DoubleSide; cone.castShadow = true; cone.position.y = -8 + 8; can.add(cone);
  const ribs = [];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, rib = new THREE.Mesh(new THREE.BoxGeometry(R + 1, 0.8, 0.8), kit.mat(0xf4f1ea));
    rib.geometry.translate((R + 1) / 2, 0, 0); rib.position.y = 8; rib.rotation.y = -a; can.add(rib); ribs.push({ rib, a });
  }
  return {
    group: g,
    set(k) {
      const sc = 0.12 + 0.88 * k; cone.scale.set(sc, 1 + 2.2 * (1 - k), sc); cone.position.y = -8 * (1 + 2.2 * (1 - k)) + 8;
      const tilt = Math.atan2(16 * (1 + 2.2 * (1 - k)), R * sc);
      ribs.forEach(({ rib, a }) => { rib.rotation.set(0, -a, 0); rib.rotateZ(-tilt); rib.scale.x = Math.hypot(R * sc, 16 * (1 + 2.2 * (1 - k))) / (R + 1); });
    },
  };
}

// ---------- canvas textures (surface detail = on-screen motion) ----------
export function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// precast concrete panels with joints and window slots
export const towerTex = (base, line, win) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.fillStyle = line; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 6); for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 4, h);
  g.fillStyle = win; for (let y = 22; y < h; y += 64) for (let x = 12; x < w; x += 32) g.fillRect(x, y, 14, 20);
});
// stadium shell panels (lathe u = around, v = up the profile)
export const shellTex = () => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#e6e0d4'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#b9b1a3'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 4); g.fillRect(0, 0, 5, h); g.fillRect(64, 0, 3, h);
  g.fillStyle = '#6d7f8f'; for (let y = 12; y < h; y += 64) g.fillRect(16, y, 40, 8);
}, 68, 3);
// seats: rows of multicoloured specks
export const seatTex = () => canvasTex(256, 256, (g, w, h) => {
  const cols = ['#e8b24a', '#4f8fd6', '#e86a5c', '#6cc3a0', '#9b7fd1', '#f4f1ea'];
  g.fillStyle = '#3f5a78'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) { g.fillStyle = '#2b3d52'; g.fillRect(0, y, w, 4); for (let x = 0; x < w; x += 8) { g.fillStyle = cols[Math.floor(hash(x * 7 + y) * cols.length)]; g.fillRect(x + 1, y + 6, 6, 8); } }
}, 40, 2);
export const fieldTex = () => canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#6fae5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#5f9d4c'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#f4f1ea'; g.fillRect(w / 2 - 1, 0, 2, h); }, 8, 1);
export const pavingTex = (rep) => canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#d9d4cb'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4bdb1'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); g.fillStyle = '#cfc8bc'; g.fillRect(32, 32, 32, 32); }, rep, rep);
export const windowTex = (base) => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 20) { g.fillStyle = hash(x + y * 3) > 0.75 ? '#9fc3dc' : '#5d7387'; g.fillRect(x, y, 12, 9); }
});
