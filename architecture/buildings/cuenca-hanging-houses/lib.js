// Cuenca helpers: the rock spur between the Huecar gorge (east, x > 0) and the Jucar gorge (west),
// the packed old town on top, the hanging houses on the Huecar cliff, the iron footbridge, swallows.
// 1 unit = 1 m. Huecar rim (old town level) at x = 0, y = 0. The gorge runs along Z.
import * as THREE from 'three';

export const FLOOR = -80;     // Huecar gorge floor
export const BZ = -70;        // footbridge z
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const noise = (x, z) => 1.6 * Math.sin(x * 0.13 + z * 0.07) + 1.1 * Math.sin(z * 0.19 - x * 0.05) + 0.7 * Math.sin(x * 0.31 + z * 0.27);
export const wob = z => 5 * Math.sin(z / 75) * sm(70, 160, Math.abs(z));   // rim stays straight near the houses

// cliff face x at height y (y in 0..-50) for the Huecar rim near the houses
export const faceX = y => Math.max(0, -y / 12.5);

function huecar(a) {               // a = distance east of the west rim
  if (a < 0) return 0;
  if (a < 4) return -50 * (a / 4);
  if (a < 22) return -50 - 30 * sm(4, 22, a);
  if (a < 86) return FLOOR;
  if (a < 100) return FLOOR + 40 * sm(86, 100, a);
  if (a < 106) return -40 + 48 * ((a - 100) / 6);
  return 8 + 0.02 * (a - 106) + 30 * sm(500, 1100, a);
}
function jucar(a) {                // a = distance west of the spur's west rim
  if (a < 0) return 0;
  if (a < 5) return -40 * (a / 5);
  if (a < 18) return -40 - 28 * sm(5, 18, a);
  if (a < 70) return -68;
  if (a < 82) return -68 + 30 * sm(70, 82, a);
  if (a < 88) return -38 + 46 * ((a - 82) / 6);
  return 8 + 30 * sm(400, 1000, a);
}
export const WEST = -210;
export function height(x, z) {
  const xr = x - wob(z);
  let y;
  if (xr >= 0) y = huecar(xr);
  else if (xr <= WEST) y = jucar(WEST - xr);
  else y = 1.5 * sm(0, 60, -xr) * sm(0, 60, xr - WEST);          // spur top, gentle crown
  const steep = (xr > 0 && xr < 22) || (xr > 86 && xr < 106) || (xr < WEST && xr > WEST - 18) || (xr < WEST - 70 && xr > WEST - 88);
  if (steep) y += noise(x, z) * 0.6 * (xr > 0 && xr < 4 && Math.abs(z) < 70 ? 0.25 : 1);
  else if (y < -60) y += noise(x, z) * 0.25;
  return y;
}

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0xd6c2a2, 0xb09878, 0xe2d2b4, 0x9e8668, 0xc9b190].map(h => new THREE.Color(h));
const SCRUB = [0x7f9150, 0x6f8446, 0x8c9c5a].map(h => new THREE.Color(h));
const PAVE = [0xd8ccb4, 0xcfc2a8, 0xddd2bc].map(h => new THREE.Color(h));
const FIELD = [0xb9b070, 0xa3ad66, 0xc8b980, 0x93a35e].map(h => new THREE.Color(h));

