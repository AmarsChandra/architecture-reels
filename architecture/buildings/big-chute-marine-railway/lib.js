// Big Chute helpers: track profile, rocky Shield terrain, pines, boats, HUD placement, follow shots.
// 1 unit = 1 m. Railway runs along +X from the lower water (y = 0, x < -10) over a crest to the upper water (y = 18, x > ~210).
import * as THREE from 'three';

export const LOW = 0, UP = 18;
export const L = 22, HALF = 11;          // carriage length (wheelbase)
export const CW = 11;                    // carriage width
export const ZIN = 3.4, ZOUT = 7.6;      // inner (front-wheel) rails, outer (rear-wheel) rails
export const LEG = 1.2;                  // deck height above rail contact
export const ROADX = 125, ROADW = 8;
export const GORGEZ = -95;               // natural rapids, well away from the railway

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// ground track profile (inner rails)
const PTS = [[-400, -9], [-80, -9], [-10, 0], [100, 24], [150, 24], [247, 14.3], [330, 8], [700, 8]];
function lin(x) {
  if (x <= PTS[0][0]) return PTS[0][1];
  for (let i = 0; i < PTS.length - 1; i++) { const [x0, y0] = PTS[i], [x1, y1] = PTS[i + 1]; if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  return PTS[PTS.length - 1][1];
}
const G0 = -420, GS = 0.5, GN = 2600, GT = new Float32Array(GN);
for (let i = 0; i < GN; i++) { let s = 0, n = 0; for (let k = -16; k <= 16; k++) { s += lin(G0 + i * GS + k * 0.5); n++; } GT[i] = s / n; }
export function g(x) { const f = clamp((x - G0) / GS, 0, GN - 1.001), i = Math.floor(f), k = f - i; return GT[i] * (1 - k) + GT[i + 1] * k; }
// outer (rear-wheel) rail: stepped up on the climb so the deck stays level
export const yR = x => Math.max(g(x), g(x + L));
// carriage pose for centre xc: {deck, pitch}
export function pose(xc) {
  const yf = g(xc + HALF) + LEG, yr = yR(xc - HALF) + LEG;
  return { deck: (yf + yr) / 2, pitch: Math.atan2(yf - yr, L) };
}
// first x where the ground track dips below the upper water
export const UPX = (() => { for (let x = 150; x < 400; x += 0.25) if (g(x) < UP) return x; return 210; })();

// ---- terrain ----
const noise = (x, z) => 1.4 * Math.sin(x * 0.071 + z * 0.052) + 1.0 * Math.sin(z * 0.13 - x * 0.043) + 0.6 * Math.sin(x * 0.23 + z * 0.19) + 0.4 * Math.sin(x * 0.41 - z * 0.37);
export function gorgeY(x) { // rapids surface along the natural chute
  return UP * sm(-30, 230, x) + 0.8 * Math.sin(x * 0.12) * sm(-20, 0, x) * (1 - sm(200, 230, x));
}
export function height(x, z) {
  const az = Math.abs(z);
  let base = g(x) - 0.35;                              // rail bed
  const wild = g(x) + 1.2 + noise(x, z) * 1.6 + 3 * sm(30, 140, az) * (0.6 + 0.4 * Math.sin(x * 0.03 + z * 0.02));
  let y = az < 11 ? base : az < 22 ? base + (wild - base) * sm(11, 22, az) : wild;
  // road strip across the crest
  const dr = Math.abs(x - ROADX); if (dr < ROADW / 2 + 3) y = y + (24 - 0.05 - y) * (1 - sm(ROADW / 2, ROADW / 2 + 3, dr));
  // natural gorge
  const dz = Math.abs(z - GORGEZ); if (dz < 26) { const bed = gorgeY(x) - 1.5; const k = sm(9, 26, dz); y = Math.min(y, bed + (y - bed) * k + 0 * k); if (dz < 9) y = bed; }
  return y;
}

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0x9a8a82, 0x8a7d78, 0xa8968c, 0x7d7470].map(h => new THREE.Color(h));
const GREEN = [0x5f8a46, 0x55803f, 0x6a9450, 0x4e7838].map(h => new THREE.Color(h));
const BED = [0x8d8070, 0x84786a].map(h => new THREE.Color(h));
export function terrain(parent, X0 = -900, X1 = 1100, Z0 = -900, Z1 = 900) {
  const xs = [], zs = [];
  for (let x = X0; x <= X1;) { xs.push(x); const ax = x; x += (ax > -160 && ax < 340) ? 3 : 14; }
  for (let z = Z0; z <= Z1;) { zs.push(z); z += Math.abs(z) < 140 ? 3 : 14; }
  const nx = xs.length, nz = zs.length, pos = [];
  const P = (i, j) => [xs[i], height(xs[i], zs[j]), zs[j]];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1); pos.push(...a, ...c, ...b, ...b, ...c, ...d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const n = geo.attributes.normal, p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) {
    const ny = n.getY(f), x = p.getX(f), z = p.getZ(f), y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
    const hh = hash(Math.floor((x + 3000) / 5), Math.floor((z + 3000) / 5));
    const wl = x > UPX ? UP : LOW;
    if (Math.abs(z) < 10.5 && x > -200 && x < 400) c.copy(BED[Math.floor(hh * 2)]);
    else if (y < wl + 1.2 || ny < 0.86 || hh > 0.72) c.copy(ROCK[Math.floor(hh * 4) % 4]);
    else c.copy(GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// Instanced pines: [x,y,z,s]; top ~ y + 9*s
export const PINE_TOP = 9;
export function pines(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.25, 2.4, 5).translate(0, 1.2, 0), new THREE.MeshStandardMaterial({ color: 0x5e4632, roughness: 0.9 }), n);
  const geo = new THREE.ConeGeometry(1.9, 4.2, 7).translate(0, 4.0, 0);
  const g2 = new THREE.ConeGeometry(1.4, 3.4, 7).translate(0, 6.2, 0);
  const crown = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const crown2 = new THREE.InstancedMesh(g2, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x2f5a34, 0x3a6a3a, 0x284f2e, 0x45753f, 0x335f38];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % 6.28, 0); Q.setFromEuler(E); S.set(s, s * (0.9 + (i % 4) * 0.12), s); Pv.set(x, y - 0.3, z);
    M.compose(Pv, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown2.setMatrixAt(i, M);
    c.setHex(TONES[i % 5]); crown.setColorAt(i, c); crown2.setColorAt(i, c.offsetHSL(0, 0, 0.03));
  });
  [trunk, crown, crown2].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return [trunk, crown, crown2];
}

