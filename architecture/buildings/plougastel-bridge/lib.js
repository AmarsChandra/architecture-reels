// Plougastel Bridge helpers: tidal estuary with rocky wooded banks, beams, HUD placement, follow shots.
// 1 unit = 1 m. Bridge along X, estuary (water flow) along Z. Mean water y = 0, tide +-3.5.
import * as THREE from 'three';

export const SPAN = 186, HALF = 93;           // arch span, half span
export const XC = [-186, 0, 186];             // span centres
export const XP = [-279, -93, 93, 279];       // springing piers
export const YS = 6, RISE = 30;               // springing level, intrados rise
export const XE = 444;                        // deck ends (888 m)
export const YD0 = 40, YD1 = 47;              // lower (rail) deck floor, road level
export const TIDE = 3.5;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
// intrados over a span centred at xc
export const yI = (dx) => YS + RISE * (1 - (dx / HALF) ** 2);
export const dep = (dx) => 4.2 + 1.6 * (dx / HALF) ** 2;

export const shore = z => 318 + 22 * Math.sin(z / 95) + 10 * Math.sin(z / 37 + 1);     // |x| where bank meets mean water
const noise = (x, z) => 1.6 * Math.sin(x * 0.07 + z * 0.05) + 1.1 * Math.sin(z * 0.13 - x * 0.04) + 0.7 * Math.sin(x * 0.23 + z * 0.19);
export function height(x, z) {
  const a = Math.abs(x) - shore(z) * (x < 0 ? 1.0 : 0.985);
  let y;
  if (a < -70) y = -16;
  else if (a < 0) y = -16 + 14.5 * sm(-70, 0, a);          // bed up to mud flats
  else if (a < 30) y = -1.5 + 3.5 * (a / 30);             // mud / rocks
  else if (a < 150) y = 2 + 49 * sm(30, 150, a);          // bank
  else y = 51 + 10 * sm(150, 700, a);
  return y + noise(x, z) * (a > -20 ? 1 : 0.3);
}

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0x80796f, 0x6f685f, 0x8d8579].map(h => new THREE.Color(h));
const MUD = [0x7d6a52, 0x74624b, 0x86735a].map(h => new THREE.Color(h));
const SAND = [0xcdbb93, 0xc4b189].map(h => new THREE.Color(h));
const GREEN = [0x6e9a4e, 0x628c45, 0x79a656, 0x5a8340].map(h => new THREE.Color(h));
function axis(lim, bands) {
  const out = new Set();
  for (const s of [-1, 1]) { let v = 0; while (v <= lim) { out.add(s * v); const st = bands.find(b => v < b[0])?.[1] ?? bands[bands.length - 1][1]; v += st; } }
  return [...out].sort((a, b) => a - b);
}
export function terrain(parent) {
  const xs = axis(2400, [[560, 5], [1000, 16], [1e9, 60]]), zs = axis(2400, [[400, 6], [900, 18], [1e9, 60]]);
  const nx = xs.length, nz = zs.length, pos = [];
  const P = (i, j) => [xs[i], height(xs[i], zs[j]), zs[j]];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1);
    pos.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) {
    const ny = n.getY(f), y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
    const x = p.getX(f), z = p.getZ(f), hh = hash(Math.floor((x + 3000) / 7), Math.floor((z + 3000) / 7));
    if (y < 1.5) c.copy(MUD[Math.floor(hh * 3)]);
    else if (y < 4) c.copy(hh > 0.5 ? ROCK[Math.floor(hh * 3) % 3] : SAND[Math.floor(hh * 2)]);
    else if (ny < 0.8) c.copy(ROCK[Math.floor(hh * 3)]);
    else c.copy(GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// Instanced round trees: [x,y,z,s]; top ~ y + 6*s
export const TREE_TOP = 6;
export function trees(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.26, 2, 5).translate(0, 1, 0), new THREE.MeshStandardMaterial({ color: 0x6b5038, roughness: 0.9 }), n);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6, 0).translate(0, 3.6, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x3f6e38, 0x4a7c3e, 0x355f32, 0x5a8a44, 0x2f5a30];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % 6.28, 0); Q.setFromEuler(E); S.set(s, s * (0.9 + (i % 4) * 0.1), s); Pv.set(x, y - 0.3, z);
    M.compose(Pv, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown.setColorAt(i, c.setHex(TONES[i % 5]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
}

// Small boat (hull + cabin or mast); length ~ 7*s along local X
export function boat(kit, parent, color = 0xffffff, sail = false, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [6, 1.0, 2.2], color, [0, -0.4, 0]);
  kit.box(g, [1.6, 0.9, 1.6], color, [3.4, -0.35, 0]).rotation.y = Math.PI / 4;
  kit.box(g, [6.1, 0.18, 2.3], 0x2d3a46, [0, 0.55, 0]);
  if (sail) {
    kit.box(g, [0.15, 7, 0.15], 0x5a4a3a, [0.5, 0.6, 0]);
    const sl = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.6, 1.2, 0), new THREE.Vector3(0.6, 7.4, 0), new THREE.Vector3(-2.6, 1.2, 0)]), kit.mat(0xf6f1e6));
    sl.material.side = THREE.DoubleSide; sl.geometry.computeVertexNormals(); g.add(sl);
  } else kit.box(g, [2, 1.3, 1.6], 0xeeeeee, [-0.8, 0.6, 0]);
  g.scale.setScalar(s); return g;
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

// Screen-anchored overlay: nx, ny in units of the horizontal half-width at distance `dist`
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(cam, sprite, nx, ny, hFrac, k = 1, dist = 20) {
  cam.updateMatrixWorld(); cam.getWorldDirection(_f);
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
  sprite.position.copy(cam.position).addScaledVector(_f, dist).addScaledVector(_r, nx * th).addScaledVector(_u, ny * th);
  const b = sprite.userData.hudBase || (sprite.userData.hudBase = sprite.scale.clone().divideScalar(sprite.scale.y));
  const s = Math.max(0.001, hFrac * 2 * th * k);
  sprite.scale.copy(b).multiplyScalar(s); sprite.visible = k > 0.001;
}
const _UP = new THREE.Vector3(0, 1, 0), BEAM = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export function beam(parent, A, B, w, material, h = w) {
  const m = new THREE.Mesh(BEAM, material), a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), L = d.length();
  m.position.copy(a); m.quaternion.setFromUnitVectors(_UP, d.normalize()); m.scale.set(w, L, h); m.castShadow = true; m.receiveShadow = true;
  m.userData.len = L; parent.add(m); return m;
}
// Instanced beams: list of [A,B,w]; returns InstancedMesh
export function beams(parent, list, material) {
  const im = new THREE.InstancedMesh(BEAM, material, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  list.forEach(([A, B, w, h], i) => { const a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), L = d.length(); Q.setFromUnitVectors(_UP, d.normalize()); S.set(w, L, h ?? w); M.compose(a, Q, S); im.setMatrixAt(i, M); });
  im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}