function axis(lo, hi, bands) {     // bands: [[from, to, step]] sorted; outside -> 40
  const out = []; let v = lo;
  while (v <= hi) { out.push(v); const b = bands.find(b => v >= b[0] && v < b[1]); v += b ? b[2] : 40; }
  return out;
}
export function terrain(parent) {
  const xs = axis(-1400, 1500, [[-330, -270, 3], [-270, -190, 1.2], [-190, -6, 6], [-6, 26, 0.8], [26, 84, 4], [84, 110, 1.2], [110, 260, 6]]);
  const zs = axis(-1400, 1400, [[-260, 260, 2.5], [260, 600, 10]]);
  const nx = xs.length, nz = zs.length, pos = [];
  const H = []; for (let j = 0; j < nz; j++) { const r = []; for (let i = 0; i < nx; i++) r.push(height(xs[i], zs[j])); H.push(r); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = [xs[i], H[j][i], zs[j]], b = [xs[i + 1], H[j][i + 1], zs[j]], c = [xs[i], H[j + 1][i], zs[j + 1]], d = [xs[i + 1], H[j + 1][i + 1], zs[j + 1]];
    pos.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) {
    const ny = n.getY(f), y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
    const x = p.getX(f), z = p.getZ(f), hh = hash(Math.floor((x + 3000) / 5), Math.floor((z + 3000) / 5));
    if (ny < 0.62) { c.copy(ROCK[(Math.floor((y + 400) / 3.5) + (hh > 0.7 ? 1 : 0)) % 5]); c.multiplyScalar(0.84 + 0.3 * hash(f, 7)); }
    else if (y < -30) c.copy(SCRUB[Math.floor(hh * 3)]);
    else if (x < 0 && x > WEST) c.copy(PAVE[Math.floor(hh * 3)]);
    else c.copy(FIELD[Math.floor(hash(Math.floor((x + 3000) / 60), Math.floor((z + 3000) / 45)) * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// Instanced town houses (pastel walls, terracotta roofs, window bands): list of [x, y, z, w, h, d]
const WT = [0xf2eee3, 0xe8c37e, 0x9fc0d4, 0xe7aaa2, 0xf5efe2, 0xd9b48a, 0xb8cfa0, 0xf0dcb0];
const RT = [0xc0623b, 0xb5583a, 0xcc7448, 0xa9533a];
export function houses(parent, list) {
  const n = list.length, grp = new THREE.Group(); parent.add(grp);
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), n);
  const roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.75, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const wins = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x4d5560, roughness: 0.6 }), n * 2);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), c = new THREE.Color();
  list.forEach(([x, y, z, w, h, d], i) => {
    S.set(w, h, d); Pv.set(x, y, z); M.compose(Pv, Q, S); walls.setMatrixAt(i, M); walls.setColorAt(i, c.setHex(WT[(i * 5 + Math.floor(x)) % WT.length]));
    S.set(w * 1.45, Math.min(w, d) * 0.4, d * 1.45); Pv.set(x, y + h, z); M.compose(Pv, Q, S); roofs.setMatrixAt(i, M); roofs.setColorAt(i, c.setHex(RT[(i * 7) % RT.length]));
    S.set(w * 1.02, 0.9, d * 1.02); Pv.set(x, y + h * 0.36, z); M.compose(Pv, Q, S); wins.setMatrixAt(2 * i, M);
    Pv.set(x, y + h * 0.7, z); M.compose(Pv, Q, S); wins.setMatrixAt(2 * i + 1, M);
  });
  [walls, roofs, wins].forEach(m => { m.castShadow = true; m.receiveShadow = true; grp.add(m); });
  return grp;
}

export function trees(parent, list) {   // [x, y, z, s, kind] kind 1 = poplar
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 1.6, 5).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x6e5236, roughness: 0.9 }), n);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.2, 0).translate(0, 2.2, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x5d7d3c, 0x6b8a45, 0x4f6e35, 0x75924d, 0x587a3a];
  list.forEach(([x, y, z, s, k], i) => {
    E.set(0, (i * 2.399) % 6.28, 0); Q.setFromEuler(E);
    if (k === 1) S.set(s * 0.6, s * 2.4, s * 0.6); else S.set(s * 1.1, s * (0.8 + (i % 4) * 0.08), s * 1.1);
    Pv.set(x, y - 0.2, z); M.compose(Pv, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown.setColorAt(i, c.setHex(k === 1 ? 0x7a9a3e : TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
}

export function mountains(parent, seed = 5) {
  let s = seed * 9973 + 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const mats = [0xa9a796, 0xb6b3a2, 0x9d9c8c].map(c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.95 }));
  for (let n = 0; n < 30; n++) {
    const a = (n / 30) * Math.PI * 2 + R() * 0.1, d = 1900 + R() * 400;
    const h = 160 + R() * 260, r = 380 + R() * 260;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6 + Math.floor(R() * 3)), mats[n % 3]); m.position.set(Math.cos(a) * d, h / 2 + 10, Math.sin(a) * d); m.rotation.y = R() * 3; parent.add(m);
  }
}

