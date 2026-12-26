// Lakhta Center — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south. The Gulf of Finland is west of x = -122; the site (and the tower) at the origin.
// Heights compressed: 1 unit ≈ 1.54 m (462 m -> 300 units). Ground cut-aways show a section face at z = 0,
// with the land south of it removed, always viewed from above ground level.
import { withFollow, towerSkin, skinPt, planR, scF, TWIST, plateGeo, glassTexture, instBoxes, mixer, boomPump, drillRig, sailboat } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  scene.fog.near = 420; scene.fog.far = 1500;
  scene.add(camera);

  const TH = 300, HB = 270, R0 = 22;
  const FINAL = { star: 1, taper: 1, twist: 1 }, PLAIN = { star: 0, taper: 0, twist: 0 };
  const polar = (b, r, y) => [Math.cos(b) * r, y, -Math.sin(b) * r];
  const SHORE = -122, HS = 40, PIT = -14, SLAB = 3;   // pit half-size, pit floor, slab thickness

  // ---------------- water, land, roads ----------------
  const pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  kit.water(scene, [3000, 3000], [SHORE - 1500, -0.8, 0]);
  kit.box(scene, [3, 2.4, 3000], 0xbdb6aa, [SHORE + 1, -2.2, 0]);                                 // embankment edge
  const GRN = 0x9ccf7a, LAND = 0xe6dcc8, ASPH = 0x5f6368;
  const landKeep = new THREE.Group(), landCut = new THREE.Group(); scene.add(landKeep, landCut);
  pl(landKeep, SHORE, -1500, 1500, -HS, 0, LAND); pl(landKeep, SHORE, -HS, -HS, 0, 0, LAND); pl(landKeep, HS, -HS, 1500, 0, 0, LAND);
  pl(landKeep, 140, 0, 1500, 1500, 0, LAND); pl(landKeep, SHORE, 260, 140, 1500, 0, LAND);
  pl(landCut, SHORE, 0, -HS, HS, 0, LAND); pl(landCut, HS, 0, 140, HS, 0, LAND); pl(landCut, SHORE, HS, 140, 260, 0, LAND);
  // park lawn around the site (north half kept, south half in the cut zone)
  pl(landKeep, -96, -96, -HS, 0, 0.02, GRN); pl(landKeep, HS, -96, 96, 0, 0.02, GRN); pl(landKeep, -HS, -96, HS, -HS, 0.02, GRN);
  pl(landCut, -96, 0, -HS, 58, 0.02, GRN); pl(landCut, HS, 0, 96, 58, 0.02, GRN); pl(landCut, -HS, HS, HS, 58, 0.02, GRN);
  const plaza = new THREE.Group(); scene.add(plaza);
  pl(plaza, -HS, -HS, HS, 0, 0.04, 0xcfc8ba); const plazaS = pl(plaza, -HS, 0, HS, HS, 0.04, 0xcfc8ba);
  const lot = new THREE.Group(); scene.add(lot);                                                     // empty muddy lot (hook)
  pl(lot, -HS, -HS, HS, HS, 0.07, 0xa88a64);
  // roads: embankment (x), highway (z = 69), avenue (x = 106)
  const roadK = [], roadC = [];
  roadK.push(pl(landKeep, -114, -1500, -102, 0, 0.05, ASPH)); roadC.push(pl(landCut, -114, 0, -102, 260, 0.05, ASPH)); pl(landKeep, -114, 260, -102, 1500, 0.05, ASPH);
  pl(landCut, -102, 62, 140, 76, 0.05, ASPH); pl(landKeep, 140, 62, 1500, 76, 0.05, ASPH);
  pl(landKeep, 100, -1500, 112, 0, 0.05, ASPH); pl(landCut, 100, 0, 112, 260, 0.05, ASPH); pl(landKeep, 100, 260, 112, 1500, 0.05, ASPH);
  pl(landKeep, SHORE, -1500, -114, 0, 0.04, 0xcfc6b5); pl(landCut, SHORE, 0, -114, 260, 0.04, 0xcfc6b5); pl(landKeep, SHORE, 260, -114, 1500, 0.04, 0xcfc6b5);
  // truck ring road round the site
  const ring = new THREE.Mesh(new THREE.RingGeometry(48, 56, 64), kit.mat(0x7a7d80)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; ring.receiveShadow = true; scene.add(ring);

  // ---------------- city (instanced, low-rise St Petersburg blocks) ----------------
  const rC = rng(462), cityK = { A: [], B: [], C: [], W: [] }, cityC = { A: [], B: [], C: [], W: [] };
  const addB = (x, z, w, d, h) => {
    const o = z > 0 && z < 262 && x < 142 ? cityC : cityK, r = rC();
    (r < 0.4 ? o.A : r < 0.75 ? o.B : o.C).push({ p: [x, h / 2, z], s: [w, h, d] });
    for (let y = 3; y < h - 1.5; y += 3.4) o.W.push({ p: [x, y, z], s: [w + 0.3, 1.1, d + 0.3] });
  };
  for (let x = 124; x < 900; x += 30) for (let z = -900; z < 900; z += 30) { if (Math.abs(z - 69) < 22 || rC() > 0.85) continue; addB(x + rC() * 4, z + rC() * 4, 20 + rC() * 6, 20 + rC() * 6, 10 + rC() * 14 + (Math.hypot(x, z) > 500 ? rC() * 20 : 0)); }
  for (let x = -90; x < 100; x += 30) for (let z = -500; z < -110; z += 30) { if (rC() > 0.8) continue; addB(x, z, 20, 20, 10 + rC() * 12); }
  for (let x = -90; x < 100; x += 30) for (let z = 100; z < 600; z += 30) { if (rC() > 0.8) continue; addB(x, z, 20, 20, 9 + rC() * 10); }
  const mkCity = (o, parent) => { instBoxes(parent, kit.mat(0xe2c79a), o.A); instBoxes(parent, kit.mat(0xd9b8a6), o.B); instBoxes(parent, kit.mat(0xc9cdd2), o.C); instBoxes(parent, kit.mat(0x8fa9b8, { roughness: 0.4 }), o.W, false); };
  mkCity(cityK, landKeep); mkCity(cityC, landCut);
  const rT = rng(21), treesK = [], treesC = [];
  for (let n = 0; n < 110; n++) { const x = -94 + rT() * 188, z = -94 + rT() * 150; if (Math.hypot(x, z) < 60 || (z > 58)) continue; (z > 0 ? treesC : treesK).push(kit.tree(z > 0 ? landCut : landKeep, [x, 0, z], 1.5 + rT() * 0.8)); }
  for (let z = -600; z < 600; z += 12) (z > 0 && z < 260 ? treesC : treesK).push(kit.tree(z > 0 && z < 260 ? landCut : landKeep, [-98, 0, z], 1.5));

  // ---------------- gulf: whitecaps, boats ----------------
  const CC0 = [0xffffff, 0x4f8fd6, 0xe86a5c, 0xf2c14e, 0x6cc3a0, 0xffffff];
  const NWC = 2200, wcMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.2, 0.6), mk(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.25 }), NWC);
  wcMesh.castShadow = false; scene.add(wcMesh);
  const rWc = rng(9), caps = []; for (let n = 0; n < NWC; n++) caps.push([rWc(), n < 1500 ? -10 + rWc() * 95 : -200 + rWc() * 420, 3 + rWc() * 5, rWc() * 6.28]);
  const boats = [];
  for (let n = 0; n < 15; n++) {
    const x = -545 + n * 27, z = n % 2 ? 24 - (n % 3) * 2 : 49 + (n % 4) * 2;
    const g = sailboat(kit, scene, CC0[n % CC0.length]); boats.push({ g, x, z, v: 2 + (n % 3), ph: n * 1.3 });
  }
  [[-300, -60], [-520, -20], [-640, 90], [-380, 130]].forEach(([x, z], n) => { const g = sailboat(kit, scene, 0xffffff); g.scale.setScalar(1.4); boats.push({ g, x, z, v: 3, ph: n }); });
  const _o = new THREE.Object3D();

  // ---------------- traffic, people ----------------
  const CC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x6cc3a0, 0x9b7fd1, 0x3a3f47];
  const vehicles = [];
  [[-111, 1, 14], [-105, -1, 13]].forEach(([x, d, v], li) => { for (let n = 0; n < 22; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], CC[(n + li * 3) % 7]), ax: 'z', c: x, d, v: v + (n % 3), o: n * 50 + li * 17, L: 1100, s0: -550 }); });
  [[65.5, 1, 13], [72.5, -1, 14]].forEach(([z, d, v], li) => { for (let n = 0; n < 16; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], CC[(n * 3 + li) % 7]), ax: 'x', c: z, d, v, o: n * 60 + li * 29, L: 900, s0: -100 }); });
  [[103, 1, 12], [109, -1, 13]].forEach(([x, d, v], li) => { for (let n = 0; n < 14; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], CC[(n * 5 + li) % 7]), ax: 'z', c: x, d, v, o: n * 70 + li * 31, L: 1000, s0: -500 }); });
  const rW = rng(77), walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), ax: 'z', c: -121 + rW() * 6, s0: -300 + rW() * 600, v: (rW() > 0.5 ? 1 : -1) * (1.1 + rW() * 0.6) });
  for (let n = 0; n < 30; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), ax: 'p', a0: rW() * 6.28, v: 0.03 + rW() * 0.04, r: 42 + rW() * 4 });
  const cutObj = o => o.position.z > 0 && o.position.z < 262 && o.position.x < 142 && o.position.x > SHORE - 2;

  // ---------------- the tower ----------------
  const towerG = new THREE.Group(); scene.add(towerG);
  const skinMat = mk(0xffffff, { roughness: 0.22, metalness: 0.35, transparent: true, emissive: 0xffb36b, emissiveIntensity: 0 });
  skinMat.map = glassTexture('#c3dcec', '#7fa6c4', '#eef4f8');
  const skin = towerSkin(skinMat, HB, R0); towerG.add(skin);
  const form = { ...PLAIN }; skin.userData.set(form);
  // floor plates: plain (S15) and twisted (S17)
  const NP = 42, plainPl = [], twistPl = [];
  const plGeo0 = plateGeo(0, R0, 1.1), plGeo1 = plateGeo(1, R0, 1.1);
  const plMat = mk(0xdfe7ee, { roughness: 0.5 }), plEdge = mk(0x7fa6c4, { roughness: 0.3, metalness: 0.3 });
  for (let i = 0; i < NP; i++) {
    const f = i / NP;
    const a = new THREE.Mesh(plGeo0, i % 2 ? plMat : plEdge); a.position.y = f * TH; a.castShadow = true; towerG.add(a); plainPl.push(a);
    const b = new THREE.Mesh(plGeo1, i % 2 ? plMat : plEdge); b.position.y = f * HB; b.scale.set(scF(f, 1), 1, scF(f, 1)); b.rotation.y = TWIST * f; b.castShadow = true; towerG.add(b); twistPl.push(b);
  }
  const coreMat = mk(0xcfcac0, { emissive: 0xff8a3d, emissiveIntensity: 0 });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 6.5, HB - 2, 20), coreMat); core.position.y = (HB - 2) / 2; core.castShadow = true; towerG.add(core);
  // outriggers: radial trusses at four levels, following the twist
  const outMat = mk(0xff7a2b, { emissive: 0xff6a1a, emissiveIntensity: 0.4 });
  const outr = [];
  [66, 126, 186, 236].forEach((y, n) => {
    const f = y / HB, rot = TWIST * f, g = new THREE.Group(); towerG.add(g);
    const rr = 0.82 * planR(0, 1) * R0 * scF(f, 1), rc = 6 - 2 * f;
    for (let j = 0; j < 5; j++) {
      const b = j * 2 * Math.PI / 5 + rot;
      kit.rod(g, polar(b, rc, y - 4), polar(b, rr, y - 4), 0.8, 0, { material: outMat });
      kit.rod(g, polar(b, rc, y + 4), polar(b, rr, y + 4), 0.8, 0, { material: outMat });
      kit.rod(g, polar(b, rc, y - 4), polar(b, rr, y + 4), 0.6, 0, { material: outMat });
      kit.rod(g, polar(b, rc, y + 4), polar(b, rr, y - 4), 0.6, 0, { material: outMat });
      kit.rod(g, polar(b, rr, y - 4), polar(b, rr, y + 4), 0.9, 0, { material: outMat });
    }
    g.visible = false; outr.push({ g, y, n });
  });
  // steel spire (lattice + glass cone), base at HB
  const spire = new THREE.Group(); spire.position.y = HB - 1; towerG.add(spire);
  const steel = mk(0xd8dde2, { metalness: 0.6, roughness: 0.3 });
  const rTop = planR(0, 1) * R0 * scF(1, 1) * 0.9, SPH = TH - HB + 1;
  for (let j = 0; j < 5; j++) { const b = j * 2 * Math.PI / 5 + TWIST; kit.rod(spire, polar(b, rTop, 0), polar(b + 0.5, 0.2, SPH), 0.22, 0, { material: steel }); }
  for (let k = 1; k < 6; k++) { const y = k * SPH / 6.5, r = rTop * (1 - y / SPH); const tr = new THREE.Mesh(new THREE.TorusGeometry(r, 0.16, 6, 20), steel); tr.rotation.x = Math.PI / 2; tr.position.y = y; spire.add(tr); }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(rTop, SPH, 5, 1, true), mk(0xbfd8ea, { transparent: true, opacity: 0.35, metalness: 0.4, roughness: 0.2 })); cone.position.y = SPH / 2; spire.add(cone);
  const roofCap = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 1.05, rTop * 1.05, 0.6, 5), kit.mat(0xcfd6dc)); roofCap.rotation.y = TWIST; spire.add(roofCap);

  // ---------------- wind streaks + vortices ----------------
  const NWS = 130, windMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.0, 1.0), mk(0xffffff, { transparent: true, opacity: 0.9, emissive: 0xffffff, emissiveIntensity: 0.7 }), NWS);
  windMesh.castShadow = false; windMesh.frustumCulled = false; scene.add(windMesh);
  const rWs = rng(33), wind = []; for (let n = 0; n < NWS; n++) wind.push([rWs(), 30 + rWs() * 230, -45 + rWs() * 90, 10 + rWs() * 16]);
  const VL = 9, VPER = 4, VP = 12, NV = VL * VPER * VP;
  const vortMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1.3, 1.3), mk(0x6fd8ff, { emissive: 0x3fc8ff, emissiveIntensity: 0.9 }), NV);
  vortMesh.castShadow = false; vortMesh.frustumCulled = false; scene.add(vortMesh);
  const rV = rng(55), vJit = []; for (let n = 0; n < NV; n++) vJit.push([rV(), rV(), rV()]);

  // ---------------- underground cut-away (S3-S7) ----------------
  const ug = new THREE.Group(); scene.add(ug); ug.visible = false;
  const layers = [];
  const EB = (y0, y1, c) => { const m = kit.box(ug, [262, y1 - y0, 150], c, [9, y0, -75]); layers.push(m); return m; };
  EB(-4, -0.1, 0x9c7b57); for (const [y0, y1, c] of [[-20, -4, 0x8f9aa0], [-33, -20, 0xb39d7c], [-42, -33, 0x9a8a72], [-128, -42, 0x6f8588], [-230, -128, 0x4a4d52]]) for (const x of [-322, 340]) kit.box(ug, [400, y1 - y0, 150], c, [x, y0, -75]); EB(-20, -4, 0x8f9aa0); EB(-33, -20, 0xb39d7c); EB(-42, -33, 0x9a8a72); EB(-128, -42, 0x6f8588); EB(-230, -128, 0x4a4d52);
  const rP = rng(12), specks = [], stones = [];
  for (let n = 0; n < 1100; n++) { const y = -1 - rP() * 140, s = 0.4 + rP() * 1.2; specks.push({ p: [-118 + rP() * 254, y, 0.15], s: [s * 1.8, s * 0.6, 0.3] }); }
  for (let n = 0; n < 90; n++) { const s = 0.8 + rP() * 1.6; stones.push({ p: [-118 + rP() * 254, -34 - rP() * 7.5, 0.3], s: [s, s * 0.8, 0.6], r: rP() }); }
  for (let n = 0; n < 160; n++) { const s = 1.5 + rP() * 3; stones.push({ p: [-118 + rP() * 254, -130 - rP() * 90, 0.3], s: [s * 1.5, s, 0.6], r: rP() }); }
  instBoxes(ug, kit.mat(0x5e5850), specks, false); instBoxes(ug, kit.mat(0x6b6660), stones, false);
  // water seeping up through the soft clay
  const NB = 220, bubMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 8, 6), mk(0x8fd3ff, { emissive: 0x4fb8ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }), NB);
  bubMesh.castShadow = false; ug.add(bubMesh);
  const bubs = []; for (let n = 0; n < NB; n++) bubs.push([-115 + rP() * 248, rP(), 0.6 + rP() * 1.0]);
  // naive slab (S4) and naive short piles
  const slab0 = kit.box(ug, [56, 4, 44], 0xb9b4aa, [0, -4, 0]);
  const shortP = []; for (let k = 0; k < 6; k++) { const m = kit.rod(ug, [-20 + k * 8, -4, 8], [-20 + k * 8, -30, 8], 0.9, 0, { material: kit.mat(0xd6d2ca), shadow: true }); shortP.push(m); }
  // drilling rigs (S5-S6) on the land edge behind the section
  const rigs = [-30, -10, 10, 30].map((x, n) => { const r = drillRig(kit, ug, [0xe8a23a, 0xf2c14e, 0xe8a23a, 0xf2c14e][n]); r.position.set(x - 3.4, 0, -3); return r; });
  // the 264 piles (instanced, each grows downward from the foundation underside)
  const pileXZ = []; for (let x = -32; x <= 32; x += 3.75) for (let z = -32; z <= 32; z += 3.75) if (Math.hypot(x, z) < 33.5) pileXZ.push([x + 1.9 * ((Math.round(z / 3.75) & 1) ? 1 : 0) - 0.95, z]);
  const PILE_TOP = -14, PILE_LEN = 39;                                                              // tips at -53 (82 m)
  const pileMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.75, 0.75, 1, 8).translate(0, -0.5, 0), kit.mat(0xd6d2ca), pileXZ.length);
  pileMesh.castShadow = true; ug.add(pileMesh);
  const bitM = mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.7 });
  const front = pileXZ.filter(([x, z]) => z > 22);
  const bits = front.map(() => { const c = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 6), bitM); c.rotation.x = Math.PI; ug.add(c); return c; });
  const pileDim = kit.rod(ug, [42, PILE_TOP + 14, 30], [42, PILE_TOP - PILE_LEN, 30], 0.45, 0, { material: mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.6 }) });
  pileDim.position.set(42, 0, 30); pileDim.userData.len = PILE_LEN + 14;
  // hollow box foundation (decagon): floor slab, walls, lid
  const fdnMat = kit.mat(0xbfbab1);
  const fdnFloor = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, SLAB, 10), fdnMat); fdnFloor.position.y = PIT + SLAB / 2; fdnFloor.castShadow = fdnFloor.receiveShadow = true; ug.add(fdnFloor);
  const walls = new THREE.Group(); walls.position.y = PIT + SLAB; ug.add(walls);
  for (let j = 0; j < 10; j++) { const a = (j + 0.5) * Math.PI / 5, w = 2 * 34 * Math.sin(Math.PI / 10); const m = kit.box(walls, [1.6, PIT * -1 - SLAB - 2, w], 0xc7c2b8, [Math.cos(a) * 32, 0, -Math.sin(a) * 32]); m.rotation.y = a; }
  for (let j = 0; j < 5; j++) { const a = j * Math.PI / 5; const m = kit.box(walls, [62, PIT * -1 - SLAB - 2, 1.2], 0xc7c2b8, [0, 0, 0]); m.rotation.y = a; }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 1.6, 10), kit.mat(0xd3cec5)); lid.position.y = -1.8; lid.castShadow = true; ug.add(lid);

  // ---------------- open pit (S8-S14) ----------------
  const pit = new THREE.Group(); scene.add(pit); pit.visible = false;
  const soil = kit.mat(0x8b6f52), dwall = kit.mat(0x9fa3a6);
  for (const [x, z, w, d] of [[0, -HS, 2 * HS, 1.5], [0, HS, 2 * HS, 1.5], [-HS, 0, 1.5, 2 * HS], [HS, 0, 1.5, 2 * HS]]) kit.box(pit, [w, -PIT + 0.2, d], 0, [x, PIT - 0.1, z], { material: dwall });
  pl(pit, -HS, -HS, HS, HS, PIT - 0.05, 0x7d6447);
  const heads = pileXZ.map(([x, z]) => ({ p: [x, PIT + 0.4, z], s: [1.5, 0.8, 1.5] }));
  const headMesh = instBoxes(pit, kit.mat(0xd6d2ca), heads);
  const pourMat = mk(0xb9b4aa, { roughness: 0.6 });
  const concrete = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 1, 10).translate(0, 0.5, 0), pourMat); concrete.position.y = PIT; concrete.receiveShadow = true; pit.add(concrete);
  const wet = new THREE.Mesh(new THREE.CircleGeometry(33.5, 10), mk(0x8f8a82, { roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.6 })); wet.rotation.x = -Math.PI / 2; pit.add(wet);
  const rebarTop = []; for (let i = -30; i <= 30; i += 4) { rebarTop.push(kit.rod(pit, [i, PIT + SLAB - 0.2, -31], [i, PIT + SLAB - 0.2, 31], 0.14, 0x8a4a32)); rebarTop.push(kit.rod(pit, [-31, PIT + SLAB - 0.1, i], [31, PIT + SLAB - 0.1, i], 0.14, 0x8a4a32)); }
  // S8: slab poured in five separate wedges with seams
  const wedges = [], wedgeC = [0xb9b4aa, 0xa9a49a, 0xc4bfb5, 0xaea89d, 0xbcb6ab];
  for (let j = 0; j < 5; j++) { const geo = new THREE.CylinderGeometry(34, 34, SLAB, 2, 1, false, j * 2 * Math.PI / 5, 2 * Math.PI / 5); const m = new THREE.Mesh(geo, mk(wedgeC[j])); m.position.y = PIT + SLAB / 2; m.castShadow = m.receiveShadow = true; pit.add(m); wedges.push(m); }
  const seamMat = mk(0xff3b2e, { emissive: 0xff2a1a, emissiveIntensity: 0.9 });
  const seams = []; for (let j = 0; j < 5; j++) { const a = j * 2 * Math.PI / 5; seams.push(kit.rod(pit, [0, PIT + SLAB + 0.05, 0], [Math.sin(a) * 34, PIT + SLAB + 0.05, Math.cos(a) * 34], 0.35, 0, { material: seamMat })); }
  const dim36 = kit.rod(pit, [0, PIT, 0], [0, PIT + SLAB, 0], 0.25, 0, { material: mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.7 }) });
  // S12: shrinkage cracks
  const rCk = rng(8), cracks = [], crackMat = mk(0x5a1410, { emissive: 0xff2a1a, emissiveIntensity: 0.8 });
  for (let k = 0; k < 9; k++) {
    let a = k * 0.7 + rCk(), r = 2 + rCk() * 3, x = Math.cos(a) * r, z = Math.sin(a) * r;
    for (let s = 0; s < 6; s++) { a += (rCk() - 0.5) * 0.9; const nx = x + Math.cos(a) * 4.5, nz = z + Math.sin(a) * 4.5; if (Math.hypot(nx, nz) > 32) break; cracks.push({ m: kit.rod(pit, [x, PIT + SLAB + 0.06, z], [nx, PIT + SLAB + 0.06, nz], 0.32, 0, { material: crackMat }), k: s / 6 + k * 0.03 }); x = nx; z = nz; }
  }
  // S13-S14: a cut chunk of the slab with 15 layers of bars and anti-crack mesh near both faces
  const chunk = new THREE.Group(); pit.add(chunk); chunk.visible = false;
  const CZ0 = 12, CZ1 = 27, CX = 22;
  const chunkC = kit.box(chunk, [2 * CX, SLAB, CZ1 - CZ0], 0, [0, PIT, (CZ0 + CZ1) / 2], { material: mk(0x6f6b66) }); chunkC.material.side = THREE.BackSide; chunkC.castShadow = false;
  const layerMeshes = [];
  for (let i = 0; i < 15; i++) {
    const y = PIT + 0.35 + i * (SLAB - 0.7) / 14, list = [];
    if (i % 2 === 0) for (let z = CZ0 + 0.5; z < CZ1; z += 0.9) list.push({ p: [0, y, z], s: [2 * CX - 0.4, 0.09, 0.09] });
    else for (let x = -CX + 0.4; x < CX; x += 0.9) list.push({ p: [x, y, (CZ0 + CZ1) / 2], s: [0.09, 0.09, CZ1 - CZ0 - 0.4] });
    const m = instBoxes(chunk, mk(0x5a3426, { emissive: 0xff7a2b, emissiveIntensity: 0 }), list, false); layerMeshes.push(m);
  }
  const meshMat = mk(0x7fe8ff, { emissive: 0x4fd8ff, emissiveIntensity: 0.9 });
  const meshL = [];
  for (const y of [PIT + 0.1, PIT + SLAB - 0.1]) { const list = []; for (let x = -CX; x <= CX; x += 0.45) list.push({ p: [x, y, (CZ0 + CZ1) / 2], s: [0.035, 0.035, CZ1 - CZ0] }); for (let z = CZ0; z <= CZ1; z += 0.45) list.push({ p: [0, y, z], s: [2 * CX, 0.035, 0.035] }); const m = instBoxes(chunk, meshMat, list, false); m.visible = false; meshL.push(m); }

  // pour site: trucks, pumps, crew, clock
  const pour = new THREE.Group(); scene.add(pour); pour.visible = false;
  const trucks = []; for (let n = 0; n < 12; n++) trucks.push({ g: mixer(kit, pour, CC[n % 7]), o: n / 12 });
  const queue = []; for (let n = 0; n < 16; n++) queue.push({ g: mixer(kit, pour, CC[(n + 3) % 7]), o: n });
  const pumps = [[-HS - 6, -HS - 6, -Math.PI / 4], [HS + 6, -HS - 6, -Math.PI * 3 / 4], [HS + 6, HS + 6, Math.PI * 3 / 4], [-HS - 6, HS + 6, Math.PI / 4]].map(([x, z, r], n) => {
    const p = boomPump(kit, pour, n % 2 ? 0xf2b632 : 0xe8a23a); p.position.set(x, 0, z); p.rotation.y = r; return p;
  });
  const crew = kit.crowd(pour, 14, [-26, -26, 26, 26], 0, 5);
  const clock = new THREE.Group(); pour.add(clock); clock.position.set(-HS - 4, 18, -HS - 4); clock.rotation.y = Math.PI / 4;
  const face = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.6, 32), kit.mat(0xffffff)); face.rotation.x = Math.PI / 2; clock.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(7, 0.6, 8, 32), kit.mat(0x2a3036)); clock.add(rim);
  const hand = new THREE.Group(); clock.add(hand); kit.box(hand, [0.6, 5.4, 0.3], 0xe8402f, [0, 0, 0.5]);
  const hand2 = new THREE.Group(); clock.add(hand2); kit.box(hand2, [0.9, 3.6, 0.3], 0x2a3036, [0, 0, 0.6]);
  const flood = []; for (const [x, z] of [[-HS - 2, 0], [HS + 2, 0], [0, -HS - 2]]) { kit.box(pour, [0.6, 16, 0.6], 0x555b61, [x, 0, z]); flood.push(kit.box(pour, [3, 1.4, 1.4], 0, [x, 16, z], { material: mk(0xfff2c8, { emissive: 0xffe08a, emissiveIntensity: 1 }) })); }

  // ---------------- Gus + characters ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const worker = kit.person(scene, [0, 0, 0]); worker.visible = false;
  const hat = kit.box(worker, [0.5, 0.18, 0.5], 0xf2b632, [0, 1.66, 0]);
  const TOP = PIT + SLAB;
  const G0 = [-4, TOP, 6], steps = 7;
  const NF = steps * 2, fpMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.05, 0.1), kit.mat(0x5a554e), NF * 3); fpMesh.castShadow = false; pit.add(fpMesh);
  const gusFin = 3.4, finA = TWIST + 6 * Math.PI / 5, finR = planR(0, 1) * R0 * scF(1, 1);
  const GF = polar(finA, finR + 3.2, HB + 0.9);
  const arm = kit.rod(towerG, polar(finA, 2, HB + 0.4), polar(finA, finR + 5.5, HB + 0.4), 0.45, 0, { material: kit.mat(0x8e959c, { metalness: 0.4 }) }); arm.visible = false;                                                         // Gus perch at the spire base

  // ---------------- labels ----------------
  const lab = (txt, p, h, o = {}, parent = scene) => { const s = kit.label(parent, txt, p, h, { depthTest: false, ...o }); s.visible = false; return s; };
  const bub = (txt, p, h, parent = scene) => { const b = kit.bubble(parent, txt, p, h); b.visible = false; b.material.depthTest = false; return b; };
  // HUD labels live in camera space (d = 10, half-height 4.66): yf = fraction from the top of the frame
  const HUDH = 10 * Math.tan(25 * Math.PI / 180);
  const hud = (txt, yf, hf, o = {}, xf = 0.5) => lab(txt, [(xf - 0.5) * 2 * HUDH, (0.5 - yf) * 2 * HUDH, -10], hf * 2 * HUDH, o, camera);
  const lblGulf = hud('GULF OF FINLAND', 0.17, 0.075, { color: '#cfe8ff' });
  const lblSite = lab('YOUR SITE', [0, 18, 0], 13, { color: '#ffd84a' });
  const lbl462 = hud('462 m', 0.2, 0.11, { color: '#ffd84a' });
  const lblClay = hud('SOFT, WET CLAY', 0.17, 0.075, { color: '#cfe8ff' });
  const lblRock = hud('ROCK: 200 m+ DOWN', 0.84, 0.075, { color: '#ffd9a8' });
  const warn = lab('!', [36, 10, 6], 14, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblQ = lab('?', [30, -36, 9], 10, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl264 = hud('264 PILES', 0.16, 0.085);
  const lbl82 = lab('82 m', [0, 0, 0], 7, { color: '#ffd84a' }, ug);
  const lblHard = hud('INTO HARD, ANCIENT CLAY', 0.85, 0.06, { color: '#cfe8ff' });
  const lblBox = hud('HOLLOW CONCRETE BOX', 0.17, 0.07);
  const lbl36 = lab('3.6 m', [0, 0, 0], 4.2, { color: '#ffd84a' }, pit);
  const lblSeam = hud('WEAK SEAMS', 0.16, 0.085, { color: '#ff6b5a' });
  const lbl49 = hud('49 HOURS NONSTOP', 0.16, 0.08, { color: '#ffd84a' });
  const lbl2500 = hud('2,500+ TRUCKLOADS', 0.15, 0.07);
  const lbl196 = hud('19,624 m³', 0.3, 0.08, { color: '#ffd84a' });
  const lblRec = hud('WORLD RECORD', 0.84, 0.085, { color: '#9dff8a' });
  const hey = bub('Hey!', [0, 0, 0], 1.6);
  const warn2 = hud('CRACKS!', 0.17, 0.09, { color: '#ff6b5a', stroke: '#ffffff' });
  const lbl15 = hud('15 LAYERS OF STEEL BARS', 0.15, 0.06, { color: '#ffb36b' });
  const lblMesh = hud('ANTI-CRACK MESH', 0.85, 0.07, { color: '#7fe8ff' });
  const lblSwirl = hud('REGULAR SWIRLS = SWAY', 0.16, 0.07, { color: '#cfe8ff' });
  const lbl90 = hud('90° TWIST', 0.16, 0.1, { color: '#ffd84a' });
  const lblBroken = hud('SWIRLS BROKEN UP', 0.16, 0.075, { color: '#9dff8a' });
  const lblCore = hud('CONCRETE CORE', 0.13, 0.06);
  const lblOut = hud('OUTRIGGERS', 0.25, 0.06, { color: '#ffb36b' });
  const lblSpire = hud('STEEL SPIRE', 0.84, 0.06, { color: '#dfe6ec' });
  const title = hud('LAKHTA CENTER', 0.17, 0.11);
  const sub = hud('Saint Petersburg', 0.33, 0.065, { color: '#ffe2b8' });
  const next = bub('Next?', [0, 0, 0], 2.6); next.center.set(0.06, 0.7);
  // marker rods for the 90° twist (lobe direction at the base and at the top)
  const mkM = mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.8 });
  const mark0 = kit.rod(towerG, polar(0, 0, 1.5), polar(0, R0 * 1.55, 1.5), 0.7, 0, { material: mkM });
  const mark1 = kit.rod(towerG, polar(TWIST, 0, HB - 2), polar(TWIST, R0 * 0.75, HB - 2), 0.7, 0, { material: mkM });
  mark0.visible = mark1.visible = false;

  // ---------------- key times ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const t462 = at(/^462|^four/i, T0(1) + 1, T0(1) + 2.6);
  const tSoft = at(/^soft/i, T0(3), T0(3) + 0.7), tRock = at(/^rock/i, T0(3), T0(3) + 2.3), t200 = at(/^200|^two/i, T0(3), T0(3) + 3);
  const tSink = at(/^sink/i, T0(4), T0(4) + 0.8), tPiles4 = at(/^piles/i, T0(4), T0(4) + 2);
  const t264 = at(/^264|^two/i, T0(6), T0(6) + 0.6), t82 = at(/^82|^eighty/i, T0(6), T0(6) + 2.6), tHard = at(/^hard/i, T0(6), T0(6) + 4);
  const tBox = at(/^box/i, T0(7), T0(7) + 2);
  const t36 = at(/^3|^three/i, T0(8), T0(8) + 1.4), tPieces = at(/^pieces/i, T0(8), T0(8) + 3.6), tSeams = at(/^seams/i, T0(8), T0(8) + 4.6);
  const tPour = at(/^pour/i, T0(9), T0(9) + 0.4), t49 = at(/^49|^forty/i, T0(9), T0(9) + 2.2);
  const t2500 = at(/^2|^two/i, T0(10), T0(10) + 0.4), t20k = at(/^20|^twenty/i, T0(10), T0(10) + 2.4), tRecord = at(/^record/i, T0(10), T0(10) + 4.2);
  const tLands = at(/^lands/i, T0(11), T0(11) + 0.9), tSigns = at(/^signs/i, T0(11), T0(11) + 2.4);
  const tCrack = at(/^crack/i, T0(12), T0(12) + 0.9);
  const t15 = at(/^15|^fifteen/i, T0(14), T0(14) + 1), tMesh = at(/^mesh/i, T0(14), T0(14) + 3.6);
  const tSwirl = at(/^swirls/i, T0(16), T0(16) + 2.2), tRockIt = at(/^rock/i, T0(16), T0(16) + 3.1);
  const tRotate = at(/^rotate/i, T0(17), T0(17) + 0.4), t90 = at(/^90|^ninety/i, T0(17), T0(17) + 1.9), tTaper = at(/^taper/i, T0(17), T0(17) + 3.7);
  const tBreaks = at(/^breaks/i, T0(18), T0(18) + 2.2);
  const tCore = at(/^core/i, T0(19), T0(19) + 1.6), tOut = at(/^outrigger/i, T0(19), T0(19) + 2.3), tSpire = at(/^spire/i, T0(19), T0(19) + 4.8);
  const growK = t => prog(t, T0(1) + 0.3, t462 - T0(1) + 0.3, ease.out);
  const pourK = t => prog(t, tPour, T1(10) - tPour + 0.2, ease.inOut);
  const gusFly = t => prog(t, T0(11) + 0.05, tLands + 0.2 - T0(11), ease.out);
  const stepK = t => clamp((t - (tLands + 0.35)) / 2.4);                                            // 0..1 over the stroll
  const gusXZ = k => [G0[0] + k * steps * 0.9, G0[2] + Math.sin(k * steps * Math.PI) * 0.15];
  const swirlPhase = t => (t - T0(16)) * 1.25;
  function finCam(t) {
    const u = clamp((t - T0(21)) / (timing.duration - T0(21)));
    const d = lerp(30, 22, ease.cruise(u)), oa = finA + lerp(-0.8, 0.4, u);
    const c = [GF[0], GF[1] + 0.6 * gusFin, GF[2]];
    return { oa, pos: [c[0] + Math.cos(oa) * d, c[1] + 0.62 * d, c[2] - Math.sin(oa) * d], look: [c[0], c[1] + 0.28 * d, c[2]] };
  }

  // ---------------- timeline ----------------
  const sunBase = new THREE.Vector3(120, 200, 140);
  on(t => {
    setGolden(prog(t, T0(20) - 0.2, 1.6));
    if (t < T0(20) - 0.2) {
      // round-the-clock pour: the sun swings across the sky in S9-S10
      const k = t >= T0(9) && t < T0(11) ? (t - T0(9)) / (T0(11) - T0(9)) : 0;
      const a = k * Math.PI * 1.6;
      sun.position.set(sunBase.x * Math.cos(a) - sunBase.z * Math.sin(a), sunBase.y * (1 - 0.35 * Math.sin(k * Math.PI)), sunBase.x * Math.sin(a) + sunBase.z * Math.cos(a));
    }
    skinMat.emissiveIntensity = 0.25 * prog(t, T0(20), 1.4);

    const inCut = t >= T0(3) && t < T0(8), inPit = t >= T0(8) && t < T0(15);
    landCut.visible = !inCut; plaza.visible = !inPit && !(t < T0(1)); plazaS.visible = !inCut;
    lot.visible = t < T0(1);
    ring.visible = inPit; ug.visible = inCut; pit.visible = inPit; pour.visible = t >= T0(9) && t < T0(15);

    // traffic, boats, whitecaps, people
    vehicles.forEach(c => {
      const s = c.s0 + (((c.o + c.v * c.d * t) % c.L) + c.L) % c.L;
      if (c.ax === 'x') { c.g.position.set(s, 0, c.c); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; }
      else { c.g.position.set(c.c, 0, s); c.g.rotation.y = c.d > 0 ? -Math.PI / 2 : Math.PI / 2; }
      c.g.visible = !(inCut && cutObj(c.g));
    });
    boats.forEach(b => { b.g.position.set(-900 + ((((b.x + 900 + b.v * t) % 755) + 755) % 755), Math.sin(t * 2 + b.ph) * 0.3, b.z); b.g.rotation.set(Math.sin(t * 1.7 + b.ph) * 0.12, 0, Math.sin(t * 2.3 + b.ph) * 0.06); });
    const wcOn = t < T0(1) || (t >= T0(20));
    wcMesh.visible = wcOn;
    if (wcOn) {
      caps.forEach(([a, z, len, ph], i) => {
        const x = -900 + (((a * 770 + t * 9) % 770) + 770) % 770, life = (Math.sin(t * 2.2 + ph) + 1) / 2;
        _o.position.set(x, -0.65, z); _o.rotation.set(0, 0.2, 0); _o.scale.set(len * (0.3 + 0.7 * life), 1, 1); _o.updateMatrix(); wcMesh.setMatrixAt(i, _o.matrix);
      });
      wcMesh.instanceMatrix.needsUpdate = true;
    }
    walkers.forEach(w => {
      if (w.ax === 'z') { const L = 600, s = -300 + (((w.s0 + 300 + w.v * t) % L) + L) % L; w.p.position.set(w.c, Math.abs(Math.sin(t * 8 + w.s0)) * 0.1, s); }
      else { const a = w.a0 + w.v * t; w.p.position.set(Math.cos(a) * w.r, Math.abs(Math.sin(t * 8 + w.a0)) * 0.1, Math.sin(a) * w.r); }
      w.p.visible = !(inCut && cutObj(w.p)) && !(inPit && w.ax === 'p');
    });
    treesK.forEach(o => (o.rotation.z = Math.sin(t * 1.3 + o.position.x) * 0.03));

    // hook labels
    show(lblGulf, t, 0.35, 2.6); show(lblSite, t, 2.7, T0(1));

    // ---- tower states ----
    const plainOn = (t >= T0(1) && t < T0(5)) || (t >= T0(16) && t < T0(17));
    const twistOn = t >= T0(17);
    towerG.visible = plainOn || t >= T0(15);
    Object.assign(form, twistOn ? FINAL : PLAIN); skin.userData.set(form);
    skin.scale.y = (twistOn ? 1 : TH / HB) * (t < T0(3) ? Math.max(0.01, growK(t)) : 1);
    let skinOp = 1;
    if (t >= T0(15) && t < T0(16)) skinOp = 0;
    if (t >= T0(17) && t < T0(18)) skinOp = prog(t, tTaper - 0.2, 0.8);
    if (t >= T0(19) && t < T0(20)) skinOp = lerp(1, 0.22, prog(t, T0(19), 0.5));
    skin.visible = skinOp > 0.01;
    skinMat.opacity = skinOp; skinMat.depthWrite = skinOp > 0.95;
    // plates
    plainPl.forEach((p, i) => { const k = prog(t, T0(15) + i * (T1(15) - T0(15) + 0.25) / NP, 0.25, ease.out); p.visible = t >= T0(15) && t < T0(16) && k > 0; p.scale.set(1, Math.max(0.01, k), 1); });
    const stackDur = tTaper - tRotate;
    twistPl.forEach((p, i) => {
      const f = i / NP, t0 = tRotate - 0.2 + i * stackDur / NP, k = prog(t, t0, 0.35, ease.out);
      p.visible = t >= T0(17) && t < T0(18) && k > 0;
      const fPrev = Math.max(0, (i - 1) / NP);
      p.rotation.y = TWIST * lerp(fPrev, f, k); p.position.y = f * HB + (1 - k) * 4;
    });
    core.visible = (t >= T0(15) && t < T0(16)) || (t >= T0(17) && t < T0(18)) || (t >= T0(19) && t < T0(20));
    core.scale.y = t < T0(16) ? Math.max(0.01, prog(t, T0(15), T1(15) - T0(15) + 0.3)) : t < T0(18) ? Math.max(0.01, prog(t, tRotate - 0.2, stackDur + 0.3)) : prog(t, T0(19) - 0.1, 0.6); core.position.y = (HB - 2) / 2 * core.scale.y;
    coreMat.emissiveIntensity = t >= T0(19) && t < T0(20) ? 0.25 + 0.35 * prog(t, tCore - 0.2, 0.4) * (0.7 + 0.3 * Math.sin(t * 7)) : 0;
    outr.forEach(o => { o.g.visible = t >= T0(19) && t >= tOut - 0.2 + o.n * 0.15 && t < T0(20); if (o.g.visible) { const k = prog(t, tOut - 0.2 + o.n * 0.15, 0.4, ease.back); o.g.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); } });
    outMat.emissiveIntensity = 0.4 + 0.4 * Math.max(0, Math.sin(t * 6));
    spire.visible = t >= T0(19) && (t >= tSpire - 0.4 || t >= T0(20));
    spire.scale.y = t >= T0(20) ? 1 : Math.max(0.01, prog(t, tSpire - 0.4, 0.7, ease.out));
    mark0.visible = mark1.visible = t >= t90 - 0.1 && t < T0(18);
    show(lbl462, t, t462, T0(2));
    show(lbl90, t, t90, T0(18));

    // S2 wobble, S4 sinking + tilt
    const sink = t >= T0(4) && t < T0(5) ? prog(t, tSink - 0.3, 1.5, ease.inOut) : 0;
    towerG.position.y = -11 * sink + (t >= T0(2) && t < T0(3) ? Math.sin(t * 40) * 0.35 : 0);
    towerG.rotation.z = -0.07 * sink + (t >= T0(2) && t < T0(3) ? Math.sin(t * 31) * 0.004 : 0);
    // S16 sway (plain), S18 calm
    const swayA = t >= T0(16) && t < T0(17) ? 0.014 * prog(t, tSwirl - 0.6, 0.8) : 0;
    towerG.rotation.x = swayA * Math.sin(swirlPhase(t) * Math.PI * 2 / 1.4);
    if (t >= T0(18) && t < T0(19)) towerG.rotation.x = 0.0015 * Math.sin(t * 5);

    // ---- cut-away ----
    if (inCut) {
      layers.forEach((m, n) => { if (n === 1) m.scale.y = 1 + 0.05 * Math.sin(t * 7) * (t < T0(5) ? 1 : 0.2); });
      bubs.forEach(([x, ph, s], i) => { const y = -20 + ((ph * 20 + t * 4) % 20); _o.position.set(x, y, 0.5); _o.rotation.set(0, 0, 0); const k = Math.sin(((ph * 20 + t * 4) % 20) / 20 * Math.PI); _o.scale.setScalar(s * k + 0.01); _o.updateMatrix(); bubMesh.setMatrixAt(i, _o.matrix); });
      bubMesh.instanceMatrix.needsUpdate = true;
    }
    slab0.visible = t >= T0(3) && t < T0(5);
    slab0.position.y = -2 - 11 * sink; slab0.rotation.z = -0.07 * sink;
    shortP.forEach((m, k) => { const g = prog(t, tPiles4 - 0.2 + k * 0.08, 0.6, ease.out); m.visible = t >= T0(4) && t < T0(5) && g > 0; kit.growRod(m, g); m.rotation.x = Math.PI; m.position.y = -4 - 11 * sink; m.rotation.z = -0.07 * sink; });
    show(lblClay, t, tSoft, T0(4)); show(lblRock, t, tRock, T0(5));
    show(warn, t, tSink + 0.3, T0(5)); show(lblQ, t, tPiles4 + 0.6, T0(5));
    // S5-S6 rigs and piles
    rigs.forEach((r, n) => { r.visible = t >= T0(5) && t < T0(7); r.userData.kelly.rotation.y = t * 9 + n; r.userData.kelly.position.y = t >= T0(6) ? -Math.min(2.5, (t - T0(6)) * 1.5) : Math.sin(t * 6 + n) * 0.4; });
    const pileK = (x, z) => prog(t, t264 - 0.5 + (Math.abs(x) / 33) * 0.9 + (32 - z) * 0.012, 1.8, ease.out);
    const pilesOn = t >= T0(6) && t < T0(8);
    pileMesh.visible = pilesOn;
    if (pilesOn) {
      pileXZ.forEach(([x, z], i) => { const k = t >= T0(7) ? 1 : pileK(x, z); _o.position.set(x, PILE_TOP, z); _o.rotation.set(0, 0, 0); _o.scale.set(1, Math.max(0.01, PILE_LEN * k), 1); _o.updateMatrix(); pileMesh.setMatrixAt(i, _o.matrix); });
      pileMesh.instanceMatrix.needsUpdate = true;
    }
    bits.forEach((b, i) => { const [x, z] = front[i], k = pileK(x, z); b.visible = t >= T0(6) && t < T0(7) && k < 0.999; b.position.set(x, PILE_TOP - PILE_LEN * k - 1.2, z); b.rotation.y = t * 12; });
    pileDim.visible = t >= t82 - 0.2 && t < T0(7); if (pileDim.visible) { pileDim.rotation.set(Math.PI, 0, 0); pileDim.position.set(42, 0, 30); pileDim.scale.y = Math.max(0.01, pileDim.userData.len * prog(t, t82 - 0.2, 0.5, ease.out)); }
    lbl82.position.set(50, -47, 30);
    show(lbl264, t, t264, T0(7)); show(lbl82, t, t82, T0(7)); show(lblHard, t, tHard, T0(7));
    // S7 hollow box
    const boxOn = t >= T0(7) && t < T0(8);
    fdnFloor.visible = boxOn; walls.visible = boxOn; lid.visible = boxOn;
    if (boxOn) {
      const k1 = prog(t, T0(7) + 0.05, 0.5, ease.back), k2 = prog(t, T0(7) + 0.4, 0.8, ease.out), k3 = prog(t, tBox + 0.1, 0.6, ease.out);
      fdnFloor.scale.set(Math.max(0.01, k1), 1, Math.max(0.01, k1)); walls.scale.y = Math.max(0.01, k2); lid.position.y = lerp(14, -1.8, k3); lid.visible = k3 > 0;
    }
    show(lblBox, t, tBox, T0(8));

    // ---- pit (S8-S14) ----
    if (inPit) {
      const piecesOn = t < T0(9);
      wedges.forEach((w, j) => { const k = prog(t, Math.min(tPieces, T0(8) + 2.2) - 0.9 + j * 0.42, 0.4, ease.back); const kd = prog(t, Math.min(tPieces, T0(8) + 2.2) - 0.9 + j * 0.42, 0.45, ease.in); w.visible = piecesOn && t >= Math.min(tPieces, T0(8) + 2.2) - 0.9 + j * 0.42; w.scale.set(1, 1, 1); w.position.y = PIT + SLAB / 2 + (1 - kd) * 22; });
      seams.forEach((s, j) => { s.visible = piecesOn && t >= tSeams - 0.15; seamMat.emissiveIntensity = 0.6 + 0.6 * Math.max(0, Math.sin(t * 12)); s.position.y = PIT + SLAB + 0.05 + (t >= tSeams ? Math.sin(t * 30 + j) * 0.08 : 0); });
      dim36.visible = piecesOn && t >= t36 - 0.2; dim36.position.set(-8, PIT, 33);
      lbl36.position.set(-8, PIT + SLAB + 3.2, 33);
      const ck = t < T0(9) ? 0 : t >= T0(11) ? 1 : pourK(t);
      concrete.visible = !piecesOn && t < T0(13);
      concrete.scale.y = Math.max(0.01, SLAB * ck);
      wet.visible = concrete.visible && ck > 0.02; wet.position.y = PIT + SLAB * ck + 0.04; wet.material.opacity = t >= T0(12) ? 0 : 0.55;
      headMesh.visible = !(ck > 0.3) && t < T0(13);
      rebarTop.forEach(r => (r.visible = !piecesOn && ck < 0.9 && t < T0(11)));
      cracks.forEach(c => { const k = prog(t, Math.min(tCrack - 0.4, T0(12) + 0.15) + c.k * 1.3, 0.35, ease.out); c.m.visible = t >= T0(12) && t < T0(13) && k > 0; if (c.m.visible) kit.growRod(c.m, k); });
      chunk.visible = t >= T0(13);
      layerMeshes.forEach((m, i) => { const k = t >= t15 - 0.4 + i * 0.09 ? 1 : 0; m.material.emissiveIntensity = t >= T0(13) ? 0.15 + 0.9 * k * (0.75 + 0.25 * Math.sin(t * 8 + i)) : 0; m.visible = t >= T0(13) && (k > 0 || t < t15 - 0.4); });
      meshL.forEach(m => (m.visible = t >= tMesh - 0.1));
    }
    show(lbl36, t, t36, T0(9)); show(lblSeam, t, tSeams, T0(9));
    // pour site
    if (t >= T0(9) && t < T0(15)) {
      trucks.forEach((tr, n) => { const u = ((tr.o + (t - T0(9)) * 0.06) % 1 + 1) % 1, a = u * Math.PI * 2; tr.g.position.set(Math.cos(a) * 52, 0.06, Math.sin(a) * 52); tr.g.rotation.y = -a - Math.PI / 2; tr.g.userData.drum.rotation.x = t * 6 + n; });
      queue.forEach((q, n) => { const x = 380 - n * 12 - ((t - T0(9)) * 6) % 12; q.g.position.set(x, 0.06, 65.5); q.g.rotation.y = Math.PI; q.g.userData.drum.rotation.x = t * 5 + n; q.g.visible = x > 60; });
      pumps.forEach((p, n) => { p.userData.boom.rotation.z = 0.32 + Math.sin(t * 0.9 + n) * 0.05; p.userData.boom.rotation.y = Math.sin(t * 0.6 + n * 2) * 0.12; p.userData.hose.visible = t < T0(11); p.userData.tip.rotation.z = -p.userData.boom.rotation.z; });
      crew.forEach((p, n) => { const ck = t >= T0(11) ? 1 : pourK(t); p.position.y = PIT + SLAB * ck + Math.abs(Math.sin(t * 7 + n)) * 0.12; p.visible = t < T0(12); if (t >= T0(11)) { p.position.x += 0; } });
      hand.rotation.z = -(t - T0(9)) * 10; hand2.rotation.z = -(t - T0(9)) * 0.85;
      clock.visible = t < T0(11);
      flood.forEach(f => (f.material.emissiveIntensity = 0.5 + 0.5 * Math.abs(Math.sin((t - T0(9)) * 0.9))));
    }
    show(lbl49, t, t49, T0(10));
    show(lbl2500, t, t2500, T0(11)); show(lbl196, t, t20k, T0(11)); show(lblRec, t, tRecord, T0(11));

    // ---- Gus in the wet concrete (S11) ----
    let gOn = false;
    if (t >= T0(11) && t < T0(12)) {
      gOn = true; gus.scale.setScalar(1.6);
      const kf = gusFly(t);
      if (kf < 1) {
        gus.position.set(lerp(G0[0] - 26, G0[0], kf), lerp(TOP + 16, TOP - 0.15, kf) + Math.sin(kf * Math.PI) * 2, lerp(G0[2] + 10, G0[2], kf));
        gus.rotation.set(0, 0, -0.3 * (1 - kf)); gus.userData.flap(t, true);
      } else {
        const ks = stepK(t), [x, z] = gusXZ(ks);
        gus.position.set(x, TOP - 0.15 + Math.abs(Math.sin(ks * steps * Math.PI)) * 0.25, z);
        gus.rotation.set(0, 0, Math.sin(ks * steps * Math.PI * 2) * 0.06); gus.userData.flap(t, false);
        if (ks >= 1) gus.rotation.y = Math.sin(t * 4) * 0.3;
      }
    } else if (t >= T0(21) - 0.05) {
      gOn = true; gus.scale.setScalar(gusFin);
      gus.position.set(...GF); gus.rotation.set(0, finCam(t).oa + Math.PI / 2 + Math.sin(t * 2.4) * 0.1, 0);
      gus.userData.flap(t, Math.sin(t * 3) > 0.55);
    }
    gus.visible = gOn; arm.visible = t >= T0(20);
    // footprints
    fpMesh.visible = t >= T0(11) && t < T0(12);
    if (fpMesh.visible) {
      const ks = t >= tLands + 0.35 ? stepK(t) : 0; let c = 0;
      for (let s = 0; s < NF; s++) {
        const k = s / NF, on2 = ks > k + 0.02 && t >= tLands + 0.3;
        const [x, z] = gusXZ(k), side = s % 2 ? 0.28 : -0.28;
        for (const da of [-0.5, 0, 0.5]) { _o.position.set(x - 0.2, TOP + 0.02, z + side); _o.rotation.set(0, da, 0); _o.scale.setScalar(on2 ? 1 : 0.001); _o.updateMatrix(); fpMesh.setMatrixAt(c++, _o.matrix); }
      }
      fpMesh.instanceMatrix.needsUpdate = true;
    }
    worker.visible = t >= T0(11) && t < T0(12);
    worker.position.set(G0[0] + 9, TOP, G0[2] - 4); worker.rotation.y = -0.8;
    hey.position.set(G0[0] + 9.3, TOP + 2.3, G0[2] - 4); show(hey, t, tSigns, T0(12));
    show(warn2, t, tCrack, T0(13));
    show(lbl15, t, t15, T0(15)); show(lblMesh, t, tMesh, T0(15));

    // ---- wind (S16 plain, S18 twisted) ----
    const windOn = (t >= T0(16) && t < T0(17)) || (t >= T0(18) && t < T0(19));
    windMesh.visible = vortMesh.visible = windOn;
    if (windOn) {
      const tw = t >= T0(18);
      wind.forEach(([a, y, z, len], i) => {
        let x = -190 + (((a * 300 + t * 85) % 300) + 300) % 300, zz = z, yy = y;
        const f = y / (tw ? HB : TH), R = R0 * (tw ? 0.95 * scF(f, 1) : 0.9);
        if (Math.abs(x) < R + 10) zz = z + Math.sign(z || 1) * Math.max(0, R + 3 - Math.abs(z)) * Math.cos((x / (R + 10)) * Math.PI / 2);
        _o.position.set(x, yy, zz); _o.rotation.set(0, 0, 0); _o.scale.set(len, 1, 1); _o.updateMatrix(); windMesh.setMatrixAt(i, _o.matrix);
      });
      windMesh.instanceMatrix.needsUpdate = true;
      const per = 1.4, life = VPER * per / 2;
      let c = 0;
      for (let l = 0; l < VL; l++) {
        const y = 35 + l * 26, f = y / (tw ? HB : TH), R = R0 * (tw ? scF(f, 1) : 0.9);
        const off = tw ? l * 0.37 : 0;                                                                   // twisted: shedding out of step with height
        for (let v = 0; v < VPER; v++) {
          const ph = swirlPhase(t) / (per / 2) + off * 2 + v, age = ((ph % VPER) + VPER) % VPER / VPER * life, idx = Math.floor(ph - (ph % 1) + 1e-6) - v;
          const side = ((Math.floor(swirlPhase(t) / (per / 2) + off * 2) - v) % 2 + 2) % 2 ? 1 : -1;
          const cx = R + 4 + age * (tw ? 14 : 18), cz = side * R * (tw ? 0.35 : 0.6), rad = tw ? 2 + age * 0.6 : 4 + age * 1.6;
          const fade = tw ? Math.max(0, 1 - age / (life * 0.75)) : Math.min(1, age * 3) * Math.max(0, 1 - age / life * 0.6);
          for (let p = 0; p < VP; p++) {
            const J = vJit[c], a = p / VP * Math.PI * 2 + side * t * 3.2 + (tw ? J[0] * 2 : 0), rr = rad * (tw ? 0.6 + J[1] * 1.4 : 1);
            _o.position.set(cx + Math.cos(a) * rr + (tw ? (J[2] - 0.5) * age * 6 : 0), y + (tw ? (J[1] - 0.5) * 6 : Math.sin(a) * 0.6), cz + Math.sin(a) * rr);
            _o.rotation.set(0, -a, 0); _o.scale.setScalar(Math.max(0.001, fade * (tw ? 1.0 : 1.2))); _o.updateMatrix(); vortMesh.setMatrixAt(c++, _o.matrix);
          }
        }
      }
      vortMesh.instanceMatrix.needsUpdate = true;
    }
    show(lblSwirl, t, tSwirl, T0(17)); show(lblBroken, t, tBreaks - 0.3, T0(19));
    show(lblCore, t, tCore, T0(20)); show(lblOut, t, tOut, T0(20)); show(lblSpire, t, tSpire, T0(20));

    // finale
    show(title, t, T0(20) + 0.5, T0(21)); show(sub, t, T0(20) + 1.0, T0(21));
    const oaN = finCam(t).oa;
    next.position.set(GF[0] - Math.sin(oaN) * 1.6 * gusFin, GF[1] + 1.15 * gusFin, GF[2] - Math.cos(oaN) * 1.6 * gusFin);
    show(next, t, T0(21) + 0.9, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: low and fast over the whitecaps and boats, onto the shore and the empty lot
  dir.follow(0, (t, u) => {
    const k = ease.inOut(u);
    const pos = [lerp(-600, -150, u), lerp(4, 14, ease.in(u)), 36 + Math.sin(u * 7) * 3];
    const kl = ease.inOut(clamp((u - 0.45) / 0.55));
    const look = [lerp(pos[0] + 120, 0, kl), lerp(-22, 42, kl), lerp(36, 0, kl)];
    return { pos, look };
  })
    // S1-S2: tower shoots up; on "Small problem" swing down to the base
    .follow(T0(1), (t) => {
      const a = clamp((t - T0(1)) / (T0(2) - T0(1))), b = clamp((t - T0(2)) / (T0(3) - T0(2)));
      const p1 = [lerp(70, 150, ease.inOut(a)), lerp(10, 90, ease.inOut(a)), lerp(120, 250, ease.inOut(a))];
      const l1 = [0, lerp(40, 175, ease.inOut(a)), 0];
      const p2 = [62, 10, 70], l2 = [0, 14, 0];
      const kb = ease.out(b);
      return { pos: p1.map((v, i) => lerp(v, p2[i], kb) + (i === 0 ? b * 6 : 0)), look: l1.map((v, i) => lerp(v, l2[i], kb)) };
    })
    // S3-S4: section face, from the surface down to the rock, then back up to the sinking slab
    .follow(T0(3), (t) => {
      const a = ease.inOut(clamp((t - T0(3)) / (T0(4) - T0(3)))), b = ease.inOut(clamp((t - T0(4)) / 1.2));
      const p1 = [lerp(95, 0, a), lerp(12, 5, a), lerp(110, 205, a)], l1 = [lerp(5, -10, a), lerp(-10, -68, a), 0];
      const p2 = [lerp(85, 20, ease.inOut(clamp((t - T0(4)) / 3.9))), 6, lerp(90, 80, clamp((t - T0(4)) / 3.9))], l2 = [0, -12, 0];
      return { pos: p1.map((v, i) => lerp(v, p2[i], b)), look: l1.map((v, i) => lerp(v, l2[i], b)) };
    })
    // S5-S6: close on the rigs, then down along the growing piles
    .follow(T0(5), (t) => {
      const a = ease.inOut(clamp((t - T0(5)) / (T0(6) - T0(5) + 0.6))), b = ease.inOut(clamp((t - T0(6) - 0.3) / (T0(7) - T0(6) - 0.3)));
      const p1 = [lerp(26, 18, a), lerp(10, 6, a), lerp(30, 44, a)], l1 = [lerp(6, 2, a), lerp(10, 2, a), -3];
      const p2 = [lerp(30, -10, b), 6, lerp(120, 150, b)], l2 = [0, -34, 0];
      return { pos: p1.map((v, i) => lerp(v, p2[i], b)), look: l1.map((v, i) => lerp(v, l2[i], b)) };
    })
    // S7: the hollow box
    .add({ t0: T0(7), from: { pos: [80, 10, 55], look: [0, -9, 0] }, to: { pos: [10, 5, 72], look: [0, -8, 0] }, push: 0.1, drift: 0.3 })
    // S8: down at the slab edge in the open pit
    .add({ t0: T0(8), from: { pos: [52, 34, 52], look: [0, -12, 0] }, to: { pos: [-12, 14, 54], look: [-6, -12, 4] }, push: 0.05, drift: 0.2 })
    // S9: the pour, trucks round the pit
    .add({ t0: T0(9), from: { pos: [80, 34, 100], look: [0, -8, 0] }, to: { pos: [52, 22, 74], look: [-6, -8, 0] }, drift: 0.35 })
    // S10: high orbit, queue on the highway, sun sweeping
    .add({ t0: T0(10), orbit: { center: [10, 0, 20], radius: 120, radius2: 95, height: 75, height2: 55, a0: 0.2, a1: 1.1, lookY: -4 }, push: 0 })
    // S11: Gus lands and strolls
    .follow(T0(11), (t) => {
      const kf = gusFly(t), ks = stepK(t), [gx, gz] = gusXZ(ks);
      const gp = kf < 1 ? [lerp(G0[0] - 26, G0[0], kf), lerp(TOP + 16, TOP, kf), lerp(G0[2] + 10, G0[2], kf)] : [gx, TOP, gz];
      const d = lerp(16, 9, ease.out(clamp((t - T0(11)) / 2.2)));
      return { pos: [gp[0] + 2 + (t - T0(11)) * 1.2, gp[1] + d * 0.45, gp[2] + d], look: [gp[0] + 1.5, gp[1] + 1.2, gp[2]] };
    })
    // S12: cracks spreading, seen from above
    .add({ t0: T0(12), from: { pos: [44, 20, 50], look: [-2, -12, 0] }, to: { pos: [10, 8, 34], look: [-3, -12, 2] }, push: 0, drift: 0.5 })
    // S13-S14: close on the bar ends, sliding along the cut chunk
    .follow(T0(13), (t, u) => {
      const a = lerp(-0.25, 1.35, u), r = lerp(14, 10, u), c = [CX - 5, -12.5, CZ1 - 4];
      return { pos: [c[0] + Math.sin(a) * r, -11.3 + 0.8 * u, c[2] + Math.cos(a) * r], look: [c[0] - 1, -12.7, c[2]] };
    })
    // S15-S16: plates stack up, then wind hits the plain tower
    .follow(T0(15), (t) => {
      const a = ease.inOut(clamp((t - T0(15)) / (T0(16) - T0(15) + 0.4))), b = ease.inOut(clamp((t - T0(16)) / (T0(17) - T0(16))));
      const p1 = [lerp(50, 90, a), lerp(12, 120, a), lerp(70, 150, a)], l1 = [0, lerp(20, 150, a), 0];
      const p2 = [lerp(40, 70, b), lerp(115, 130, b), lerp(215, 195, b)], l2 = [lerp(70, 80, b), lerp(170, 180, b), 0];
      const kk = ease.inOut(clamp((t - T0(16) + 0.2) / 1.0));
      return { pos: p1.map((v, i) => lerp(v, p2[i], kk)), look: l1.map((v, i) => lerp(v, l2[i], kk)) };
    })
    // S17: floors twist as they rise
    .follow(T0(17), (t, u) => {
      const a = lerp(0.3, 1.5, u), y = lerp(30, 230, ease.inOut(u)), r = lerp(110, 140, u);
      return { pos: [Math.sin(a) * r, y + 30, Math.cos(a) * r], look: [0, y, 0] };
    })
    // S18: wind breaks apart round the twisted tower
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 72, radius2: 58, height: 165, height2: 190, a0: 1.25, a1: 0.15, lookY: 178 }, push: 0, drift: 0 })
    // S19: x-ray orbit climbing to the spire
    .follow(T0(19), (t, u) => {
      const a = lerp(-0.7, 0.9, u), y = lerp(90, 240, ease.inOut(u)), r = lerp(105, 85, u);
      return { pos: [Math.sin(a) * r, y + 30, Math.cos(a) * r], look: [0, y, 0] };
    })
    // S20: golden hero from the gulf
    .add({ t0: T0(20), from: { pos: [-430, 6, 40], look: [0, 90, 0] }, to: { pos: [-175, 18, 40], look: [0, 118, 0] }, push: 0, drift: 0.12 })
    // S21: alongside Gus at the spire base, moving in
    .follow(T0(21), (t) => { const f = finCam(t); return { pos: f.pos, look: f.look }; });

  dir.punch([1.3, t462, T0(2), tRock, tSink, T0(5), t264, t82, tBox, t36, tSeams, t49, t2500, t20k, tRecord, tSigns, tCrack, T0(13), t15, tRockIt, t90, tBreaks, tOut, tSpire, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.35, 2.7, t462, tSoft, tRock, tPiles4 + 0.6, t264, t82, tHard, tBox, t36, tSeams, t49, t2500, t20k, tRecord, tSigns, tCrack, t15, tMesh, tSwirl, t90, tBreaks - 0.3, tCore, tOut, tSpire, T0(20) + 0.5, T0(21) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tSink + 0.5, type: 'thud' }, { t: t264 + 1.0, type: 'thud' }, { t: tBox + 0.6, type: 'thud' }, { t: tLands + 0.2, type: 'thud' }, { t: tRecord, type: 'ding' }, { t: tTaper + 0.4, type: 'ding' }, { t: tSpire + 0.3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
