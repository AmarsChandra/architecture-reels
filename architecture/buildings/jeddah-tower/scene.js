// Jeddah Tower — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south. Tower at the origin; the Red Sea to the west (x < -140), Corniche road at x ≈ -115.
// Tower heights compressed 0.4 (1000 m -> 400 units). Underground cut-away (S9–S12) uses 1 unit ≈ 2 m, section plane at z = 0.
import { withFollow, glassTexture, texBoxGeo, instBoxes, palm, mixer } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  scene.fog.near = 500; scene.fog.far = 1700;

  // ---------------- tower dimensions ----------------
  const TH = 400, NS = 80, SH = TH / NS, GAP = 0.55, rc = 7, L0 = 30, W0 = 14;
  const wingA = j => -Math.PI / 2 + j * 2 * Math.PI / 3;          // wing 0 north (-z), 1 south-east, 2 south-west
  const dirW = j => [Math.cos(wingA(j)), Math.sin(wingA(j))];
  const HJ = [0.8, 0.9, 0.97].map(f => f * TH);                     // each petal tapers out at a different height
  const Lfin = (j, y) => rc + (L0 - rc) * Math.pow(clamp(1 - y / HJ[j]), 0.85);
  const Wfin = y => lerp(W0, 8, y / TH);
  const BUILT = 190;                                                // "past one hundred floors" (~ 480 m -> 190 units)
  const TERR = { j: 0, y: 252 };                                    // sky terrace, level 157 (~ 630 m)

  // ---------------- ground, sea, roads ----------------
  const SAND = 0xe9d6ad, ASPH = 0x5f6368, PAVE = 0xdccfb6;
  const pl = (x0, z0, x1, z1, y, c) => kit.plane(scene, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  const sea = kit.water(scene, [1800, 3000], [-140 - 900, -0.7, 0]);
  sea.material = mk(0x4fa6c8, { roughness: 0.3, metalness: 0.1 });
  // land: everything east of x = -140, except the front-of-site rectangle that opens for the cut-away
  const VX = [-90, 90], VZ = [0, 140];
  pl(-140, -1500, 1500, VZ[0], 0, SAND); pl(-140, VZ[1], 1500, 1500, 0, SAND);
  pl(-140, VZ[0], VX[0], VZ[1], 0, SAND); pl(VX[1], VZ[0], 1500, VZ[1], 0, SAND);
  const frontLand = pl(VX[0], VZ[0], VX[1], VZ[1], 0, SAND);
  pl(-140, -1500, -128, 1500, 0.04, PAVE);                          // seafront promenade
  pl(-124, -1500, -106, 1500, 0.05, ASPH);                          // Corniche road
  pl(-106, 62, VX[0], 76, 0.06, ASPH); pl(VX[1], 62, 1500, 76, 0.06, ASPH);   // access road along the site
  const midRoad = pl(VX[0], 62, VX[1], 76, 0.06, ASPH);
  const dash = [];
  for (let z = -900; z < 900; z += 8) dash.push({ p: [-115, 0.09, z], s: [0.3, 0.02, 4] });
  for (let x = -100; x < 900; x += 8) if (x < VX[0] - 2 || x > VX[1] + 2) dash.push({ p: [x, 0.09, 69], s: [4, 0.02, 0.3] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);
  const midDash = []; for (let x = VX[0]; x < VX[1]; x += 8) midDash.push({ p: [x + 2, 0.09, 69], s: [4, 0.02, 0.3] });
  const midDashM = instBoxes(scene, kit.mat(0xffffff), midDash, false);
  const lot = pl(-45, -45, 45, 45, 0.08, 0xc9a46c);
  const cones = []; for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; cones.push(kit.box(scene, [0.9, 1.5, 0.9], 0xff6b3d, [Math.cos(a) * 46, 0, Math.sin(a) * 46])); }
  const palms = [];
  for (let z = -420; z < 420; z += 12) { palms.push(palm(kit, scene, [-134, 0, z], 1.5, z * 0.3)); palms.push(palm(kit, scene, [-102, 0, z + 6], 1.4, z * 0.7)); }
  // whitecaps + boats on the sea
  const rS = rng(21), caps = [];
  for (let n = 0; n < 90; n++) caps.push({ m: kit.box(scene, [3 + rS() * 4, 0.25, 0.6], 0xf4fbff, [-150 - rS() * 300, -0.6, -420 + rS() * 840]), ph: rS() * 6 });
  caps.forEach(c => { c.m.castShadow = false; c.x0 = c.m.position.x; });
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [10, 1.6, 3.4], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]); kit.box(g, [3.6, 1.8, 2.6], 0xf4f1ea, [-1, 1, 0]);
    boats.push({ g, x: -170 - n * 24, v: (n % 2 ? 1 : -1) * (5 + n), o: n * 110 });
  }

  // ---------------- city (instanced) ----------------
  const rC = rng(1000), A = [], B = [], G = [];
  for (let x = -96; x < 800; x += 24) for (let z = -800; z < 800; z += 24) {
    const cx = x + rC() * 6, cz = z + rC() * 6;
    if (cx > -95 && cx < 130 && cz > -110 && cz < 150) continue;            // the site + cut-away front
    if (cx < -60 && cz > 70 && cz < 320) continue;                         // keep the hook fly-in clear
    if (Math.abs(cz - 69) < 16) continue;                                 // access road
    if (rC() > 0.72) continue;
    const near = Math.hypot(cx, cz) < 380, h = 8 + Math.pow(rC(), 2.4) * (near ? 70 : 30), w = 11 + rC() * 8;
    (rC() > 0.5 ? A : B).push({ p: [cx, h / 2, cz], s: [w, h, w] });
    if (h > 18) for (let y = 4; y < h - 2; y += 4.5) G.push({ p: [cx, y, cz], s: [w + 0.4, 1.3, w + 0.4] });
  }
  const cityG = new THREE.Group(); scene.add(cityG);
  instBoxes(cityG, kit.mat(0xeadcc4), A); instBoxes(cityG, kit.mat(0xc9ccc8), B); instBoxes(cityG, kit.mat(0x7d9cae, { roughness: 0.35 }), G, false);

  // ---------------- traffic, people ----------------
  const CC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x6cc3a0, 0x9b7fd1, 0x3a3f47];
  const vehicles = [];
  [[-119, 1, 15], [-111, -1, 13]].forEach(([x, d, v], li) => { for (let n = 0; n < 26; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], CC[(n + li * 3) % 7]), ax: 'z', c: x, d, v: v + (n % 3) * 2, o: n * 33 + li * 17, L: 900, s0: -450 }); });
  [[66, 1, 11], [72, -1, 12]].forEach(([z, d, v], li) => { for (let n = 0; n < 10; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], CC[(n * 2 + li) % 7]), ax: 'x', c: z, d, v: v + (n % 3), o: n * 61 + li * 23, L: 700, s0: -100 }); });
  const rW = rng(77), walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x: -138 + rW() * 8, z0: rW() * 600, v: (rW() > 0.5 ? 1 : -1) * (1.1 + rW() * 0.7) });

  // ---------------- the plain square box (S1–S3) ----------------
  const glassTex = glassTexture();
  const boxMat = mk(0xffffff, { roughness: 0.3, metalness: 0.25, transparent: true }); boxMat.map = glassTex;
  const boxGeo = texBoxGeo(64, TH, 64, 5, 4.5); boxGeo.translate(0, TH / 2, 0);
  const boxM = new THREE.Mesh(boxGeo, boxMat); boxM.castShadow = boxM.receiveShadow = true; scene.add(boxM); boxM.visible = false;

  // ---------------- the three-petal tower ----------------
  const yG = new THREE.Group(); scene.add(yG); yG.visible = false;
  const wingMat = mk(0x9fc3da, { roughness: 0.25, metalness: 0.35, transparent: true, emissive: 0xffb36b, emissiveIntensity: 0 });
  const coreMat = mk(0xd7dde2, { roughness: 0.5, transparent: true });
  const ghostMat = mk(0xffffff, { transparent: true, opacity: 0.16, emissive: 0xffffff, emissiveIntensity: 0.3 }); ghostMat.depthWrite = false;
  const wingGeo = new THREE.BoxGeometry(1, SH - GAP, 1); wingGeo.translate(0.5, (SH - GAP) / 2, 0);
  const noseGeo = new THREE.CylinderGeometry(0.5, 0.5, SH - GAP, 14); noseGeo.translate(0, (SH - GAP) / 2, 0);
  const coreGeo = new THREE.CylinderGeometry(1, 1, SH, 12); coreGeo.translate(0, SH / 2, 0);
  const slices = [];
  for (let k = 0; k < NS; k++) {
    const y0 = k * SH, row = { k, y0, wings: [] };
    row.core = new THREE.Mesh(coreGeo, coreMat); row.core.position.y = y0; row.core.castShadow = true; yG.add(row.core);
    for (let j = 0; j < 3; j++) {
      const bx = new THREE.Mesh(wingGeo, wingMat); bx.position.y = y0; bx.rotation.y = -wingA(j); bx.castShadow = bx.receiveShadow = true; yG.add(bx);
      const nose = new THREE.Mesh(noseGeo, wingMat); nose.castShadow = true; yG.add(nose);
      row.wings.push({ bx, nose, j });
    }
    slices.push(row);
  }
  const setSlice = (row, Ls, W, rcore) => {
    row.core.scale.set(rcore, 1, rcore);
    row.wings.forEach((o, j) => {
      const L = Ls[j], [dx, dz] = dirW(j), on = L > rcore + 0.4;
      o.bx.visible = o.nose.visible = on;
      o.bx.scale.set(Math.max(0.01, L), 1, W); o.nose.scale.set(W, 1, W);
      o.nose.position.set(dx * L, row.y0, dz * L);
    });
  };
  const setMat = (row, m, mc) => { row.core.material = mc; row.wings.forEach(o => { o.bx.material = m; o.nose.material = m; }); };
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 4, 34, 10), mk(0xe6ebef, { roughness: 0.3, metalness: 0.6 }));
  spire.position.y = TH + 17; spire.castShadow = true; yG.add(spire);
  // x-ray: concrete core + three bracing wing walls
  const coreX = new THREE.Mesh(new THREE.CylinderGeometry(rc * 0.8, rc * 0.8, TH, 12), mk(0xff8a3d, { emissive: 0xff6a1a, emissiveIntensity: 0.6, transparent: true, opacity: 0.95 }));
  coreX.position.y = TH / 2; yG.add(coreX); coreX.visible = false;
  const braceM = mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.7, transparent: true, opacity: 0.95 });
  const braces = [0, 1, 2].map(j => { const g = new THREE.BoxGeometry(1, TH * 0.9, 1.6); g.translate(0.5, TH * 0.45, 0); const m = new THREE.Mesh(g, braceM); m.rotation.y = -wingA(j); m.scale.x = L0 - 2; m.visible = false; yG.add(m); return m; });
  // sky terrace (S16): disc hanging off wing 0
  const terr = new THREE.Group(); scene.add(terr); terr.visible = false;
  const tDisc = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 0.8, 32), mk(0xf4f1ea)); tDisc.castShadow = tDisc.receiveShadow = true; terr.add(tDisc);
  const tRail = new THREE.Mesh(new THREE.TorusGeometry(7.4, 0.12, 6, 40), mk(0xdfe9ef, { metalness: 0.5 })); tRail.rotation.x = Math.PI / 2; tRail.position.y = 1.4; terr.add(tRail);
  const tGlass = new THREE.Mesh(new THREE.CylinderGeometry(7.45, 7.45, 1.2, 32, 1, true), mk(0xbfe3f5, { transparent: true, opacity: 0.35 })); tGlass.position.y = 0.95; terr.add(tGlass);
  const visitors = kit.crowd(terr, 12, [-5, -5, 5, 5], 0.4, 13).map((p, n) => { p.scale.setScalar(0.85); return p; });
  const tableG = []; for (let n = 0; n < 4; n++) { const a = n * Math.PI / 2 + 0.4; tableG.push(kit.box(terr, [1.2, 0.8, 1.2], 0xffffff, [Math.cos(a) * 4, 0.4, Math.sin(a) * 4])); }
  const [tdx, tdz] = dirW(TERR.j);
  const terrR = t => Lfin(TERR.j, TERR.y) + lerp(0, 7, t);

  // ---------------- construction: crane, pump line, blob ----------------
  const crn = kit.crane(scene, [0, 0], 18, 30); crn.group.visible = false;
  const pipeP = [rc * 0.5, 0, rc * 0.5];
  const pipeM = mk(0x9aa3ab, { emissive: 0xffe08a, emissiveIntensity: 0.25 });
  const pipe = kit.rod(scene, [pipeP[0], 0, pipeP[2]], [pipeP[0], TH, pipeP[2]], 1.0, 0, { material: pipeM }); pipe.visible = false;
  const blob = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 10), mk(0xb9b4aa, { emissive: 0xffe08a, emissiveIntensity: 0.6 })); scene.add(blob); blob.visible = false;
  const trail = kit.box(scene, [2.0, 30, 2.0], 0, [0, 0, 0], { material: mk(0xfff2c8, { emissive: 0xffe08a, emissiveIntensity: 1, transparent: true, opacity: 0.5 }), center: true }); trail.castShadow = false; trail.visible = false;
  const limitRing = new THREE.Mesh(new THREE.TorusGeometry(19, 0.6, 8, 48), mk(0xff4a2e, { emissive: 0xff2a10, emissiveIntensity: 0.8 })); limitRing.rotation.x = Math.PI / 2; limitRing.position.y = 260; scene.add(limitRing); limitRing.visible = false;
  const pumpG = new THREE.Group(); scene.add(pumpG); pumpG.position.set(34, 0, 44); pumpG.rotation.y = -0.6; pumpG.visible = false;
  const pumpBody = new THREE.Group(); pumpG.add(pumpBody);
  kit.box(pumpBody, [12, 1, 3.4], 0x3a3f47, [0, 0.6, 0]); kit.box(pumpBody, [3, 3, 3.4], 0xe8402f, [4.6, 1.2, 0]); kit.box(pumpBody, [7, 2.6, 3], 0xf2f2f2, [-1.5, 1.4, 0]);
  kit.box(pumpBody, [7.1, 0.5, 3.1], 0xe8402f, [-1.5, 3.2, 0]);
  const hose = kit.rod(scene, [30, 2.8, 40], [pipeP[0], 1, pipeP[2]], 0.6, 0x9aa3ab); hose.visible = false;
  const pumpCrew = kit.crowd(pumpG, 5, [-6, 3, 6, 7], 0, 3);

  // ---------------- underground cut-away (S9–S12) ----------------
  const ug = new THREE.Group(); scene.add(ug); ug.visible = false;
  const LB = (y0, y1, c, x0 = -420, x1 = 420) => kit.box(ug, [x1 - x0, y1 - y0, 160], c, [(x0 + x1) / 2, y0, -80]);
  LB(-3, -0.06, 0xe2c48e); LB(-24, -3, 0xe8c9b0); LB(-27, -24, 0x8a6a55); LB(-90, -27, 0xc99a6a);
  const seaCol = kit.box(ug, [280, 8, 160], 0, [-140 - 140, -8, -80], { material: mk(0x3a9fd0, { emissive: 0x1a70b0, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 }) });
  seaCol.position.y = -8 + 4 - 0.7;
  kit.box(ug, [840, 1, 200], 0x6b5a4a, [0, -92, 100]);              // floor of the open trench
  ug.children.forEach(m => { m.receiveShadow = false; m.castShadow = false; });
  const rP = rng(12), coral = [];
  for (let n = 0; n < 260; n++) { const s = 0.5 + rP() * 1.4; coral.push({ p: [-200 + rP() * 400, -4 - rP() * 19, 0.15], s: [s * 1.4, s, 0.4] }); }
  instBoxes(ug, kit.mat(0xf6e3d6), coral, false);
  const pores = []; for (let n = 0; n < 160; n++) pores.push({ p: [-200 + rP() * 400, -4 - rP() * 19, 0.2], s: [0.6, 0.6, 0.3] });
  instBoxes(ug, kit.mat(0xb98f74), pores, false);
  // piles (front half visible in the open trench)
  const pileM = mk(0xd6d2ca);
  const piles = [];
  [[10, 9, 52], [20, 14, 40], [30, 18, 26], [40, 20, 24]].forEach(([r, n, len]) => {
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.04 + 0.92 * i / (n - 1));                   // half ring, z > 0
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9 + 2;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1, 10), pileM); m.geometry.translate(0, -0.5, 0);
      m.position.set(x, -0.2, z); m.castShadow = true; m.visible = false; scene.add(m);
      piles.push({ m, len, r, ph: (r / 40) * 0.5 + i / n * 0.35 });
    }
  });
  const longest = piles.filter(p => p.len === 52).sort((a, b) => Math.abs(a.m.position.x) - Math.abs(b.m.position.x))[0];
  const rig = new THREE.Group(); scene.add(rig); rig.visible = false;
  kit.box(rig, [5, 1.4, 4], 0xf2b632, [0, 0, 0]); kit.box(rig, [0.8, 22, 0.8], 0xf2b632, [1, 1.4, 0]);
  const auger = kit.box(rig, [0.6, 14, 0.6], 0x555b61, [1, 1.4, 1.2]);
  // raft
  const raftGeo = new THREE.BoxGeometry(100, 1, 100); raftGeo.translate(0, 0.5, 0);
  const raft = new THREE.Mesh(raftGeo, mk(0xb9b4aa)); raft.position.y = -5; raft.castShadow = raft.receiveShadow = true; scene.add(raft); raft.visible = false;
  const trucks = []; for (let n = 0; n < 8; n++) trucks.push({ g: mixer(kit, scene, CC[n % 7]), o: n / 8 });
  const booms = []; for (let n = 0; n < 3; n++) { const x = -30 + n * 30; booms.push(kit.rod(scene, [x, 9, -58], [x * 0.6, 2, -10], 0.5, 0, { material: mk(0xf2b632) })); }
  // rebar + anti-rust current (S12)
  const rebarG = new THREE.Group(); scene.add(rebarG); rebarG.visible = false;
  const rebM = mk(0xb4553a, { roughness: 0.6 });
  const RZ = 50.4;
  const hBars = [-1.0, -2.5, -4.0].map(y => kit.rod(rebarG, [-24, y, RZ], [24, y, RZ], 0.16, 0, { material: rebM }));
  for (let x = -24; x <= 24; x += 3) kit.rod(rebarG, [x, -4.6, RZ], [x, -0.4, RZ], 0.14, 0, { material: rebM });
  const sparkM = mk(0x7fd6ff, { emissive: 0x3ac0ff, emissiveIntensity: 1.6 });
  const sparks = []; for (let n = 0; n < 18; n++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), sparkM); rebarG.add(s); sparks.push({ s, bar: n % 3, ph: n / 18 }); }
  const dropM = mk(0x4aa8f0, { emissive: 0x2a80e0, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 });
  const sDrops = []; for (let n = 0; n < 16; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), dropM); rebarG.add(d); sDrops.push({ d, x: -20 + (n * 2.6) % 40, ph: (n * 0.37) % 1 }); }
  const shield = new THREE.Mesh(new THREE.PlaneGeometry(52, 6), mk(0x7fd6ff, { emissive: 0x3ac0ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.0 })); shield.position.set(0, -2.5, RZ + 0.4); rebarG.add(shield);

  // ---------------- wind streaks ----------------
  const NWS = 150, windMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mk(0x3f9fe8, { transparent: true, opacity: 0.9, emissive: 0x2a8ae0, emissiveIntensity: 0.5 }), NWS);
  windMesh.castShadow = false; windMesh.frustumCulled = false; scene.add(windMesh); windMesh.visible = false;
  const rWs = rng(33), wind = []; for (let n = 0; n < NWS; n++) wind.push({ f: rWs(), z0: -70 + rWs() * 140, v: 34 + rWs() * 20, off: rWs() * 420, side: rWs() > 0.5 ? 1 : -1, ph: rWs() * 6.28 });
  const _o = new THREE.Object3D();
  // path of streak n at parameter x (wind blows toward +x); mode 'box' = coherent vortices, 'taper' = broken-up swirls
  const streakAt = (w, x, y, mode) => {
    if (mode === 'box') {
      const half = 34, az = Math.abs(w.z0), s = Math.sign(w.z0) || 1;
      if (x < -half) return [x, s * (az + Math.max(0, half + 2 - az) * smooth((x + 90) / (90 - half)))];
      if (x <= half) return [x, s * Math.max(az, half + 2)];
      const u = x - half, R = Math.min(13, u * 0.35), th = u / 7 + (s > 0 ? 0 : Math.PI);   // alternating curls
      const zb = s * Math.max(az, half + 2) * (1 - 0.45 * smooth(u / 70));
      return [x + R * Math.sin(th), zb + s * R * (1 - Math.cos(th))];
    }
    const rr = (Lfin(0, y) + Lfin(1, y) + Lfin(2, y)) / 3 + 6, az = Math.abs(w.z0), s = Math.sign(w.z0) || 1;
    const bend = az < rr ? (rr - az) * Math.exp(-Math.pow(x / (rr * 1.4), 2)) : 0;
    const wig = x > 0 ? Math.sin(x * 0.11 + w.ph + y * 0.9) * Math.min(5, x * 0.08) : 0;   // small, out of step
    return [x, s * (az + bend) + wig];
  };
  const setWind = (t, mode, ylo, yhi, k, sc = 1, cx = 0, cz = 0) => {
    windMesh.visible = k > 0.01;
    if (!windMesh.visible) return;
    wind.forEach((w, n) => {
      const y = lerp(ylo, yhi, w.f), x = ((w.off + t * w.v) % 420) - 210;
      const [px, pz] = streakAt(w, x, y, mode), [qx, qz] = streakAt(w, x + 2, y, mode);
      _o.position.set(px + cx, y, pz + cz); _o.rotation.set(0, -Math.atan2(qz - pz, qx - px), 0);
      const fade = smooth((x + 210) / 40) * smooth((210 - x) / 40) * k;
      _o.scale.set(14 * sc * fade + 0.01, 1.8 * sc, 1.8 * sc); _o.updateMatrix(); windMesh.setMatrixAt(n, _o.matrix);
    });
    windMesh.instanceMatrix.needsUpdate = true;
  };

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); const gusS = gus.scale.x; gus.visible = false;

  // ---------------- labels ----------------
  const lab = (txt, p, h, o = {}) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const bub = (txt, p, h) => { const b = kit.bubble(scene, txt, p, h); b.visible = false; return b; };
  const lblSite = lab('YOUR SITE', [0, 18, 0], 14, { color: '#ffd84a' });
  const lbl1000 = lab('1000 m', [0, TH + 30, 0], 34);
  const lblVort = lab('VORTICES', [120, 300, 0], 24, { color: '#cfe8ff' });
  const lbl120 = lab('120°', [0, TH + 6, 44], 16, { color: '#ffd84a' });
  const lblTri = lab('TRIPOD', [0, 212, 0], 14, { color: '#ffd84a' });
  const lblTaper = lab('UP TO 20 cm / FLOOR', [0, 330, 0], 22, { color: '#ffd84a' });
  const lblConf = lab('CONFUSED WIND', [0, 325, 0], 22, { color: '#9dff8a' });
  const lblCoral = lab('40-50 m CORAL', [-40, -13, 2], 6.5, { color: '#fff1e0' });
  const lblSeaU = lab('RED SEA', [-170, 6, 2], 6, { color: '#cfe8ff' });
  const lbl270 = lab('270 PILES', [-22, 8, 30], 7);
  const lbl105 = lab('105 m', [0, 0, 0], 6, { color: '#ffd84a' });
  const lbl5 = lab('5 m RAFT', [30, 4, 52], 6.5, { color: '#ffd84a' });
  const lblRust = lab('ANTI-RUST CURRENT', [0, 1.6, 51], 2.2, { color: '#9fe8ff' });
  const lblLimit = lab('600-700 m', [0, 0, 0], 9, { color: '#ff8a6a' });
  const lblTop = lab('ALL THE WAY UP', [0, 0, 0], 7, { color: '#ffd84a' });
  const lbl30 = lab('30 m', [0, 0, 0], 4.2, { color: '#ffd84a' });
  const lbl157 = lab('FLOOR 157', [0, 0, 0], 3.2);
  const lbl100 = lab('100+ FLOORS', [0, BUILT + 36, 0], 15);
  const lbl2028 = lab('2028?', [0, 275, 0], 16, { color: '#ffd84a' });
  const gusBub = bub('Table for one?', [0, 0, 0], 2.4);
  const title = lab('JEDDAH TOWER', [0, TH + 110, 0], 50);
  const sub = lab('Jeddah · under construction', [0, TH + 45, 0], 26);
  const next = bub('Next?', [0, 0, 0], 2.4);

  // ---------------- key times ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const tSite = at(/^coast/i, 1, 3.4);
  const t1000 = at(/^1|^one|^thousand/i, T0(1) + 1.2, T0(1) + 2.2);
  const tVort = at(/^vortic|^swirl/i, T0(3), T0(3) + 2.2);
  const tPet = at(/^petal/i, T0(4), T0(4) + 1.6), t120 = at(/^120|^one/i, T0(4) + 1.6, T0(4) + 2.6);
  const tCore = at(/^core/i, T0(5), T0(5) + 1.6), tTri = at(/^tripod/i, T0(5), T0(5) + 2.6);
  const tTaper = at(/^taper/i, T0(7), T0(7) + 0.4), t20 = at(/^20|^twenty/i, T0(7), T0(7) + 3.2);
  const tConf = at(/^swirl/i, T0(8), T0(8) + 2.0);
  const tCoral = at(/^40|^forty/i, T0(9), T0(9) + 1.4);
  const t270 = at(/^270|^two/i, T0(10), T0(10) + 0.8), t105 = at(/^105|^one/i, T0(10) + 1.6, T0(10) + 3.2);
  const tRaft = at(/^raft/i, T0(11), T0(11) + 1.8);
  const tCur = at(/^current/i, T0(12), T0(12) + 2.2);
  const tLim = at(/^700|^seven|^six/i, T0(14) + 2.5, T0(14) + 4.2);
  const tTop = at(/^top/i, T0(15), T0(15) + 2.4);
  const t30 = at(/^30|^thirty/i, T0(16), T0(16) + 1.6), t157 = at(/^157|^one/i, T0(16) + 2.2, T0(16) + 3.6);
  const t100 = at(/^100|^one/i, T0(17), T0(17) + 1.0), t2028 = at(/^2028|^two/i, T0(17) + 1.6, T0(17) + 3.0);
  const tTable = at(/^table/i, T0(18), T0(18) + 1.6);
  // blob: stalls at the limit ring (S14), then the new pump shoves it to the top (S15)
  const blobY = t => {
    if (t < T0(15)) { const k = prog(t, T0(14) + 0.3, tLim + 0.4 - T0(14) - 0.3, ease.out); return lerp(4, 255, k) + (k > 0.98 ? Math.sin(t * 9) * 1.2 : 0); }
    return lerp(255, TH - 2, prog(t, T0(15) + 0.9, 1.5, ease.inOut));
  };
  // Gus (S18): flies up past the crane into the empty air where the terrace will be, gets buffeted
  const gusBase = t => { const k = prog(t, T0(18), 1.7, ease.out); const p = [tdx * 24, lerp(BUILT + 24, TERR.y, k), tdz * 24 + lerp(30, 0, k)]; return { p, k }; };

  // ---------------- timeline ----------------
  let gk = 0;
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120 + 120 * gk, y + 200 - 140 * gk, z + 140); };
  on(t => {
    gk = prog(t, T0(19) - 0.3, 1.6); setGolden(gk);
    wingMat.emissiveIntensity = 0.22 * prog(t, T0(19), 1.4);
    // sun follows the subject so close shots keep shadows
    if (t >= T0(9) && t < T0(13)) focusSun(0, 0, 40);
    else if (t >= T0(13) && t < T0(19)) focusSun(0, t < T0(17) ? 230 : 200, 0);
    else focusSun(0, 0, 0);

    // ambient: traffic, people, sea
    vehicles.forEach(c => {
      const s = c.s0 + (((c.o + c.v * c.d * t) % c.L) + c.L) % c.L;
      if (c.ax === 'x') { c.g.position.set(s, 0, c.c); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; }
      else { c.g.position.set(c.c, 0, s); c.g.rotation.y = c.d > 0 ? -Math.PI / 2 : Math.PI / 2; }
    });
    walkers.forEach(w => { const z = -300 + (((w.z0 + w.v * t) % 600) + 600) % 600; w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + w.z0)) * 0.1, z); });
    palms.forEach((p, n) => (p.userData.fronds.rotation.z = Math.sin(t * 1.4 + n) * 0.07));
    caps.forEach(c => { c.m.position.x = c.x0 + ((t * 3 + c.ph * 10) % 20); c.m.scale.x = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + c.ph)); });
    boats.forEach(b => { const z = -420 + (((b.o + b.v * t) % 840) + 840) % 840; b.g.position.set(b.x, Math.sin(t * 2 + b.o) * 0.2, z); b.g.rotation.y = b.v > 0 ? -Math.PI / 2 : Math.PI / 2; });

    const inUG = t >= T0(9) && t < T0(13);
    frontLand.visible = midRoad.visible = midDashM.visible = !inUG;
    vehicles.forEach(c => { if (c.ax === 'x' && inUG && Math.abs(c.g.position.x) < VX[1] + 6) c.g.visible = false; else c.g.visible = true; }); ug.visible = inUG; cityG.visible = true;
    lot.visible = t < T0(4); cones.forEach(c => (c.visible = t < T0(4)));
    show(lblSite, t, tSite, T0(1) + 0.2);

    // ---- S1–S3 the square box ----
    const morph = prog(t, tPet - 0.2, 1.1, ease.inOut);
    boxM.visible = t >= T0(1) && t < T0(5) && morph < 0.999;
    const grow = prog(t, T0(1) + 0.15, Math.max(0.8, t1000 - T0(1) - 0.1), ease.out);
    boxM.scale.set(1 - 0.75 * morph, Math.max(0.01, grow), 1 - 0.75 * morph);
    boxMat.opacity = 1 - morph; boxMat.depthWrite = morph < 0.5;
    const rock = t >= T0(2) && t < T0(4) ? 0.014 * prog(t, T0(2) + 0.2, 1.2) : 0;
    boxM.rotation.z = rock * Math.sin(t * 3.2); boxM.rotation.x = rock * 0.6 * Math.cos(t * 3.2);
    show(lbl1000, t, t1000, T0(2));

    // ---- the Y tower: shape per phase ----
    yG.visible = t >= tPet - 0.2 && !inUG;
    const grown = prog(t, tPet - 0.1, 1.1, ease.out);
    const taperStart = tTaper - 0.1;
    const status = t >= T0(17) && t < T0(19);
    slices.forEach(row => {
      const y = row.y0;
      const kk = t < taperStart ? 0 : prog(t, taperStart + (row.k / NS) * 1.6, 0.7, ease.inOut);
      const Ls = [0, 1, 2].map(j => lerp(lerp(rc, L0, grown), Lfin(j, y), kk));
      setSlice(row, Ls, lerp(W0, Wfin(y), kk), lerp(rc, lerp(rc, 4.5, y / TH), kk));
      const ghost = status && y >= BUILT;
      setMat(row, ghost ? ghostMat : wingMat, ghost ? ghostMat : coreMat);
    });
    spire.visible = t >= T0(19);
    spire.scale.y = Math.max(0.01, prog(t, T0(19) + 0.2, 1.0, ease.out));
    // x-ray (S5) and pump x-ray (S13–S15)
    const xr5 = t >= T0(5) && t < T0(6) ? prog(t, T0(5), 0.4) : 0;
    const xrP = t >= T0(13) && t < T0(16) ? prog(t, T0(13) + 0.3, 0.5) : 0;
    const xr = Math.max(xr5, xrP * 0.8);
    wingMat.opacity = 1 - 0.75 * xr; wingMat.depthWrite = xr < 0.4; coreMat.opacity = 1 - 0.8 * xr; coreMat.depthWrite = xr < 0.4;
    coreX.visible = xr5 > 0.3 && t >= tCore - 0.2;
    braces.forEach((b, j) => { b.visible = xr5 > 0.3 && t >= tTri - 0.5 + j * 0.15; if (b.visible) b.scale.x = (L0 - 2) * prog(t, tTri - 0.5 + j * 0.15, 0.4, ease.out); });
    show(lbl120, t, t120, T0(5));
    show(lblTri, t, tTri, T0(6));
    show(lblTaper, t, t20, T0(8));

    // ---- wind ----
    if (t >= T0(2) + 0.4 && t < T0(4)) setWind(t, 'box', 40, 380, prog(t, T0(2) + 0.4, 0.8));
    else if (t >= T0(8) && t < T0(9)) setWind(t, 'taper', 60, 390, prog(t, T0(8), 0.5));
    else if (t >= T0(18) && t < T0(19)) setWind(t, 'taper', TERR.y - 14, TERR.y + 14, 1, 0.3, 0, 0);
    else setWind(t, 'box', 0, 0, 0);
    show(lblVort, t, tVort, T0(4));
    show(lblConf, t, tConf, T0(9));

    // ---- S9–S12 underground ----
    show(lblCoral, t, tCoral, T0(10)); show(lblSeaU, t, T0(9) + 0.4, T0(10));
    const pilesOn = t >= T0(10) && t < T0(13);
    piles.forEach(p => {
      p.m.visible = pilesOn;
      const k = prog(t, T0(10) + 0.2 + p.ph * D(10) * 0.75, 0.55, ease.out);
      p.m.scale.y = Math.max(0.01, p.len * (pilesOn ? k : 0));
    });
    rig.visible = t >= T0(10) && t < T0(11);
    if (rig.visible) { const lp = longest.m.position; rig.position.set(lp.x - 1, 0, lp.z - 1.2); auger.position.y = 1.4 - 12 * prog(t, T0(10) + 0.2, D(10) * 0.8) + Math.sin(t * 30) * 0.15; auger.rotation.y = t * 12; }
    show(lbl270, t, t270, T0(11));
    lbl105.position.set(longest.m.position.x + 9, -longest.len + 5, longest.m.position.z + 2); show(lbl105, t, t105, T0(11));
    raft.visible = t >= T0(11) && t < T0(13);
    raft.scale.y = Math.max(0.01, 5 * prog(t, T0(11) + 0.2, D(11) * 0.8, ease.out));
    trucks.forEach((tr, n) => {
      tr.g.visible = t >= T0(11) && t < T0(12);
      const u = ((tr.o + (t - T0(11)) * 0.12) % 1); const x = lerp(-90, 90, u);
      tr.g.position.set(x, 0, -60 - (n % 2) * 9); tr.g.rotation.y = 0;
      tr.g.userData.drum.rotation.x = t * 4 + n;
    });
    booms.forEach(b => (b.visible = t >= T0(11) && t < T0(12)));
    show(lbl5, t, tRaft, T0(12));
    rebarG.visible = t >= T0(12) && t < T0(13);
    if (rebarG.visible) {
      const cur = prog(t, tCur - 0.2, 0.5);
      sparks.forEach(sp => { const u = (sp.ph + t * 0.6) % 1; sp.s.position.set(lerp(-24, 24, u), [-1.0, -2.5, -4.0][sp.bar], RZ + 0.2); sp.s.visible = cur > 0.05; sp.s.scale.setScalar(0.4 + 0.8 * cur); });
      sDrops.forEach(d => { const u = (d.ph + t * 0.7) % 1; d.d.position.set(d.x, lerp(9, 0.2, u), RZ + 1.2); d.d.visible = true; d.d.scale.setScalar(u > 0.95 ? 0.3 : 1); });
      shield.material.opacity = 0.25 * cur * (0.6 + 0.4 * Math.sin(t * 8));
      hBars.forEach(b => (b.material = rebM));
    }
    show(lblRust, t, tCur, T0(13));

    // ---- S13–S15 crane + pump ----
    const crTop = status || (t >= T0(18) && t < T0(19)) ? BUILT : TH;
    crn.group.visible = t >= T0(13) && t < T0(19);
    crn.group.position.y = crTop;
    if (crn.group.visible) { const a = t * 0.35; crn.aim(Math.cos(a) * 26, 6 + Math.sin(t * 1.3) * 2, Math.sin(a) * 26); }
    pipe.visible = t >= T0(13) && t < T0(16);
    pipeM.emissiveIntensity = 0.25 + 0.4 * xrP;
    blob.visible = t >= T0(14) + 0.3 && t < T0(16); trail.visible = blob.visible;
    if (blob.visible) { const by = blobY(t); blob.position.set(pipeP[0], by, pipeP[2]); trail.position.set(pipeP[0], by - 15, pipeP[2]); trail.scale.y = clamp((by - 4) / 30, 0.05, 1); }
    limitRing.visible = t >= T0(14) + 1.5 && t < T0(16);
    if (limitRing.visible) limitRing.scale.setScalar(Math.max(0.01, prog(t, T0(14) + 1.5, 0.5, ease.back)));
    { const u = clamp((t - T0(14)) / (T0(15) - T0(14))), a = 0.5 + u * 0.8; lblLimit.position.set(Math.cos(a) * 20 - 8, 266, Math.sin(a) * 20); } show(lblLimit, t, tLim, T0(16));
    pumpG.visible = hose.visible = t >= T0(15) && t < T0(16);
    if (pumpG.visible) { const th = Math.max(0, Math.sin((t - T0(15)) * 14)); pumpBody.scale.set(1 + 0.05 * th, 1 + 0.08 * th, 1 + 0.05 * th); pumpBody.position.y = 0.3 * th; }
    pumpCrew.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.15));
    lblTop.position.set(-30, TH + 16, 20); show(lblTop, t, tTop, T0(16));

    // ---- S16 sky terrace ----
    terr.visible = t >= T0(16) && t < T0(17);
    if (terr.visible) {
      const k = prog(t, T0(16) + 0.3, 1.0, ease.back), R = terrR(clamp(k));
      terr.position.set(tdx * R, TERR.y, tdz * R); terr.scale.setScalar(Math.max(0.01, 0.3 + 0.7 * k));
      visitors.forEach((p, n) => { const a = t * 0.3 + n * 0.52, r = 3 + (n % 3) * 1.3; p.position.set(Math.cos(a) * r, 0.4, Math.sin(a) * r); });
    }
    lbl30.position.set(tdx * terrR(1), TERR.y + 7, tdz * terrR(1)); show(lbl30, t, t30, T0(17));
    lbl157.position.set(tdx * terrR(1), TERR.y - 6, tdz * terrR(1)); show(lbl157, t, t157, T0(17));

    // ---- S17 status ----
    show(lbl100, t, t100, T0(18)); show(lbl2028, t, t2028, T0(18));

    // ---- Gus ----
    let gusOn = false;
    if (t >= T0(18) && t < T0(19)) {
      gusOn = true; gus.scale.setScalar(gusS); const { p, k } = gusBase(t);
      const buf = k > 0.6 ? Math.sin(t * 7) * 2.2 * prog(t, T0(18) + 1.2, 0.8) : 0;
      gus.position.set(p[0] + buf, p[1] + Math.sin(t * 5) * 0.6, p[2] + buf * 0.4);
      gus.rotation.set(0, Math.PI / 2 + 0.4 + Math.sin(t * 4) * 0.3, Math.sin(t * 6) * 0.25 * prog(t, T0(18) + 1.2, 0.6));
      gus.userData.flap(t, true);
      gusBub.position.set(gus.position.x + 1, gus.position.y + 3.2, gus.position.z); show(gusBub, t, tTable - 0.1, T0(19));
    } else gusBub.visible = false;
    if (t >= T0(19) + 1.0) {
      gusOn = true; gus.scale.setScalar(gusS * 1.5); const k = prog(t, T0(19) + 1.0, 1.8, ease.out), top = TH + 34;
      gus.position.set(lerp(-40, 0, k), top + lerp(30, 0.2, k), lerp(40, 0, k)); gus.rotation.set(0, 0.6 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    show(title, t, T0(19) + 0.5, T0(20)); show(sub, t, T0(19) + 1.0, T0(20));
    next.position.set(gus.position.x + 1.5, gus.position.y + 4.2, gus.position.z); show(next, t, T0(20) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.24 }));
  const [w1x, w1z] = dirW(1);
  // S0 hook: low and fast down the Corniche, past traffic and palms, swinging toward the empty lot
  dir.add({ t0: 0, from: { pos: [-121, 4.5, 250], look: [-113, 3, 200] }, to: { pos: [-82, 18, 92], look: [0, 6, 0] }, ease: ease.linear, push: 0, drift: 0.12 })
    // S1 the box shoots up; camera cranes up with it
    .follow(T0(1), (t, u) => { const k = ease.out(u), top = TH * boxM.scale.y; return { pos: [lerp(-150, -300, k), lerp(20, 220, k), lerp(200, 330, k)], look: [0, Math.max(30, top * 0.6), 0] }; })
    // S2–S3 the sharp corner, then the vortices peeling off it
    .add({ t0: T0(2), from: { pos: [66, 345, 84], look: [32, 310, 32] }, to: { pos: [240, 200, 170], look: [60, 250, 0] }, push: 0, drift: 0.55 })
    // S4 top-down: square becomes three petals
    .add({ t0: T0(4), from: { pos: [10, TH + 150, 70], look: [0, TH, 0] }, to: { pos: [20, TH + 85, 48], look: [0, TH, 0] }, push: 0, drift: 0.7 })
    // S5 x-ray tripod
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 105, radius2: 78, height: 150, height2: 250, a0: 0.2, a1: 1.9, lookY: 200 }, push: 0 })
    // S6–S7 close on a petal tip, then pull out as the floors taper bottom-up
    .add({ t0: T0(6), from: { pos: [w1x * 62, 165, w1z * 62 + 26], look: [w1x * 28, 150, w1z * 28] }, to: { pos: [w1x * 230 - 60, 160, w1z * 230 + 120], look: [0, 200, 0] }, push: 0, drift: 0.45 })
    // S8 confused wind
    .add({ t0: T0(8), from: { pos: [-150, 230, 170], look: [10, 230, 0] }, to: { pos: [-90, 300, 150], look: [10, 270, 0] }, drift: 0.35 })
    // S9 cut-away: coral limestone and the sea beside it
    .add({ t0: T0(9), from: { pos: [-80, -4, 105], look: [-125, -12, 0] }, to: { pos: [-15, -8, 80], look: [-5, -14, 0] }, push: 0.05 })
    // S10–S11 piles drilled, then the raft poured
    .add({ t0: T0(10), from: { pos: [75, -32, 95], look: [0, -26, 10] }, to: { pos: [-55, 20, 120], look: [0, -8, 10] }, drift: 0.3 })
    // S12 close on rebar in the raft, the current running through it
    .add({ t0: T0(12), from: { pos: [18, 0.5, 68], look: [2, -1.6, RZ] }, to: { pos: [-11, -1.0, 61], look: [-3, -1.8, RZ] }, push: 0, drift: 0.15 })
    // S13 crane + pump line at the top
    .add({ t0: T0(13), from: { pos: [56, TH + 26, 64], look: [0, TH + 6, 0] }, to: { pos: [40, TH + 14, 46], look: [0, TH + 8, 0] }, push: 0 })
    // S14 follow the concrete up the pipe until it stalls at the old limit
    .follow(T0(14), (t, u) => { const by = blobY(t), a = 0.5 + u * 0.8; return { pos: [Math.cos(a) * 62, by + 14, Math.sin(a) * 62], look: [pipeP[0], by, pipeP[2]] }; })
    // S15 the new pump thumps, then the camera chases the blob to the top
    .follow(T0(15), (t, u) => {
      const by = blobY(t), k = smooth((t - T0(15) - 0.6) / 1.0), a = 1.0 + u * 0.7;
      const gp = [60, 9, 70], gl = [32, 2, 42];
      const fp = [Math.cos(a) * 66, by + 16, Math.sin(a) * 66], fl = [pipeP[0], by, pipeP[2]];
      return { pos: gp.map((v, i) => lerp(v, fp[i], k)), look: gl.map((v, i) => lerp(v, fl[i], k)) };
    })
    // S16 sky terrace close orbit
    .follow(T0(16), (t, u) => { const R = terrR(1), cx = tdx * R, cz = tdz * R, a = -2.5 + u * 1.7; return { pos: [cx + Math.cos(a) * lerp(30, 22, u), TERR.y + 10 - u * 5, cz + Math.sin(a) * lerp(30, 22, u)], look: [cx * 0.8, TERR.y + 1, cz * 0.8] }; })
    // S17 the real tower today: built part solid, the rest a ghost
    .add({ t0: T0(17), from: { pos: [-170, 120, 190], look: [0, 195, 0] }, to: { pos: [-40, 235, 120], look: [0, 240, 0] }, drift: 0.5 })
    // S18 Gus in the windy air where the terrace will be
    .follow(T0(18), (t, u) => { const p = gus.position; const a = 1.9 + u * 0.6; return { pos: [p.x + Math.cos(a) * 14, p.y + 3, p.z + Math.sin(a) * 14], look: [p.x, p.y + 1.2, p.z] }; })
    // S19–S20 golden-hour reveal from the sea, ending close on Gus at the spire tip
    .follow(T0(19), (t, u) => {
      const k = ease.inOut(Math.min(1, u / 0.8)), top = TH + 34, a = lerp(-1.0, 1.9, u), r = lerp(640, 17, Math.pow(k, 0.7));
      const pos = [Math.sin(a) * -r, lerp(60, top + 4, Math.pow(k, 1.3)), Math.cos(a) * r];
      const look = [0, lerp(230, top + 1, Math.pow(k, 1.4)), 0];
      return { pos, look };
    });

  dir.punch([T0(2), T0(6), T0(13), at(/^120/, T0(4)), t20, t270, t105, tLim, t30, t157, t2028, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tSite, t1000, tVort, t120, tTri, t20, tConf, tCoral, t270, t105, tRaft, tCur, tLim, tTop, t30, t157, t100, t2028, tTable, T0(19) + 0.5, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.3, type: 'thud' }, { t: T0(10) + 0.6, type: 'thud' }, { t: T0(10) + 1.4, type: 'thud' }, { t: T0(15) + 0.2, type: 'thud' }, { t: T0(15) + 0.45, type: 'thud' }, { t: tTop + 0.2, type: 'ding' }, { t: tCur, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: Gus and terrace close shots must not be blocked
  {
    const occ = []; slices.forEach(r => occ.push(r.core, ...r.wings.flatMap(o => [o.bx, o.nose])));
    slices.forEach(row => setSlice(row, [0, 1, 2].map(j => Lfin(j, row.y0)), Wfin(row.y0), lerp(rc, 4.5, row.y0 / TH))); yG.visible = true; scene.updateMatrixWorld(true);
    let b = 0; const R = terrR(1), cx = tdx * R, cz = tdz * R;
    for (let u = 0; u <= 1; u += 0.1) { const a = -2.5 + u * 1.7; if (!kit.isClear(occ, [cx + Math.cos(a) * lerp(30, 22, u), TERR.y + 10 - u * 5, cz + Math.sin(a) * lerp(30, 22, u)], [cx, TERR.y + 1, cz], 2)) b++; }
    console.error(`jeddah: terrace cam blocked ${b}/11`);
    yG.visible = false;
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