// Gable roof prism (ridge along z): width w (x), length l (z), height h; base at y = 0
export function gable(kit, parent, w, l, h, color, [x, y, z]) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }); geo.translate(0, 0, -l / 2);
  const m = new THREE.Mesh(geo, kit.mat(color, { roughness: 0.9, flatShading: true }));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// One hanging house: masonry courses rooted in the cliff below the rim, light timber-frame floors above,
// cantilever beams (tails inside under an inner wall), wooden balconies over the gorge.
// Local frame: rim at x = 0, y = 0, +x points out over the gorge. Group placed at (0, 0, z).
export function hangingHouse(kit, parent, { z, W = 9.6, up = 3, down = 3, M }) {
  const g = new THREE.Group(); g.position.set(0, 0, z); parent.add(g);
  const FH = 3.2, CH = 4, FX = 2.0;
  const courses = [], floors = [], beams = [], inner = [], balconies = [], glow = [];
  for (let k = 0; k < down; k++) {            // k = 0 top course (just under the rim)
    const c = new THREE.Group(); c.position.y = -CH * (k + 1); g.add(c);
    const fx = FX - 0.3 * k, segs = 3;
    for (let s = 0; s < segs; s++) {
      const zz = -W / 2 + (s + 0.5) * W / segs;
      kit.box(c, [fx + 9, CH - 0.12, W / segs - 0.1], 0, [(fx - 9) / 2, 0.06, zz], { material: M.stone[(k + s) % M.stone.length] });
    }
    kit.box(c, [0.3, 1.0, 0.5], 0x3b3630, [fx + 0.02, 1.6, -W / 4]);   // little window slits
    kit.box(c, [0.3, 1.0, 0.5], 0x3b3630, [fx + 0.02, 1.6, W / 4]);
    courses.push(c);
  }
  for (let f = 0; f < up; f++) {
    const fl = new THREE.Group(); fl.position.y = FH * f; g.add(fl);
    const frame = new THREE.Group(), infill = new THREE.Group(); fl.add(frame, infill);
    for (let zz = -W / 2 + 0.15; zz <= W / 2; zz += W / 7) kit.box(frame, [0.22, FH, 0.22], 0, [FX + 0.05, 0, zz], { material: M.wood });
    for (const yy of [0, FH / 2 - 0.1, FH - 0.2]) kit.box(frame, [0.22, 0.2, W], 0, [FX + 0.05, yy, 0], { material: M.wood });
    for (const zz of [-W / 2 + 0.1, W / 2 - 0.1]) kit.box(frame, [9, 0.22, 0.22], 0, [FX - 4.5, FH - 0.2, zz], { material: M.wood });
    kit.box(infill, [11, FH - 0.05, W - 0.1], 0, [FX - 5.5, 0, 0], { material: M.wall });
    for (const zz of [-W * 0.3, 0, W * 0.3]) {
      kit.box(infill, [0.12, 1.3, 0.95], 0, [FX + 0.04, 1.0, zz], { material: M.win });
      glow.push(kit.box(infill, [0.1, 1.1, 0.8], 0, [FX + 0.11, 1.1, zz], { material: M.glow }));
    }
    floors.push({ g: fl, frame, infill });
    // cantilever beams (almojayas) just under this floor; tails reach back under the inner wall
    const bg = new THREE.Group(); bg.position.y = FH * f - 0.32; g.add(bg);
    for (let zz = -W / 2 + 0.7; zz <= W / 2 - 0.5; zz += 1.35) kit.box(bg, [10.6, 0.32, 0.32], 0, [-0.7, 0, zz], { material: M.beam });
    beams.push(bg);
    const iw = kit.box(g, [0.6, FH - 0.3, W - 0.6], 0, [-5.3, FH * f, 0], { material: M.inner }); iw.visible = false; inner.push(iw);
    // balcony: pivot at the facade, scale.x grows it out over the void
    const bal = new THREE.Group(); bal.position.set(FX, FH * f, 0); g.add(bal);
    kit.box(bal, [2.4, 0.16, W - 0.6], 0, [1.2, 0, 0], { material: M.wood });
    for (let zz = -W / 2 + 0.4; zz <= W / 2 - 0.3; zz += 0.75) kit.box(bal, [0.09, 1.0, 0.09], 0, [2.3, 0.16, zz], { material: M.wood });
    kit.box(bal, [0.16, 0.12, W - 0.6], 0, [2.3, 1.1, 0], { material: M.wood });
    for (const zz of [-W / 2 + 0.35, W / 2 - 0.35]) kit.box(bal, [2.4, 0.1, 0.1], 0, [1.2, 1.1, zz], { material: M.wood });
    if (f === up - 1) kit.box(bal, [2.8, 0.14, W - 0.2], 0, [1.3, FH - 0.25, 0], { material: M.wood });   // eave over the top balcony
    balconies.push(bal);
  }
  const roof = gable(kit, g, 12.4, W + 0.4, 2.2, 0xb85c3a, [FX - 5.6, FH * up, 0]);
  return { g, courses, floors, beams, inner, balconies, roof, glow, FH, CH, FX, W, up, down, top: FH * up };
}

