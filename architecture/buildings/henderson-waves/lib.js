// Henderson Waves helpers: hill terrain, forest, wave geometry, people with arms, follow shots.
// 1 unit = 1 m. Henderson Road runs along z at x = 0 (y = 0). The deck sits at y = 36 and spans x = -137..137 (274 m).
import * as THREE from 'three';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const smax = (a, b, k = 6) => { const m = Math.max(a, b); return m + k * Math.log(Math.exp((a - m) / k) + Math.exp((b - m) / k)); };

export const DECK_Y = 36, X0 = -137, X1 = 137, HW = 4;            // deck top, ends, half width
export const SEG = [30, 36, 42, 57, 42, 36, 31];                    // seven waves, 274 m in all
export const AMP = [3.6, 4.2, 4.8, 6, 4.8, 4.2, 3.6];               // wave height above / below the deck
export const SEG_X = []; { let x = X0; for (const L of SEG) { SEG_X.push(x); x += L; } }
export const ALCOVE_X = SEG.map((L, k) => SEG_X[k] + 0.25 * L);      // crest of each curl (bench here)
export const DIP_X = SEG.map((L, k) => SEG_X[k] + 0.75 * L);
export const PYLON_X = SEG_X.slice(1);                                // concrete pylons at the wave joints

export function waveAt(x) {
  let k = 0; while (k < 6 && x >= SEG_X[k + 1]) k++;
  const s = clamp((x - SEG_X[k]) / SEG[k]);
  return { k, s, a: AMP[k] * Math.sin(2 * Math.PI * s) };
}

// rib cross-section (in the y-z plane, relative to the deck centre line at deck top)
// a > 0: an open curl rising from the -z edge over the deck; a < 0: a cradle under the deck
export function ribPoints(a, n = 14) {
  const pts = [];
  if (a >= 0) {
    const ry = Math.max(0.6, a), th1 = 0.62;
    for (let i = 0; i <= n; i++) { const th = Math.PI - (Math.PI - th1) * i / n; pts.push(new THREE.Vector3(0, ry * Math.sin(th), (HW + 0.45) * Math.cos(th))); }
  } else {
    const ry = -a + 0.7;
    for (let i = 0; i <= n; i++) { const th = Math.PI + Math.PI * i / n; pts.push(new THREE.Vector3(0, ry * Math.sin(th) * 1 - 0.0, (HW + 0.45) * Math.cos(th))); }
  }
  return pts;
}

// One merged geometry for every rib + longitudinal lines. Each rib group remembers its x so it can grow in.
export function ribs(kit, parent, material, spacing = 1.45) {
  const list = [];
  for (let x = X0 + 0.6; x < X1 - 0.4; x += spacing) {
    const { a } = waveAt(x);
    if (Math.abs(a) < 0.35) continue;
    const pts = ribPoints(a);
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.11, 5, false);
    const m = new THREE.Mesh(geo, material); m.castShadow = true; m.position.set(x, DECK_Y, 0);
    parent.add(m); list.push({ m, x, a });
  }
  // longitudinal steel lines through the rib tips and shoulders, per half wave
  const lines = [];
  for (let k = 0; k < 7; k++) for (const half of [0, 1]) {
    for (const f of [0.35, 0.7, 1.0]) {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const s = half * 0.5 + 0.5 * i / 24, x = SEG_X[k] + s * SEG[k], a = AMP[k] * Math.sin(2 * Math.PI * s);
        const P = ribPoints(Math.abs(a) < 0.05 ? (half ? -0.05 : 0.05) : a), j = Math.round(f * (P.length - 1));
        pts.push(new THREE.Vector3(x, DECK_Y + P[j].y, P[j].z));
      }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.09, 5, false);
      const m = new THREE.Mesh(g, material); parent.add(m); lines.push({ m, x: SEG_X[k] + (half * 0.5 + 0.25) * SEG[k] });
    }
  }
  return { list, lines };
}

