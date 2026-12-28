// Hadrian's Wall — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: wall runs along +X (east), north = -Z, south = +Z. Distances are compressed (milecastles every 150 m).
import { withFollow, screenPlace, toScreen, inst, instBoxes, folk, sheep, grassTexture, dryStoneTexture, ashlarTexture, turfTexture, cragTexture, soldier, cart, loaf } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();
  const TAU = Math.PI * 2;
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // ---------------- terrain functions ----------------
  const zw = x => 10 * Math.sin(x / 120) + 5 * Math.sin(x / 47 + 0.7);                 // wall line
  const zwd = x => (zw(x + 0.5) - zw(x - 0.5));
  const base = (x, z) => 5 * Math.sin(x / 130) + 3 * Math.sin(x / 57 + 1.3) + 2.5 * Math.sin(z / 70 + 0.4) + 1.5 * Math.sin((x - z) / 40);
  const cK = x => sstep(130, 190, x) * (1 - sstep(430, 480, x));                      // Whin Sill crag section
  const CRAG = 18;
  const zc = x => zw(x) - 3.2;
  const crag = (x, z) => { const k = cK(x); if (k <= 0) return 0; const c = zc(x); const s = sstep(c - 1.3, c, z); const fall = z > c ? Math.max(0, 1 - (z - c) / 240) : 1; return CRAG * k * s * fall; };
  // fort (straddles the line, mostly south)
  const FX = -225, FZ = zw(FX), FA = Math.atan2(zwd(FX), 1);
  const fLocal = (x, z) => { const dx = x - FX, dz = z - FZ; return [dx * Math.cos(FA) + dz * Math.sin(FA), -dx * Math.sin(FA) + dz * Math.cos(FA)]; };
  const FH = base(FX, FZ + 24);
  const gRaw = (x, z) => base(x, z) + crag(x, z);
  const gH = (x, z) => { const [u, v] = fLocal(x, z); const w = (1 - sstep(42, 62, Math.abs(u))) * (1 - sstep(32, 52, Math.abs(v - 24))); const h = gRaw(x, z); return w > 0 ? lerp(h, FH, w) : h; };
  const ditchOff = (x, z) => { const k = 1 - cK(x); if (k < 0.001) return 0; const d = Math.abs(z - (zw(x) - 10)); if (d > 4.8) return 0; return -3 * k * Math.pow(Math.cos(d / 4.8 * Math.PI / 2), 1.3); };
  const vc = x => zw(x) + 40 + 32 * Math.exp(-Math.pow((x - FX) / 52, 4));
  const vallOff = (x, z) => { const d = Math.abs(z - vc(x)); if (d < 5) return -3 * (d < 1.5 ? 1 : Math.cos((d - 1.5) / 3.5 * Math.PI / 2)); if (d > 8 && d < 15) return 1.8 * Math.sin((d - 8) / 7 * Math.PI); return 0; };
  const wallY = x => gH(x, zw(x));

  // ---------------- ground mesh (dense near the line, coarse outside) ----------------
  const xs = [], zs = [];
  for (let x = -1600; x < -720; x += 24) xs.push(x); for (let x = -720; x <= 720; x += 2) xs.push(x); for (let x = 744; x <= 1600; x += 24) xs.push(x);
  for (let z = -1600; z < -45; z += 24) zs.push(z); for (let z = -45; z <= 115; z += 1.5) zs.push(z); for (let z = 139; z <= 1600; z += 24) zs.push(z);
  const NX = xs.length, NZ = zs.length;
  const gPos = new Float32Array(NX * NZ * 3), gUV = new Float32Array(NX * NZ * 2), gB = new Float32Array(NX * NZ), gDv = new Float32Array(NX * NZ), gVv = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const n = j * NX + i, x = xs[i], z = zs[j];
    gB[n] = gH(x, z); gDv[n] = ditchOff(x, z); gVv[n] = vallOff(x, z);
    gPos[n * 3] = x; gPos[n * 3 + 1] = gB[n]; gPos[n * 3 + 2] = z; gUV[n * 2] = x / 3.5; gUV[n * 2 + 1] = -z / 3.5;
  }
  const gIdx = [];
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1; gIdx.push(a, c, b, b, c, d); }
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3)); gGeo.setAttribute('uv', new THREE.BufferAttribute(gUV, 2)); gGeo.setIndex(gIdx); gGeo.computeVertexNormals();
  const gT = grassTexture(3, '#7e9e55'); gT.repeat.set(1, 1);
  const ground = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ map: gT, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
  let digKey = '';
  const setDig = (a, b) => { const key = a.toFixed(3) + ',' + b.toFixed(3); if (key === digKey) return; digKey = key; for (let n = 0; n < NX * NZ; n++) gPos[n * 3 + 1] = gB[n] + a * gDv[n] + b * gVv[n]; gGeo.attributes.position.needsUpdate = true; gGeo.computeVertexNormals(); };
  // far hills
  { const r = rng(2), mm = kit.mat(0x8aa065, { roughness: 1 }), mm2 = kit.mat(0x7d9460, { roughness: 1 });
    for (let k = 0; k < 46; k++) { const a = k / 46 * TAU, d = 950 + r() * 350, w = 160 + r() * 160, h = 40 + r() * 70; const m = new THREE.Mesh(new THREE.SphereGeometry(w, 10, 6, 0, TAU, 0, Math.PI / 2), k % 2 ? mm : mm2); m.scale.y = h / w; m.position.set(Math.cos(a) * d, -4, Math.sin(a) * d); scene.add(m); } }
  // grass tufts + heather patches near the action
  const tuftZones = [[-230, 60], [250, 380], [-620, -500], [470, 680], [-200, -30]];
  { const r = rng(19), N = 12000, tm = inst(scene, new THREE.ConeGeometry(0.14, 0.55, 4), kit.mat(0x6a8a42), N, false), hm = inst(scene, new THREE.IcosahedronGeometry(0.35, 0), kit.mat(0x8a6a7a), 1200, false);
    for (let i = 0; i < N; i++) { const zz = tuftZones[i % 5]; const x = zz[0] + r() * (zz[1] - zz[0]), z = zw(x) + (r() - 0.5) * (i % 5 === 4 ? 16 : 70); if (Math.abs(z - zw(x)) < 1.6) { dm.scale.setScalar(0.001); } else dm.scale.setScalar(0.7 + r() * 0.9); dm.position.set(x, gH(x, z) + 0.2, z); dm.rotation.set((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4); dm.updateMatrix(); tm.setMatrixAt(i, dm.matrix); }
    for (let i = 0; i < 1200; i++) { const zz = tuftZones[i % 4]; const x = zz[0] + r() * (zz[1] - zz[0]), z = zw(x) + (r() < 0.5 ? -1 : 1) * (14 + r() * 30); dm.position.set(x, gH(x, z) + 0.1, z); dm.scale.set(1 + r(), 0.5, 1 + r()); dm.rotation.set(0, r() * 3, 0); dm.updateMatrix(); hm.setMatrixAt(i, dm.matrix); }
    tm.instanceMatrix.needsUpdate = hm.instanceMatrix.needsUpdate = true; }
  // a few trees in the valleys
  { const r = rng(7); for (let k = 0; k < 70; k++) { const x = -700 + r() * 1350, z = zw(x) + (r() < 0.5 ? -1 : 1) * (30 + r() * 120); if (cK(x) > 0.1 && z > zc(x) - 4) continue; kit.tree(scene, [x, gH(x, z) - 0.2, z], 1.4 + r() * 1.4); } }

  // ---------------- materials ----------------
  const ashT = ashlarTexture(5); ashT.repeat.set(2.15, 8);
  const ashEnd = ashlarTexture(5); ashEnd.repeat.set(2.4, 8);
  const wallSide = new THREE.MeshStandardMaterial({ map: ashT, roughness: 0.92 });
  const wallEnd = new THREE.MeshStandardMaterial({ map: ashEnd, roughness: 0.92 });
  const capT = dryStoneTexture(11, [126, 120, 104]); capT.repeat.set(2, 2);
  const wallTop = new THREE.MeshStandardMaterial({ map: capT, roughness: 1 });
  const stoneT = ashlarTexture(8); stoneT.repeat.set(4, 4);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneT, roughness: 0.92 });
  const turfT = turfTexture(9); turfT.repeat.set(2.15, 3.6);
  const turfMat = new THREE.MeshStandardMaterial({ map: turfT, roughness: 1 });
  const turfTop = kit.mat(0x6f9a4a, { roughness: 1 });
  const roofMat = kit.mat(0xa85a3a), timberMat = kit.mat(0x6e4a2c), darkMat = kit.mat(0x2a241e);

  // ---------------- the wall: instanced segments along the line ----------------
  const H = 4.4, SEG = 2, X0 = -1300, X1 = 660;
  const segGeo = new THREE.BoxGeometry(2.15, 8, 2.4); segGeo.translate(0, -4, 0);
  const segs = [];
  for (let x = X0 + 1; x < X1; x += SEG) segs.push({ x, z: zw(x), y: wallY(x), a: -Math.atan2(zwd(x), 1) });
  const NS = segs.length;
  const wallMesh = new THREE.InstancedMesh(segGeo, [wallEnd, wallEnd, wallTop, wallTop, wallSide, wallSide], NS);
  wallMesh.castShadow = wallMesh.receiveShadow = true; wallMesh.frustumCulled = false; scene.add(wallMesh);
  // turf wall (west of the river: x < -480), trapezoid section
  const TURF_X = -480;
  const turfGeo = new THREE.BoxGeometry(2.15, 3.6 + 3, 6, 1, 1, 1); { const p = turfGeo.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setZ(k, p.getZ(k) * 0.42); turfGeo.translate(0, -(3.6 + 3) / 2, 0); turfGeo.computeVertexNormals(); }
  const turfSegs = segs.filter(s => s.x < TURF_X);
  const turfMesh = new THREE.InstancedMesh(turfGeo, [turfMat, turfMat, turfTop, turfTop, turfMat, turfMat], turfSegs.length);
  turfMesh.castShadow = turfMesh.receiveShadow = true; turfMesh.frustumCulled = false; scene.add(turfMesh);
  // construction zone footings (broad wall plan) x in [480, 660]
  const ZX0 = 480, ZONE_N = 6, ZW = (X1 - ZX0) / ZONE_N;
  const zoneSegs = segs.filter(s => s.x > ZX0);
  const footGeo = new THREE.BoxGeometry(2.15, 4, 3.05); footGeo.translate(0, -2, 0);
  const footMesh = new THREE.InstancedMesh(footGeo, [wallEnd, wallEnd, wallTop, wallTop, wallSide, wallSide], zoneSegs.length);
  footMesh.castShadow = footMesh.receiveShadow = true; footMesh.frustumCulled = false; scene.add(footMesh);
  const ruinH = x => 1.4 + 0.9 * (0.5 + 0.5 * Math.sin(x / 23 + 1.1)) + 0.5 * (0.5 + 0.5 * Math.sin(x / 7.3)) + 0.6 * cK(x);

  // ---------------- milecastles, turrets, fort ----------------
  const frameAt = (x, g) => { g.position.set(x, wallY(x), zw(x)); g.rotation.y = -Math.atan2(zwd(x), 1); };
  const MCX = [-450, -300, -150, 0, 150, 300, 450];
  const mcs = MCX.map(x => {
    const g = new THREE.Group(); scene.add(g); frameAt(x, g);
    const body = new THREE.Group(); g.add(body);
    const B = (w, h, d, px, py, pz, m = stoneMat) => kit.box(body, [w, h, d], 0, [px, py, pz], { material: m });
    for (const s of [1, -1]) B(2.4, H + 5, 18, s * 8.7, -5, 10.2);                    // side walls
    B(7.2, H + 5, 2.4, -5.7, -5, 19.2); B(7.2, H + 5, 2.4, 5.7, -5, 19.2);              // south wall, gate gap
    for (const s of [1, -1]) { B(1.3, H + 5, 2.7, s * 2.15, -5, 0); B(1.3, H + 5, 2.7, s * 1.5, -5, 19.2); }  // gate piers
    B(5.6, 1.1, 2.7, 0, H - 1.1, 0); B(5.6, 2.0, 2.8, 0, H, 0);                          // lintel + gate tower
    B(4.2, 1.1, 2.6, 0, H - 1.1, 19.2);
    kit.box(body, [7, 2.6, 5], 0xb7a88a, [0, 0, 8]); const rf = kit.box(body, [7.6, 0.4, 5.8], 0, [0, 2.6, 8], { material: roofMat }); rf.rotation.z = 0.0;
    const leaves = [];
    for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(s * 1.5, 0, -0.6); body.add(piv); kit.box(piv, [1.5, 3.2, 0.16], 0, [-s * 0.75, 0, 0], { material: timberMat }); piv.userData.s = s; leaves.push(piv); }
    g.userData = { x, body, leaves };
    return g;
  });
  const MC0 = mcs[3];
  const TUX = []; MCX.forEach(x => [50, 100].forEach(d => { const tx = x + d; if (tx >= TURF_X + 10 && tx < ZX0 - 10 && Math.abs(tx - FX) > 45) TUX.push(tx); }));
  const turrets = TUX.filter(x => x > TURF_X).map(x => {
    const g = new THREE.Group(); scene.add(g); frameAt(x, g);
    const body = new THREE.Group(); g.add(body);
    kit.box(body, [4.4, H + 3 + 6, 4.4], 0, [0, -6, 0.9], { material: stoneMat });
    kit.box(body, [4.8, 0.5, 4.8], 0, [0, H + 3, 0.9], { material: wallTop });
    kit.box(body, [0.35, 0.9, 0.1], 0x1a1612, [0, H + 1.3, -1.35]);
    g.userData = { x, body };
    return g;
  });
  // fort (playing-card plan), mostly south of the line
  const fort = new THREE.Group(); scene.add(fort); fort.position.set(FX, FH, FZ); fort.rotation.y = -FA;
  const fortBody = new THREE.Group(); fort.add(fortBody);
  { const B = (w, h, d, px, py, pz, m = stoneMat) => kit.box(fortBody, [w, h, d], 0, [px, py, pz], { material: m });
    const FWd = 80, FD = 60, zc0 = 24, R = 5;
    for (const s of [1, -1]) { B(FWd / 2 - R - 3, 4.2 + 3, 2, s * (3 + (FWd / 2 - R - 3) / 2), -3, zc0 - FD / 2); B(FWd / 2 - R - 3, 4.2 + 3, 2, s * (3 + (FWd / 2 - R - 3) / 2), -3, zc0 + FD / 2);
      B(2, 4.2 + 3, FD / 2 - R - 3, s * FWd / 2, -3, zc0 - (3 + (FD / 2 - R - 3) / 2)); B(2, 4.2 + 3, FD / 2 - R - 3, s * FWd / 2, -3, zc0 + (3 + (FD / 2 - R - 3) / 2)); }
    for (const sx of [1, -1]) for (const sz of [1, -1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 7.2, 16, 1, true, 0, TAU), stoneMat); c.material.side = THREE.DoubleSide; c.position.set(sx * (FWd / 2 - R + 1), 0.6, zc0 + sz * (FD / 2 - R + 1)); c.castShadow = true; fortBody.add(c); }
    for (const [px, pz, ry] of [[0, zc0 - FD / 2, 0], [0, zc0 + FD / 2, 0], [FWd / 2, zc0, Math.PI / 2], [-FWd / 2, zc0, Math.PI / 2]]) { const gt = new THREE.Group(); gt.position.set(px, 0, pz); gt.rotation.y = ry; fortBody.add(gt); for (const s of [1, -1]) kit.box(gt, [2.6, 6.2, 3.4], 0, [s * 3.3, 0, 0], { material: stoneMat }); kit.box(gt, [9.2, 1.2, 3.4], 0, [0, 5.0, 0], { material: stoneMat }); }
    for (let k = 0; k < 6; k++) { const px = -30 + k * 12; const z0 = k < 3 ? zc0 + 14 : zc0 + 14; kit.box(fortBody, [5, 3, 22], 0xcbbd9e, [px, 0, z0]); const rf = kit.box(fortBody, [5.8, 0.5, 22.8], 0, [px, 3, z0], { material: roofMat }); }
    kit.box(fortBody, [16, 4.5, 12], 0xd8ccb0, [0, 0, zc0 - 10]); kit.box(fortBody, [17, 0.6, 13], 0, [0, 4.5, zc0 - 10], { material: roofMat });
    for (const s of [1, -1]) { kit.box(fortBody, [7, 3.6, 14], 0xc0b292, [s * 18, 0, zc0 - 10]); kit.box(fortBody, [7.6, 0.5, 14.6], 0, [s * 18, 3.6, zc0 - 10], { material: roofMat }); }
    kit.box(fortBody, [3, 0.15, 56], 0xb8ab90, [0, 0.05, zc0]); kit.box(fortBody, [76, 0.15, 3], 0xb8ab90, [0, 0.05, zc0 - 2]); }
  const roofs = []; scene.traverse(o => { if (o.isMesh && o.material === roofMat) roofs.push(o); });
  const fortInside = (x) => { const [u] = fLocal(x, zw(x)); return Math.abs(u) < 40; };

  // ---------------- Whin Sill crag face: dark columns ----------------
  const cragTx = cragTexture(4); cragTx.repeat.set(1, 3);
  const cragM = new THREE.MeshStandardMaterial({ map: cragTx, emissiveMap: cragTx, emissive: 0x6a6a6a, roughness: 0.95 });
  { const L = [], r = rng(13);
    for (let x = 130; x < 482; x += 1.1 + r() * 0.8) { const k = cK(x); if (k < 0.04) continue; const c = zc(x); const top = gRaw(x, c + 0.2) - 0.25 - r() * 1.4, bot = base(x, c - 3) - 2.5; const h = top - bot; const w = 1.0 + r() * 1.3;
      L.push({ p: [x, bot + h / 2, c - 0.7 - r() * 0.9], s: [w, h, 1.6 + r() * 0.8], ry: -Math.atan2(zwd(x), 1) + (r() - 0.5) * 0.35, c: [0xffffff, 0xd8d4cc, 0xbcc0c4, 0xe8e4da][Math.floor(r() * 4)] }); }
    const m = instBoxes(scene, cragM, L);
    const sc = []; for (let k = 0; k < 420; k++) { const x = 140 + r() * 330; if (cK(x) < 0.2) continue; const z = zc(x) - 2.5 - r() * 8; const s = 0.3 + r() * 1.1; sc.push({ p: [x, base(x, z) + s * 0.3, z], s: [s * 1.3, s * 0.8, s], ry: r() * 3, c: [0x4a4a4c, 0x5a5a5c, 0x3e3e40][k % 3] }); }
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.95 }), sc); }

  // ---------------- details: cutaway end at X1 (facing + rubble core) ----------------
  const endG = new THREE.Group(); scene.add(endG);
  { endG.position.set(X1, wallY(X1 - 1), zw(X1 - 1)); endG.rotation.y = -Math.atan2(zwd(X1 - 1), 1);
    kit.box(endG, [0.04, H, 2.38], 0x6f6450, [0.02, 0, 0]);
    const r = rng(17), F = [];
    for (let y = 0.1; y < H - 0.2; y += 0.38) for (const s of [1, -1]) F.push({ p: [-0.15, y + 0.17, s * (1.2 - 0.24)], s: [0.5 + r() * 0.15, 0.32, 0.44], c: [0xc4b08a, 0xb8a47e, 0xd0bc96][Math.floor(r() * 3)] });
    instBoxes(endG, new THREE.MeshStandardMaterial({ roughness: 0.9 }), F);
    const NR = 150, rm = inst(endG, new THREE.IcosahedronGeometry(0.16, 0), kit.mat(0x8a7f6c), NR);
    for (let i = 0; i < NR; i++) { dm.position.set(0.05 + r() * 0.06, 0.15 + r() * (H - 0.4), (r() - 0.5) * 1.35); dm.rotation.set(r() * 3, r() * 3, r() * 3); dm.scale.setScalar(0.6 + r() * 0.9); dm.updateMatrix(); rm.setMatrixAt(i, dm.matrix); }
    rm.instanceMatrix.needsUpdate = true; }
  // team flags + stone piles in the construction zone
  const teamC = [0xe8c33a, 0x4f8fd6, 0x6cc3a0, 0xe86a5c, 0x9b7fd1, 0xf2f2ee];
  const zoneProps = new THREE.Group(); scene.add(zoneProps);
  const flags = [];
  for (let s = 0; s < ZONE_N; s++) { const x = ZX0 + ZW * (s + 0.5), z = zw(x) + 5, y = gH(x, z); kit.box(zoneProps, [0.12, 4, 0.12], 0x5a4030, [x - ZW / 2 + 2, y, z]); const f = kit.box(zoneProps, [1.6, 1.0, 0.06], teamC[s], [x - ZW / 2 + 2.85, y + 3.0, z]); flags.push(f);
    const r = rng(40 + s), L = []; for (let k = 0; k < 14; k++) L.push({ p: [x + (r() - 0.5) * 4, gH(x, z + 3) + 0.18 + Math.floor(k / 6) * 0.3, z + 3 + (r() - 0.5) * 2], s: [0.55, 0.3, 0.4], ry: r() * 0.5, c: 0xc0ac86 });
    instBoxes(zoneProps, new THREE.MeshStandardMaterial({ roughness: 0.9 }), L);
    kit.box(zoneProps, [1.2, 0.5, 1.2], 0xe8e2d4, [x + 4, gH(x + 4, z + 2), z + 2]); }   // mortar trough
  const workers = []; for (let k = 0; k < 12; k++) { const w = soldier(kit, scene, k * 1.3, { shield: false, spear: false }); const st = kit.box(w.userData.body, [0.55, 0.3, 0.4], 0xc0ac86, [0.1, 1.85, 0]); w.userData.stone = st; workers.push(w); }

  // ---------------- people, animals, carts ----------------
  const stakes = new THREE.Group(); scene.add(stakes);
  for (let x = -205; x < 30; x += 4) { const z = zw(x), y = gH(x, z); kit.box(stakes, [0.12, 1.7, 0.12], 0x7a5a3a, [x, y, z]); kit.box(stakes, [0.7, 0.45, 0.04], 0xff8a2b, [x + 0.38, y + 1.25, z]); }
  const rope = []; for (let x = -205; x < 30; x += 4) { const xa = x, xb = x + 4; rope.push(kit.rod(stakes, [xa, gH(xa, zw(xa)) + 0.9, zw(xa)], [xb, gH(xb, zw(xb)) + 0.9, zw(xb)], 0.03, 0xe8e0c8)); }
  const surveyors = [-150, -118, -96, -71, -52, -30].map((x, k) => { const s = soldier(kit, scene, k * 2.1, { shield: k % 2 === 0, spear: k % 2 === 0 }); s.userData.hx = x; s.userData.hz = (k % 2 ? 1.8 : -2.2); return s; });
  const flockA = []; { const r = rng(23); for (let k = 0; k < 14; k++) { const sh = sheep(kit, scene, k); const x = -135 + r() * 80; sh.userData.home = [x, zw(x) - 7 - r() * 9]; sh.userData.ph = r() * TAU; flockA.push(sh); } }
  const flockB = []; { const r = rng(29); for (let k = 0; k < 8; k++) { const sh = sheep(kit, scene, k + 30); sh.userData.home = [-14 + r() * 9, zw(0) - 5 - r() * 6]; sh.userData.ph = r() * TAU; flockB.push(sh); } }
  const shepherd = folk(kit, scene, 0x6f7f5a, 0.5);
  const patrol = [0, 1, 2].map(k => soldier(kit, scene, k * 1.7));
  const carts = [cart(kit, scene, 0xc9a86a), cart(kit, scene, 0x9a7a5a), cart(kit, scene, 0xd8c8a0)];
  const drivers = carts.map((c, k) => folk(kit, scene, [0x8a6a48, 0x5a6a8a, 0x9a5a3a][k], k));
  const queue = [0, 1, 2, 3, 4].map(k => folk(kit, scene, [0x7a5a6a, 0x8a6a48, 0x6f7f5a, 0x5a6a8a, 0x9a7a4a][k], k * 1.9));
  const guard = soldier(kit, scene, 3.3);
  const guard2 = soldier(kit, scene, 4.1);
  const marchers = []; for (let k = 0; k < 10; k++) marchers.push(soldier(kit, scene, k * 0.9));
  // farmhouse built from wall stone (S14)
  const FMX = -78, FMZ = zw(-78) + 30, FMY = gH(FMX, FMZ);
  const farm = new THREE.Group(); scene.add(farm); farm.position.set(FMX, FMY, FMZ); farm.rotation.y = 0.25;
  const farmWalls = new THREE.Group(); farm.add(farmWalls);
  { const fT = dryStoneTexture(31, [150, 138, 116]); fT.repeat.set(6, 3); const fm = new THREE.MeshStandardMaterial({ map: fT, roughness: 0.95 });
    kit.box(farmWalls, [11, 4 + 2, 6.5], 0, [0, -2, 0], { material: fm });
    kit.box(farmWalls, [0.9, 1.6, 0.08], 0x2a241e, [-2.5, 0.0, 3.27]); kit.box(farmWalls, [0.9, 0.9, 0.08], 0x3a4450, [1.5, 2.0, 3.27]); kit.box(farmWalls, [0.9, 0.9, 0.08], 0x3a4450, [-1, 2.0, 3.27]);
    kit.box(farmWalls, [0.9, 1.6, 0.9], 0, [4.2, 4.8, 0], { material: fm }); }
  const farmRoof = new THREE.Group(); farm.add(farmRoof); farmRoof.position.y = 4;
  for (const s of [1, -1]) { const rr = kit.box(farmRoof, [11.6, 0.3, 4.2], 0x4a525a, [0, 0, s * 1.5], { center: true }); rr.rotation.x = s * 0.55; rr.position.y = 1.1; }
  const hopStones = []; for (let k = 0; k < 14; k++) hopStones.push(kit.box(scene, [0.55, 0.32, 0.42], 0xc4b08a, [0, 0, 0], { center: true }));
  const visitors = []; for (let k = 0; k < 6; k++) visitors.push(folk(kit, scene, [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0x3a3f47][k], k * 0.7, { legsC: 0x2d3a46 }));

  // ---------------- diorama: the country, sea to sea (S1) ----------------
  const DIO = V3(0, 0, -2700);
  const dio = new THREE.Group(); dio.position.copy(DIO); scene.add(dio);
  { kit.water(dio, [3000, 3000], [0, 0.6, 0]);
    const pts = [[-95, -150], [-40, -165], [30, -158], [80, -140], [88, -80], [72, -30], [64, -8], [78, 4], [74, 40], [92, 120], [60, 175], [-40, 175], [-78, 120], [-84, 60], [-66, 16], [-34, 6], [-30, 1], [-62, -6], [-88, -40], [-104, -100]];
    const sh = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
    const lg = new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }); lg.rotateX(-Math.PI / 2);
    const land = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ map: (() => { const t = grassTexture(5, '#86a85c'); t.repeat.set(0.08, 0.08); return t; })(), roughness: 1 })); land.receiveShadow = true; land.castShadow = true; dio.add(land);
    const r = rng(3), hm = [kit.mat(0x7f9a58), kit.mat(0x8da862), kit.mat(0x9a8f6a)];
    for (let k = 0; k < 60; k++) { const x = -70 + r() * 140, z = -140 + r() * 300; if (Math.abs(z) < 6) continue; const w = 4 + r() * 6, h = 1.2 + r() * 2.5 + (Math.abs(x + 10) < 18 ? 2.5 : 0); const m = new THREE.Mesh(new THREE.SphereGeometry(w, 9, 5, 0, TAU, 0, Math.PI / 2), hm[k % 3]); m.scale.y = h / w; m.position.set(x, 3, z); m.castShadow = true; dio.add(m); }
    for (let k = 0; k < 120; k++) { const x = -75 + r() * 150, z = -150 + r() * 320; if (Math.abs(z) < 5) continue; const tr = kit.tree(dio, [x, 3, z], 0.9 + r() * 0.6); } }
  const clouds = []; { const r = rng(61), cm = kit.mat(0xffffff, { roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 });
    for (let k = 0; k < 14; k++) { const g = new THREE.Group(); dio.add(g); for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(5 + r() * 5, 1), cm); m.position.set((j - 2) * 6 + r() * 3, r() * 3, r() * 6); m.scale.y = 0.55; g.add(m); } g.userData = { x0: -200 + r() * 400, z: -150 + r() * 260, y: 55 + r() * 60, v: 22 + r() * 14 }; clouds.push(g); } }
  const dioX0 = -31, dioX1 = 66;
  const dioSegs = []; for (let x = dioX0; x < dioX1; x += 1) { const z = 1.4 * Math.sin(x / 9) + 0.6 * Math.sin(x / 3.5) - 1 * (x / 60); dioSegs.push(kit.box(dio, [1.08, 2.2, 1.8], 0xf3e2b0, [x + 0.5, 3, z], { emissive: 0x6a5020, emissiveIntensity: 0.6 })); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const bread = loaf(kit, scene); bread.visible = false;
  const birds = []; for (let k = 0; k < 9; k++) { const b = kit.pigeon(scene, 0.32); b.visible = false; birds.push(b); }

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    c2c: lab('COAST TO COAST', { color: '#bfe3ff' }), yrs: lab('≈ 6 YEARS', { color: '#ffd9a0' }),
    km: lab('117 KM', { color: '#ffd48a' }), sea: lab('SEA TO SEA', { color: '#bfe3ff' }),
    blank: lab('BLANK WALL', { color: '#ff9a7a' }),
    mc: lab('MILECASTLE', { color: '#fff2c8' }), mile: lab('EVERY ROMAN MILE', { color: '#ffd9a0' }),
    tur: lab('2 TURRETS', { color: '#fff2c8' }), kit80: lab('× 80 KIT', { color: '#ffd48a' }),
    forts: lab('16 FORTS', { color: '#ffd48a' }),
    nomach: lab('NO MACHINES', { color: '#ff9a7a' }), team: lab('1 TEAM = 1 STRETCH', { color: '#fff2c8' }),
    ft10: lab('PLAN: 10 ROMAN FT', { color: '#bfe3ff' }), ft8: lab('BUILT: 8 ROMAN FT', { color: '#ffd48a' }),
    face: lab('CUT-STONE FACING', { color: '#fff2c8' }), core: lab('RUBBLE CORE', { color: '#ffd9a0' }),
    turf: lab('TURF', { color: '#c8ff8a' }), later: lab('LATER: STONE', { color: '#fff2c8' }),
    whin: lab('WHIN SILL', { color: '#fff2c8' }), cliff: lab('NATURAL CLIFF', { color: '#ffd9a0' }),
    ditch: lab('DITCH ≈ 3 M', { color: '#bfe3ff' }), vall: lab('VALLUM', { color: '#ffd48a' }),
    check: lab('CHECKPOINT?', { color: '#fff2c8' }), debate: lab('STILL DEBATED', { color: '#ffd9a0' }),
    reuse: lab('STONE REUSED', { color: '#ffd9a0' }), whs: lab('WORLD HERITAGE', { color: '#fff2c8' }),
    title: lab("HADRIAN'S WALL"), sub: lab('Northern England', { color: '#fff2c8' }), sub2: lab('Roman frontier · from AD 122', { color: '#ffd9a0' }),
  };
  const B = { through: kit.bubble(scene, 'Let us through!', [0, 0, 0], 3), hey: kit.bubble(scene, 'Hey!', [0, 0, 0], 3), duty: kit.bubble(scene, 'Duty free!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const c2cT = wt(/country|across/i, 0, 1.2), yrsT = wt(/six/i, 0, 3.2);
  const kmT = wt(/hundred/i, 1, 2.0);
  const blankT = wt(/blank/i, 2, 1.2), pT = wt(/patrols/i, 2, 3.0);
  const mileT = wt(/mile/i, 3, 1.2), mcT = wt(/milecastle/i, 3, 3.2), fortT3 = wt(/fort/i, 3, 2.4);
  const turT = wt(/turrets/i, 4, 1.0), twistT = wt(/twist/i, 4, 2.4), e80T = wt(/eighty|80/i, 4, 4.2);
  const fortT = wt(/forts/i, 5, 1.2);
  const machT = wt(/machines/i, 6, 1.4), teamT = wt(/team/i, 6, 3.4);
  const tenT = wt(/^ten|^10/i, 7, 2.6), eightT = wt(/eight|^8/i, 7, 3.6), narT = wt(/narrow/i, 7, 4.4);
  const faceT = wt(/faced/i, 8, 1.6), rubT = wt(/rubble/i, 8, 0.8);
  const turfWT = wt(/turf/i, 9, 2.0), stoneWT = wt(/stone/i, 9, 3.2);
  const whinT = wt(/win|whin|wynn|sill/i, 10, 3.8), cliffT = wt(/cliff/i, 10, 3.0);
  const ditchT = wt(/ditch/i, 11, 0.8), vallT = wt(/vallum|valum/i, 11, 4.0);
  const debT = wt(/debate/i, 12, 1.0), checkT = wt(/checkpoint/i, 12, 3.4);
  const gusT = wt(/gus/i, 13, 0.2), overT = wt(/over/i, 13, 2.6), dutyT = wt(/duty/i, 13, 3.2), lapT = wt(/lap/i, 13, 4.6);
  const reuseT = wt(/reuse/i, 14, 1.6), standT = wt(/stand/i, 14, 4.4), whsT = wt(/world|heritage/i, 14, 5.6);
  const RUIN0 = reuseT - 0.2;

  // wall state helpers
  const mcPopT = m => (m === MC0 ? T0(3) + 0.35 : twistT + 0.2 + (Math.abs(m.userData.x) / 450) * 1.6);
  const turPopT = tr => (Math.abs(tr.userData.x) <= 100 && tr.userData.x > 0 ? turT - 0.3 + (tr.userData.x === 100 ? 0.25 : 0) : twistT + 0.2 + (Math.abs(tr.userData.x) / 450) * 1.6 + 0.1);
  const fortLand = fortT - 0.2;
  const zoneFoot = (s, t) => (t < T0(6) ? 0 : prog(t, T0(6) + 0.4 + [0, 0.5, 0.2, 0.8, 0.35, 0.65][s], D(6) * 0.7, ease.out));
  const zoneNar = (s, t) => (t < T0(6) ? 1 : prog(t, narT - 0.6 + s * 0.15, 1.6, ease.inOut));
  const convT = x => stoneWT - 0.1 + (TURF_X - x) / 200;
  const ruinK = (x, t) => prog(t, RUIN0 + 0.3 + Math.abs(x - FMX) / 700, 1.4, ease.inOut);

  const CUT = { dio: t => t >= T0(1) && t < T0(2) };

  // ---------------- per-frame updates ----------------
  let skyTex = null;
  const yaw = (dx, dz) => Math.atan2(-dz, dx);
  const place = (o, x, z, dy = 0) => o.position.set(x, gH(x, z) + dy, z);
  const all = [...surveyors, ...flockA, ...flockB, shepherd, ...patrol, ...carts, ...drivers, ...queue, guard, guard2, ...marchers, ...workers, ...visitors];
  on(t => {
    const gold = prog(t, T0(15) - 0.3, 1.4);
    setGolden(gold);
    // sun follows the action
    let fx = 0, fz = 0;
    if (t < T0(1)) fx = -90; else if (CUT.dio(t)) { fx = DIO.x; fz = DIO.z; } else if (t >= T0(5) && t < T0(6)) fx = FX; else if (t >= T0(6) && t < T0(9)) fx = 570; else if (t >= T0(9) && t < T0(10)) fx = -560; else if ((t >= T0(10) && t < T0(11)) || t >= T0(15)) fx = 300; else if (t >= T0(11) && t < T0(12)) fx = -120; else if (t >= T0(14) && t < T0(15)) fx = lerp(-60, 260, prog(t, T0(14) + 1, D(14) - 1));
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120 + 120 * gold, 200 - 140 * gold, fz + 140);

    setDig(t >= T0(11) ? prog(t, ditchT - 0.3, 1.2, ease.out) : 0, t >= T0(11) ? prog(t, vallT - 0.5, 1.2, ease.out) : 0);

    // ---- wall segments ----
    const built = t >= T0(1);
    for (let i = 0; i < NS; i++) {
      const s = segs[i]; let h = built ? H : 0, wz = 1;
      if (s.x < TURF_X) h = built ? H * prog(t, convT(s.x), 0.6, ease.out) : 0;
      if (s.x > ZX0) { const st = Math.min(ZONE_N - 1, Math.floor((s.x - ZX0) / ZW)); h = built ? H * zoneNar(st, t) : 0; }
      for (const m of mcs) if (Math.abs(s.x - m.userData.x) < 2.8 && t >= mcPopT(m)) h = -1;
      if (t >= fortLand && fortInside(s.x)) h = -1;
      if (h > 0 && t >= RUIN0) h = lerp(h, Math.min(h, ruinH(s.x)), ruinK(s.x, t));
      if (h <= 0.001) { dm.position.set(s.x, s.y - 50, s.z); dm.scale.setScalar(0.001); }
      else { dm.position.set(s.x, s.y + h, s.z); dm.scale.set(1, 1, wz); }
      dm.rotation.set(0, s.a, 0); dm.updateMatrix(); wallMesh.setMatrixAt(i, dm.matrix);
    }
    wallMesh.instanceMatrix.needsUpdate = true;
    turfSegs.forEach((s, i) => { let h = built ? 3.6 * (1 - prog(t, convT(s.x) + 0.15, 0.6, ease.in)) : 0; if (h < 0.01) { dm.position.set(s.x, s.y - 50, s.z); dm.scale.setScalar(0.001); } else { dm.position.set(s.x, s.y + h, s.z); dm.scale.set(1, 1, 1); } dm.rotation.set(0, s.a, 0); dm.updateMatrix(); turfMesh.setMatrixAt(i, dm.matrix); });
    turfMesh.instanceMatrix.needsUpdate = true;
    zoneSegs.forEach((s, i) => { const st = Math.min(ZONE_N - 1, Math.floor((s.x - ZX0) / ZW)); let h = t >= T0(6) && t < RUIN0 ? 1.15 * zoneFoot(st, t) : 0; if (h < 0.01) { dm.position.set(s.x, s.y - 50, s.z); dm.scale.setScalar(0.001); } else { dm.position.set(s.x, s.y + h, s.z); dm.scale.set(1, 1, 1); } dm.rotation.set(0, s.a, 0); dm.updateMatrix(); footMesh.setMatrixAt(i, dm.matrix); });
    footMesh.instanceMatrix.needsUpdate = true;
    endG.visible = t >= T0(1) && t < RUIN0 && (t < T0(6) || zoneNar(ZONE_N - 1, t) > 0.98);
    zoneProps.visible = t >= T0(6) && t < T0(9);
    flags.forEach((f, k) => (f.rotation.y = Math.sin(t * 4 + k) * 0.25));

    // ---- modules ----
    mcs.forEach(m => { const t0 = mcPopT(m); m.visible = t >= t0; if (!m.visible) return; const k = prog(t, t0, 0.5, ease.back); const r = t >= RUIN0 ? lerp(1, 0.42, ruinK(m.userData.x, t)) : 1; m.userData.body.scale.set(1, Math.max(0.01, k * r), 1);
      let open = 0; if (m === MC0) { if (t >= T0(3) && t < T0(4)) open = prog(t, T0(3) + 0.9, 0.6); else if (t >= T0(12) && t < T0(14)) open = 0.5 + 0.5 * Math.sin((t - T0(12)) * 1.6 - 1.2); }
      m.userData.leaves.forEach(l => (l.rotation.y = l.userData.s * open * 1.6)); });
    turrets.forEach(tr => { const t0 = turPopT(tr); tr.visible = t >= t0; if (!tr.visible) return; const k = prog(t, t0, 0.5, ease.back); const r = t >= RUIN0 ? lerp(1, 0.4, ruinK(tr.userData.x, t)) : 1; tr.userData.body.scale.set(1, Math.max(0.01, k * r), 1); });
    fort.visible = t >= T0(5) - 0.01; if (fort.visible) { const d = prog(t, T0(5) + 0.1, fortLand - T0(5) - 0.1, ease.in); const bounce = t > fortLand ? Math.sin(clamp((t - fortLand) / 0.5) * Math.PI) * 1.5 * (1 - clamp((t - fortLand) / 0.5)) : 0; fort.position.y = FH + (1 - d) * 70 + bounce; const r = t >= RUIN0 ? lerp(1, 0.4, ruinK(FX, t)) : 1; fortBody.scale.set(1, r, 1); }

    roofs.forEach(o => { o.visible = t < RUIN0 + 0.6; });
    // ---- diorama ----
    dio.visible = CUT.dio(t);
    if (dio.visible) clouds.forEach(c => { const u = c.userData; c.position.set(-220 + ((u.x0 + 220 + u.v * t) % 440), u.y, u.z); });
    if (dio.visible) { const g = clamp((t - T0(1) - 0.3) / (D(1) - 0.9)); dioSegs.forEach((m, k) => { const f = k / dioSegs.length; const a = clamp((g - f) * 12); m.visible = a > 0.01; m.scale.set(1, Math.max(0.01, ease.back(a)), 1); }); }

    // ---- hook props ----
    stakes.visible = t < T0(1);
    surveyors.forEach((s, k) => { s.visible = t < T0(1); if (!s.visible) return; const x = s.userData.hx + Math.sin(t * 0.8 + k) * 1.5; place(s, x, zw(x) + s.userData.hz); s.rotation.y = k % 2 ? 0 : Math.PI * 0.9; s.userData.walk(t, true); });
    flockA.forEach((sh, k) => { sh.visible = t < T0(1) || (t >= T0(14) && t < T0(16)); const [hx, hz] = sh.userData.home, ph = sh.userData.ph; const x = hx + Math.sin(t * 0.4 + ph) * 1.5, z = hz + Math.cos(t * 0.3 + ph); place(sh, x, z); sh.rotation.y = -(t * 0.4 + ph); sh.userData.walk(t, 0.4); });
    // ---- S2: blocked crowd at the blank wall (north side of MC0) ----
    const v2 = t >= T0(2) && t < T0(4);
    flockB.forEach((sh, k) => { sh.visible = v2; if (!v2) return; const [hx, hz] = sh.userData.home; const x = hx + Math.sin(t * 1.2 + k) * 0.6, z = hz + Math.cos(t * 0.9 + k) * 0.4; place(sh, x, z); sh.rotation.y = Math.PI / 2 + Math.sin(t + k) * 0.6; sh.userData.walk(t, 0.6); });
    shepherd.visible = v2; if (v2) { place(shepherd, -11, zw(-11) - 4.5); shepherd.rotation.y = Math.PI / 2 + 0.3; shepherd.userData.walk(t, false); shepherd.userData.arms[0].rotation.z = Math.PI * 0.8 + Math.sin(t * 6) * 0.2; }
    patrol.forEach((p, k) => { p.visible = v2; if (!v2) return; place(p, 6 + k * 1.4, zw(6) - 3.2 - k * 0.9); p.rotation.y = Math.PI / 2 + 0.2; p.userData.walk(t, false); p.userData.head.rotation.z = 0.3; p.userData.arms[0].rotation.z = k === 1 ? Math.PI * 0.9 + Math.sin(t * 7) * 0.25 : 0; });
    // carts: S2-S3 cart 0 waits then rolls through MC0; S12-S13 queue of carts
    carts.forEach((c, k) => { c.visible = false; drivers[k].visible = false; });
    if (v2) { const c = carts[0]; c.visible = drivers[0].visible = true; const f = t >= T0(3) ? prog(t, T0(3) + 1.3, D(3) - 1.2, ease.inOut) : 0; const z = lerp(zw(0) - 8.5, zw(0) + 26, f); place(c, 0, z); c.rotation.y = -Math.PI / 2; c.userData.roll(t, f > 0 && f < 1); place(drivers[0], 0.9, z + 3.6); drivers[0].rotation.y = -Math.PI / 2; drivers[0].userData.walk(t, f > 0 && f < 1); }
    const vQ = t >= T0(12) && t < T0(14);
    const gp = MC0.position;
    queue.forEach((q, k) => { q.visible = vQ; if (!vQ) return; const z = gp.z - 7 - k * 2.4 - (k > 1 ? 7 : 0); place(q, gp.x + (k % 2 ? 0.8 : -0.8), z); q.rotation.y = -Math.PI / 2; q.userData.walk(t, false); const look = t > gusT ? clamp((t - gusT) / 0.4) : 0; const gw = gus.position; q.userData.head.rotation.y = look * clamp(Math.atan2(gw.x - q.position.x, gw.z - q.position.z) * 0.6, -1.2, 1.2); q.userData.head.rotation.z = look * 0.45; });
    if (vQ) [1, 2].forEach((k, n) => { const c = carts[k]; c.visible = drivers[k].visible = true; const z = gp.z - 12 - n * 9.5; const inch = (Math.sin(t * 1.6 + n) + 1) * 0.3; place(c, gp.x, z - 4 + inch); c.rotation.y = -Math.PI / 2; c.userData.roll(t * 0.3, true); place(drivers[k], gp.x + 1.4, z - 0.5 + inch); drivers[k].rotation.y = -Math.PI / 2; drivers[k].userData.walk(t, false); });
    guard.visible = vQ || (t >= T0(3) && t < T0(4)); if (guard.visible) { place(guard, gp.x + 2.6, gp.z - 2.6); guard.rotation.y = Math.PI * 0.75; guard.userData.walk(t, false); guard.userData.arms[0].rotation.z = Math.PI * 0.6 + Math.sin(t * 3) * 0.3; }
    guard2.visible = vQ; if (vQ) { place(guard2, gp.x - 2.8, gp.z - 2.4); guard2.rotation.y = Math.PI * 0.3; guard2.userData.walk(t, false); }
    // ---- S5: soldiers march into the fort ----
    const v5 = t >= T0(5) && t < T0(6);
    marchers.forEach((m, k) => { m.visible = v5 && t > fortLand + 0.3; if (!m.visible) return; const f = (t - fortLand) * 4 - (k >> 1) * 1.6; const lv = new THREE.Vector3((k % 2 ? 1 : -1) * 0.9, 0, 24 + 30 + 18 - f); lv.applyAxisAngle(new THREE.Vector3(0, 1, 0), -FA); const x = FX + lv.x, z = FZ + lv.z; place(m, x, z); m.rotation.y = Math.PI / 2 - FA; m.userData.walk(t, true, 9); });
    // ---- S6-S7: workers ----
    const v6 = t >= T0(6) && t < T0(8);
    workers.forEach((w, k) => { w.visible = v6; if (!v6) return; const s = k % ZONE_N, x = ZX0 + ZW * (s + 0.5) + (k >= ZONE_N ? 6 : -6), c = ((t - T0(6)) * 0.45 + k * 0.17) % 1, outw = c < 0.5, f = outw ? c * 2 : 2 - c * 2; const z = lerp(zw(x) + 8, zw(x) + 2.4, f); place(w, x, z); w.rotation.y = outw ? Math.PI / 2 : -Math.PI / 2; w.userData.walk(t, true); w.userData.stone.visible = outw; w.userData.arms.forEach(a => { a.rotation.x = 0; if (outw) a.rotation.z = Math.PI; }); });
    // ---- S14: stones hop from the wall to the farm; farm rises ----
    const v14 = t >= T0(14);
    farm.visible = t >= RUIN0;
    if (farm.visible) { const k = prog(t, RUIN0 + 0.2, 1.8, ease.out); farmWalls.scale.set(1, Math.max(0.01, Math.ceil(k * 8) / 8), 1); farmRoof.visible = k > 0.98; if (farmRoof.visible) kit.popScale(farmRoof, prog(t, RUIN0 + 2.0, 0.4, ease.back)); }
    hopStones.forEach((m, k) => { const t0 = RUIN0 + k * 0.14, f = clamp((t - t0) / 0.6); m.visible = v14 && t >= t0 && f < 1 && t < T0(15); if (!m.visible) return; const sx = FMX - 18 + k * 2.6, from = V3(sx, wallY(sx) + 4, zw(sx)), to = V3(FMX + (k % 5 - 2) * 2, FMY + 1 + (k % 3), FMZ); m.position.lerpVectors(from, to, f); m.position.y += Math.sin(f * Math.PI) * 6; m.rotation.set(f * TAU, f * 2, 0); });
    visitors.forEach((p, k) => { p.visible = t >= T0(14) + 2 && t < T0(16); if (!p.visible) return; const c = ((t - T0(14)) * 0.035 + k * 0.13) % 1; const x = lerp(250, 345, c); place(p, x, zw(x) + 4.5 + (k % 2) * 1.1); p.rotation.y = 0; p.userData.walk(t, true); });

    // ---- Gus ----
    let gOn = false;
    bread.visible = false;
    if (t >= gusT - 0.3 && t < T0(14)) {
      gOn = true; gus.scale.setScalar(1);
      const g0 = V3(gp.x - 9, gp.y + 3.5, gp.z - 20), g1 = V3(gp.x - 1, gp.y + 4, gp.z - 9), g2 = V3(gp.x, gp.y + 11, gp.z);
      let p; const a = prog(t, gusT - 0.3, overT - gusT + 0.2, ease.inOut), b = prog(t, overT - 0.1, 1.2, ease.inOut);
      p = g0.clone().lerp(g1, a); if (b > 0) p.lerp(g2, b);
      let yawG = Math.atan2(-(g1.z - g0.z), g1.x - g0.x);
      if (t > lapT - 0.4) { const L = (t - lapT + 0.4) * 2.4, cc = V3(gp.x, gp.y + 11, gp.z - 3); const q = V3(cc.x + Math.sin(L) * 5, cc.y + Math.sin(L * 2) * 0.8, cc.z + Math.cos(L) * 5 - 0); const w = clamp((t - lapT + 0.4) / 0.5); p.lerp(q, w); yawG = lerp(yawG, -L + Math.PI, w); }
      else if (b > 0) yawG = Math.atan2(-(g2.z - g1.z), g2.x - g1.x);
      gus.position.copy(p); gus.rotation.set(0, yawG, 0); gus.userData.flap(t, true);
      bread.visible = true; bread.position.set(p.x, p.y - 0.25, p.z); bread.rotation.set(0, yawG, Math.sin(t * 9) * 0.08); bread.scale.setScalar(0.9 + 0.05 * Math.sin(t * 22));
      gus.position.y += Math.sin(t * 11) * 0.12;
    }
    if (t >= T0(16)) {
      gOn = true; gus.scale.setScalar(0.55);
      const k = prog(t, T0(16), 0.75, ease.out);
      gus.position.set(GP.x + lerp(-2.5, 0, k), GP.y + lerp(1.6, 0, k), GP.z + lerp(-1.5, 0, k));
      gus.rotation.set(0, FIN_YAW + Math.sin(t * 2.1) * 0.12 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(16) + 1.2 && ((t - T0(16) - 1.2) % 1.4) < 0.45;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
    birds.forEach((b, k) => { b.visible = t >= T0(15); if (!b.visible) return; const cA = (FIN_A0 + FIN_A1) / 2, cx = GP.x - Math.sin(cA) * 16, cz = GP.z - Math.cos(cA) * 16; const a = t * (0.9 + (k % 3) * 0.15) + k * 0.7, r = 4 + (k % 4) * 1.6;
      b.position.set(cx + Math.cos(a) * r, GP.y + 4.5 + (k % 3) * 1.4 + Math.sin(t * 2 + k) * 0.4, cz + Math.sin(a) * r * 0.6); b.rotation.set(0, -a - Math.PI / 2, 0); b.userData.flap(t + k, true); });
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const nearHead = (o, cam, obj, local, t, t0, dx = 0.08, frac = 0.085, ymin = 0.32) => {
    const hd = V3(); obj.updateMatrixWorld(); obj.localToWorld(hd.copy(local));
    const [hx, hy] = toScreen(hd, cam);
    screenPlace(o, cam, clamp(hx * ASP + dx, -0.75, 0.2), clamp(hy * 1.78 + 0.15, ymin, 1.2), fit(o, frac), pk(t, t0));
  };
  const post = (t, cam) => {
    const TOP = 1.05, T2 = TOP - 0.42;
    shown(Lb.c2c, t, c2cT - 0.2, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.yrs, t, yrsT - 0.15, T0(1), 0, T2, 0.1, cam);
    shown(Lb.km, t, kmT - 0.1, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.sea, t, T0(1) + 0.3, kmT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.blank, t, blankT - 0.1, T0(3), 0, TOP, 0.1, cam);
    shown(B.through, t, pT - 0.6, T0(3), -0.55, 0.5, 0.085, cam);
    shown(B.hey, t, blankT + 0.6, T0(3), 0.15, 0.32, 0.07, cam);
    shown(Lb.mile, t, mileT - 0.1, mcT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.mc, t, mcT - 0.15, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.tur, t, turT - 0.1, e80T - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.kit80, t, e80T - 0.1, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.forts, t, fortT - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.nomach, t, machT - 0.1, teamT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.team, t, teamT - 0.1, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.ft10, t, tenT - 0.1, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.ft8, t, eightT - 0.1, T0(8), 0, T2, 0.1, cam);
    shown(Lb.face, t, faceT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.core, t, rubT - 0.1, T0(9), 0, T2, 0.1, cam);
    shown(Lb.turf, t, turfWT - 0.1, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.later, t, stoneWT - 0.1, T0(10), 0, T2, 0.1, cam);
    shown(Lb.cliff, t, cliffT - 0.1, whinT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.whin, t, whinT - 0.1, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.ditch, t, ditchT - 0.1, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.vall, t, vallT - 0.1, T0(12), 0, T2, 0.1, cam);
    shown(Lb.debate, t, debT - 0.1, checkT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.check, t, checkT - 0.1, T0(13), 0, TOP, 0.1, cam);
    if (t >= dutyT - 0.1 && t < T0(14)) nearHead(B.duty, cam, gus, V3(0.68, 1.4, 0), t, dutyT - 0.1, 0.06, 0.09, 0.4); else B.duty.visible = false;
    shown(Lb.reuse, t, reuseT - 0.1, whsT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.whs, t, whsT - 0.1, T0(15), 0, TOP, 0.1, cam);
    shown(Lb.title, t, T0(15) + 0.4, T0(16), 0, 1.28, 0.1, cam);
    shown(Lb.sub, t, T0(15) + 0.9, T0(16), 0, 0.9, 0.06, cam);
    shown(Lb.sub2, t, T0(15) + 1.4, T0(16), 0, 0.62, 0.05, cam);
    if (t >= T0(16) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.37), 0.09, pk(t, T0(16) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const P = (x, dz = 0, dy = 0) => [x, gH(x, zw(x) + dz) + dy, zw(x) + dz];
  const span = (i, j) => T0(j) - T0(i);
  // S0 hook: fast, low skim along the surveyed line (stakes and rope whip past)
  dir.follow(0, (t, u) => { const x = lerp(-198, -30, u); const p = P(x, 1.9 + Math.sin(t * 1.3) * 0.45, 1.5 + Math.sin(t * 2.4) * 0.15); const l = P(x + 9, -0.6, -0.9); return { pos: p, look: l }; });
  // S1 diorama: the country, line grows west to east
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); const a = lerp(-0.4, 0.4, k), rh = lerp(140, 112, k); return { pos: [DIO.x + 14 + Math.sin(a) * rh, lerp(225, 190, k), DIO.z + Math.cos(a) * rh], look: [DIO.x + lerp(6, 20, k), 0, DIO.z + lerp(-8, -4, k)] }; });
  // S2 low along the north face toward the blocked crowd
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-42, -13, k), gH(-20, zw(-20) - 14) + lerp(3.6, 2.2, k), zw(0) - lerp(16, 12, k)], look: [lerp(-8, 3, k), gH(0, zw(0) - 4) + 2.2, zw(0) - 4] }; });
  // S3 orbit the new milecastle; cart rolls through
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u), a = lerp(2.55, 1.35, k), r = lerp(42, 30, k), c = MC0.position; return { pos: [c.x + Math.sin(a) * r, c.y + lerp(20, 13, k), c.z + 8 + Math.cos(a) * r], look: [c.x, c.y + 2.5, c.z + 8] }; });
  // S4 close on a turret, then rise high over the repeating kit
  dir.follow(T0(4), (t, u) => { const k = ease.inOut(clamp((t - (twistT - 0.4)) / (T1(4) - twistT + 0.4))), k0 = ease.cruise(u); const tp = P(50, 0, 6), a0 = lerp(0.2, 1.3, k0);
    return { pos: [lerp(50 + Math.sin(a0) * 20, 40, k), lerp(tp[1] + 3, 78, k), lerp(tp[2] + Math.cos(a0) * 20, 112, k)], look: [lerp(50, 0, k), lerp(tp[1], 0, k), lerp(tp[2], zw(0), k)] }; });
  // S5 the fort drops in
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); const a = lerp(1.0, 0.15, k), r = lerp(125, 80, k); return { pos: [FX + Math.sin(a) * r, FH + lerp(55, 28, k), FZ + 22 + Math.cos(a) * r], look: [FX, FH + 2, FZ + 22] }; });
  // S6 aerial over the stretches of the building teams
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(520, 572, k), wallY(560) + lerp(16, 11, k), zw(560) + lerp(26, 20, k)], look: [lerp(545, 592, k), wallY(570) + 1, zw(570) + 2] }; });
  // S7 close along the broad footing: narrow wall rises on top
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); const x = lerp(548, 568, k); return { pos: [x, wallY(x) + lerp(2.4, 3.6, k), zw(x) - lerp(4.6, 5.8, k)], look: [x + 9, wallY(x + 9) + lerp(0.9, 2.6, k), zw(x + 9)] }; });
  // S8 the cut end: facing stones and rubble core
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u), e = endG.position, a = lerp(0.8, -0.95, k), r = lerp(5.4, 3.7, k); return { pos: [e.x + Math.cos(a) * r, e.y + lerp(3.4, 2.4, k), e.z + Math.sin(a) * r], look: [e.x, e.y + lerp(2.4, 2.1, k), e.z] }; });
  // S9 west: the turf wall, then stone sweeps in
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); const x = lerp(-608, -580, k); return { pos: [x, wallY(x) + lerp(3.4, 4.6, k), zw(x) + lerp(8, 10, k)], look: [x + 22, wallY(x + 22) + 2, zw(x + 22)] }; });
  // S10 from below the crag, rise up the cliff to the wall on its lip
  const CX = 300;
  dir.follow(T0(10), (t, u) => { const k = ease.inOut(u) * 0.85 + u * 0.15; const c = zc(CX), gb = base(CX, c - 26), top = gRaw(CX, zw(CX));
    return { pos: [CX - lerp(26, 14, k), lerp(gb + 2.5, top + 10, k), c - lerp(30, 24, k)], look: [CX, lerp(gb + 8, top + 3, k), lerp(c, zw(CX), k)] }; });
  // S11 along the line: ditch (north) and vallum (south) dig out
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); const x = lerp(-142, -108, k); return { pos: [x, wallY(x) + lerp(15, 11, k), zw(x) - lerp(32, 24, k)], look: [x + 34, wallY(x + 34) - 1, zw(x + 34) + 12] }; });
  // S12 the gate from the north: queue of carts and people
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u), c = MC0.position; return { pos: [c.x + lerp(-22, 0, k), c.y + lerp(4.8, 3.2, k), c.z - lerp(30, 16, k)], look: [c.x + lerp(-3, 1.5, k), c.y + 2.4, c.z - lerp(9, 3, k)] }; });
  // S13 Gus and the loaf over the gate
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u), c = MC0.position, g = gus.position; return { pos: [c.x + lerp(7, 5, k), c.y + lerp(4.5, 7.5, k), c.z - lerp(17, 14, k)], look: [lerp(c.x - 3, g.x * 0.6 + c.x * 0.4, clamp(u * 3)), lerp(c.y + 4, g.y * 0.7 + (c.y + 6) * 0.3, clamp(u * 3)), lerp(c.z - 10, g.z, clamp(u * 3)) * 1] }; });
  // S14 the farm takes the stones, wall drops to ruin, rise to the crags
  dir.follow(T0(14), (t, u) => { const k = ease.inOut(clamp((u - 0.5) / 0.5)), k0 = ease.cruise(clamp(u / 0.55)); const f = V3(FMX, FMY, FMZ);
    const p0 = [f.x + lerp(20, 12, k0), f.y + lerp(7, 9, k0), f.z + lerp(24, 18, k0)], l0 = [f.x - 6, f.y + 2.5, f.z - 10];
    const p1 = [CX - 40, gRaw(CX, zw(CX)) + 42, zw(CX) + 75], l1 = [CX + 10, gRaw(CX, zw(CX)), zw(CX) - 5];
    return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; });
  // S15 golden-hour flight along the wall on the crags
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); const x = lerp(200, 300, k); return { pos: [x, wallY(x) + lerp(10, 6.5, k), zw(x) + lerp(22, 14, k)], look: [x + 34, wallY(x + 34) + 1.5, zw(x + 34) - 3] }; });
  // S16 Gus on the wall top, camera pushes toward him
  const GX = 338;
  const GP = V3(GX, wallY(GX) + ruinH(GX) + 0.12, zw(GX));
  const FIN_A0 = 1.0, FIN_A1 = 0.1, FIN_E = 0.33;
  const FIN_YAW = (() => { const a = (FIN_A0 + FIN_A1) / 2 + 0.55; return Math.atan2(-Math.cos(a), Math.sin(a)); })();
  dir.follow(T0(16), (t, u) => {
    const G = GP.clone(); G.y += 0.33;
    const k = ease.linear(u), d = lerp(5.3, 4.5, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 1.0, 0)).toArray() };
  });

  const punchT = [c2cT, yrsT, kmT, blankT, mcT, turT, e80T, fortT, machT, tenT, eightT, rubT, turfWT, whinT, ditchT, vallT, checkT, dutyT, whsT, T0(15) + 0.4];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [c2cT, yrsT, kmT, blankT, mileT, mcT, turT, e80T, fortT, machT, teamT, tenT, eightT, faceT, rubT, turfWT, stoneWT, cliffT, whinT, ditchT, vallT, debT, checkT, dutyT, reuseT, whsT, T0(15) + 0.4, T0(16) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.35, type: 'thud' }, { t: fortLand, type: 'thud' }, { t: lapT, type: 'ding' }, { t: narT + 1.0, type: 'ding' }, { t: stoneWT + 0.4, type: 'thud' });
  for (let i = 0; i < 5; i++) sfx.push({ t: twistT + 0.2 + i * 0.35, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
