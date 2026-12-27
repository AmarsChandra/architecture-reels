// The Twist: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): a river runs along x (flowing +x) between z = -17 and z = +17, water at y = -1.2.
// South bank (z < -17) is a higher lawn at y = 3 (sculpture park); north bank (z > 17) is at y = 0 (old pulp mill, road).
// The gallery-bridge runs along z from -30 to +30 at x = 0. Its cross-section (W x H) turns 90 degrees in the middle.
import { withFollow, screenPlace, toScreen, inst } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W_ = words || [];
  const atIn = (re, i) => (W_.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) && re.test(w.w)) || {}).s;
  const wt = (re, i, d = 0.5) => atIn(re, i) ?? (T0(i) + d);
  scene.fog.near = 260; scene.fog.far = 1100;
  const _o = new THREE.Object3D(), _c = new THREE.Color();
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

  // ---------------- terrain ----------------
  const WATER_Y = -1.2, SB = 3, RZ = 17;
  const grassS = kit.mat(0x86b35a, { roughness: 0.95 }), grassN = kit.mat(0x7eab55, { roughness: 0.95 });
  kit.box(scene, [1400, 8, 700], 0, [0, SB - 8, -RZ - 350], { material: grassS });
  kit.box(scene, [1400, 8, 700], 0, [0, -8, RZ + 350], { material: grassN });
  kit.box(scene, [1400, 1, 60], 0x5d6b58, [0, -5, 0]);
  const water = kit.water(scene, [1400, 2 * RZ + 2], [0, WATER_Y, 0]);
  // bank boulders
  const rB = rng(11), boulderL = [];
  for (let x = -420; x < 420; x += 1.6) for (const s of [-1, 1]) { if (rB() < 0.25) continue; boulderL.push([x + rB(), s * (RZ - 0.3 - rB() * 1.2), 0.6 + rB() * 1.1, s]); }
  const boulders = inst(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0x8c8a84), boulderL.length);
  boulderL.forEach(([x, z, s, side], i) => { _o.position.set(x, side < 0 ? SB - 0.6 - rB() * 2.5 : -0.8 - rB() * 0.6, z); _o.rotation.set(rB() * 3, rB() * 3, 0); _o.scale.set(s, s * 0.8, s); _o.updateMatrix(); boulders.setMatrixAt(i, _o.matrix); });
  // rocks in the rapids
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + rB() * 0.9, 0), kit.mat(0x7a7873)); m.position.set(-300 + rB() * 600, WATER_Y - 0.1, -14 + rB() * 28); if (Math.abs(m.position.x) < 12) m.position.x += 30; m.castShadow = true; scene.add(m); }
  // foam streaks moving downstream
  const foamL = [];
  for (let n = 0; n < 900; n++) foamL.push({ x0: rB() * 500, z: -16 + rB() * 32, v: 3.5 + rB() * 3, l: 0.8 + rB() * 2.2 });
  const foam = inst(scene, unit, new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.8 }), foamL.length, false);
  const setFoam = t => { foamL.forEach((f, i) => { const x = -250 + (((f.x0 + f.v * t) % 500) + 500) % 500; _o.position.set(x, WATER_Y + 0.04, f.z + Math.sin(t * 1.3 + i) * 0.3); _o.rotation.set(0, 0, 0); _o.scale.set(f.l, 0.04, 0.22 + 0.08 * Math.sin(t * 3 + i)); _o.updateMatrix(); foam.setMatrixAt(i, _o.matrix); }); foam.instanceMatrix.needsUpdate = true; };

  // ---------------- pine forest ----------------
  const rT = rng(23), treeL = [];
  const clearZone = (x, z) => (z < 0 && Math.abs(x) < 48 && z > -85) || (z > 0 && x > -40 && x < 45 && z < 70) || (x > -115 && x < -45 && z > 26 && z < 84) || (z > 82 && z < 98) || (z > 0 && x > 40 && x < 76 && z < 32);
  const addTree = (x, z) => { if (clearZone(x, z)) return; treeL.push([x, z < 0 ? SB : 0, z, 0.8 + rT() * 0.8]); };
  for (let n = 0; n < 3200; n++) { const x = -420 + rT() * 840, side = rT() < 0.5 ? -1 : 1, z = side * (RZ + 2.5 + Math.pow(rT(), 1.4) * 280); addTree(x, z); }
  for (let x = -260; x < 260; x += 2.6) for (const s of [-1, 1]) if (rT() < 0.85) addTree(x + rT() * 1.5, s * (RZ + 2.2 + rT() * 6));
  const trunkI = inst(scene, new THREE.CylinderGeometry(0.22, 0.32, 3, 6), kit.mat(P.trunk), treeL.length);
  const coneA = inst(scene, new THREE.ConeGeometry(2.2, 5, 7), kit.mat(0xffffff), treeL.length);
  const coneB = inst(scene, new THREE.ConeGeometry(1.6, 4, 7), kit.mat(0xffffff), treeL.length);
  treeL.forEach(([x, y, z, s], i) => {
    _o.rotation.set(0, rT() * 3, 0);
    _o.position.set(x, y + 1.5 * s, z); _o.scale.setScalar(s); _o.updateMatrix(); trunkI.setMatrixAt(i, _o.matrix);
    _o.position.set(x, y + 4.6 * s, z); _o.updateMatrix(); coneA.setMatrixAt(i, _o.matrix);
    _o.position.set(x, y + 7.3 * s, z); _o.updateMatrix(); coneB.setMatrixAt(i, _o.matrix);
    _c.setHex([0x3f7a45, 0x4c8a4c, 0x356b3d, 0x5a9452][i % 4]); coneA.setColorAt(i, _c); coneB.setColorAt(i, _c.offsetHSL(0, 0, 0.03));
  });
  coneA.instanceColor.needsUpdate = coneB.instanceColor.needsUpdate = true;
  // a few birches on the lawns
  for (let n = 0; n < 26; n++) { const x = (rT() - 0.5) * 90, z = n % 2 ? -50 - rT() * 30 : 40 + rT() * 25; if (Math.abs(x) < 12) continue; kit.tree(scene, [x, z < 0 ? SB : 0, z], 1.2 + rT() * 0.6); }

  // ---------------- park: paths, sculptures, visitors ----------------
  const gravel = kit.mat(0xd8cfbb);
  kit.box(scene, [3, 0.1, 60], 0, [0, SB, -58], { material: gravel });
  kit.box(scene, [90, 0.1, 3], 0, [0, SB, -26], { material: gravel });
  kit.box(scene, [3, 0.1, 50], 0, [0, 0, 45], { material: gravel });
  kit.box(scene, [500, 0.1, 3], 0, [0, 0, 22], { material: gravel });
  const sculpts = [];
  { const g = new THREE.Group(); g.position.set(24, SB, -44); scene.add(g); const r = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.45, 10, 24), kit.mat(0xe2492f)); r.position.y = 3; r.castShadow = true; g.add(r); kit.box(g, [1.2, 0.8, 1.2], 0x9a958c, [0, 0, 0]); sculpts.push(r); }
  { const g = new THREE.Group(); g.position.set(-24, SB, -40); scene.add(g); for (let k = 0; k < 4; k++) { const b = kit.box(g, [1.6 - k * 0.25, 1.2, 1.6 - k * 0.25], [0x2f5fa8, 0xf2c14e, 0xe86a5c, 0x6cc3a0][k], [0, k * 1.2, 0]); b.rotation.y = k * 0.4; sculpts.push(b); } }
  { const g = new THREE.Group(); g.position.set(-14, SB, -66); scene.add(g); const s = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 12), kit.mat(0xd9dee2, { roughness: 0.2, metalness: 0.6 })); s.position.y = 1.8; s.castShadow = true; g.add(s); }
  { const g = new THREE.Group(); g.position.set(18, SB, -70); scene.add(g); const m = new THREE.Mesh(new THREE.ConeGeometry(1.2, 7, 4), kit.mat(0xf2b632)); m.position.y = 3.5; m.castShadow = true; g.add(m); sculpts.push(m); }
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), kind: n % 4, x0: (n * 37) % 120, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3), off: (n % 5) * 0.5 });
  const streamers = [];
  for (let n = 0; n < 30; n++) streamers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 2.9, z: 21.2 + (n % 4) * 0.7, v: 1.4 + (n % 3) * 0.25 });
  const lawnFolk = [];
  for (let n = 0; n < 14; n++) lawnFolk.push({ p: kit.person(scene, [0, 0, 0]), c: [[24, -44], [-24, -40], [-14, -66], [18, -70]][n % 4], r: 4.5 + (n % 3), a0: n * 1.3, v: (n % 2 ? 0.15 : -0.12) });

  // ---------------- old pulp mill (north bank) + road ----------------
  const brick = kit.mat(0x9c4f3a), brick2 = kit.mat(0xb0603f);
  const roofGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1); roofGeo.rotateZ(Math.PI / 2); roofGeo.rotateX(Math.PI / 6);
  { const p = roofGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) + 0.25) * 1.333); roofGeo.computeVertexNormals(); }
  const mill = (x, z, w, d, h) => { kit.box(scene, [w, h, d], 0, [x, 0, z], { material: Math.abs(x) % 2 ? brick : brick2 }); const rf = new THREE.Mesh(roofGeo, kit.mat(0x4f5459)); rf.scale.set(w + 0.6, 4, d + 0.6); rf.position.set(x, h, z); rf.castShadow = true; scene.add(rf); for (let k = -w / 2 + 2; k < w / 2 - 1; k += 3) for (let y = 2; y < h - 1; y += 3.5) kit.box(scene, [1.4, 2, 0.1], 0x3d566e, [x + k, y, z - d / 2 - 0.02]); };
  mill(-80, 45, 26, 14, 11); mill(-60, 52, 14, 12, 8); mill(-95, 66, 20, 14, 9);
  kit.box(scene, [2.4, 26, 2.4], 0, [-70, 0, 62], { material: brick });
  const asphalt = kit.mat(0x4a4f55);
  kit.box(scene, [1400, 0.1, 8], 0, [0, 0, 90], { material: asphalt });
  const traffic = [];
  for (let n = 0; n < 16; n++) { const d = n % 2 ? 1 : -1; traffic.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], d > 0 ? 0 : Math.PI), z: 90 + d * 2, v: d * (11 + (n % 3) * 2), x0: n * 47 }); }
  for (let n = 0; n < 10; n++) kit.car(scene, [10 + n * 2.6, 0, 64], P.cars[(n + 2) % 7], Math.PI / 2);

  // ---------------- the gallery-bridge ----------------
  const W = 7.5, H = 12, Z0 = -30, L = 60, N = 150, PITCH = L / N, SD = PITCH * 0.84, TH = 0.25, LT = 0.15;
  const floorY = z => SB - 2.2 * clamp((z + RZ) / (2 * RZ));
  const theta = (z, k) => k * (Math.PI / 2) * smooth((z + 12) / 24);
  const hyOf = th => W / 2 * Math.abs(Math.sin(th)) + H / 2 * Math.abs(Math.cos(th));
  const ycOf = (z, th) => floorY(z) + hyOf(th);
  const glassW = z => (z >= 12 ? W - 0.6 : z >= -6 ? lerp(0.3, W - 0.6, Math.pow((z + 6) / 18, 1.6)) : z >= -20 ? 0.3 : 0);
  // section point: local (lx, ly) at z -> world
  const secPt = (lx, ly, z, k) => { const th = theta(z, k), c = Math.cos(th), s = Math.sin(th), yc = ycOf(z, th); return V3(lx * c - ly * s, yc + lx * s + ly * c, z); };
  // abutments
  const conc = kit.mat(0xb9b4aa);
  kit.box(scene, [10, SB + 1.5, 6], 0, [0, -1.5, -RZ - 1.5], { material: conc });
  kit.box(scene, [14, 2.3, 6], 0, [0, -1.5, RZ + 1.5], { material: conc });
  kit.box(scene, [14, 0.8, 13], 0, [0, 0, RZ + 6.5], { material: conc });
  // instanced strips: outer skin (5 pieces/strip), glass (1/strip), inner lining (5 pieces/strip)
  const aluMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0.35 });
  const linMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, emissive: 0xffc98a, emissiveIntensity: 0 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd0ea, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.38, depthWrite: false });
  const outer = inst(scene, unit, aluMat, N * 5), lining = inst(scene, unit, linMat, N * 5), glass = inst(scene, unit, glassMat, N, false);
  glass.castShadow = false;
  const C_MODEL = new THREE.Color(0xf1ece2), C_ALU = new THREE.Color(0xc4cbd2), C_WHITE = new THREE.Color(0xf3efe6), C_DARK = new THREE.Color(0x3b3e44), C_HI = new THREE.Color(0xff7a2e);
  for (let i = 0; i < N * 5; i++) { outer.setColorAt(i, C_MODEL); lining.setColorAt(i, C_WHITE); }
  const zi = i => Z0 + (i + 0.5) * PITCH;
  const putPiece = (mesh, idx, z, k, lx, ly, sx, sy, th, extraRot = 0, lift = 0, sc = 1) => {
    if (sx <= 0.001 || sy <= 0.001 || sc <= 0.001) { _o.scale.set(0, 0, 0); _o.position.set(0, -50, 0); _o.updateMatrix(); mesh.setMatrixAt(idx, _o.matrix); return; }
    const a = th + extraRot, c = Math.cos(a), s = Math.sin(a), yc = ycOf(z, th);
    _o.position.set(lx * c - ly * s, yc + lx * s + ly * c + lift, z); _o.rotation.set(0, 0, a); _o.scale.set(sx * sc, sy * sc, SD); _o.updateMatrix(); mesh.setMatrixAt(idx, _o.matrix);
  };
  // build state (set by the timeline each frame)
  const B = { k: 0, front: Z0 + L, cut: false, clad: i => 0, hi: -1, vis: false };
  const setBridge = t => {
    outer.visible = lining.visible = glass.visible = B.vis;
    if (!B.vis) return;
    for (let i = 0; i < N; i++) {
      const z = zi(i), th = theta(z, B.k), show = z < B.front;
      const cl = B.clad(i), flip = cl > 0 && cl < 1 ? (1 - ease.out(cl)) * 0.9 : 0, lift = cl > 0 && cl < 1 ? (1 - ease.out(cl)) * 2.5 : 0;
      const g = glassW(z) * (B.glassOn ?? 1);
      const side = (W - g) / 2;
      const o = i * 5, sh = show ? 1 : 0;
      putPiece(outer, o + 0, z, B.k, W / 2 - TH / 2, 0, TH, H, th, flip, lift, B.cut ? 0 : sh);
      putPiece(outer, o + 1, z, B.k, -W / 2 + TH / 2, 0, TH, H, th, flip, lift, sh);
      putPiece(outer, o + 2, z, B.k, 0, -H / 2 + TH / 2, W, TH, th, flip, lift, sh);
      putPiece(outer, o + 3, z, B.k, -W / 2 + side / 2, H / 2 - TH / 2, side, TH, th, flip, lift, sh);
      putPiece(outer, o + 4, z, B.k, W / 2 - side / 2, H / 2 - TH / 2, side, TH, th, flip, lift, sh);
      putPiece(glass, i, z, B.k, 0, H / 2 - TH / 2, g, TH * 0.6, th, flip, lift, sh);
      const iw = W - 2 * TH, ih = H - 2 * TH, ls = Math.max(0, (iw - g) / 2);
      putPiece(lining, o + 0, z, B.k, iw / 2 - LT / 2, 0, LT, ih, th, 0, 0, B.cut ? 0 : sh);
      putPiece(lining, o + 1, z, B.k, -iw / 2 + LT / 2, 0, LT, ih, th, 0, 0, sh);
      putPiece(lining, o + 2, z, B.k, 0, -ih / 2 + LT / 2, iw, LT, th, 0, 0, sh);
      putPiece(lining, o + 3, z, B.k, -iw / 2 + ls / 2, ih / 2 - LT / 2, ls, LT, th, 0, 0, sh);
      putPiece(lining, o + 4, z, B.k, iw / 2 - ls / 2, ih / 2 - LT / 2, ls, LT, th, 0, 0, sh);
      const cc = cl >= 1 ? C_ALU : cl > 0 ? _c.copy(C_MODEL).lerp(C_ALU, ease.out(cl)) : C_MODEL;
      for (let p = 0; p < 5; p++) outer.setColorAt(o + p, cc);
      const base = z < -16 ? C_DARK : C_WHITE;
      for (let p = 0; p < 5; p++) lining.setColorAt(o + p, p === 2 && i <= B.hi ? C_HI : base);
    }
    outer.instanceMatrix.needsUpdate = lining.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true;
    outer.instanceColor.needsUpdate = lining.instanceColor.needsUpdate = true;
  };
  const inFloor = (z, k) => { const th = theta(z, k), d = Math.min(W / 2 / Math.max(1e-3, Math.abs(Math.sin(th))), H / 2 / Math.max(1e-3, Math.abs(Math.cos(th)))); return ycOf(z, th) - d + TH + LT; };

  // south room: art on the far wall + spotlights; north room: plinths + visitors at the glass
  const artG = new THREE.Group(); scene.add(artG);
  const artCols = [0xe2492f, 0x2f5fa8, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xffffff];
  const ax = -W / 2 + TH + LT + 0.08;
  [[-27, 6.2, 2.2, 2.8], [-23, 6.0, 1.8, 2.2], [-19.5, 6.4, 2.4, 3.0], [-26, 10.6, 1.6, 2.0], [-21.5, 10.2, 2.6, 2.0]].forEach(([z, y, w, h], n) => {
    const fr = kit.box(artG, [0.12, h + 0.3, w + 0.3], 0x222222, [ax, y - h / 2 - 0.15, z]);
    const cv = kit.box(artG, [0.14, h, w], artCols[n % 6], [ax + 0.02, y - h / 2, z], { emissive: artCols[n % 6], emissiveIntensity: 0.35 });
    kit.box(artG, [0.16, h * 0.4, w * 0.5], artCols[(n + 2) % 6], [ax + 0.04, y - h * 0.65, z + w * 0.1]);
  });
  const spotMat = new THREE.MeshBasicMaterial({ color: 0xfff1c2, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending });
  const spots = [];
  for (const z of [-27, -23, -19.5]) for (const y of [8.2, 12.6]) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 14, 1, true), spotMat); c.position.set(-1.6, y - 1.6, z); c.rotation.z = -0.65; artG.add(c); spots.push(c); }
  const plinths = new THREE.Group(); scene.add(plinths);
  for (const [x, z] of [[2.5, 22], [-1, 26], [3, 27.5]]) { const fy = inFloor(z, 1); kit.box(plinths, [1.2, 1.1, 1.2], 0xf6f2e8, [x, fy, z]); const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0x2f5fa8)); s.position.set(x, fy + 1.7, z); s.castShadow = true; plinths.add(s); sculpts.push(s); }
  const gazers = [];
  for (let n = 0; n < 5; n++) { const z = 19 + n * 2.2; gazers.push(kit.person(scene, [-4.2 + (n % 2) * 0.8, inFloor(z, 1), z])); }
  // people walking through the gallery (S4, S9, S17)
  const insiders = [];
  for (let n = 0; n < 10; n++) insiders.push({ p: kit.person(scene, [0, 0, 0]), z0: n * 6.3, v: n % 2 ? 1.3 : -1.1, x: (n % 3 - 1) * 0.7 });

  // ---------------- naive version: plain gallery box + footbridge (S1-S3) ----------------
  const naive = kit.box(scene, [W, H, 1], 0xf1ece2, [0, 0, 0]);
  naive.geometry.translate(0, H / 2, 0);
  const NB0 = -38, NBL = 16;
  const fbG = new THREE.Group(); scene.add(fbG);
  kit.box(fbG, [2.4, 0.35, 38], 0xb08a5a, [0, 0, 0]);
  for (const s of [-1, 1]) { kit.box(fbG, [0.1, 0.1, 38], 0x3a3f47, [s * 1.15, 1.05, 0]); for (let z = -18; z <= 18; z += 2) kit.box(fbG, [0.08, 1.05, 0.08], 0x3a3f47, [s * 1.15, 0.3, z]); }
  const FBX = 16;
  const painting = new THREE.Group(); painting.position.set(1.25, 1.1, 0); fbG.add(painting);
  kit.box(painting, [0.1, 1.5, 2.0], 0x5a3b22, [0, -1.5, 0]);
  kit.box(painting, [0.12, 1.2, 1.7], 0x2f5fa8, [0.02, -1.35, 0]);
  kit.box(painting, [0.14, 0.5, 0.6], 0xf2c14e, [0.04, -1.2, 0.3]);
  const fbFolk = [];
  for (let n = 0; n < 4; n++) fbFolk.push(kit.person(fbG, [n % 2 ? -0.5 : 0.4, 0.17, -3 + n * 2]));

  // ghost rooms (S5)
  const ghostMat1 = new THREE.MeshStandardMaterial({ color: 0xff6b3d, transparent: true, opacity: 0.35, depthWrite: false });
  const ghostMat2 = new THREE.MeshStandardMaterial({ color: 0x4f9fe0, transparent: true, opacity: 0.35, depthWrite: false });
  const ghost1 = new THREE.Mesh(unit, ghostMat1), ghost2 = new THREE.Mesh(unit, ghostMat2);
  ghost1.scale.set(W, H, 8); ghost2.scale.set(H, W, 8); scene.add(ghost1, ghost2);
  const edgeHi = [kit.box(scene, [40, 0.3, 0.5], 0xffd23a, [0, SB, -RZ], { emissive: 0xffd23a, emissiveIntensity: 0.8 }), kit.box(scene, [40, 0.3, 0.5], 0xffd23a, [0, 0, RZ], { emissive: 0xffd23a, emissiveIntensity: 0.8 })];

  // 60 m dimension line (S4)
  const dimM = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.6 });
  const dimLine = kit.box(scene, [0.3, 0.3, L], 0, [0, 17.5, 0], { material: dimM });
  const dimEnds = [-30, 30].map(z => kit.box(scene, [0.3, 2.2, 0.3], 0, [0, 16.4, z], { material: dimM }));
  // 90 degree arc (S6) at the north end
  const arcG = new THREE.Group(); arcG.position.set(0, 0, Z0 + L + 1.5); scene.add(arcG);
  const arcPts = [];
  const arc = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.22, 6, 40, Math.PI / 2), dimM); arcG.add(arc);

  // curved panels pile (S10)
  const curvG = new THREE.Group(); curvG.position.set(34, SB, -58); curvG.scale.setScalar(1.5); scene.add(curvG);
  const curvs = [];
  for (let n = 0; n < 9; n++) {
    const r = 2.2 + ((n * 5) % 7) * 0.7, a = 0.7 + (n % 3) * 0.35, hh = 2.2 + (n % 2) * 0.9;
    const m = new THREE.Group();
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hh, 20, 1, true, -a / 2, a), new THREE.MeshStandardMaterial({ color: [0xc4cbd2, 0xb8c0c8, 0xd2d7dc][n % 3], roughness: 0.4, metalness: 0.35, side: THREE.DoubleSide }));
    sh.position.set(0, hh / 2, -r); sh.castShadow = true; m.add(sh);
    m.rotation.set(0, 0, ((n % 3) - 1) * 0.35); m.userData = { home: V3(((n % 3) - 1) * 4, 0, (Math.floor(n / 3) - 1) * 3.2), sp: (n % 2 ? 1 : -1) * (0.5 + (n % 4) * 0.2) };
    curvG.add(m); curvs.push(m);
  }
  const warn = new THREE.Group(); curvG.add(warn);
  { const tri = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.2, 3), kit.mat(0xf2c14e)); tri.rotation.x = Math.PI / 2; tri.position.y = 7; warn.add(tri); kit.box(warn, [0.25, 0.9, 0.25], 0x222222, [0, 6.6, 0.12]); kit.box(warn, [0.25, 0.25, 0.25], 0x222222, [0, 6.1, 0.12]); }
  // one straight strip (S11), standing on the south lawn
  const loneG = new THREE.Group(); loneG.position.set(22, SB, -38); scene.add(loneG);
  const lone = kit.box(loneG, [0.4, 0.12, 10], 0xc4cbd2, [0, 0, 0], { roughness: 0.35, metalness: 0.35 });
  const loneMarks = [kit.box(loneG, [0.06, 0.8, 0.06], 0xff6b3d, [-0.2, 0, 4.8]), kit.box(loneG, [0.06, 0.8, 0.06], 0xff6b3d, [0.2, 0, 4.8])];
  const loneCrew = [kit.person(scene, [24, SB, -42]), kit.person(scene, [20.5, SB, -34.5])];

  // sunbeam stripe on the floor under the slit (S15)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6, 1), beamMat); scene.add(beam);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1);
  gus.rotation.order = 'ZYX';
  const splashL = [];
  for (let n = 0; n < 40; n++) splashL.push({ a: n * 2.4, v: 2 + (n % 5) * 0.8, u: 3 + (n % 4) * 1.2 });
  const splash = inst(scene, new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: 0xf4fbff }), splashL.length, false);
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); ringM.rotation.x = Math.PI / 2; scene.add(ringM);
  const GUS_SCALE_GAG = 1.2;
  const gT = T0(16), landT = gT + 0.7, slideEnd = gT + 1.9;
  const slideZ = t => lerp(-27, 4, Math.pow(clamp((t - landT) / (slideEnd - landT)), 1.7));
  // find when the roof tilts past the tipping angle
  let tipT = slideEnd;
  for (let t = landT; t < slideEnd; t += 0.01) if (theta(slideZ(t), 1) > 0.55) { tipT = t; break; }
  const roofPt = z => secPt(0, H / 2, z, 1);
  const tipP = roofPt(slideZ(tipT)), tipTh = theta(slideZ(tipT), 1);
  const fallV = V3(-Math.sin(tipTh) * 5, 0.5, 3.5);
  let splashT = tipT + 2;
  for (let s = 0; s < 3; s += 0.01) { if (tipP.y + fallV.y * s - 4.9 * s * s <= WATER_Y + 0.3) { splashT = tipT + s; break; } }
  const fallPos = t => { const s = t - tipT; return V3(tipP.x + fallV.x * s, Math.max(WATER_Y + 0.3, tipP.y + fallV.y * s - 4.9 * s * s), tipP.z + fallV.z * s); };
  const splashP = fallPos(splashT);
  const gusGag = t => {
    if (t < landT) { const k = ease.out(clamp((t - gT) / (landT - gT))); const p = roofPt(-27); return { p: V3(p.x - lerp(16, 0, k), p.y + 0.25 + lerp(7, 0, k), p.z + lerp(-10, 0, k)), roll: 0, yaw: -Math.PI / 2, fly: true }; }
    if (t < tipT) { const z = slideZ(t), th = theta(z, 1), p = roofPt(z); return { p: V3(p.x - Math.sin(th) * 0.25, p.y + Math.cos(th) * 0.25, z), roll: th, yaw: -Math.PI / 2, fly: false }; }
    if (t < splashT) { const p = fallPos(t); return { p, roll: tipTh + (t - tipT) * 4, yaw: -Math.PI / 2, fly: true }; }
    const s = t - splashT; return { p: V3(splashP.x + s * 1.2, WATER_Y + 0.05 + Math.sin(s * 5) * 0.08, splashP.z), roll: Math.sin(s * 6) * 0.15, yaw: -Math.PI / 2 + s * 0.6, fly: s > 0.5 };
  };
  // final perch: a railing post on the north bank, downstream of the bridge
  const PERCH = V3(60, 1.25, RZ + 1.4);
  kit.box(scene, [0.3, 1.25, 0.3], 0x6b4a33, [PERCH.x, 0, PERCH.z]);
  for (let x = 8; x < 80; x += 2.5) if (Math.abs(x - PERCH.x) > 0.5) kit.box(scene, [0.2, 1.1, 0.2], 0x6b4a33, [x, 0, PERCH.z]);
  kit.box(scene, [72, 0.15, 0.15], 0x6b4a33, [44, 1.0, PERCH.z]);

  // ---------------- labels / bubbles ----------------
  const Lb = {
    two: kit.label(scene, 'TWO BUILDINGS?', [0, 0, 0], 1),
    m60: kit.label(scene, '60 M', [0, 0, 0], 1),
    tall: kit.label(scene, 'TALL + DARK', [0, 0, 0], 1, { color: '#ffb08f' }),
    wide: kit.label(scene, 'WIDE + BRIGHT', [0, 0, 0], 1, { color: '#a9d6ff' }),
    d90: kit.label(scene, '90°', [0, 0, 0], 1),
    nowin: kit.label(scene, 'NO WINDOWS', [0, 0, 0], 1),
    glass: kit.label(scene, 'FULL-HEIGHT GLASS', [0, 0, 0], 1),
    fw: kit.label(scene, 'FLOOR → WALL', [0, 0, 0], 1, { color: '#ffc08f' }),
    diff: kit.label(scene, 'EVERY PANEL DIFFERENT', [0, 0, 0], 1),
    cm40: kit.label(scene, '40 CM', [0, 0, 0], 1),
    straight: kit.label(scene, 'ALL STRAIGHT', [0, 0, 0], 1),
    cm25: kit.label(scene, '25 CM', [0, 0, 0], 1),
    m1000: kit.label(scene, '1,000 M²', [0, 0, 0], 1),
    x2: kit.label(scene, '2× GALLERY SPACE', [0, 0, 0], 1),
    title: kit.label(scene, 'THE TWIST', [0, 0, 0], 1),
    sub: kit.label(scene, 'JEVNAKER, NORWAY', [0, 0, 0], 1, { weight: 700 }),
  };
  const Bb = { splosh: kit.bubble(scene, 'SPLOSH!', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1) };
  Object.values(Lb).concat(Object.values(Bb)).forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const twistT = wt(/twist/i, 6, 1.6) - 0.1;
  const cladT0 = T0(12) + 0.1, cladT1 = T1(12) - 0.2;
  const extendT = T0(3) + 1.3;
  on(t => {
    setFoam(t);
    // traffic, walkers
    traffic.forEach(o => { const x = -300 + (((o.x0 + o.v * t) % 600) + 600) % 600; o.c.position.set(x, 0, o.z); });
    walkers.forEach((w, n) => {
      const u = (((w.x0 + w.v * t) % 120) + 120) % 120;
      if (w.kind === 0) w.p.position.set(-60 + u, SB + Math.abs(Math.sin(t * 8 + n)) * 0.06, -26 + w.off - 1);
      else if (w.kind === 1) w.p.position.set(-1 + w.off, SB + Math.abs(Math.sin(t * 8 + n)) * 0.06, -88 + u * 0.5);
      else if (w.kind === 2) w.p.position.set(-40 + u * 0.9, Math.abs(Math.sin(t * 8 + n)) * 0.06, 21.5 + w.off);
      else w.p.position.set(0.5 - w.off, Math.abs(Math.sin(t * 8 + n)) * 0.06, 30 + u * 0.35);
      w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
    });
    streamers.forEach((o, n) => { o.p.visible = t >= T0(16); const x = 8 + ((((o.x0 - o.v * t) % 87) + 87) % 87); o.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.07, o.z); });
    lawnFolk.forEach((o, n) => { const a = o.a0 + o.v * t; o.p.position.set(o.c[0] + Math.cos(a) * o.r, SB + Math.abs(Math.sin(t * 7 + n)) * 0.05, o.c[1] + Math.sin(a) * o.r); });
    sculpts[0].rotation.y = t * 0.5; sculpts.forEach((s, n) => { if (n > 0 && s.geometry.type === 'IcosahedronGeometry') s.rotation.y = t * 0.8 + n; });
    sculpts[5] && (sculpts[5].rotation.y = t * 0.3);
    // golden hour
    setGolden(t >= T0(18) ? prog(t, T0(18) - 0.2, 1.2) : 0);
    // ---- naive gallery + footbridge
    const nOn = t >= T0(1) && t < T0(4);
    naive.visible = nOn;
    if (nOn) {
      const up = prog(t, T0(1) + 0.2, 0.6, ease.back);
      const ex = prog(t, extendT, 2.0, ease.inOut);
      const len = lerp(NBL, L, ex), cz = lerp(NB0, 0, ex);
      naive.scale.set(1, Math.max(0.01, up), len);
      naive.position.set(0, lerp(SB, floorY(cz), ex) + 0 * up, cz);
    }
    // naive box geometry is centred in y by kit.box (translate h/2); scaled about the base
    fbG.visible = t >= T0(1) && t < T0(4);
    if (fbG.visible) {
      const sl = prog(t, T0(1) + 1.6, 1.2, ease.out), sink = prog(t, extendT + 1.2, 1.0, ease.in);
      fbG.position.set(FBX, lerp(SB, 1.5, 0.5) - sink * 6, lerp(-60, 0, sl));
      fbG.rotation.x = 0.0;
      painting.rotation.x = t >= T0(2) ? Math.sin((t - T0(2)) * 5) * 0.22 : 0;
      fbFolk.forEach((p, n) => { p.visible = t >= T0(2) - 0.2; p.position.y = 0.17 + Math.abs(Math.sin(t * 6 + n)) * 0.12; p.rotation.z = Math.sin(t * 4 + n) * 0.1; });
    }
    // ---- bridge state
    B.vis = t >= T0(4);
    B.k = t < twistT ? 0 : prog(t, twistT, 1.8, ease.inOut);
    B.front = Z0 + L + 1;
    B.cut = t >= T0(7) && t < T0(10);
    B.hi = t >= T0(9) && t < T0(10) ? Math.floor(N * prog(t, T0(9) + 0.3, D(9) - 0.6, ease.inOut)) : -1;
    B.clad = i => (t < cladT0 ? 0 : clamp((t - (cladT0 + (i / N) * (cladT1 - cladT0 - 0.6))) / 0.6));
    B.glassOn = t >= T0(8) - 0.2 ? 1 : 0;
    setBridge(t);
    // glow (S17+)
    linMat.emissiveIntensity = t >= T0(17) ? 0.35 * prog(t, T0(17), 1.0) : 0;
    // inside props
    artG.visible = t >= T0(7) && t < T0(10);
    spots.forEach((s, n) => { s.material.opacity = 0.13 + 0.05 * Math.sin(t * 3 + n); });
    plinths.visible = t >= T0(7);
    gazers.forEach((p, n) => { p.visible = t >= T0(7) && t < T0(16); p.position.y = inFloor(p.position.z, 1) + Math.abs(Math.sin(t * 2 + n)) * 0.05; p.rotation.y = Math.sin(t + n) * 0.4; });
    insiders.forEach((o, n) => {
      const on4 = t >= T0(4) && t < T0(5) + 0.1, on9 = t >= T0(9) && t < T0(10), on17 = t >= T0(17) && t < T0(18);
      o.p.visible = on4 || on9 || on17;
      if (!o.p.visible) return;
      const z = Z0 + 1 + ((((o.z0 + o.v * t * (on4 ? 2.5 : 1)) % 58) + 58) % 58);
      o.p.position.set(o.x * (1 - theta(z, B.k) / 1.6), inFloor(z, B.k) + Math.abs(Math.sin(t * 8 + n)) * 0.06, z);
      o.p.rotation.y = o.v > 0 ? 0 : Math.PI;
    });
    // ghost rooms + bank edges (S5)
    const g5 = t >= T0(5) && t < T0(6);
    ghost1.visible = ghost2.visible = g5; edgeHi.forEach(m => (m.visible = g5 && Math.sin(t * 9) > -0.3));
    if (g5) {
      const k1 = pk(t, T0(5) + 1.4, 0.5), k2 = pk(t, T0(5) + 2.0, 0.5);
      ghost1.scale.set(0.6 * W * k1 + 1e-3, 0.6 * H * k1 + 1e-3, 5 * k1 + 1e-3); ghost1.position.set(0, 17 + 0.3 * H + Math.sin(t * 2) * 0.4, -24);
      ghost2.scale.set(0.6 * H * k2 + 1e-3, 0.6 * W * k2 + 1e-3, 5 * k2 + 1e-3); ghost2.position.set(0, 17 + 0.3 * W + Math.sin(t * 2 + 1) * 0.4, 24);
      ghost1.rotation.y = ghost2.rotation.y = Math.sin(t * 1.5) * 0.15;
    }
    // 60 m line (S4)
    const d60 = t >= T0(4) && t < T0(5);
    dimLine.visible = d60; dimEnds.forEach(m => (m.visible = d60));
    if (d60) { const k = prog(t, wt(/sixty/i, 4, 0.8) - 0.2, 0.8, ease.out); dimLine.scale.z = Math.max(0.01, k); dimLine.position.set(0, 17.5, 0); }
    // 90 arc (S6)
    arcG.visible = t >= twistT && t < T0(7);
    if (arcG.visible) { const k = B.k; arc.geometry.dispose(); arc.geometry = new THREE.TorusGeometry(8.5, 0.25, 6, 40, Math.max(0.02, Math.PI / 2 * k)); arcG.position.set(0, ycOf(30, theta(30, B.k)), Z0 + L + 1.5); arc.rotation.z = Math.PI / 2; }
    // curved panels (S10)
    curvG.visible = t >= T0(10) && t < T0(11);
    if (curvG.visible) curvs.forEach((m, n) => { const k = pk(t, T0(10) + 0.3 + n * 0.22, 0.5); const h = m.userData.home; m.position.set(h.x, h.y + (1 - k) * 8, h.z); m.scale.setScalar(Math.max(0.01, k)); m.rotation.y = n * 0.9 + t * m.userData.sp * 0.5; });
    warn.visible = false; warn.rotation.y = Math.sin(t * 4) * 0.3; warn.position.y = Math.abs(Math.sin(t * 5)) * 0.3;
    // lone strip (S11)
    loneG.visible = t >= T0(11) && t < T0(12);
    if (loneG.visible) { const k = prog(t, wt(/straight/i, 11, 1.4) - 0.2, 0.7, ease.back); loneG.position.y = SB + 0.4 + (1 - k) * 9; loneG.rotation.y = 0.3 + (1 - k) * 1.5 + Math.sin(t * 1.4) * 0.08; loneMarks.forEach(m => (m.visible = t > wt(/forty/i, 11, 3) - 0.1)); }
    loneCrew.forEach((p, n) => { p.visible = loneG.visible; p.rotation.y = t * 0.5 + n; });
    // sunbeam (S14-S15)
    const bOn = t >= T0(14) && t < T0(16);
    beam.visible = bOn;
    if (bOn) { const z = -9, top = secPt(0, H / 2, z, 1), fy = inFloor(z, 1); beam.position.set(top.x * 0.5, (top.y + fy) / 2, z); beam.scale.set(0.6, (top.y - fy) / 6, 1); beam.rotation.z = theta(z, 1) * 0.5; beamMat.opacity = 0.12 + 0.05 * Math.sin(t * 4); }
    // ---- Gus
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const g = gusGag(t);
      gus.scale.setScalar(GUS_SCALE_GAG);
      gus.position.copy(g.p); gus.rotation.set(0, g.yaw, g.roll);
      gus.userData.flap(t, g.fly);
    }
    if (t >= T0(19)) {
      gOn = true; const k = prog(t, T0(19), 0.8, ease.out);
      gus.scale.setScalar(0.8);
      gus.position.set(PERCH.x + lerp(3, 0, k), PERCH.y + lerp(2.2, 0, k) + (k >= 1 ? Math.abs(Math.sin(t * 3.1)) * 0.03 : 0), PERCH.z + lerp(1.5, 0, k));
      gus.rotation.set(0, 1.07 + (k >= 1 ? Math.sin(t * 2.2) * 0.15 : 0), 0);
      const burst = k >= 0.98 && ((t - T0(19) - 1.0) % 1.0) < 0.4 && t > T0(19) + 1.0;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
    const sOn = t >= splashT && t < splashT + 1.4 && t < T0(17);
    splash.visible = ringM.visible = sOn;
    if (sOn) {
      const s = t - splashT;
      splashL.forEach((q, n) => { _o.position.set(splashP.x + Math.cos(q.a) * q.v * s, Math.max(WATER_Y, WATER_Y + q.u * s - 4.9 * s * s), splashP.z + Math.sin(q.a) * q.v * s); _o.rotation.set(0, 0, 0); _o.scale.setScalar(Math.max(0.01, 1 - s / 1.4)); _o.updateMatrix(); splash.setMatrixAt(n, _o.matrix); });
      splash.instanceMatrix.needsUpdate = true;
      ringM.position.set(splashP.x, WATER_Y + 0.05, splashP.z); ringM.scale.setScalar(0.5 + s * 3); ringM.material.opacity = 0.8 * (1 - s / 1.4);
    }
  });

  // ---------------- overlays in camera space ----------------
  const TOP = 0.74, BOT = -0.74;
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const post = (t, cam) => {
    shown(Lb.two, t, wt(/two/i, 2, 1.2), T0(3), 0, TOP, 0.075, cam);
    shown(Lb.m60, t, wt(/sixty/i, 4, 0.8), T0(5), 0, TOP, 0.09, cam);
    shown(Lb.tall, t, T0(5) + 1.4, T0(6), 0, TOP, 0.07, cam);
    shown(Lb.wide, t, T0(5) + 2.0, T0(6), 0, BOT, 0.07, cam);
    shown(Lb.d90, t, wt(/ninety/i, 6, 2.5), T0(7), 0, TOP, 0.1, cam);
    shown(Lb.nowin, t, wt(/windows/i, 7, 2.0), T0(8), 0, TOP, 0.075, cam);
    shown(Lb.glass, t, wt(/glass/i, 8, 2.0), T0(9), 0, TOP, 0.07, cam);
    shown(Lb.fw, t, T0(9) + 0.6, T0(10), 0, TOP, 0.08, cam);
    shown(Lb.diff, t, T0(10) + 2.4, T0(11), 0, TOP, 0.065, cam);
    shown(Lb.cm40, t, wt(/forty/i, 11, 3), T0(12), 0, TOP, 0.09, cam);
    shown(Lb.straight, t, T0(13) + 0.3, T0(14), 0, TOP, 0.075, cam);
    shown(Lb.cm25, t, wt(/twenty/i, 15, 1.8), T0(16), 0, TOP, 0.09, cam);
    shown(Lb.m1000, t, wt(/thousand|1000|1,000/i, 17, 2.5), T0(18), 0, TOP, 0.09, cam);
    shown(Lb.x2, t, wt(/doubles/i, 17, 1.4), T0(18), 0, BOT, 0.065, cam);
    shown(Lb.title, t, T0(18) + 0.4, T0(19), 0, 0.8, 0.09, cam);
    shown(Lb.sub, t, T0(18) + 0.9, T0(19), 0, 0.5, 0.05, cam);
    if (t >= splashT && t < T0(17)) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.7, 1.4, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(Bb.splosh, cam, clamp(hx + 0.08, -0.75, 0.5), clamp(hy + 0.08, 0.22, 0.62), 0.085, pk(t, splashT));
    } else Bb.splosh.visible = false;
    if (t >= T0(19) + 0.35) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.75, 1.3, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(Bb.next, cam, clamp(hx + 0.12, -0.8, 0.55), Math.min(hy - 0.02, -0.33), 0.075, pk(t, T0(19) + 0.35));
    } else Bb.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = ease.cruise(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const path = (p0, p1, l0, l1, e = ease.cruise) => (t, u) => { const k = e(u); return { pos: [0, 1, 2].map(j => lerp(p0[j], p1[j], k)), look: [0, 1, 2].map(j => lerp(l0[j], l1[j], k)) }; };
  // S0 hook: fast low run up the river, skimming the pine bank
  dir.follow(0, (t, u) => {
    const x = lerp(-230, -26, ease.cruise(u)), y = 1.2 + Math.sin(t * 2.1) * 0.3, z = 13.8 + Math.sin(t * 1.4) * 0.4;
    return { pos: [x, y, z], look: [x + 8, 1.8, lerp(20, 8, ease.in(u))] };
  });
  // S1-S2 the naive version: wide on the box + footbridge, then close on the footbridge
  dir.follow(T0(1), (t, u) => {
    const k = ease.cruise(clamp((t - T0(1)) / (T0(3) - T0(1))));
    return { pos: [lerp(44, 24, k), lerp(16, 5.5, k), lerp(-56, -9, k)], look: [lerp(8, FBX + 1, k), lerp(4, 2.3, k), lerp(-30, 0, k)] };
  });
  dir.follow(T0(3), path([52, 20, -22], [44, 15, 6], [0, 5, -10], [0, 5, 2]));
  // S4 fly along the long box, close on its east side
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u), z = lerp(-44, 20, k); return { pos: [16 + Math.sin(u * 3) * 1.5, lerp(10, 15, k), z], look: [0, 8, z + 20] }; });
  dir.follow(T0(5), path([70, 12, -8], [58, 13, 4], [0, 11, 0], [0, 11, 0]));
  dir.follow(T0(6), orbitF(0, 8, 0, 34, 27, 9, 6, 0.2, 1.0, 0));
  // S7-S8 cutaway: from the dark tall room in the south to the bright wide room in the north
  dir.follow(T0(7), path([10, 8.5, -27], [8.5, 9.5, -20], [-3, 7.5, -25], [-3, 7, -21]));
  dir.follow(T0(8), (t, u) => {
    const k = ease.cruise(clamp((t - T0(8)) / (T0(10) - T0(8))));
    return { pos: [lerp(6, 14, k), lerp(19, 17, k), lerp(16, -8, k)], look: [lerp(-2, 0, k), lerp(2.5, 4, k), lerp(25, 2, k)] };
  });
  dir.follow(T0(10), orbitF(34, SB, -58, 25, 18, 10, 7, -0.3, 0.4, 2));
  // S11 the lone strip, close
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 1.1, k), r = lerp(9, 6.5, k); return { pos: [22 + Math.sin(a) * r, SB + lerp(5, 3.4, k), -38 + Math.cos(a) * r], look: [22, SB + 0.8, -38] }; });
  // S12 track the cladding front along the east side
  dir.follow(T0(12), (t, u) => { const f = Z0 + L * clamp((t - cladT0) / (cladT1 - cladT0 - 0.3)); const z = lerp(-36, 26, ease.cruise(u)); return { pos: [lerp(17, 13, u), lerp(12, 9, u), z - 4], look: [0, 7, z + 4] }; });
  dir.follow(T0(13), orbitF(0, 6, 0, 30, 24, 3, 6, 2.4, 1.7, 2));
  // S14-S15 inside: walk south from the wide end, then look up at the slit
  dir.follow(T0(14), (t, u) => {
    const k = clamp((t - T0(14)) / (T0(16) - T0(14)));
    const z = lerp(27, -1, ease.cruise(k)), fy = inFloor(z, 1);
    const sl = secPt(0, H / 2 - 0.5, -9, 1);
    const up = smooth((k - 0.5) / 0.35);
    return { pos: [lerp(1.6, 0.8, k), fy + 2.6, z], look: [lerp(-1, sl.x, up), lerp(fy + 2.4, sl.y, up), lerp(z - 10, -9, up)] };
  });
  // S16 Gus gag: follow him, side-on, then frame the splash below
  dir.follow(T0(16), (t, u) => {
    const g = gusGag(Math.min(t, splashT + 0.2)).p;
    const after = smooth((t - splashT + 0.3) / 0.8);
    const pos = [g.x - lerp(14, 10, after), g.y + lerp(4, 6, after), g.z + lerp(-6, -12, after)];
    const look = [g.x, g.y + lerp(0.5, -2.5, after), g.z];
    return { pos, look };
  });
  dir.follow(T0(17), path([46, 2.6, 25.5], [13, 4.2, 27], [0, 6, 6], [0, 7, -4]));
  dir.follow(T0(18), path([50, 1.8, 10], [34, 3.4, -7], [0, 7, 2], [0, 8, -2]));
  // S19 final: side view of Gus on the post, camera east of him pushing in, river + trees + bridge behind
  dir.follow(T0(19), (t, u) => {
    const g = PERCH.clone(); g.y += 0.7;
    const d = lerp(6.4, 4.2, ease.linear(u)), a = lerp(-0.2, -0.75, u);
    const fw = V3(-Math.cos(a), 0, Math.sin(a));
    const pos = g.clone().addScaledVector(fw, -d); pos.y += 2.0;
    const pitch = Math.atan2(2.0, d) - 0.19;
    const look = pos.clone().addScaledVector(fw, 10); look.y -= Math.tan(pitch) * 10;
    return { pos: pos.toArray(), look: look.toArray() };
  });
  dir.punch([wt(/two/i, 2, 1.2), wt(/bridge/i, 3, 1.5), wt(/sixty/i, 4, 0.8), wt(/ninety/i, 6, 2.5), wt(/windows/i, 7, 2), wt(/glass/i, 8, 2), T0(9) + 0.6, T0(10) + 2.4, wt(/forty/i, 11, 3), wt(/twist/i, 13, 2.5), wt(/twenty/i, 15, 1.8), splashT, wt(/thousand|1000|1,000/i, 17, 2.5), T0(18) + 0.4].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/two/i, 2, 1.2), wt(/sixty/i, 4, 0.8), T0(5) + 1.4, T0(5) + 2.0, wt(/ninety/i, 6, 2.5), wt(/windows/i, 7, 2), wt(/glass/i, 8, 2), T0(9) + 0.6, T0(10) + 2.4, wt(/forty/i, 11, 3), T0(13) + 0.3, wt(/twenty/i, 15, 1.8), splashT, wt(/doubles/i, 17, 1.4), wt(/thousand|1000|1,000/i, 17, 2.5), T0(18) + 0.4, T0(19) + 0.35].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 8; k++) sfx.push({ t: cladT0 + k * (cladT1 - cladT0) / 8, type: 'pop' });
  sfx.push({ t: T0(1) + 0.6, type: 'thud' }, { t: extendT + 2.0, type: 'thud' }, { t: landT, type: 'thud' }, { t: twistT + 1.8, type: 'ding' }, { t: cladT1, type: 'ding' }, { t: T0(10) + 0.5, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera clipping check ----------------
  const bad = [];
  for (let t = 0; t < timing.duration; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const c = camera.position;
    const inside = Math.abs(c.z) < 30 && Math.abs(c.x) < 7.5 && c.y < 15 && c.y > 0.5;
    const allowed = B.cut || (t >= T0(14) && t < T0(16));
    if ((inside && !allowed) || (c.y < WATER_Y + 0.8) || (c.z < -RZ && c.y < SB + 0.8)) bad.push(t.toFixed(1));
  }
  if (bad.length) console.error('the-twist-kistefos: CAMERA INSIDE GEOMETRY at', bad.join(','));
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