// Swallow: dark wedge with flapping wings
export function swallow(parent) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.7, 5), m); body.rotation.z = -Math.PI / 2; g.add(body);
  const wings = [];
  for (const s of [1, -1]) { const p = new THREE.Group(); const w = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.75), m); w.position.z = 0.38 * s; p.add(w); g.add(p); p.userData.s = s; wings.push(p); }
  g.userData.flap = t => wings.forEach(p => (p.rotation.x = Math.sin(t * 18) * 0.7 * p.userData.s));
  return g;
}

// Arrow (shaft + cone head) from a to b, unit length along +y; use .scale.y-free grow via setLen
export function arrow(kit, parent, color, r = 0.5) {
  const g = new THREE.Group(); parent.add(g);
  const mat = kit.mat(color, { unique: true, emissive: color, emissiveIntensity: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0), mat);
  const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.4, r * 4.5, 12).translate(0, r * 2.25, 0), mat);
  g.add(shaft, head);
  g.userData.set = (a, b, k = 1) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length() * Math.max(0.001, k);
    g.position.copy(A); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const hl = r * 4.5, sl = Math.max(0.001, L - hl); shaft.scale.y = sl; head.position.y = sl; g.visible = k > 0.01;
  };
  return g;
}

// Follow shots: fn(t, u) -> {pos, look} (same punch handling as the Director)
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

// HUD label: keeps a sprite at a fixed screen height (yFrac from top) in front of the camera.
// Must be called after the camera is placed for this frame.
export function hud(cam, sprite, yFrac, hFrac, xFrac = 0.5, d = 12) {
  const aspect = 9 / 16;
  const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), tanV = tanH / aspect;
  cam.updateMatrixWorld();
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const halfV = d * tanV, halfH = d * tanH;
  sprite.position.copy(cam.position).addScaledVector(f, d).addScaledVector(u, (0.5 - yFrac) * 2 * halfV).addScaledVector(r, (xFrac - 0.5) * 2 * halfH);
  const b = sprite.userData.baseScale, k = (hFrac * 2 * halfV) / b.y;
  sprite.userData.hudK = k;
  return k;
}

// Shrubs clinging to the cliff faces (instanced dark-green blobs): list of [x, y, z, s]
export function shrubs(parent, list) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.95 }), list.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color();
  const T = [0x4f6a35, 0x5d7a3c, 0x44602f, 0x6b7f45];
  list.forEach(([x, y, z, s], i) => { S.set(s, s * 0.7, s); P.set(x, y, z); M.compose(P, Q, S); m.setMatrixAt(i, M); m.setColorAt(i, c.setHex(T[i % 4])); });
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
