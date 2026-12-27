// Bonifacio helpers: the limestone ridge (runs along X), the overhanging south sea cliff with its
// sandy, wave-cut base, the town on the plateau, the hidden harbour inlet to the north.
// 1 unit = 1 m. Plateau (old town) at y = 0. The cliff lip is at z ~ 0, open sea for z > 0.
import * as THREE from 'three';

export const SEA = -66;        // sea level
export const SAND = -48;       // top of the soft sandy base
export const INLET = [-245, -185];  // harbour water band (z)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => 0.9 * Math.sin(x * 0.21 + y * 0.13) + 0.6 * Math.sin(y * 0.47 - x * 0.09) + 0.45 * Math.sin(x * 0.53 + y * 0.31) + 0.3 * Math.sin(x * 1.3 - y * 0.9);

// how much overhang/notch there is along x (low at the staircase, x ~ -140)
export const amp = x => 1 - 0.88 * Math.exp(-Math.pow((x + 142) / 34, 2));
const UP = [[0, 0], [-3, 2.5], [-10, 4], [-20, 3], [-30, 0], [-40, -3], [-48, -5]];
function interp(P, y) {
  for (let i = 0; i < P.length - 1; i++) { const [y0, z0] = P[i], [y1, z1] = P[i + 1]; if (y <= y0 && y >= y1) return z0 + (z1 - z0) * (y - y0) / (y1 - y0); }
  return P[P.length - 1][1];
}
// smooth face z (without noise) at height y, position x, notch depth k (0..1)
export function faceZ(y, x, k = 1) {
  const a = amp(x);
  if (y >= SAND) return interp(UP, y) * a;
  const n = [[-48, -5], [-54, -5 - 4 * k], [-60, -5 - 9 * k], [-63, -5 - 10 * k], [-65.5, -5 - 7 * k], [-67, -3], [-80, -2]];
  return interp(n, y) * a;
}
const faceNoise = (x, y) => (noise(x, y) + 0.5 * Math.sin(y * 0.9)) * (y > -1 ? 0 : Math.min(1, -y / 3));

function axis(lo, hi, bands) {
  const out = []; let v = lo;
  while (v <= hi) { out.push(v); const b = bands.find(b => v >= b[0] && v < b[1]); v += b ? b[2] : 8; }
  return out;
}

// Grid surface: xs along X, js = profile samples; pos(x, j) -> [x, y, z]; colour(x, y) -> THREE.Color
function gridMesh(xs, js, pos, colour, material) {
  const nx = xs.length, nj = js.length, count = (nx - 1) * (nj - 1) * 6;
  const P = new Float32Array(count * 3), C = new Float32Array(count * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const fill = (k) => {
    let o = 0; const G = [];
    for (let i = 0; i < nx; i++) { const r = []; for (let j = 0; j < nj; j++) r.push(pos(xs[i], js[j], k)); G.push(r); }
    for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nj - 1; j++) {
      const a = G[i][j], b = G[i + 1][j], c = G[i][j + 1], d = G[i + 1][j + 1];
      for (const v of [a, c, b, b, c, d]) { P[o++] = v[0]; P[o++] = v[1]; P[o++] = v[2]; }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  fill(0.35);
  const c = new THREE.Color();
  for (let f = 0; f < count; f += 3) {
    const x = (P[f * 3] + P[f * 3 + 3] + P[f * 3 + 6]) / 3, y = (P[f * 3 + 1] + P[f * 3 + 4] + P[f * 3 + 7]) / 3;
    colour(x, y, c, f);
    for (let q = 0; q < 3; q++) C.set([c.r, c.g, c.b], (f + q) * 3);
  }
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
  m.userData.fill = fill; return m;
}

const LIME = [0xf3efe4, 0xe9e3d4, 0xf7f4ec, 0xddd5c3, 0xece6d8].map(h => new THREE.Color(h));
const SANDC = [0xd8bf8c, 0xcdb07a, 0xe0c99a, 0xc4a46e].map(h => new THREE.Color(h));
export function cliff(parent) {
  const xs = axis(-760, 640, [[-260, 200, 2.2], [200, 320, 4]]);
  const top = [-19, -12, -6, -2, -0.6];
  const upJ = [...top.map((z, i) => 100 + i), ...axis(0, 48, [[0, 48, 1.6]]).map(v => -v)];
  const sdJ = axis(48, 80, [[48, 70, 1.1], [70, 81, 3]]).map(v => -v);
  const pos = (x, j, k) => {
    if (j >= 100) return [x, 0.03, top[j - 100] * (j === 104 ? amp(x) * 0.3 + 0.7 : 1)];
    const y = j, z = faceZ(y, x, k) + faceNoise(x, y) * (0.5 + 0.5 * amp(x));
    return [x, y + 0.25 * noise(y, x) * (y < -1 ? 1 : 0), z];
  };
  const col = (x, y, c, f) => {
    if (y > -0.2) { c.setHex(0xd9d0bd); return; }
    if (y >= SAND - 1) { c.copy(LIME[(Math.floor((y + 400) / 2.6) + (hash(Math.floor(x / 7), Math.floor(y / 5)) > 0.75 ? 1 : 0)) % 5]); c.multiplyScalar(0.9 + 0.14 * hash(f, 3)); }
    else { c.copy(SANDC[(Math.floor((y + 400) / 1.8)) % 4]); c.multiplyScalar(0.88 + 0.16 * hash(f, 5)); if (y < SEA + 1.2) c.multiplyScalar(0.72); }
  };
  const upMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide });
  const sdMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide, emissive: 0xff9a3a, emissiveIntensity: 0 });
  const upper = gridMesh(xs, upJ, pos, col, upMat), sand = gridMesh(xs, sdJ, pos, col, sdMat);
  parent.add(upper, sand);
  let last = -1;
  return { upper, sand, sdMat, upMat, setNotch: k => { if (Math.abs(k - last) < 0.004) return; last = k; sand.userData.fill(k); } };
}

