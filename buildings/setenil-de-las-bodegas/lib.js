// Setenil de las Bodegas helpers: gorge cliff with a river-carved overhang, facades, olive trees, follow shots.
// World: north cliff face along x, facing +z (south). Street level y = 0. River z 14..34 (water y = -0.8).
// Recess under the overhang: back wall z = ZB, house fronts at z = ZF, lip at z = LIP(x). Rock top y = TOP.
import * as THREE from 'three';

export const TOP = 30, ZB = -16, ZF = -6, OX = 68, CW = 4, BACK = -170;
export const BAND_Z = [-16, -11, -6, -1];        // band k spans BAND_Z[k] .. BAND_Z[k+1] (last one to the lip)
export const BAND_H = [8.0, 9.2, 10.4, 11.6];    // ceiling height of each band
export const ROCK = [0xd8c39a, 0xcdb487, 0xc4a777, 0xe0cfa8, 0xbfa070];
export const STREAK = [0x7a6248, 0x8f7556, 0x5f4c3a];

// north cliff, split at x = 0 into two groups (for the section cutaway). Returns per-column info.
export function buildCliff(kit, scene, rand) {
  const L = new THREE.Group(), R = new THREE.Group(); scene.add(L, R);
  const meshes = [], cols = [];
  const add = (g, size, color, pos) => { const m = kit.box(g, size, color, pos); meshes.push(m); return m; };
  const col = () => ROCK[Math.floor(rand() * ROCK.length)];
  for (let x0 = -OX; x0 < OX; x0 += CW) {
    const xc = x0 + CW / 2, g = xc < 0 ? L : R;
    const lip = 3 + rand() * 1.6;
    const h = BAND_H.map((v, k) => v + (k >= 2 ? (rand() - 0.5) * 0.9 : 0));
    cols.push({ xc, lip, h });
    add(g, [CW, TOP, ZB - BACK], col(), [xc, 0, (ZB + BACK) / 2]);                          // back wall + mass
    const up = lip - 1.5 - rand() * 1.2;                                                     // upper face steps back
    for (let k = 0; k < 3; k++) add(g, [CW, TOP - h[k], BAND_Z[k + 1] - BAND_Z[k]], col(), [xc, h[k], (BAND_Z[k] + BAND_Z[k + 1]) / 2]);
    add(g, [CW, 6, lip - BAND_Z[3]], col(), [xc, h[3], (BAND_Z[3] + lip) / 2]);
    add(g, [CW, TOP - h[3] - 6, up - BAND_Z[3]], col(), [xc, h[3] + 6, (BAND_Z[3] + up) / 2]);
    // lip bulge (rounded front) + streaks on the face
    add(g, [CW, 3.2, 1.2], col(), [xc, h[3] - 0.4, lip - 0.4]);
    kit.box(g, [CW + 0.02, 0.5, 0.3], STREAK[0], [xc, h[3] + 4 + rand() * 3, lip + 0.05]);
    if (rand() < 0.8) { const sh = 4 + rand() * 6; kit.box(g, [0.5 + rand() * 0.9, sh, 0.25], STREAK[Math.floor(rand() * 3)], [xc + (rand() - 0.5) * 2, TOP - sh, up + 0.0]); }
    if (rand() < 0.7) kit.box(g, [0.6 + rand(), 2 + rand() * 3, 0.25], STREAK[1], [xc + (rand() - 0.5) * 2, h[3] + 0.8, lip + 0.06]);
    // ceiling lumps over the street (detail, kept high)
    if (rand() < 0.6) kit.box(g, [1 + rand() * 1.6, 0.6 + rand() * 0.5, 1 + rand() * 1.5], col(), [xc + (rand() - 0.5) * 1.5, h[3] - 0.9, -0.5 + rand() * 1.5]);
    cols[cols.length - 1].up = up;
  }
  // solid ends beyond the overhang
  for (const [x0, x1, g] of [[-420, -OX, L], [OX, 420, R]]) {
    add(g, [x1 - x0, TOP, 3 - BACK], ROCK[1], [(x0 + x1) / 2, 0, (3 + BACK) / 2]);
    for (let x = x0 + 2; x < x1 - 2; x += 3 + rand() * 5) {
      const sh = 5 + rand() * 18; kit.box(g, [0.7 + rand() * 1.4, sh, 0.3], STREAK[Math.floor(rand() * 3)], [x, rand() < 0.5 ? TOP - sh : rand() * 6, 3.1]);
      if (rand() < 0.5) add(g, [3 + rand() * 4, 4 + rand() * 12, 1.2], ROCK[Math.floor(rand() * ROCK.length)], [x, rand() * 10, 3.4]);
    }
    for (const y of [6, 13, 21, 27]) kit.box(g, [x1 - x0, 0.35, 0.3], STREAK[1], [(x0 + x1) / 2, y + rand(), 3.15]);
  }
  const ceilAt = x => { const c = cols.find(c => Math.abs(c.xc - x) <= CW / 2) || cols[0]; return c; };
  return { L, R, meshes, cols, ceilAt };
}