const noise = (x, z) => 2.4 * Math.sin(x * 0.047 + z * 0.031) + 1.6 * Math.sin(z * 0.071 - x * 0.023) + 1.0 * Math.sin(x * 0.13 + z * 0.11);
export function height(x, z) {
  const ax = Math.abs(x);
  const zf = 1 - 0.5 * sm(140, 420, Math.abs(z));
  let h = 40 * sm(11, 172, ax) * zf;
  // the two hill parks: rounded domes beyond the deck ends
  const d1 = Math.hypot(x + 205, z + 10), d2 = Math.hypot(x - 210, z - 15);
  h = smax(h, 50 - 0.0016 * d1 * d1, 5); h = smax(h, 48 - 0.0016 * d2 * d2, 5);
  h += noise(x, z) * sm(13, 30, ax);
  // keep the ground under the deck clear: a gully a few metres below it, deepening toward the road
  const cz = sm(26, 15, Math.abs(z)), cap = DECK_Y - 3.5 - 7 * sm(126, 100, ax);
  if (ax < 134) h = h + (Math.min(h, cap) - h) * cz * sm(134, 128, ax);
  // level terraces where the bridge meets each hill
  const tz = sm(14, 8, Math.abs(z)), tx = sm(126, 132, ax) * sm(180, 168, ax);
  h = h + (DECK_Y - 0.25 - h) * tz * tx;
  if (ax < 11) h = 0;
  return h;
}

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const GREEN = [0x4f8f45, 0x5a9a4c, 0x447f3e, 0x62a352].map(h => new THREE.Color(h));
const DIRT = new THREE.Color(0xb9a27c), VERGE = new THREE.Color(0x8fbf6a);
export function terrain(parent) {
  const geo = new THREE.PlaneGeometry(1600, 1600, 260, 260); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let f = 0; f < pos.count; f += 3) {
    const x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, z = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    const hh = hash(Math.floor((x + 3000) / 7), Math.floor((z + 3000) / 7));
    c.copy(GREEN[Math.floor(hh * 4)]);
    if (Math.abs(x) < 13) c.copy(VERGE);
    if (Math.abs(z) < 3 && Math.abs(x) > 132 && Math.abs(x) < 200) c.copy(DIRT);     // ridge trail
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; parent.add(m); return m;
}

export function forest(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.32, 3, 5).translate(0, 1.5, 0), new THREE.MeshStandardMaterial({ color: 0x7a5c40, roughness: 0.9 }), n);
  const crownGeo = new THREE.IcosahedronGeometry(1.7, 0).translate(0, 3.6, 0); crownGeo.scale(1.2, 0.85, 1.2);
  const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x3f7f3a, 0x4f9445, 0x2f6c33, 0x5fa24f, 0x6aab55, 0x3a7440];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % (Math.PI * 2), 0); Q.setFromEuler(E); S.set(s, s, s); P.set(x, y - 0.3, z);
    M.compose(P, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown.setColorAt(i, c.setHex(TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { trunk, crown };
}

// Person with arms (faces +x). userData.pose(up 0..1, sit 0..1)
const SHIRTS = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0xf08a4b, 0x3a3f47];
export function personArms(kit, parent, seed = 0) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const shirt = SHIRTS[seed % SHIRTS.length];
  kit.box(inner, [0.32, 0.8, 0.26], 0x2d3a46, [0, 0, 0]);                 // legs
  kit.box(inner, [0.42, 0.62, 0.3], shirt, [0, 0.8, 0]);                  // torso
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(0xc99a72)); head.position.y = 1.6; head.castShadow = true; inner.add(head);
  const arms = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0, 1.36, 0.27 * s); inner.add(piv);
    kit.box(piv, [0.12, 0.6, 0.12], shirt, [0, -0.6, 0]); arms.push({ piv, s });
  }
  g.userData.pose = (up = 0, sit = 0) => {
    inner.position.y = -0.42 * sit; inner.children[0].scale.y = 1 - 0.45 * sit;
    for (const a of arms) a.piv.rotation.x = -a.s * up * 2.7;
  };
  g.userData.pose(0, 0);
  parent.add(g); return g;
}

// Follow shots: fn(t, u) -> {pos, look}; plus post-camera hooks
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = clamp((t - s.t0) / (t1 - s.t0));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    dir.cam.updateMatrixWorld(); dir.post.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

export function merged(kit, parent, geos, color, opts = {}) {
  const m = new THREE.Mesh(mergeGeometries(geos), opts.material || kit.mat(color, opts)); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
export const boxGeo = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