// Pleasure boat; length ~ 7*s along local X, bow at +X. Returns group with .userData.hull bottom at local y = -0.9*s
export function boat(kit, parent, color = 0xffffff, kind = 0, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const hullM = kit.mat(color);
  kit.box(g, [5.6, 1.1, 2.4], 0, [-0.3, -0.9, 0], { material: hullM });
  const bow = kit.box(g, [1.7, 1.1, 1.7], 0, [2.4, -0.9, 0], { material: hullM }); bow.rotation.y = Math.PI / 4;
  kit.box(g, [6.0, 0.16, 2.5], 0x2d3a46, [-0.2, 0.18, 0]);
  if (kind === 0) { kit.box(g, [2.4, 1.2, 1.9], 0xf4f4f0, [-0.6, 0.3, 0]); kit.box(g, [2.45, 0.4, 1.95], 0x3b5266, [-0.6, 0.9, 0]); }
  else if (kind === 1) { const w = kit.box(g, [0.15, 0.7, 2.0], 0x9fc7de, [0.7, 0.3, 0]); w.rotation.z = -0.4; kit.box(g, [1.0, 0.5, 0.9], 0xeeeeee, [-1.4, 0.3, 0.4]); }
  else { kit.box(g, [3.2, 1.3, 2.0], 0xf4f4f0, [-0.8, 0.3, 0]); kit.box(g, [3.25, 0.45, 2.05], 0x3b5266, [-0.8, 0.95, 0]); kit.box(g, [1.8, 0.9, 1.7], 0xf4f4f0, [-1.2, 1.6, 0]); }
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

// Screen-anchored overlay: nx, ny in units of the horizontal half-width at distance `dist`; hFrac = height / frame width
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
  const m = new THREE.Mesh(BEAM, material), a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), Ln = d.length();
  m.position.copy(a); m.quaternion.setFromUnitVectors(_UP, d.normalize()); m.scale.set(w, Ln, h); m.castShadow = true; m.receiveShadow = true;
  m.userData.len = Ln; parent.add(m); return m;
}
// Instanced beams: list of [A,B,w,h]; returns InstancedMesh
export function beams(parent, list, material) {
  const im = new THREE.InstancedMesh(BEAM, material, Math.max(1, list.length)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  list.forEach(([A, B, w, h], i) => { const a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), Ln = d.length(); Q.setFromUnitVectors(_UP, d.normalize()); S.set(w, Ln, h ?? w); M.compose(a, Q, S); im.setMatrixAt(i, M); });
  im.count = list.length; im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}