// one facade under the rock: wall + door + windows + grille + pot; material returned for repainting
export function facade(kit, parent, x0, x1, H, rand, wallMat) {
  const g = new THREE.Group(); parent.add(g);
  const w = x1 - x0, xc = (x0 + x1) / 2, z = ZF;
  const wall = kit.box(g, [w - 0.06, H, 0.4], 0, [xc, 0, z], { material: wallMat });
  const dark = 0x3b2a20, wood = [0x6e4a2e, 0x2f5d7c, 0x7a3b2b, 0x3f6b46][Math.floor(rand() * 4)];
  const dx = (rand() - 0.5) * (w - 2.4);
  kit.box(g, [1.1, 2.2, 0.1], wood, [xc + dx, 0, z + 0.22]);                                  // door
  kit.box(g, [1.4, 0.25, 0.3], 0xe9e4d8, [xc + dx, 2.2, z + 0.25]);                           // lintel
  const wx = xc + (dx > 0 ? -1 : 1) * Math.min(1.6, w / 2 - 0.9);
  kit.box(g, [0.95, 1.1, 0.1], dark, [wx, 1.0, z + 0.22]);                                    // window
  for (let k = -1; k <= 1; k++) kit.box(g, [0.06, 1.2, 0.08], 0x222222, [wx + k * 0.3, 0.95, z + 0.3]);
  kit.box(g, [0.9, 0.35, 0.35], 0xb5552e, [wx, 0.62, z + 0.38]);                               // flower pot box
  kit.box(g, [0.7, 0.25, 0.25], 0x5d9a45, [wx, 0.97, z + 0.38]);
  if (H > 6) {
    const ux = xc + (rand() - 0.5) * (w - 2);
    kit.box(g, [1.0, 1.2, 0.1], dark, [ux, 4.2, z + 0.22]);
    if (rand() < 0.6) { kit.box(g, [1.6, 0.12, 0.7], 0x333333, [ux, 4.0, z + 0.55]); for (let k = -2; k <= 2; k++) kit.box(g, [0.05, 0.8, 0.05], 0x333333, [ux + k * 0.35, 4.1, z + 0.85]); }
    else kit.box(g, [1.0, 0.4, 0.4], 0xb5552e, [ux, 4.0, z + 0.4]);
  }
  kit.box(g, [w - 0.06, 0.45, 0.46], 0x8f8a80, [xc, 0, z + 0.02]);                            // dark plinth
  g.userData = { wall, xc, w, H };
  return g;
}