// plateau, north slope, harbour inlet, north shore and hills
export function height(x, z) {
  if (z > -18.5) return -80;
  let y = 0;
  const westClose = sm(-560, -430, x);         // inlet closes to the west
  if (z > -170) y = 0;
  else if (z > -186) y = -74 * sm(-170, -186, z) * westClose;
  else if (z > -244) y = -74 * westClose;
  else if (z > -252) y = (-74 + 10 * sm(-244, -252, z)) * westClose;
  else if (z > -270) y = -64.6 * westClose;
  else if (z > -305) y = -64.6 * westClose + (84.6 * sm(-270, -305, z)) * westClose + (1 - westClose) * 0;
  else y = 20 * westClose + 30 * sm(-305, -700, z) + 8 * Math.sin(x * 0.011) * Math.sin(z * 0.017);
  if (z <= -170 && z > -186) y += 1.2 * Math.sin(x * 0.4 + z * 0.3) * westClose;
  if (x > 560) y = Math.min(y, -80 * sm(560, 600, x));   // ridge tip: sea beyond
  return y;
}
const SCRUB = [0x7d8c4e, 0x6e7f45, 0x8a9558, 0x95a064].map(h => new THREE.Color(h));
const ROCK = [0xe2dccd, 0xd3cbb8, 0xeae5d8].map(h => new THREE.Color(h));
const PAVE = [0xd9cfbb, 0xcfc4ae, 0xe0d7c4].map(h => new THREE.Color(h));
export function terrain(parent) {
  const xs = axis(-1300, 1300, [[-600, 640, 5]]);
  const zs = axis(-1300, 400, [[-330, -16, 3]]);
  const nx = xs.length, nz = zs.length, pos = [];
  const H = zs.map(z => xs.map(x => height(x, z)));
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = [xs[i], H[j][i], zs[j]], b = [xs[i + 1], H[j][i + 1], zs[j]], c = [xs[i], H[j + 1][i], zs[j + 1]], d = [xs[i + 1], H[j + 1][i + 1], zs[j + 1]];
    pos.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) {
    const ny = n.getY(f), y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, x = p.getX(f), z = p.getZ(f);
    const hh = hash(Math.floor((x + 3000) / 9), Math.floor((z + 3000) / 9));
    if (ny < 0.6) c.copy(ROCK[Math.floor(hh * 3)]).multiplyScalar(0.9 + 0.12 * hash(f, 1));
    else if (y > -1 && y < 1 && z > -165 && x > -175 && x < 175) c.copy(PAVE[Math.floor(hh * 3)]);
    else if (y < -63 && y > -65.5) c.setHex(0xcfc6b2);
    else if (y < -70) c.setHex(0xb9b08f);
    else c.copy(SCRUB[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// facade texture: windows with shutters, per floor; white base so instance colours tint the walls
function facadeTex(cols = 2, floors = 6, shutter = '#5f8a6a') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64 * floors; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 300; i++) g.fillRect((i * 37) % 128, (i * 91) % c.height, 6, 3);
  const cw = 128 / cols;
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    if (f === floors - 1 && k === 0) { g.fillStyle = '#4a3a2c'; g.fillRect(k * cw + cw / 2 - 11, f * 64 + 14, 22, 50); continue; }
    const x = k * cw + cw / 2, y = f * 64 + 16;
    g.fillStyle = shutter; g.fillRect(x - 20, y, 10, 30); g.fillRect(x + 10, y, 10, 30);
    g.fillStyle = '#3a3f46'; g.fillRect(x - 10, y, 20, 30);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const WT = [0xe9dcc0, 0xdcc9a4, 0xefe6d3, 0xd2c3a8, 0xe6cfae, 0xcfc6b6, 0xf1e2c6, 0xd8b996];
const RT = [0xb8653f, 0xa95b3a, 0xc27350, 0x9d5236];
// Instanced houses: list of [x, z, w, h, d]. Returns handles to scale/recolour instances.
export function houses(parent, list, seed = 0) {
  const n = list.length, grp = new THREE.Group(); parent.add(grp);
  const texA = facadeTex(2, 6, '#5f8a6a'), texB = facadeTex(2, 6, '#5b7d9c');
  const fac = new THREE.MeshStandardMaterial({ map: seed % 2 ? texB : texA, roughness: 0.9 });
  const plain = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), [fac, fac, plain, plain, fac, fac], n);
  const roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), c = new THREE.Color();
  const base = list.map((h, i) => WT[(i * 5 + seed * 3 + Math.floor(Math.abs(h[0]))) % WT.length]);
  const set = (i, k = 1) => {
    const [x, z, w, h, d] = list[i], kk = Math.max(0.001, k);
    S.set(w, h * kk, d); Pv.set(x, 0, z); M.compose(Pv, Q, S); walls.setMatrixAt(i, M);
    S.set(w * 1.42, 1.6 * kk, d * 1.42); Pv.set(x, h * kk, z); M.compose(Pv, Q, S); roofs.setMatrixAt(i, M);
  };
  list.forEach((h, i) => { set(i, 1); walls.setColorAt(i, c.setHex(base[i])); roofs.setColorAt(i, c.setHex(RT[(i * 7 + seed) % RT.length])); });
  [walls, roofs].forEach(m => { m.castShadow = true; m.receiveShadow = true; grp.add(m); });
  return {
    grp, walls, roofs, list,
    scale(i, k) { set(i, k); walls.instanceMatrix.needsUpdate = true; roofs.instanceMatrix.needsUpdate = true; },
    tint(i, hex, k = 1) { c.setHex(base[i]).lerp(new THREE.Color(hex), k); walls.setColorAt(i, c); walls.instanceColor.needsUpdate = true; },
  };
}

