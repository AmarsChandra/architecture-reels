// Elbphilharmonie helpers: follow-camera shots (copied from copenhill/lib.js), massing constants,
// the wavy crown geometry, ships, port cranes, springs and the printed-dot texture.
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

// Massing (metres). Long axis = x (west tip at x = -L/2), river to the south (+z).
export const B = { L: 110, W: 36, HB: 37, HP: 41, FLAT: 84 };
const KU = [0, 0.08, 0.3, 0.5, 0.72, 0.9, 1], KH = [104, 110, 88, 100, 80, 92, 86];
export function waveH(x, z) {
  const u = Math.min(1, Math.max(0, (x + B.L / 2) / B.L));
  let i = 0; while (i < KU.length - 2 && u > KU[i + 1]) i++;
  const k = (u - KU[i]) / (KU[i + 1] - KU[i]), c = (1 - Math.cos(Math.PI * k)) / 2;
  return KH[i] + (KH[i + 1] - KH[i]) * c + 2.2 * Math.sin(z * 0.13 + u * 7) - 1.2 * Math.abs(z) / (B.W / 2);
}

// Prism crown: top surface follows roof(x, z), vertical sides down to B.HP. Returns {mesh, setRoof(fn)}.
export function crownMesh(material, NX = 44, NZ = 12) {
  const X = [], Z = [], T = [];
  const v = (x, z, top) => { X.push(x); Z.push(z); T.push(top); };
  const xs = i => -B.L / 2 + i * B.L / NX, zs = j => -B.W / 2 + j * B.W / NZ;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const x0 = xs(i), x1 = xs(i + 1), z0 = zs(j), z1 = zs(j + 1);
    v(x0, z0, 1); v(x0, z1, 1); v(x1, z0, 1); v(x1, z0, 1); v(x0, z1, 1); v(x1, z1, 1);
  }
  const side = (ax, az, bx, bz) => { v(ax, az, 0); v(bx, bz, 0); v(bx, bz, 1); v(ax, az, 0); v(bx, bz, 1); v(ax, az, 1); };
  for (let i = 0; i < NX; i++) { side(xs(i), B.W / 2, xs(i + 1), B.W / 2); side(xs(i + 1), -B.W / 2, xs(i), -B.W / 2); }
  for (let j = 0; j < NZ; j++) { side(B.L / 2, zs(j + 1), B.L / 2, zs(j)); side(-B.L / 2, zs(j), -B.L / 2, zs(j + 1)); }
  const pos = new Float32Array(X.length * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = mesh.receiveShadow = true;
  const setRoof = fn => {
    for (let n = 0; n < X.length; n++) { pos[3 * n] = X[n]; pos[3 * n + 1] = T[n] ? fn(X[n], Z[n]) : B.HP; pos[3 * n + 2] = Z[n]; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
  };
  return { mesh, setRoof };
}

// Printed dot pattern (grey + chrome dots on clear glass)
export function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = (x + y) % 2 ? '#5d636c' : '#f4f8fb';
    g.beginPath(); g.arc(8 + x * 16, 8 + y * 16, 5.2, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Container ship, bow at +x. userData.horn = local horn position.
export function containerShip(kit, parent, rng) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [100, 7, 16], 0x2b3a55, [0, -4, 0]);
  kit.box(g, [100.3, 1.4, 16.3], 0xb8352b, [0, -2.2, 0]);
  const bow = kit.box(g, [10, 7, 10], 0x2b3a55, [50, -4, 0]); bow.rotation.y = Math.PI / 4; bow.scale.set(0.8, 1, 0.8);
  kit.box(g, [10, 15, 15], 0xf2efe8, [-40, 3, 0]);
  kit.box(g, [10.3, 1.6, 15.3], 0x2d3a46, [-40, 15, 0]);
  kit.box(g, [12, 0.8, 18], 0xf2efe8, [-40, 17.6, 0]);
  kit.box(g, [4, 6, 4], 0xe8402f, [-46, 18, 0]);
  const horn = new THREE.Group(); horn.position.set(-37, 18.4, 0); g.add(horn);
  kit.box(horn, [0.6, 1.4, 0.6], 0x555b61, [0, 0, 0]);
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 10, 1, true), kit.mat(0xd8b44a, { metalness: 0.4, roughness: 0.4 }));
  bell.rotation.z = Math.PI / 2; bell.position.set(0.5, 1.4, 0); horn.add(bell);
  const cols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xffffff, 0x3a3f47, 0xd9734e];
  for (let bx = -30; bx <= 42; bx += 6.6) for (let r = -2; r <= 2; r++) {
    const h = 2 + Math.floor(rng() * 3);
    for (let s = 0; s < h; s++) kit.box(g, [6.2, 2.5, 2.9], cols[Math.floor(rng() * cols.length)], [bx, 3 + s * 2.6, r * 3.05]);
  }
  g.userData.horn = new THREE.Vector3(-36.5, 20.4, 0);
  return g;
}

export function tug(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [14, 3, 5.4], 0x1f2833, [0, -1.6, 0]);
  kit.box(g, [14.2, 0.8, 5.6], 0xe8402f, [0, 1.0, 0]);
  kit.box(g, [5, 3.4, 4], 0xf6f2e8, [-1, 1.8, 0]);
  kit.box(g, [5.2, 0.9, 4.2], 0x2d3a46, [-1, 4.0, 0]);
  kit.box(g, [1.4, 3, 1.4], 0x222222, [-3.4, 4.6, 0]);
  const wake = kit.box(g, [26, 0.05, 4.4], 0xe8f4fa, [-20, 0.7, 0]); wake.castShadow = false;
  return g;
}

export function ferry(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [26, 2.6, 7], 0x1d4d3a, [0, -1.2, 0]);
  kit.box(g, [22, 2.6, 6.6], 0xf6f2e8, [0, 1.4, 0]);
  kit.box(g, [22.2, 0.9, 6.8], 0x2d3a46, [0, 2.4, 0]);
  kit.box(g, [6, 2, 5], 0xf6f2e8, [5, 4, 0]);
  kit.box(g, [2, 2.4, 2], 0x2f7d4f, [-2, 4, 0]);
  const wake = kit.box(g, [30, 0.05, 6], 0xe8f4fa, [-26, 0.7, 0]); wake.castShadow = false;
  return g;
}

// Ship-to-shore gantry crane (boom along z, toward the water)
export function gantry(kit, parent, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const c = 0x3f7fc4;
  for (const dx of [-7, 7]) for (const dz of [-8, 8]) kit.box(g, [1.6, 40, 1.6], c, [dx, 0, dz]);
  kit.box(g, [16, 3, 20], c, [0, 38, 0]);
  kit.box(g, [3, 2.4, 70], c, [0, 42, -18]);
  kit.box(g, [6, 4, 6], 0xf6f2e8, [0, 34, -30]);
  return g;
}

// Coil spring: stack of tori, scale.y squashes it. Base at y = 0, height ~ h.
export function spring(kit, parent, [x, y, z], h = 4, material) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const geo = new THREE.TorusGeometry(0.75, 0.16, 6, 14);
  for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(geo, material); m.rotation.x = Math.PI / 2 + (k % 2 ? 0.18 : -0.18); m.position.y = 0.3 + k * (h - 0.6) / 5; g.add(m); }
  return g;
}