// gable-roofed little house in the open (naive version). Roof parts returned for the build animation.
export function openHouse(kit, parent, [x, z], w, d, wallMat, rand) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const h = 3.4;
  kit.box(g, [w, h, d], 0, [0, 0, 0], { material: wallMat });
  kit.box(g, [0.9, 1.9, 0.1], 0x6e4a2e, [(rand() - 0.5) * (w - 2), 0, d / 2 + 0.03]);
  kit.box(g, [0.8, 0.8, 0.1], 0x3b2a20, [w / 2 - 1.0, 1.6, d / 2 + 0.03]);
  const roof = new THREE.Group(); roof.position.y = h; g.add(roof);
  const beams = [], tiles = [];
  const pitch = 0.55, half = d / 2 + 0.3, len = half / Math.cos(pitch);
  for (let k = 0; k < 5; k++) {
    const bx = -w / 2 + 0.2 + k * (w - 0.4) / 4;
    for (const s of [1, -1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, len), kit.mat(0x7a5a3c)); b.castShadow = true;
      b.position.set(bx, Math.sin(pitch) * len / 2, s * (half - Math.cos(pitch) * len / 2)); b.rotation.x = s * pitch; roof.add(b); beams.push(b);
    }
  }
  const tileMat = kit.mat(0xb5552e), tileMat2 = kit.mat(0xa4482a);
  const rows = 5;
  for (let r = 0; r < rows; r++) for (const s of [1, -1]) {
    const seg = len / rows, c = (r + 0.5) * seg;
    const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.14, seg + 0.05), r % 2 ? tileMat : tileMat2); t.castShadow = true; t.receiveShadow = true;
    t.position.set(0, Math.sin(pitch) * (len - c) + 0.12, s * (half - Math.cos(pitch) * (len - c)) ); t.rotation.x = s * pitch; roof.add(t); tiles.push({ m: t, r });
  }
  g.userData = { beams, tiles, roof, h };
  return g;
}

// olive tree (grey-green blobs), userData.sway(t)
const oliveLeaf = new THREE.IcosahedronGeometry(1, 0);
export function olive(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 1.8, 6), kit.mat(0x6b5a48)); tr.position.y = 0.9; tr.rotation.z = 0.15 * Math.sin(seed * 3); tr.castShadow = true; g.add(tr);
  const crown = new THREE.Group(); crown.position.y = 2.1; g.add(crown);
  const m1 = kit.mat(0x7d8f5a), m2 = kit.mat(0x93a06a);
  for (let k = 0; k < 3; k++) {
    const b = new THREE.Mesh(oliveLeaf, k % 2 ? m1 : m2); b.castShadow = true;
    b.position.set(Math.cos(k * 2.1 + seed) * 0.7, 0.3 + (k % 2) * 0.4, Math.sin(k * 2.1 + seed) * 0.7); b.scale.set(1.1, 0.75, 1.1); crown.add(b);
  }
  g.userData.sway = t => { crown.rotation.z = Math.sin(t * 1.7 + seed) * 0.05; };
  return g;
}

// Follow shots (camera from a function of time). Copied pattern: fn(t,u) -> {pos, look}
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

// night / storm sky
export function skyTex(top, bottom, stars = 0) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#ffffff'; for (let i = 0; i < stars; i++) g.fillRect(r() * 256, r() * 300, 1.3, 1.3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// dust motes wrapped into a box around an anchor in front of the camera (parallax past the lens)
export function dustCloud(parent, n = 220, seed = 3) {
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
  m.frustumCulled = false; parent.add(m);
  const P = []; for (let i = 0; i < n; i++) P.push({ a: R(), b: R(), c: R(), sp: 0.3 + R(), sz: 0.025 + R() * 0.045 });
  const ca = new THREE.Color(0xe6cb9c), cb = new THREE.Color(0xfff1da);
  P.forEach((p, i) => m.setColorAt(i, i % 2 ? ca : cb)); m.instanceColor.needsUpdate = true;
  const o = new THREE.Object3D();
  const wrap = (v, c, L) => c + ((((v - c) / L + 0.5) % 1 + 1) % 1 - 0.5) * L;
  m.userData.update = (t, c, size = 12, scale = 1) => {
    P.forEach((p, i) => {
      const wx = p.a * 97 + Math.sin(t * p.sp + i) * 0.5 + t * 0.7, wy = p.b * 61 + t * 0.3 * p.sp, wz = p.c * 89 + Math.cos(t * p.sp * 0.7 + i) * 0.5;
      o.position.set(wrap(wx, c.x, size), wrap(wy, c.y, size * 0.7), wrap(wz, c.z, size));
      o.rotation.set(t * p.sp, t * 0.7, 0); o.scale.setScalar(p.sz * scale); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}