// little boat: hull + cabin (+ mast for sailboats)
export function boat(kit, parent, len = 8, sail = true, hullC = 0xf6f6f2) {
  const g = new THREE.Group(); parent.add(g);
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(len * 0.17, len * 0.1, len, 6, 1).rotateZ(Math.PI / 2).scale(1, 0.55, 1), kit.mat(hullC)); hull.castShadow = true; g.add(hull);
  kit.box(g, [len * 0.32, len * 0.12, len * 0.2], 0xdfe6ea, [-len * 0.05, len * 0.06, 0]);
  if (sail) kit.rod(g, [0, 0, 0], [0, len * 1.3, 0], 0.07, 0xd8d8d8);
  return g;
}

// gull: pale wedge with flapping wings
export function gull(parent) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.8 }), mw = new THREE.MeshStandardMaterial({ color: 0xb9c0c8, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 5), m); body.rotation.z = -Math.PI / 2; g.add(body);
  const wings = [];
  for (const s of [1, -1]) { const p = new THREE.Group(); const w = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 1.0), mw); w.position.z = 0.5 * s; p.add(w); g.add(p); p.userData.s = s; wings.push(p); }
  g.userData.flap = t => wings.forEach(p => (p.rotation.x = Math.sin(t * 9) * 0.55 * p.userData.s));
  return g;
}

// Arrow from a to b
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

// HUD label at a fixed screen height (yFrac from top)
export function hud(cam, sprite, yFrac, hFrac, xFrac = 0.5, d = 12) {
  const aspect = 9 / 16;
  const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), tanV = tanH / aspect;
  cam.updateMatrixWorld();
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const halfV = d * tanV, halfH = d * tanH;
  sprite.position.copy(cam.position).addScaledVector(f, d).addScaledVector(u, (0.5 - yFrac) * 2 * halfV).addScaledVector(r, (xFrac - 0.5) * 2 * halfH);
  const b = sprite.userData.baseScale;
  return (hFrac * 2 * halfV) / b.y;
}

// maquis shrubs: list of [x, y, z, s]
export function shrubs(parent, list) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.95 }), list.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color();
  const T = [0x5f7540, 0x6d8247, 0x52683a, 0x7a8a50];
  list.forEach(([x, y, z, s], i) => { S.set(s, s * 0.6, s); P.set(x, y, z); M.compose(P, Q, S); m.setMatrixAt(i, M); m.setColorAt(i, c.setHex(T[i % 4])); });
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
