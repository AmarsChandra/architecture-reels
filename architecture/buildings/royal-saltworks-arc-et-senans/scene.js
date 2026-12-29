// Royal Saltworks at Arc-et-Senans: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Plan: director's house at the origin, the semicircle (R = 185 m, 370 m across) bulges toward +z, the entrance gate at (0, 0, R).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (...a) => new THREE.Vector3(...a);
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const R = 185, DEP = 16, BH = 8;
  const arcPt = (a, r = R, y = 0) => V(Math.cos(a) * r, y, Math.sin(a) * r);

  // ======================= land, forest, village =======================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), L.tmat('grass', 625, 625)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const lawn = L.arcSlab(scene, 0, R - DEP / 2 - 1, 0, Math.PI, 0.02, 0.05, L.tmat('lawn', 0.125, 0.125), 48); lawn.castShadow = false;
  // the wooden brine pipe route (from the far spring to the east end of the right boiling hall)
  const pipeCurve = new THREE.CatmullRomCurve3([V(1150, 0.7, 330), V(900, 0.7, 180), V(650, 0.7, 230), V(420, 0.7, 90), V(260, 0.7, 30), V(160, 0.7, 4), V(103, 0.7, 0)]);
  const pipePts = pipeCurve.getSpacedPoints(200);
  const nearPipe = (x, z) => { let m = 1e9; for (let i = 0; i < pipePts.length; i += 2) { const dx = pipePts[i].x - x, dz = pipePts[i].z - z; m = Math.min(m, dx * dx + dz * dz); } return Math.sqrt(m); };
  const VIL = { x0: -280, x1: 280, z0: 250, z1: 400 };
  const tr = rng(7), crowns = [], cones = [], trunks = [];
  for (let x = -1300; x < 1350; x += 13) for (let z = -1000; z < 1300; z += 13) {
    const px = x + (tr() - 0.5) * 11, pz = z + (tr() - 0.5) * 11, rr = Math.hypot(px, pz - 40);
    if (rr < 300 || rr > 1250) continue;
    if (px > VIL.x0 - 20 && px < VIL.x1 + 20 && pz > VIL.z0 - 20 && pz < VIL.z1 + 15) continue;
    if (Math.abs(px) < 9 && pz > 0) continue;                                     // road south
    if (Math.abs(pz + 40) < 11 && px < 0) continue;                               // log road west
    if (px > 80 && nearPipe(px, pz) < 13) continue;                               // pipe ride
    if (rr > 800 && tr() < 0.5) continue;
    const s = 1.0 + tr() * 0.5;
    if (tr() < 0.45) cones.push({ p: [px, 0, pz], s: [s * 1.15, s * (1.1 + tr() * 0.3), s * 1.15], r: tr() * 6 });
    else crowns.push({ p: [px, 7.5 * s, pz], s: [s * 1.25, s * 1.35, s * 1.25], r: tr() * 6 });
    trunks.push({ p: [px, 0, pz], s: [s, s, s] });
  }
  { const g = new THREE.IcosahedronGeometry(4, 0); L.inst(scene, g, kit.mat(0x4f8c45), crowns); }
  { const g = new THREE.ConeGeometry(3.6, 11, 6); g.translate(0, 8, 0); L.inst(scene, g, kit.mat(0x3f7a44), cones); }
  { const g = new THREE.CylinderGeometry(0.35, 0.5, 4, 5); g.translate(0, 2, 0); L.inst(scene, g, kit.mat(P.trunk), trunks, false); }
  // roads
  kit.box(scene, [14, 0.06, 1200], 0, [0, 0.01, R + 610], { material: L.tmat('gravel', 3, 250) }).castShadow = false;
  kit.box(scene, [600, 0.06, 12], 0, [-400, 0.01, -40], { material: L.tmat('gravel', 125, 3) }).castShadow = false;
  // village (stone houses, tiled roofs)
  const vr = rng(19), villStone = L.tmat('stone', 2.5, 3), villRoof = L.tmat('roof', 0.33, 0.33);
  for (let n = 0; n < 60; n++) {
    const x = VIL.x0 + vr() * (VIL.x1 - VIL.x0), z = VIL.z0 + vr() * (VIL.z1 - VIL.z0); if (Math.abs(x) < 14) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.floor(vr() * 4) * Math.PI / 2 + (vr() - 0.5) * 0.2; scene.add(g);
    const w = 8 + vr() * 5, d = 7 + vr() * 3, h = 5 + vr() * 3;
    kit.box(g, [w, h, d], 0, [0, 0, 0], { material: villStone });
    L.prism(g, w + 0.8, 3.5, d + 0.8, 0, [0, h, 0], kit, villRoof).rotation.y = Math.PI / 2;
  }
  const villagers = kit.crowd(scene, 14, [-60, 260, 60, 390], 0, 5);

  // ======================= the saltworks =======================
  const works = new THREE.Group(); scene.add(works);
  // perimeter wall
  L.arcSlab(works, R + 14, R + 15.2, 0.0, Math.PI / 2 - 0.05, 0, 4, kit.mat(0xd8ccb2), 40);
  L.arcSlab(works, R + 14, R + 15.2, Math.PI / 2 + 0.05, Math.PI, 0, 4, kit.mat(0xd8ccb2), 40);
  // arc buildings (workers, coopers, blacksmiths, clerks); the gate building sits at 90 degrees
  const ARC = [[10, 14], [37, 15], [63, 14], [117, 14], [143, 15], [170, 14]];
  const arcB = ARC.map(([c, s]) => { const a0 = (c - s / 2) * Math.PI / 180, a1 = (c + s / 2) * Math.PI / 180; const b = L.arcBuilding(kit, works, R, a0, a1, DEP, BH); b.userData.a = c * Math.PI / 180; return b; });
  // doors on the inner face (facing the middle)
  ARC.forEach(([c]) => { const a = c * Math.PI / 180; for (const da of [-0.035, 0, 0.035]) { const p = arcPt(a + da, R - DEP / 2 - 0.05); const d = kit.box(works, [1.6, 2.8, 0.2], 0x5a3d26, [p.x, 0, p.z]); d.rotation.y = -(a + da) + Math.PI / 2; } });
  // gate building with the grotto
  const gate = new THREE.Group(); gate.position.set(0, 0, R); works.add(gate);
  kit.box(gate, [32, 9, 16], 0, [0, 0, 0], { material: L.tmat('stone', 8, 4.5) });
  L.prism(gate, 17, 6, 33, 0, [0, 9, 0], kit, L.tmat('roof', 0.33, 0.33)).rotation.y = Math.PI / 2;
  const recess = kit.box(gate, [8, 7.5, 0.4], 0x5b5246, [0, 0, 8.05]);
  const rocks = []; { const r = rng(5); const rk = (x, y, s) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), kit.mat([0xb9ad97, 0xa59a86, 0xc8bda8][rocks.length % 3], { roughness: 1 })); m.position.set(x, y, 8.4 + r() * 0.5); m.rotation.set(r() * 3, r() * 3, r() * 3); m.castShadow = true; gate.add(m); rocks.push(m); };
    for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; rk(Math.cos(a) * 4.9, 4.2 + Math.sin(a) * 4.0, 0.7 + r() * 0.35); }
    for (let y = 0.4; y < 4.3; y += 1.05) for (const s of [-1, 1]) rk(s * (4.6 + r() * 0.4), y, 0.65 + r() * 0.3);
    for (let n = 0; n < 26; n++) { const x = (r() < 0.5 ? -1 : 1) * (6 + r() * 9.5), y = 0.3 + r() * 7.5; rk(x, y, 0.45 + r() * 0.5); } }
  // urns pouring carved stone "water"
  const urnMat = kit.mat(0xd9cfbb), streamMat = new THREE.MeshStandardMaterial({ color: 0xc9d8de, roughness: 0.35, metalness: 0.1, emissive: 0x24343a });
  const urns = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 2.7, 5.4, 8.7); gate.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), urnMat); b.scale.y = 0.8; g.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.5, 12), urnMat); n.position.y = 0.8; g.add(n);
    g.rotation.z = -s * 0.35; g.scale.setScalar(0.8);
    for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 5.2, 6), streamMat); st.position.set(-s * (0.6 + k * 0.22), -2.4, 0.3 - k * 0.15); st.rotation.z = s * 0.5 + (k - 1.5) * 0.06; g.add(st); }
    return g; });
  const drips = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.05, metalness: 0.2, emissive: 0x3d6a85 })); gate.add(m); drips.push(m); }
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.2), new THREE.MeshStandardMaterial({ color: 0x6f8f9c, roughness: 0.05, metalness: 0.3 })); wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.04, 9.2); gate.add(wet);
  // Doric portico in front of the grotto
  const gCols = []; for (const x of [-14.4, -9.6, -4.8, 4.8, 9.6, 14.4]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 8, 12), kit.mat(0xf1e8d6)); c.geometry.translate(0, 4, 0); c.position.set(x, 0, 13); c.castShadow = true; gate.add(c); gCols.push(c); }
  const entab = new THREE.Group(); gate.add(entab);
  kit.box(entab, [32, 1.6, 6], 0xeee4d0, [0, 8, 11]); L.prism(entab, 32, 3.6, 6, 0xe8dcc4, [0, 9.6, 11], kit);
  // director's house: banded columns, pediment, belvedere, steps
  const dirH = new THREE.Group(); works.add(dirH);
  kit.box(dirH, [32, 15, 22], 0, [0, 0, 0], { material: L.tmat('stone', 8, 7.5) });
  kit.box(dirH, [32.4, 0.9, 22.4], 0xd8ccb2, [0, 15, 0]);
  for (let k = 0; k < 2; k++) for (let j = 0; j < 6; j++) kit.box(dirH, [2, 3, 0.2], 0x3d4650, [-12.5 + j * 5, 3 + k * 6.5, -11.05]);
  L.prism(dirH, 33, 6, 23, 0, [0, 15.9, 0], kit, L.tmat('roof', 0.33, 0.33)).rotation.y = Math.PI / 2;
  kit.box(dirH, [6, 4, 6], 0xf0e6d2, [0, 20, 0]); L.prism(dirH, 7, 2.2, 7, 0x7a4c3a, [0, 24, 0], kit);
  kit.box(dirH, [24, 0.5, 11.5], 0xd9cfbb, [0, 0, 16.75]); kit.box(dirH, [24, 0.5, 9], 0xd9cfbb, [0, 0.5, 15.5]); kit.box(dirH, [24, 0.5, 6.5], 0xd9cfbb, [0, 1.0, 14.25]);
  for (const x of [-10, -6, -2, 2, 6, 10]) L.bandedColumn(kit, dirH, [x, 1.5, 15.6], 12, 0.75);
  kit.box(dirH, [24, 1.4, 6], 0xeee4d0, [0, 14, 14]); L.prism(dirH, 25, 5, 6, 0xe8dcc4, [0, 15.4, 14], kit);
  const oculus = new THREE.Mesh(new THREE.CircleGeometry(1.2, 20), kit.mat(0x3d4650)); oculus.position.set(0, 17.2, 17.05); dirH.add(oculus);
  for (let j = 0; j < 3; j++) kit.box(dirH, [2.2, 4.5, 0.2], 0x3d4650, [-6 + j * 6, 1.5, 11.05]);
  // boiling halls (bernes) flanking the house, with roof vents
  const halls = [-1, 1].map(s => { const g = new THREE.Group(); works.add(g);
    kit.box(g, [80, 10, 26], 0, [0, 0, 0], { material: L.tmat('stone', 20, 5) });
    const band = kit.box(g, [80.2, 1.6, 26.2], 0x3d4650, [0, 4, 0]); g.userData.band = band;
    L.prism(g, 28, 12, 82, 0, [0, 10, 0], kit, L.tmat('roof', 0.33, 0.33)).rotation.y = Math.PI / 2;
    for (let k = 0; k < 4; k++) kit.box(g, [3, 3, 3], 0x7a4c3a, [-30 + k * 20, 20.5, 0]);
    for (let k = 0; k < 5; k++) kit.box(g, [3.4, 5, 0.3], 0x5a3d26, [-32 + k * 16, 0, 13.05]);
    return g; });
  // radial paths
  ARC.concat([[90, 0]]).forEach(([c]) => { const a = c * Math.PI / 180, len = R - DEP / 2 - 14; const m = kit.box(works, [len, 0.05, 4], 0,  [Math.cos(a) * (14 + len / 2), 0.04, Math.sin(a) * (14 + len / 2)], { material: L.tmat('gravel', len / 4, 1) }); m.rotation.y = -a; m.castShadow = false; });
  // barrels by the coopers
  const barrels = []; for (let k = 0; k < 14; k++) { const a = (143 + (k - 7) * 0.9) * Math.PI / 180, p = arcPt(a, R - DEP / 2 - 3 - (k % 2) * 1.3); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 1.1, 10), kit.mat(0x8a6040)); b.position.set(p.x, 0.55, p.z); b.castShadow = true; works.add(b); barrels.push(b); }
  // workers walking the radial paths
  const walkers = []; for (let n = 0; n < 34; n++) { const p = kit.person(works, [0, 0, 0]); walkers.push({ p, a: ARC.concat([[90, 0]])[n % 7][0] * Math.PI / 180 + (n % 2 ? 0.012 : -0.012), ph: n * 0.37, v: 0.012 + (n % 5) * 0.003 }); }
  // steam from the hall vents and smoke from the house chimneys
  const puffMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.6, depthWrite: false });
  const puffs = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), puffMat); works.add(m); puffs.push(m); }

  // ---- the pipe ----
  const NPIPE = 200;
  const pipeI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.55, 1, 8), kit.mat(0x8a6040), NPIPE); pipeI.castShadow = true; scene.add(pipeI);
  const ringI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.72, 0.72, 0.5, 8), kit.mat(0x5a3d26), NPIPE); scene.add(ringI);
  { const o = new THREE.Object3D(); for (let i = 0; i < NPIPE; i++) { const a = pipePts[i], b = pipePts[i + 1], d = b.clone().sub(a);
      o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); o.scale.set(1, d.length(), 1); o.updateMatrix(); pipeI.setMatrixAt(i, o.matrix);
      o.position.copy(a); o.scale.set(1, 1, 1); o.updateMatrix(); ringI.setMatrixAt(i, o.matrix); } }
  for (let i = 0; i < 4; i++) { const p = pipePts[i]; }
  const spring = new THREE.Group(); spring.position.copy(pipePts[0]).setY(0); scene.add(spring);
  kit.box(spring, [10, 1.2, 10], 0xbdb19a, [0, 0, 0]); kit.box(spring, [8, 0.1, 8], 0, [0, 1.15, 0], { material: kit.mat(0x6fb3d2, { roughness: 0.2 }) });
  const beads = []; for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9fe0ff, emissive: 0x2f7fb0, roughness: 0.2 })); scene.add(m); beads.push(m); }

  // ---- naive version: a long shed and scattered huts ----
  const shed = new THREE.Group(); scene.add(shed);
  kit.box(shed, [90, 8, 20], 0, [0, 0, 0], { material: L.tmat('wood', 3, 1) }); L.prism(shed, 22, 7, 92, 0x7a5a3c, [0, 8, 0], kit).rotation.y = Math.PI / 2;
  for (let k = 0; k < 3; k++) kit.box(shed, [2.5, 6, 2.5], 0x6a5a4a, [-30 + k * 30, 13, 0]);
  const hr = rng(31), huts = [];
  for (let n = 0; n < 18; n++) { let a = hr() * Math.PI * 2, r = 26 + hr() * 42; if (Math.sin(a) < -0.2 && Math.abs(Math.cos(a) * r) < 55) a = -a; const h = L.hut(kit, scene, [0xb08a62, 0xa47e58, 0xbb9670][n % 3]); h.userData.home = V(Math.cos(a) * r, 0, 60 + Math.sin(a) * r * 0.8); h.userData.rot = hr() * 6; huts.push(h); }
  const sacks = []; for (let k = 0; k < 16; k++) { const m = kit.box(scene, [1.2, 0.9, 0.8], 0xf2efe6, [-8 + (k % 6) * 1.4, Math.floor(k / 6) * 0.9, 44 + (k % 2) * 0.2]); sacks.push(m); }
  const sneaks = []; for (let n = 0; n < 5; n++) { const p = kit.person(scene, [0, 0, 0]); kit.box(p, [0.9, 0.6, 0.6], 0xf2efe6, [0, 1.75, 0]); sneaks.push(p); }
  const villagers0 = kit.crowd(scene, 14, [-110, -20, 110, 160], 0, 9);
  const ghost = new THREE.Group(); scene.add(ghost);
  { const gm = new THREE.MeshBasicMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.45, depthWrite: false }); L.arcSlab(ghost, R - 8, R + 8, 0, Math.PI, 0, 9, gm, 40); kit.box(ghost, [32, 15, 22], 0, [0, 0, 0], { material: gm }); }

  // ---- the boiling pan (interior set, far below the world) ----
  const pan = new THREE.Group(); pan.position.set(0, -400, 0); scene.add(pan);
  kit.box(pan, [60, 18, 40], 0, [0, -0.5, 0], { material: new THREE.MeshStandardMaterial({ color: 0x6a5240, emissive: 0x2a1c12, side: THREE.BackSide, roughness: 1 }) });
  for (let k = 0; k < 7; k++) kit.box(pan, [0.6, 17, 0.6], 0x4a3322, [-24 + k * 8, 0, -12]);
  for (let k = 0; k < 7; k++) { const b = kit.box(pan, [60, 0.8, 0.8], 0x4a3322, [0, 15, -18 + k * 6]); b.castShadow = false; }
  kit.box(pan, [20, 2.2, 13], 0x8a4a36, [0, 0, 0]);                                  // brick firebox
  const panI = kit.box(pan, [18.5, 0.9, 11.5], 0x2e2f33, [0, 2.2, 0], { metalness: 0.5, roughness: 0.5 });
  const brine = kit.box(pan, [17.7, 0.1, 10.7], 0, [0, 3.0, 0], { material: new THREE.MeshStandardMaterial({ color: 0xcfe6ee, emissive: 0x4a6a76, roughness: 0.15 }) });
  const crust = []; { const r = rng(8); for (let k = 0; k < 70; k++) { const m = kit.box(pan, [0.5 + r() * 0.9, 0.12, 0.5 + r() * 0.9], 0xffffff, [-8.3 + r() * 16.6, 3.05, -4.9 + r() * 9.8], { emissive: 0x777777 }); m.rotation.y = r() * 3; crust.push(m); } }
  const flames = []; for (let k = 0; k < 6; k++) { const arch = kit.box(pan, [2, 1.4, 0.2], 0x140c08, [-7.5 + k * 3, 0.2, 6.55]);
    for (let j = 0; j < 3; j++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2, 6), new THREE.MeshBasicMaterial({ color: j % 2 ? 0xffc23a : 0xff6a1f })); f.position.set(-7.5 + k * 3 + (j - 1) * 0.5, 0.7, 6.7); pan.add(f); flames.push(f); } }
  const fireLight = new THREE.PointLight(0xff8a3a, 60, 30, 1.5); fireLight.position.set(0, 1.5, 9); pan.add(fireLight);
  const panSteam = []; for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), puffMat); pan.add(m); panSteam.push(m); }
  const rakers = []; for (let n = 0; n < 3; n++) { const p = kit.person(pan, [-6 + n * 6, 0, 8.2]); const rake = kit.rod(p, [0, 1.1, 0], [0, 2.6, -4.6], 0.06, 0x8a6040); rakers.push(p); }
  const logs = []; for (let k = 0; k < 9; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3, 7), kit.mat(0x86603c)); l.rotation.z = Math.PI / 2; l.position.set(12 + (k % 3) * 0.1, 0.3 + Math.floor(k / 3) * 0.55, 3 + (k % 3) * 0.65); l.castShadow = true; pan.add(l); logs.push(l); }

  // ---- log carts ----
  const carts = []; for (let k = 0; k < 5; k++) { const c = L.logCart(kit, scene); carts.push(c); }
  const drivers = carts.map(c => kit.person(c, [0.5, 1.15, 0], 0.9));

  // ---- the never-built half and the ideal city (ghosts) ----
  const ghost2 = new THREE.Group(); scene.add(ghost2);
  const gm2 = new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.5, depthWrite: false });
  const ghostHalf = ARC.concat([[90, 10]]).map(([c, s]) => { const a0 = -(c + s / 2) * Math.PI / 180, a1 = -(c - s / 2) * Math.PI / 180; return L.arcSlab(ghost2, R - DEP / 2, R + DEP / 2, a0, a1, 0, BH, gm2, 12); });
  const ghostWall = L.arcSlab(ghost2, R + 14, R + 15.2, Math.PI, Math.PI * 2, 0, 4, gm2, 40);
  const cityRings = []; { const r = rng(4); for (const [rad, n] of [[255, 44], [330, 58]]) for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, m = kit.box(ghost2, [16, 10 + r() * 8, 14], 0, [Math.cos(a) * rad, 0, Math.sin(a) * rad], { material: gm2 }); m.rotation.y = -a; m.userData.a = a; m.userData.r = rad; cityRings.push(m); } }

  // Gus and the coopers' barrel
  const gus = kit.pigeon(scene, 1.0); gus.visible = false; const GS = 1.0;
  const BR = 0.75, BRR = R - 22;                          // barrel radius, path radius
  const barrel = new THREE.Group(); scene.add(barrel);
  { const body = new THREE.Mesh(new THREE.CylinderGeometry(BR, BR, 1.5, 14), L.tmat('wood', 2, 1)); body.rotation.x = Math.PI / 2; body.castShadow = true; barrel.add(body);
    for (const z of [-0.6, 0, 0.6]) { const h = new THREE.Mesh(new THREE.TorusGeometry(BR + 0.02, 0.05, 6, 20), kit.mat(0x3a3a3a)); h.position.z = z; barrel.add(h); }
    const lid = new THREE.Mesh(new THREE.CircleGeometry(BR * 0.9, 14), kit.mat(0x6a4a30)); lid.position.z = 0.76; barrel.add(lid); }
  barrel.visible = false;

  // ---- labels ----
  const lbl = (txt, h = 4, o = {}) => kit.label(scene, txt, [0, 0, 0], h, o);
  const lHere = lbl('SALT FACTORY HERE?', 6.5), l21 = lbl('SALT WATER: 21 km AWAY', 6.5);
  const lBoil = lbl('BOIL THE BRINE', 3.2), lPlanA = lbl('PLAN A', 18);
  const qs = [0, 1, 2].map(() => lbl('?', 7, { color: '#ff3b2e', stroke: '#ffffff' }));
  const l370 = lbl('370 m', 62), dimRod = kit.rod(scene, [-R, 2, -26], [R, 2, -26], 1.2, 0xffffff);
  const lSees = lbl('SEES EVERY DOOR', 18);
  const sight = ARC.concat([[90, 0]]).map(([c]) => { const p = arcPt(c * Math.PI / 180, R - DEP / 2 - 1, 3); return kit.rod(scene, [0, 13, 14], p.toArray(), 0.5, 0xffd23f, { emissive: 0xffb300 }); });
  const lHall = lbl('BOILING HALLS', 4.2), lFace = lbl('DOORS FACE THE MIDDLE', 3.4);
  const lPipe = lbl('21 km OF WOODEN PIPE', 12);
  const lFuel = lbl('FUEL: THE FOREST', 5);
  const lGrotto = lbl('A CAVE FOR A GATE', 2.6);
  const year = L.liveLabel(scene, [0, 0, 0], 40, { maxChars: 5 });
  const lNever = lbl('NEVER BUILT', 70);
  const sir = kit.bubble(scene, 'Whoa!', [0, 0, 0], 1.3), boss = kit.bubble(scene, 'Our barrel!', [0, 0, 0], 1.3);
  const year2 = L.liveLabel(scene, [0, 0, 0], 12, { maxChars: 5 }), lWH = lbl('WORLD HERITAGE', 8);
  const title = lbl('ROYAL SALTWORKS', 40), sub = lbl('Arc-et-Senans · France · C.-N. Ledoux', 19);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.15);
  const allLabels = [lHere, l21, lBoil, lPlanA, ...qs, l370, lSees, lHall, lFace, lPipe, lFuel, lGrotto, year, lNever, sir, boss, year2, lWH, title, sub, next];

  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const place = (o, x, y, z) => o.position.set(x, y, z);

  // pipe front position (S7) as a function of time
  const pipeK = t => (t < T0(7) ? 0 : clamp((t - T0(7) - 0.1) / (D(7) * 0.92)));
  const tLand = T0(2) + 0.6, tWig = T0(12) + 1.3;
  // barrel path angle (radians) through S12: pushed slowly, then rolling fast clockwise round the curve
  const tHop = T0(12) + 1.3, tRoll = T0(12) + 1.7;
  const barA = t => { const a0 = 152 * Math.PI / 180; if (t < tRoll) return a0 - 0.012 * clamp((t - T0(12)) / (tRoll - T0(12))) ; const u = t - tRoll; return a0 - 0.012 - (0.06 * u + 0.055 * u * u); };
  const PERCH = V(2.2, 0.5, 21.4);

  // ======================= timeline =======================
  on(t => {
    L.restoreBand();
    const gk = prog(t, T0(14) - 0.2, 1.4); setGolden(gk);
    const built = t >= T0(4) + 2.4;                        // the semicircle exists
    const interior = inS(t, 1);
    scene.fog.far = inS(t, 11) ? 2400 : 900; scene.fog.near = inS(t, 11) ? 900 : 260;
    // ---- what exists when ----
    pan.visible = interior;
    ghost.visible = t >= 1.6 && t < T0(1); if (ghost.visible) ghost.scale.set(1, Math.max(0.01, prog(t, 1.6, 0.6, ease.back)), 1);
    shed.visible = inS(t, 2, 4) && t < T0(4) + 1.4;
    { let y = lerp(70, 0, prog(t, T0(2) + 0.05, 0.55, ease.in)); if (t > tLand) y = Math.abs(Math.sin((t - tLand) * 9)) * 1.4 * Math.exp(-(t - tLand) * 5);
      if (inS(t, 4)) y = lerp(0, 120, prog(t, T0(4), 1.3, ease.in)); shed.position.set(0, y, 32); }
    huts.forEach((h, n) => {
      h.visible = inS(t, 2, 4) && t < T0(4) + 2.6;
      const home = h.userData.home, k0 = prog(t, T0(2) + 0.9 + n * 0.12, 0.4, ease.back);
      let p = home.clone(), ry = h.userData.rot, s = Math.max(0.01, k0);
      if (inS(t, 4)) { const k = prog(t, T0(4) + 0.3 + n * 0.05, 1.6, ease.inOut), a = (n + 0.5) / huts.length * Math.PI, tgt = arcPt(a, R);
        p = home.clone().lerp(tgt, k); p.y = Math.sin(k * Math.PI) * 30; ry = lerp(h.userData.rot, -a + Math.PI / 2, k); s = t > T0(4) + 2.3 ? Math.max(0.01, 1 - prog(t, T0(4) + 2.3, 0.3)) : 1; }
      h.position.copy(p); h.rotation.y = ry; h.scale.setScalar(s);
    });
    sacks.forEach((m, k) => (m.visible = inS(t, 2, 3)));
    sneaks.forEach((p, n) => { p.visible = inS(t, 3); if (!p.visible) return; const a = n * 0.5 + 0.3, r = 8 + (t - T0(3)) * 6; p.position.set(Math.cos(a) * r, Math.abs(Math.sin(t * 9 + n)) * 0.15, 48 + Math.sin(a) * r); p.rotation.y = -a; });
    villagers0.forEach((p, n) => { p.visible = inS(t, 2, 3); p.position.x += Math.sin(t * 0.8 + n) * 0.03; p.rotation.y = t * 0.5 + n; });
    works.visible = built || t >= T0(5);
    arcB.forEach((b, k) => { let s = 1; if (inS(t, 4)) s = prog(t, T0(4) + 2.4 + k * 0.1, 0.5, ease.back); if (inS(t, 10)) s = prog(t, T0(10) + 0.2 + k * 0.28, 0.5, ease.back); b.scale.set(1, Math.max(0.01, s), 1); });
    gate.scale.set(1, Math.max(0.01, inS(t, 4) ? prog(t, T0(4) + 2.7, 0.5, ease.back) : inS(t, 10) ? prog(t, T0(10) + 1.2, 0.5, ease.back) : 1), 1);
    { let y = 0; if (inS(t, 5)) y = lerp(-26, 0, prog(t, T0(5) + 0.15, 1.1, ease.out)); if (inS(t, 10)) y = lerp(-26, 0, prog(t, T0(10) + 0.4, 0.8, ease.out)); dirH.position.y = y; dirH.visible = t >= T0(5) || !built ? t >= T0(5) : false; }
    halls.forEach((g, k) => { const s = k ? 1 : -1; let x = 62; if (inS(t, 6)) x = lerp(190, 62, prog(t, T0(6), 0.8, ease.out)); g.visible = t >= T0(6); let y = 0; if (inS(t, 10)) y = lerp(-25, 0, prog(t, T0(10) + 0.8 + k * 0.3, 0.8, ease.out)); g.position.set(s * x, y, 0);
      const glow = inS(t, 8) ? 0.5 + 0.5 * Math.sin(t * 9 + k) : 0; g.userData.band.material = kit.mat(glow > 0.05 ? 0xffa040 : 0x3d4650, glow > 0.05 ? { emissive: 0xff7a1a, emissiveIntensity: 0.4 + glow * 0.6 } : {}); });
    // grotto parts appear in S9
    const gk9 = inS(t, 9) ? 1 : 0, preGrotto = t < T0(9);
    gCols.forEach((c, k) => { const s = preGrotto ? 0 : inS(t, 9) ? prog(t, T0(9) + 0.1 + k * 0.1, 0.45, ease.back) : 1; c.scale.set(1, Math.max(0.01, s), 1); c.visible = s > 0.02; });
    entab.visible = !preGrotto && (!inS(t, 9) || t > T0(9) + 0.7); if (entab.visible) entab.position.y = inS(t, 9) ? lerp(8, 0, prog(t, T0(9) + 0.7, 0.35, ease.in)) : 0;
    rocks.forEach((m, k) => { const s = preGrotto ? 0 : inS(t, 9) ? prog(t, T0(9) + 1.0 + k * 0.025, 0.35, ease.back) : 1; m.visible = s > 0.02; m.scale.setScalar(Math.max(0.01, s)); });
    recess.visible = !preGrotto;
    urns.forEach((u, k) => { const s = preGrotto ? 0 : inS(t, 9) ? prog(t, T0(9) + 1.8 + k * 0.2, 0.4, ease.back) : 1; u.visible = s > 0.02; u.scale.setScalar(Math.max(0.01, s)); });
    drips.forEach((m, k) => { m.visible = !preGrotto && t > T0(9) + 2.2; if (!m.visible) return; const r = rocks[(k * 7) % rocks.length].position, c = ((t * 0.9 + k * 0.37) % 1); m.position.set(r.x, Math.max(0.1, r.y - 0.6 - c * c * r.y), r.z + 0.5); m.scale.set(1, 1 + c * 1.5, 1); });
    wet.visible = !preGrotto;
    // walkers on the radial paths
    walkers.forEach((w, n) => { w.p.visible = t >= T0(5); const u = (w.ph + t * w.v) % 2, f = u < 1 ? u : 2 - u, r = 24 + f * (R - DEP / 2 - 30); w.p.position.set(Math.cos(w.a) * r, 0, Math.sin(w.a) * r); w.p.rotation.y = -w.a + (u < 1 ? Math.PI / 2 : -Math.PI / 2) + Math.PI; });
    // steam puffs from the hall vents
    puffs.forEach((m, k) => { m.visible = t >= T0(6) + 1.0; if (!m.visible) return; const h = halls[k % 2], v = Math.floor(k / 2) % 4, c = ((t * 0.35 + k * 0.173) % 1);
      m.position.set(h.position.x - 30 + v * 20 + c * 6, 22 + c * 16, c * 4); m.scale.setScalar(0.6 + c * 1.6); });
    puffMat.opacity = 0.55;
    // pipe growth + brine beads
    const pk = t < T0(7) ? 0 : pipeK(t);
    const nVis = t < T0(7) ? 0 : Math.floor(pk * NPIPE); pipeI.count = nVis; ringI.count = nVis; pipeI.visible = ringI.visible = nVis > 0; spring.visible = t >= T0(7);
    beads.forEach((m, k) => { const flow = inS(t, 7) || inS(t, 13); m.visible = flow; if (!flow) return; const speed = inS(t, 13) ? 0.06 : 0.12; let u = ((t * speed + k / beads.length) % 1); if (inS(t, 7)) u *= pk; const p = pipeCurve.getPointAt(Math.min(0.999, u)); m.position.set(p.x, p.y + 0.62, p.z); });
    // carts
    carts.forEach((c, k) => { c.visible = inS(t, 8); if (!c.visible) return; const x = -420 + (t - T0(8)) * 13 + k * 26; c.position.set(Math.min(x, -112 + k * 0.01), 0, -40); c.rotation.y = 0; c.userData.roll(x < -112 ? t : 0); });
    // boiling pan interior
    if (interior) {
      const k1 = t - T0(1);
      flames.forEach((f, k) => { const s = 0.8 + 0.5 * Math.abs(Math.sin(t * 13 + k * 1.7)); f.scale.set(1, s, 1); });
      fireLight.intensity = 50 + 20 * Math.sin(t * 17);
      panSteam.forEach((m, k) => { const c = ((t * 0.45 + k * 0.137) % 1); m.position.set(-8 + ((k * 5.3) % 16), 3.2 + c * 9, -4.5 + ((k * 3.7) % 9)); m.scale.setScalar(0.5 + c * 1.8); });
      crust.forEach((m, k) => { const s = prog(t, T0(1) + 0.8 + k * 0.035, 0.4, ease.back); m.scale.setScalar(Math.max(0.01, s)); m.visible = s > 0.02; });
      rakers.forEach((p, n) => { p.rotation.x = Math.sin(t * 3 + n) * 0.15; p.position.x = -6 + n * 6 + Math.sin(t * 1.5 + n) * 0.8; });
    }
    // ghosts of the full circle + ideal city (S11)
    ghost2.visible = inS(t, 11);
    if (ghost2.visible) { const k = prog(t, T0(11) + 0.6, 1.4, ease.out); ghostHalf.forEach((m, i) => m.scale.set(1, Math.max(0.01, prog(t, T0(11) + 0.4 + i * 0.12, 0.5, ease.back)), 1)); ghostWall.scale.set(1, Math.max(0.01, k), 1);
      cityRings.forEach((m, i) => { const s = prog(t, T0(11) + 1.4 + (m.userData.r > 300 ? 0.6 : 0) + (i % 12) * 0.04, 0.5, ease.back); m.scale.set(1, Math.max(0.01, s), 1); });
      gm2.opacity = 0.5 - 0.25 * prog(t, T0(12) - 0.8, 0.8); }

    // ---- Gus: barrel gag (S12), then the finale (S14-S15) ----
    gus.visible = false; barrel.visible = inS(t, 12); gus.rotation.set(0, 0, 0); gus.scale.setScalar(GS);
    if (inS(t, 12)) {
      gus.visible = true;
      const a = barA(t), bp = arcPt(a, BRR, BR), tang = V(Math.sin(a), 0, -Math.cos(a)), dist = (152 * Math.PI / 180 - a) * BRR;
      barrel.position.copy(bp); barrel.rotation.order = 'YXZ'; barrel.rotation.set(0, -Math.atan2(tang.z, tang.x), -dist / BR);
      gus.rotation.y = -Math.atan2(tang.z, tang.x);
      if (t < tHop) { const gp = bp.clone().addScaledVector(tang, -(BR + 0.8)); gus.position.set(gp.x, Math.abs(Math.sin((t - T0(12)) * 8)) * 0.08, gp.z); gus.rotation.z = -0.25; }
      else if (t < tRoll) { const k = (t - tHop) / (tRoll - tHop), gp = bp.clone().addScaledVector(tang, -(BR + 0.8) * (1 - k)); gus.position.set(gp.x, lerp(0, 2 * BR, k) + Math.sin(k * Math.PI) * 0.9, gp.z); gus.userData.flap(t, true); }
      else { gus.position.set(bp.x, BR * 2 - 0.05 + Math.abs(Math.sin(t * 16)) * 0.12, bp.z); gus.rotation.z = Math.sin(t * 16) * 0.18; gus.rotation.x = Math.sin(t * 5) * 0.15; gus.userData.flap(t, Math.sin(t * 2.5) > 0.3); }
      if (t < tHop) gus.userData.flap(t, false);
    }
    if (t >= T0(14) + 1.0) {
      gus.visible = true;
      const k = prog(t, T0(14) + 1.0, T0(15) - T0(14) - 1.1, ease.out);
      gus.position.set(PERCH.x + lerp(-30, 0, k), PERCH.y + lerp(22, 0, k), PERCH.z + lerp(26, 0, k));
      gus.userData.flap(t, k < 0.99 || (t > T0(15) + 0.4 && t < T0(15) + 1.0));
      if (k < 1) gus.rotation.y = -0.6;
      else { const c = finalCam(Math.max(t, T0(15))); gus.rotation.y = -Math.atan2(c.pos[2] - gus.position.z, c.pos[0] - gus.position.x) - 0.7 + Math.sin(t * 2.2) * 0.08; gus.rotation.z = Math.max(0, Math.sin(t * 3.4)) * 0.08; }
    }

    // ---- labels ----
    show(lHere, t, 0.7, 3.1); show(l21, t, 3.2, T0(1));
    for (const o of [lHere, l21]) if (o.visible) { const c = hookCam(t), pp = V(...c.pos), f = V(...c.look).sub(pp).normalize(); o.position.copy(pp).addScaledVector(f, 60).add(V(0, 21, 0)); }
    show(lBoil, t, T0(1) + 0.6, T0(2)); place(lBoil, pan.position.x, pan.position.y + 10.5, pan.position.z - 2);
    show(lPlanA, t, T0(2) + 1.2, T0(3)); place(lPlanA, 0, 44, 50);
    qs.forEach((q, n) => { show(q, t, T0(3) + 0.9 + n * 0.5, T0(4)); if (q.visible) { const p = sneaks[n].position; place(q, p.x, 7.5, p.z); } });
    show(l370, t, T0(4) + 2.6, T0(5)); place(l370, 0, 75, -26);
    dimRod.visible = inS(t, 4) && t > T0(4) + 2.4; if (dimRod.visible) kit.growRod(dimRod, prog(t, T0(4) + 2.4, 0.7, ease.out));
    sight.forEach((r, k) => { r.visible = inS(t, 5) && t > T0(5) + 1.5 + k * 0.15; if (r.visible) kit.growRod(r, prog(t, T0(5) + 1.5 + k * 0.15, 0.5, ease.out)); });
    show(lSees, t, T0(5) + 2.4, T0(6)); place(lSees, 0, 36, 10);
    show(lHall, t, T0(6) + 0.9, T0(6) + 2.4); 
    show(lFace, t, T0(6) + 2.6, T0(7)); for (const o of [lHall, lFace]) if (o.visible) { const c = cam6(t), pp = V(...c.pos), f = V(...c.look).sub(pp).normalize(); o.position.copy(pp).addScaledVector(f, 40).add(V(0, 12, 0)); }
    show(lPipe, t, T0(7) + 0.8, T0(8)); if (lPipe.visible) { const p = pipeCurve.getPointAt(Math.max(0.001, pipeK(t) * 0.999)); place(lPipe, p.x - 26, 24, p.z - 4); }
    show(lFuel, t, T0(8) + 1.0, T0(9)); if (lFuel.visible) { const c = carts[1].position; place(lFuel, c.x + 3, 7.5, c.z); }
    show(lGrotto, t, T0(9) + 2.6, T0(10)); place(lGrotto, 0, 11.6, R + 8);
    year.visible = inS(t, 10); if (year.visible) { pop(year, t, T0(10) + 0.1); year.userData.set(String(1775 + Math.min(4, Math.floor(prog(t, T0(10) + 0.2, D(10) * 0.75, ease.linear) * 4.999)))); place(year, 0, 95, 60); }
    show(lNever, t, T0(11) + 2.3, T0(12)); place(lNever, 0, 200, -120);
    show(sir, t, tRoll + 0.6, tRoll + 2.0); show(boss, t, tRoll + 2.3, T0(13));
    year2.visible = inS(t, 13); if (year2.visible) { pop(year2, t, T0(13) + 0.3); const yk = prog(t, T0(13) + 0.3, D(13) * 0.45, ease.out); const tw = at(/^1982|^nineteen$/i, T0(13) + D(13) * 0.5) ?? T0(13) + D(13) * 0.72; year2.userData.set(t >= tw ? '1982' : String(Math.round(1780 + yk * 115))); }
    show(lWH, t, (at(/^1982|^nineteen$/i, T0(13) + D(13) * 0.5) ?? T0(13) + D(13) * 0.72) + 0.4, T0(14));
    show(title, t, T0(14) + 0.5, T0(15)); show(sub, t, T0(14) + 1.0, T0(15));
    place(title, 0, 112, 40); place(sub, 0, 84, 40);
    show(next, t, T0(15) + 0.5, 1e9);
    if (next.visible) { gus.updateMatrixWorld(true); const c = finalCam(t), hd = gus.localToWorld(V(0.68, 1.3, 0)); next.position.copy(hd).addScaledVector(c.right, 0.7).add(V(0, 0.1, 0)); }
  });
  // labels that follow moving things (after the main update so positions are current)
  on(t => {
    if (sir.visible) { place(sir, gus.position.x, 3.6, gus.position.z); }
    if (boss.visible) { const p = gagFolk[0].position; place(boss, p.x, 3.0, p.z); }
    if (year2.visible) { place(year2, 103, 37, 8); }
    if (lWH.visible) { place(lWH, 103, 21, 8); }
  });
  // workers along the barrel's path, turning to watch
  const gagFolk = [154, 146, 138, 130, 122, 114, 106].map((d, n) => kit.person(scene, arcPt(d * Math.PI / 180, BRR + (n % 2 ? 4.5 : 7)).toArray()));
  on(t => gagFolk.forEach((p, n) => { p.visible = inS(t, 12); if (!p.visible) return; const dx = gus.position.x - p.position.x, dz = gus.position.z - p.position.z; p.rotation.y = Math.atan2(dx, dz); p.rotation.z = Math.hypot(dx, dz) < 8 ? 0.12 * Math.sin(t * 8) : 0; }));

  // final shot geometry, shared by the camera and the "Next?" bubble
  function finalCam(t) {
    const u = clamp((t - T0(15)) / (END - T0(15))), p = PERCH.clone().add(V(0, 0.7 * GS, 0));
    const d = lerp(9.5, 8.9, u), a = -0.7 + 1.1 * u;
    const pos = V(p.x + Math.sin(a) * d, p.y + 0.3 * d, p.z + Math.cos(a) * d);
    const v = p.clone().sub(pos).normalize(), right = v.clone().cross(V(0, 1, 0)).normalize();
    const w = v.clone().applyAxisAngle(right, Math.atan(0.66 * Math.tan(THREE.MathUtils.degToRad(25))));
    return { pos: pos.toArray(), look: pos.clone().add(w.multiplyScalar(10)).toArray(), right };
  }
  // S6 camera angle along the arc
  function camAngle6(t) { return lerp(0.55, 1.15, ease.cruise(clamp((t - T0(6)) / D(6)))); }

  const W = words || [];
  function at(re, after = 0) { return (W.find(w => w.s >= after && re.test(w.w)) || {}).s; }

  // ======================= camera =======================
  const dir = L.avoidBand(L.withFollow(new Director(camera, { push: 0.16, drift: 0.28 })), scene);
  // S0: skim the forest canopy at speed, over the village roofs, then rise to see the clearing
  dir.follow(0, (t, u) => hookCam(t));
  function hookCam(t) {
    const tA = 2.9;
    if (t < tA) { const k = t / tA, z = lerp(820, 430, k); return { pos: [24 + 6 * Math.sin(k * 3), 17.5, z], look: [10, 9, z - 60] }; }
    const k = ease.out(clamp((t - tA) / (T0(1) - tA))), z = lerp(430, 360, k);
    return { pos: [24 - 10 * k, lerp(17.5, 95, k), z], look: [lerp(10, 0, k), lerp(9, 20, k), lerp(370, 60, k)] };
  }
  // S1: close orbit round the boiling pan
  dir.follow(T0(1), (t, u) => { const pp = pan.position, a = lerp(0.35, -0.55, u); return { pos: [pp.x + Math.sin(a) * 15, pp.y + lerp(8.5, 6.0, u), pp.z + Math.cos(a) * 15], look: [pp.x, pp.y + 3.2, pp.z] }; });
  // S2: shed slams down
  dir.follow(T0(2), (t, u) => ({ pos: [Math.sin(lerp(0.75, -0.2, u)) * lerp(105, 80, u), lerp(26, 34, u), 50 + Math.cos(lerp(0.75, -0.2, u)) * lerp(105, 80, u)], look: [0, 4, 52] }));
  // S3: low among the huts, sneaking figures
  dir.follow(T0(3), (t, u) => { return { pos: [lerp(-55, 45, u), 7, 112], look: [lerp(-25, 22, u), 1.5, 62] }; });
  // S4: huts fly to the semicircle, aerial
  dir.follow(T0(4), (t, u) => { const a = lerp(-0.75, 0.55, u); return { pos: [Math.sin(a) * lerp(300, 340, u), lerp(190, 240, u), 60 + Math.cos(a) * lerp(300, 340, u)], look: [0, 0, 50] }; });
  // S5: director's house rises; low by the steps, then up for the sight lines
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(38, -30, k), lerp(5, 62, k), lerp(48, 125, k)], look: [0, lerp(10, 4, k), lerp(10, 55, k)] }; });
  // S6: halls slide in, then track along the curved homes
  dir.follow(T0(6), (t, u) => cam6(t));
  function cam6(t) { const m = ease.inOut(clamp((t - T0(6)) / D(6))); const p = V(80, 11, 48).lerp(arcPt(1.0, R - 24, 6), m), lk = V(58, 8, 0).lerp(arcPt(1.3, R - 8, 4), m); return { pos: p.toArray(), look: lk.toArray() }; }
  // S7: chase the growing pipe through the forest ride
  dir.follow(T0(7), (t, u) => { const k = pipeK(t), f = pipeCurve.getPointAt(Math.max(0.001, k * 0.999)), b = pipeCurve.getPointAt(Math.max(0.0, k * 0.999 - 0.035)); const back = b.clone().sub(f).setY(0).normalize();
    const pos = f.clone().addScaledVector(back, 26).add(V(0, 9, 0)); pos.x += 4; return { pos: pos.toArray(), look: [f.x, 1.5, f.z] }; });
  // S8: alongside the log carts
  dir.follow(T0(8), (t, u) => { const c = carts[1].position; return { pos: [c.x + lerp(-16, 22, u), 3.0, -40 + 9], look: [c.x + lerp(-4, 10, u), 2.2, -40] }; });
  // S9: the grotto gate, pushing in between the columns
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(22, 2.5, k), lerp(7, 4.2, k), R + lerp(38, 19.5, k)], look: [lerp(3, 0, k), 4.2, R + 8] }; });
  // S10: time-lapse build, orbit
  dir.follow(T0(10), (t, u) => { const a = lerp(1.2, -0.1, u); return { pos: [Math.sin(a) * 250, 115, 60 + Math.cos(a) * 250], look: [0, 0, 60] }; });
  // S11: crane up to see the full circle and the ideal city
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(60, 0, k), lerp(140, 430, k), lerp(330, 230, k)], look: [0, 0, lerp(80, -10, k)] }; });
  // S12: tracking alongside the rolling barrel
  dir.follow(T0(12), (t, u) => { const a = barA(t), cp = arcPt(a + lerp(0.035, 0.02, u), BRR - 7, 2.6), lk = arcPt(a - 0.008, BRR, 1.4); return { pos: cp.toArray(), look: lk.toArray() }; });
  // S13: low orbit round the right boiling hall, pipe and steam
  dir.follow(T0(13), (t, u) => { const a = lerp(-0.2, 1.4, u); return { pos: [103 + Math.cos(a) * 44, lerp(10, 20, u), Math.sin(a) * 44], look: [92, 10, 0] }; });
  // S14: golden reveal sweep
  dir.add({ t0: T0(14), from: { pos: [250, 110, 430], look: [0, 10, 70] }, to: { pos: [40, 70, 300], look: [0, 12, 60] }, ease: ease.linear, push: 0, drift: 0.3 });
  dir.follow(T0(15), (t, u) => { const c = finalCam(t); return { pos: c.pos, look: c.look }; });

  // punches on punchlines and numbers
  dir.punch([at(/^21|^twenty/i, 2.5), T0(3) + 1.2, at(/^370|^three$/i, T0(4)), T0(5) + 1.6, at(/^21|^twenty/i, T0(7)), T0(8) + 1.0, T0(9) + 2.4, at(/^1775|^seventeen$/i, T0(10)), T0(11) + 2.3, tRoll + 0.1, at(/^100|^hundred/i, T0(13)), at(/^1895|^eighteen$/i, T0(13)), at(/^1982|^nineteen$/i, T0(13) + D(13) * 0.5), T0(14) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.9, 3.3, T0(1) + 0.6, T0(2) + 1.2, T0(3) + 0.9, T0(4) + 2.6, T0(5) + 2.4, T0(6) + 0.9, T0(6) + 2.6, T0(7) + 0.8, T0(8) + 1.0, T0(9) + 2.6, T0(10) + 0.1, T0(11) + 2.3, tRoll + 0.6, tRoll + 2.3, T0(13) + 0.3, T0(14) + 0.5, T0(14) + 1.0, T0(15) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  [tLand, T0(5) + 1.2, T0(6) + 1.2, tRoll].forEach(t => sfx.push({ t, type: 'thud' }));
  sfx.push({ t: T0(4) + 2.4, type: 'ding' }, { t: T0(14) + 0.5, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  allLabels.forEach(o => (o.visible = false));
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
