// Gjirokaster stone houses: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const DEBUG = false;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const { height, hash, HW, G1, G2, G3, EAVE, ROOF_H } = L;
  scene.fog.near = 420; scene.fog.far = 1900;
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;

  // ---------------- world ----------------
  const ground = L.terrain(scene);
  const fx = L.puffs(scene); on(t => fx.update(t));
  // river + valley road + cars
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(2400, 16), kit.mat(0x6fb3d2, { roughness: 0.3, metalness: 0.1 })); w.rotation.x = -Math.PI / 2; w.position.set(0, L.VALLEY_Y + 0.9, L.RIVER_Z); scene.add(w); }
  kit.box(scene, [2400, 0.3, 7], 0x8a8d90, [0, L.VALLEY_Y + 0.9, L.RIVER_Z - 22]);
  const cars = [];
  for (let i = 0; i < 14; i++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7]), x0: i * 70, v: i % 2 ? 13 : -11 });
  on(t => cars.forEach(o => { const x = -480 + (((o.x0 + o.v * t) % 960) + 960) % 960; o.c.position.set(x, L.VALLEY_Y + 1.05, L.RIVER_Z - 22 + (o.v > 0 ? -1.6 : 1.6)); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }));
  // far mountains
  { const r = rng(9), mats = [0x9fae8c, 0xa9b597, 0x93a383].map(c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 1 }));
    for (let n = 0; n < 46; n++) { const a = n / 46 * Math.PI * 2 + r() * 0.1, d = 1150 + r() * 400, h = 220 + r() * 260, rr = 300 + r() * 220;
      const m = new THREE.Mesh(new THREE.ConeGeometry(rr, h, 7), mats[n % 3]); m.position.set(Math.cos(a) * d, h / 2 - 40, Math.sin(a) * d); m.rotation.y = r() * 3; scene.add(m); } }

  // ---------------- the town of kule ----------------
  const rT = rng(21), hl = [];
  for (let x = -230; x <= 230; x += 10.5) for (let z = -46; z <= 132; z += 9.5) {
    const px = x + (rT() - 0.5) * 2.4, pz = z + (rT() - 0.5) * 2;
    if (Math.abs(px) < 6.5 && pz > 14) continue;                      // main stepped street
    if (Math.abs(px) < 26 && Math.abs(pz) < 25) continue;             // hero clearing
    if (Math.abs(pz) < 14 && Math.abs(px) < 46) continue;             // the two lanes
    if (rT() < 0.14) continue;
    const w = 6.5 + rT() * 2.5, d = 6.5 + rT() * 2.5;
    hl.push({ x: px, z: pz, y: height(px, pz + d / 2), w, d, hb: 3.6 + rT() * 1.6, hm: 2.6 + rT() * 0.8, ht: 2.6 + rT() * 0.7, r: (rT() - 0.5) * 0.3 });
  }
  const town = L.town(scene, hl);
  const hDelay = hl.map(h => Math.hypot(h.x, h.z) / 230 * 2.6 + hash(Math.round(h.x), Math.round(h.z)) * 0.3);
  // trees
  { const tl = [];
    for (let i = 0; i < 900; i++) { const x = (rT() - 0.5) * 900, z = -200 + rT() * 480; if (z > -50 && z < 135 && Math.abs(x) < 240) { if (rT() > 0.15) continue; if (Math.abs(x) < 30 && Math.abs(z) < 26) continue; if (Math.abs(x) < 10 && z > 0) continue; }
      if (Math.abs(z - L.RIVER_Z) < 10 || Math.abs(z - L.RIVER_Z + 22) < 5) continue; if (z < -92 && z > -138 && Math.abs(x) < 140) continue;
      tl.push([x, height(x, z), z, 1.6 + rT() * 1.6, rT() < 0.3 ? 1 : 0]); }
    L.trees(scene, tl); }
  { const tl = [], rc = rng(77);
    for (let i = 0; i < 70; i++) { const x = (rc() - 0.5) * 52, z = 12.5 + rc() * 13; if (Math.abs(x) < 8 && z < 20) continue; if (x > 1 && x < 28) continue; tl.push([x, height(x, z), z, 1.0 + rc() * 1.2, rc() < 0.35 ? 1 : 0]); }
    for (let i = 0; i < 30; i++) { const x = (rc() - 0.5) * 52, z = -24 + rc() * 12; tl.push([x, height(x, z), z, 1.0 + rc() * 1.2, rc() < 0.35 ? 1 : 0]); }
    L.trees(scene, tl);
    for (let k = 0; k < 3; k++) { const z = 14 + k * 4.5; for (const sx of [-1, 1]) kit.box(scene, [17, 1.3, 0.8], 0xa8a196, [sx * 15, height(sx * 15, z) - 0.4, z]); } }
  // cobbles on the main street and the hero lanes
  L.cobbles(scene, 1400, -6, 6, 14, 132, height, 3);
  L.cobbles(scene, 700, -40, 40, 5.4, 11, height, 5);
  L.cobbles(scene, 700, -40, 40, -11, -5.4, height, 7);
  // street walkers
  const walkers = [];
  for (let i = 0; i < 34; i++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1), z0: 16 + (i * 37) % 112, v: (i % 2 ? 1 : -1) * (0.9 + (i % 3) * 0.3), x: (i % 2 ? 1.7 : -1.7) + (i % 5) * 0.3 });
  on(t => walkers.forEach((o, i) => { const z = 16 + (((o.z0 - 16 + o.v * t) % 114) + 114) % 114; o.p.position.set(o.x, height(o.x, z) + Math.abs(Math.sin(t * 6 + i)) * 0.08, z); o.p.rotation.y = 0; }));
  const laners = [];
  for (let i = 0; i < 16; i++) laners.push({ p: kit.person(scene, [0, 0, 0], 1), x0: -38 + i * 5, v: (i % 2 ? 1 : -1) * (1 + (i % 3) * 0.25), z: i < 8 ? 9.5 : -8.5 });
  on(t => laners.forEach((o, i) => { let x = -38 + (((o.x0 + 38 + o.v * t) % 76) + 76) % 76; if (Math.abs(x) < 7 && Math.abs(o.z) < 9) x = x < 0 ? -7 : 7; o.p.position.set(x, height(x, o.z) + Math.abs(Math.sin(t * 6 + i)) * 0.08, o.z); }));

  // ---------------- the castle on the ridge ----------------
  const castleM = kit.mat(0xa9a293), castleD = kit.mat(0x938c7e);
  { const y = L.RIDGE_Y - 1;
    for (const z of [-98, -132]) kit.box(scene, [240, 12, 4], 0, [0, y, z], { material: castleM });
    for (const x of [-120, 120]) kit.box(scene, [4, 12, 38], 0, [x, y, -115], { material: castleM });
    for (let x = -120; x <= 120; x += 30) for (const z of [-98, -132]) { kit.box(scene, [9, 18, 9], 0, [x, y, z], { material: castleD }); for (let k = -1; k <= 1; k++) kit.box(scene, [2, 1.6, 9.4], 0, [x + k * 3.4, y + 18, z], { material: castleD }); }
    for (let x = -116; x <= 116; x += 4) for (const z of [-98, -132]) kit.box(scene, [2, 1.4, 4.2], 0, [x, y + 12, z], { material: castleM });
    kit.box(scene, [10, 30, 10], 0, [20, y, -116], { material: castleD });
    const cr = new THREE.Mesh(new THREE.ConeGeometry(8, 6, 4), kit.mat(0x8a8c8e)); cr.rotation.y = Math.PI / 4; cr.position.set(20, y + 33, -116); scene.add(cr); }

  // ---------------- hero house ----------------
  const hero = new THREE.Group(); scene.add(hero);
  const gMat = kit.mat(0xb3ab9c, { unique: true, transparent: true }), mMat = kit.mat(0xa9a194, { unique: true, transparent: true }), tMat = kit.mat(0xf1ece1, { unique: true, transparent: true });
  const gWall = kit.box(hero, [HW + 0.4, G1, HW + 0.4], 0, [0, 0, 0], { material: gMat });
  const gFound = kit.box(hero, [HW + 0.8, 6, HW + 0.8], 0, [0, -6, 0], { material: gMat });
  const mWall = kit.box(hero, [HW, G2 - G1, HW], 0, [0, G1, 0], { material: mMat });
  const tWall = kit.box(hero, [HW + 1, G3 - G2, HW + 1], 0, [0, G2, 0], { material: tMat });
  kit.box(hero, [HW + 1.4, 0.35, HW + 1.4], 0x8a6a4a, [0, G2 - 0.2, 0]);
  kit.box(hero, [HW + 0.7, 0.3, HW + 0.7], 0x9b958a, [0, G1 - 0.15, 0]);
  const roofG = new THREE.Group(); hero.add(roofG);
  const roof = L.slabRoof(roofG);
  const chim = kit.box(roofG, [1.2, 4.6, 1.2], 0x9d978c, [2.6, G3 + 0.6, 1.4]); kit.box(roofG, [1.6, 0.3, 1.6], 0x8d8f91, [2.6, G3 + 5.2, 1.4]);
  // windows: face 0 front(+z) 1 right(+x) 2 back(-z) 3 left(-x)
  const glassM = kit.mat(0x6f9cc0, { roughness: 0.25, metalness: 0.1 });
  const winterM = kit.mat(0xffb15a, { unique: true, emissive: 0xff8a2a, emissiveIntensity: 0 });
  const faceXf = (f, half, u, y, o) => { const a = f * Math.PI / 2; return { p: [Math.sin(a) * (half + o) + Math.cos(a) * u, y, Math.cos(a) * (half + o) - Math.sin(a) * u], r: a }; };
  const mkWin = (f, half, u, y, w, h, m) => { const { p, r } = faceXf(f, half, u, y, 0.05); const b = kit.box(hero, [w, h, 0.25], 0, p, { material: m, center: true }); b.rotation.y = r; return b; };
  const gWins = [], gFill = [], slits = [], mWins = [], tWins = [];
  for (const f of [0, 1, 3]) for (const u of (f === 0 ? [-3.2, 3.2] : [-3, 0, 3])) {
    gWins.push(mkWin(f, (HW + 0.4) / 2, u, 2.6, 1.8, 2.2, glassM));
    const fl = mkWin(f, (HW + 0.4) / 2 + 0.06, u, 2.6, 1.9, 2.3, kit.mat(0xa39b8c)); fl.visible = false; gFill.push(fl);
    const sl = mkWin(f, (HW + 0.4) / 2 + 0.12, u, 3.0, 0.28, 1.1, kit.mat(0x2b2723)); sl.visible = false; slits.push(sl);
  }
  for (const f of [0, 1, 2, 3]) for (const u of (f === 2 ? [-3, 3] : [-3, 0, 3])) mWins.push(mkWin(f, HW / 2, u, G1 + 1.8, 1.7, 2.0, glassM));
  for (const f of [0, 1, 2, 3]) for (const u of [-3.6, -1.2, 1.2, 3.6]) tWins.push(mkWin(f, (HW + 1) / 2, u, G2 + 1.7, 1.5, 1.9, glassM));
  // doors
  const doorLoM = kit.mat(0x6b4a2e, { unique: true, emissive: 0xffc04a, emissiveIntensity: 0 });
  const doorHiM = kit.mat(0x6b4a2e, { unique: true, emissive: 0xffc04a, emissiveIntensity: 0 });
  const doorLo = kit.box(hero, [1.8, 2.6, 0.4], 0, [0, 0, (HW + 0.4) / 2 + 0.1], { material: doorLoM }); doorLo.visible = false;
  const studs = []; for (let i = 0; i < 9; i++) { const s = kit.box(hero, [0.14, 0.14, 0.1], 0x2a2a2a, [-0.55 + (i % 3) * 0.55, 0.6 + Math.floor(i / 3) * 0.75, (HW + 0.4) / 2 + 0.34]); s.visible = false; studs.push(s); }
  kit.box(hero, [2.4, 0.4, 0.6], 0x9b958a, [0, 2.6, (HW + 0.4) / 2 + 0.1]);
  const doorHi = kit.box(hero, [1.6, 2.4, 0.4], 0, [0, G1, -HW / 2 - 0.1], { material: doorHiM });
  // balcony (cardak) on the top floor, slides out in S14
  const balc = new THREE.Group(); hero.add(balc);
  const woodM = kit.mat(0x7a5636), woodL = kit.mat(0x9a7048);
  kit.box(balc, [7, 0.3, 2.0], 0, [0, G2 - 0.3, HW / 2 + 1.5], { material: woodM });
  for (let i = 0; i <= 7; i++) kit.box(balc, [0.14, 1.0, 0.14], 0, [-3.4 + i * 0.97, G2, HW / 2 + 2.4], { material: woodL });
  kit.box(balc, [7, 0.16, 0.24], 0, [0, G2 + 1.0, HW / 2 + 2.4], { material: woodL });
  for (const x of [-3.2, 3.2]) { const br = kit.box(balc, [0.25, 0.25, 2.4], 0, [x, G2 - 1.2, HW / 2 + 1.2], { material: woodM }); br.rotation.x = 0.55; }
  const timbers = [];
  for (const f of [0, 1, 2, 3]) for (const u of [-5.2, -2.4, 0, 2.4, 5.2]) { const { p, r } = faceXf(f, (HW + 1) / 2, u, G2 + 1.6, 0.12); const b = kit.box(hero, [0.3, 3.2, 0.2], 0, p, { material: woodM, center: true }); b.rotation.y = r; b.visible = false; timbers.push(b); }
  const curtains = [];
  for (const u of [-3.6, -1.2, 1.2, 3.6]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshStandardMaterial({ color: 0xfaf6ee, side: THREE.DoubleSide, roughness: 1 })); c.position.set(u, G2 + 1.75, (HW + 1) / 2 + 0.35); c.visible = false; hero.add(c); curtains.push(c); }
  // interior: cistern, sacks, goats, bed, fireplace
  const inside = new THREE.Group(); hero.add(inside); inside.visible = false;
  kit.box(inside, [HW, 0.1, HW], 0xcfc6b4, [0, 0, 0]); for (const [w, d, x, z] of [[4.6, 0.3, -2.2, 4.0], [4.6, 0.3, -2.2, 0.0], [0.3, 4.2, -4.4, 2.0], [0.3, 4.2, 0.0, 2.0]]) kit.box(inside, [w, 2.1, d], 0x8e877b, [x, 0, z]);
  const water = kit.box(inside, [4.1, 1, 3.7], 0x4d9fd0, [-2.2, 0.15, 2.0], { roughness: 0.3 });
  for (let i = 0; i < 6; i++) kit.box(inside, [0.9, 0.9, 0.7], 0xc9b48a, [2.0 + (i % 3) * 1.0, Math.floor(i / 3) * 0.9, -3.0 + (i % 2) * 0.3]);
  const inGoats = [L.goat(inside), L.goat(inside, 0x8a6a4a)]; inGoats[0].position.set(2.5, 0, 2.4); inGoats[1].position.set(1.2, 0, 0.6); inGoats[1].rotation.y = 2.2;
  const bed = new THREE.Group(); hero.add(bed); bed.visible = false;
  kit.box(bed, [2.2, 0.5, 3.0], 0x8a6a4a, [1.8, G2, -1.5]); kit.box(bed, [2.0, 0.25, 2.2], 0xc0463a, [1.8, G2 + 0.5, -1.1]); kit.box(bed, [1.6, 0.3, 0.6], 0xffffff, [1.8, G2 + 0.5, -2.6]);
  // roof timbers (x-ray S12)
  const rafters = [], rafM = kit.mat(0x8a5f36, { unique: true, emissive: 0x6a3a10, emissiveIntensity: 0.4 });
  const apex = [0, G3 + ROOF_H - 0.3, 0];
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) rafters.push(kit.rod(hero, [x * (EAVE - 0.4), G3 + 0.1, z * (EAVE - 0.4)], apex, 0.32, 0, { material: rafM }));
  for (const f of [0, 1, 2, 3]) for (const u of [-3, 0, 3]) { const a = f * Math.PI / 2, e = EAVE - 0.5, k = 1 - Math.abs(u) / e; const p0 = [Math.sin(a) * e + Math.cos(a) * u, G3 + 0.1, Math.cos(a) * e - Math.sin(a) * u]; const p1 = [p0[0] * 0.25 * (1 - k) + 0, G3 + ROOF_H * 0.8, p0[2] * 0.25 * (1 - k)]; if (u === 0) { p1[0] = 0; p1[2] = 0; } rafters.push(kit.rod(hero, p0, u === 0 ? apex : [p0[0] * 0.3, G3 + ROOF_H * 0.7, p0[2] * 0.3], 0.24, 0, { material: rafM })); }
  for (const f of [0, 1, 2, 3]) { const a = f * Math.PI / 2, e = EAVE - 0.4; rafters.push(kit.rod(hero, [Math.sin(a) * e + Math.cos(a) * e, G3 + 0.1, Math.cos(a) * e - Math.sin(a) * e], [Math.sin(a) * e - Math.cos(a) * e, G3 + 0.1, Math.cos(a) * e + Math.sin(a) * e], 0.36, 0, { material: rafM })); }
  rafters.forEach(r => (r.visible = false));
  // downpipe and water flow (S8)
  const PX = -5.85, PZ = 5.85;
  kit.box(hero, [0.35, G3, 0.35], 0x6d6a66, [PX, 0, PZ]);
  kit.box(hero, [HW + 1.6, 0.3, 0.4], 0x6d6a66, [0, G3 - 0.15, PZ + 0.1]);
  const flowM = kit.mat(0x7fd3ff, { unique: true, emissive: 0x3aa8e8, emissiveIntensity: 0.8 });
  const flow = []; for (let i = 0; i < 24; i++) { const b = kit.box(hero, [0.32, 0.6, 0.32], 0, [0, 0, 0], { material: flowM, center: true }); b.visible = false; flow.push(b); }
  const flowPath = u => { // pipe top -> ground -> into the cistern
    if (u < 0.65) return V3(PX + 0.35, G3 - 0.2 - (G3 - 0.8) * (u / 0.65), PZ + 0.35);
    const k = (u - 0.65) / 0.35; return V3(lerp(PX + 0.35, -2.2, k), 0.8 + 1.4 * k, lerp(PZ + 0.35, 2.0, k));
  };
  // wind streaks + thief (S2)
  const streaks = []; for (let i = 0; i < 22; i++) { const b = kit.box(scene, [2.4, 0.07, 0.07], 0xffffff, [0, 0, 0], { center: true }); b.visible = false; streaks.push(b); }
  const thief = kit.person(scene, [0, 0, 0], 1); thief.visible = false;
  kit.box(thief, [0.5, 0.12, 0.5], 0x2a2a2a, [0, 1.68, 0]); kit.box(thief, [0.55, 0.55, 0.4], 0xc9b48a, [-0.1, 0.9, -0.35]);
  // goats and visitors for the two doors (S6)
  const doorGoats = [L.goat(scene), L.goat(scene, 0x8a6a4a), L.goat(scene, 0xd8d0c0)]; doorGoats.forEach(g => (g.visible = false));
  const upPeople = [kit.person(scene, [0, 0, 0]), kit.person(scene, [0, 0, 0]), kit.person(scene, [0, 0, 0])]; upPeople.forEach(p => (p.visible = false));
  // floor marker (S5)
  const markM = kit.mat(0xff7a1a, { unique: true, emissive: 0xff6a00, emissiveIntensity: 0.8 });
  const mark = kit.rod(scene, [7.5, 0.2, 13.5], [7.5, 5.2, 13.5], 0.22, 0, { material: markM }); mark.visible = false;
  const tickLo = kit.box(scene, [0.2, 0.2, 30], 0, [7.6, 0.15, 0], { material: markM, center: true }); tickLo.visible = false;
  const tickHi = kit.box(scene, [0.2, 0.2, 30], 0, [7.6, 5.15, 0], { material: markM, center: true }); tickHi.visible = false;
  // rain and snow
  const rain = L.precip(scene, [0, -2, 2], [44, 40, 44], 2200, { speed: 46 });
  const snow = L.precip(scene, [-2, 0, 3], [30, 22, 16], 900, { snow: true, speed: 2.2 });

  // ---------------- Gus ----------------
  const gusRig = new THREE.Group(); scene.add(gusRig); gusRig.visible = false;
  const gus = kit.pigeon(gusRig, 0.8);
  const gWings = []; gus.children.forEach(o => { if (o.isGroup && o.userData.side) gWings.push(o); });
  const RA = roof.a, roofPt = (u, s) => V3(u, G3 + s * Math.sin(RA) + 0.2, EAVE - s * Math.cos(RA));
  const GG = roofPt(-2.2, 1.5);                   // gag perch on the front roof face
  const tug = (() => { let best = 0, bd = 1e9; roof.slabs.forEach((o, i) => { if (o.f !== 0) return; const d = Math.hypot(o.u + 2.2, o.sc - 2.9); if (d < bd) { bd = d; best = i; } }); return best; })();
  const GF = V3(1.6, G2 + 1.17, HW / 2 + 2.4);   // final perch: balcony rail

  // ---------------- labels ----------------
  const lab = (txt, h, opt) => { const l = kit.label(scene, txt, [0, 0, 0], h, opt); l.visible = false; return l; };
  const lFort = lab('FORTRESS FLOOR', 1.7), lStore = lab('FOOD · GOATS · WATER', 1.5), lFloor = lab('ONE FLOOR HIGHER', 1.6), lDoors = lab('TWO FRONT DOORS', 1.6);
  const lRiver = lab('RIVER: WAY DOWN THERE', 1.5), lRain = lab('ROOF → CISTERN', 1.7), lSlab = lab('STONE SLABS', 1.8);
  const l280 = lab('280 KG / M²', 2.4), l28 = lab('28 TONNES', 2.4), lSmall = lab('SMALL ON TOP', 1.5), lBig = lab('BIG AT THE BOTTOM', 1.5);
  const lWinter = lab('WINTER FLOOR', 1.8, { color: '#ffd8a8' }), lSummer = lab('SUMMER FLOOR', 1.8, { color: '#d8f0ff' });
  const lCastle = lab('CASTLE', 1.7), lWH = lab('WORLD HERITAGE', 1.9);
  const title = lab('GJIROKASTËR', 2.0), sub = lab('Albania', 1.3);
  const bub = kit.bubble(scene, 'Nope.', [0, 0, 0], 0.75); bub.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.6); nextB.visible = false;
  const ASP = 9 / 16;
  const pin = (o, nx, ny, d = 20) => {
    const vf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / ASP);
    const hy = d * Math.tan(vf / 2), hx = hy * ASP;
    camera.updateMatrixWorld();
    const r = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 0), u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1), f = V3(0, 0, 0); camera.getWorldDirection(f);
    o.position.copy(camera.position).addScaledVector(f, d).addScaledVector(r, nx * hx).addScaledVector(u, ny * hy);
  };
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, 0.45, ease.back)); };
  const pinPop = (o, t, a, b, ny, nx = 0) => { showPop(o, t, a, b); if (o.visible) pin(o, nx, ny); };

  // ---------------- timeline ----------------
  const slabT = i => { const o = roof.slabs[i]; return T0(9) + 0.25 + o.r * 0.42 + o.f * 0.06 + o.jit * 0.18; };
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    // hero: absent in the hook, rises in S1
    hero.visible = t >= T0(1);
    const rise = prog(t, T0(1) + 0.1, 1.6, ease.out);
    hero.scale.set(1, Math.max(0.01, rise), 1);
    // S1 windows pop on every floor
    const winPop = (arr, t0) => arr.forEach((w, i) => { const k = t < T0(2) ? prog(t, t0 + i * 0.07, 0.35, ease.back) : 1; w.scale.setScalar(Math.max(0.01, k)); });
    winPop(tWins, T0(1) + 1.3); winPop(mWins, T0(1) + 1.5);
    // S2 wind + thief
    const s2 = t >= T0(2) && t < T0(3);
    streaks.forEach((b, i) => { b.visible = s2; if (!s2) return; const ph = ((t - T0(2)) * 0.9 + hash(i, 3)) % 1; const tx = (i % 2 ? -3.2 : 3.2), ty = 1.8 + hash(i, 4) * 1.8;
      b.position.set(tx + 16 * (1 - ph) + (hash(i, 5) - 0.5) * 2, ty + Math.sin(ph * 9 + i) * 0.3, 5.4 + 13 * (1 - ph)); b.rotation.y = Math.atan2(13, 16); b.scale.x = 0.4 + 0.6 * (1 - ph); });
    thief.visible = s2;
    if (s2) { const k = prog(t, T0(2) + 0.3, 3.0, ease.linear); thief.position.set(lerp(11, 4.6, k), Math.abs(Math.sin(t * 9)) * 0.06, lerp(10.5, 6.2, k)); thief.rotation.y = -0.9; thief.scale.set(1, 0.82, 1); }
    // S3 fortress
    const fK = t < T0(3) ? 0 : 1;
    gWins.forEach((w, i) => { const k = 1 - prog(t, T0(3) + 0.1 + i * 0.05, 0.4); w.visible = k > 0.01; w.scale.setScalar(Math.max(0.01, k)); });
    gFill.forEach((w, i) => { const k = prog(t, T0(3) + 0.35 + i * 0.06, 0.4, ease.back); w.visible = k > 0.01; w.scale.setScalar(Math.max(0.01, k)); });
    slits.forEach((w, i) => { const k = prog(t, T0(3) + 1.2 + i * 0.05, 0.35, ease.back); w.visible = k > 0.01; w.scale.setScalar(Math.max(0.01, k)); });
    { const k = prog(t, T0(3) + 2.0, 0.45, ease.back); doorLo.visible = k > 0.01; doorLo.scale.setScalar(Math.max(0.01, k)); studs.forEach(s => (s.visible = k > 0.9)); }
    { const k = prog(t, T0(3) + 0.3, 1.5, ease.out) * fK; gWall.scale.set(1 + 0.05 * k, 1, 1 + 0.05 * k); }
    pinPop(lFort, t, T0(3) + 1.0, T0(4), 0.6);
    // x-ray of the ground floor: S4 and S8
    const xg = Math.max(t >= T0(4) && t < T0(5) ? prog(t, T0(4), 0.4) * (1 - prog(t, T0(5) - 0.3, 0.3)) : 0, t >= T0(8) && t < T0(9) ? prog(t, T0(8) + 0.2, 0.5) * (1 - prog(t, T0(9) - 0.3, 0.3)) : 0);
    gMat.opacity = 1 - 0.78 * xg; gMat.depthWrite = xg < 0.5; inside.visible = xg > 0.02;
    gFill.concat(slits, gWins, [doorLo], studs).forEach(o => { if (xg > 0.5) o.visible = false; });
    const lvl = t < T0(8) ? 0.25 + 1.6 * prog(t, T0(4) + 0.6, 2.5) : 0.4 + 1.8 * prog(t, T0(8) + 0.8, 2.8);
    water.scale.y = Math.max(0.05, lvl); water.position.y = 0.15 + lvl / 2;
    inGoats.forEach((g, i) => { g.userData.walk(t * (i ? 0.5 : 0.8)); g.rotation.y = (i ? 2.2 : 0) + Math.sin(t * 0.8 + i) * 0.5; });
    pinPop(lStore, t, T0(4) + 0.8, T0(5), 0.6);
    // S5 one floor higher
    const s5 = t >= T0(5) && t < T0(6);
    kit.growRod(mark, s5 ? prog(t, T0(5) + 1.0, 1.0, ease.out) : 0);
    tickLo.visible = tickHi.visible = s5 && t > T0(5) + 0.6;
    markM.emissiveIntensity = 0.6 + 0.6 * Math.max(0, Math.sin(t * 6));
    pinPop(lFloor, t, T0(5) + 1.6, T0(6), 0.6);
    // S6 two doors: dust as the house digs in, goats below, people above
    const glow = t >= T0(6) && t < T0(7) ? 0.4 + 0.6 * Math.max(0, Math.sin((t - T0(6)) * 6)) : 0;
    doorLoM.emissiveIntensity = glow; doorHiM.emissiveIntensity = glow;
    const s6 = t >= T0(6) && t < T0(7);
    doorGoats.forEach((g, i) => { const k = prog(t, T0(6) + 0.6 + i * 0.6, 2.4, ease.linear); g.visible = s6 && k < 0.98; if (!g.visible) return;
      const a = V3(-9 - i * 1.6, 0, 9.4 - (i % 2) * 0.9), b = V3(0, 0, 5.4); g.position.copy(a.lerp(b, k)); g.rotation.y = -Math.atan2(5.4 - (9.4 - (i % 2) * 0.9), 9 + i * 1.6); g.userData.walk(t + i); });
    upPeople.forEach((p, i) => { const k = prog(t, T0(6) + 0.9 + i * 0.6, 2.4, ease.linear); p.visible = s6 && k < 0.98; if (!p.visible) return;
      p.position.copy(V3(8 + i * 1.5, LANE(), -9.5 + (i % 2) * 0.8).lerp(V3(0, G1, -5.4), k)); p.position.y = G1 + Math.abs(Math.sin(t * 7 + i)) * 0.07; });
    pinPop(lDoors, t, T0(6) + 0.8, T0(7), 0.6);
    // S7 river
    pinPop(lRiver, t, T0(7) + 1.2, T0(8), 0.62);
    // S8 rain into the cistern
    rain.update(t, t >= T0(8) && t < T0(9));
    flow.forEach((b, i) => { const on8 = t >= T0(8) + 0.5 && t < T0(9); b.visible = on8; if (!on8) return; const u = ((t - T0(8)) * 0.55 + i / flow.length) % 1; b.position.copy(flowPath(u)); });
    pinPop(lRain, t, T0(8) + 1.0, T0(9), 0.6);
    // S9 slabs laid row by row (big at the eaves, small at the top); S11 roof presses; S12 sort pulse
    const press = t >= T0(11) ? Math.sin(Math.min(1, (t - T0(11) - 0.9) / 0.5) * Math.PI) * (t > T0(11) + 0.9 ? 1 : 0) : 0;
    roofG.position.y = -0.35 * Math.max(0, press);
    for (let i = 0; i < roof.n; i++) {
      const o = roof.slabs[i];
      let k = 1, lift = 0, sz = 1;
      if (t >= T0(9) && t < T0(10)) { const ts = slabT(i); k = prog(t, ts, 0.3, ease.out); lift = 4 * (1 - prog(t, ts, 0.45, ease.out)); }
      if (t >= T0(12) && t < T0(13)) sz = 1 + 0.3 * Math.max(0, Math.sin(clamp((t - T0(12) - 0.8 - o.r * 0.28) / 0.6) * Math.PI));
      if (t >= T0(15) && t < T0(16) && i === tug) lift = 0.03 * Math.sin(t * 40) * (t > T0(15) + 1.2 && t < T0(15) + 3.0 ? 1 : 0);
      roof.set(i, k, lift, sz);
    }
    roof.dirty();
    pinPop(lSlab, t, T0(9) + 1.2, T0(10), 0.6);
    pinPop(l280, t, (at(/^280/) ?? T0(10) + 1.4) - 0.1, T0(11), 0.6);
    pinPop(l28, t, (at(/^28$/) ?? T0(11) + 1.2) - 0.1, T0(12), 0.6);
    const xt = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.3, 0.5) * (1 - prog(t, T0(12) - 0.3, 0.3)) : 0;
    tMat.opacity = 1 - 0.75 * xt; tMat.depthWrite = xt < 0.5; bed.visible = xt > 0.05;
    if (t >= T0(11) + 0.9 && t < T0(11) + 1.0 && !fx.did11) fx.did11 = 1;
    // S12 roof x-ray, timbers grow
    const xr = t >= T0(12) && t < T0(13) ? prog(t, T0(12), 0.4) * (1 - prog(t, T0(13) - 0.3, 0.3)) : 0;
    roof.mesh.material.opacity = 1 - 0.6 * xr; roof.mesh.material.depthWrite = xr < 0.5; roof.core.visible = xr < 0.3;
    rafters.forEach((r, i) => kit.growRod(r, t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 0.2 + i * 0.06, 0.5, ease.out) : 0));
    pinPop(lSmall, t, T0(12) + 1.6, T0(13), 0.66); pinPop(lBig, t, T0(12) + 0.9, T0(13), 0.34);
    // S13 winter floor
    const wk = prog(t, T0(13) + 0.3, 0.8);
    mWins.forEach((w, i) => { const k = t >= T0(13) ? 1 - 0.55 * prog(t, T0(13) + 0.2 + i * 0.04, 0.5) : 1; w.scale.set(k, k, 1); w.material = t >= T0(13) + 0.6 ? winterM : glassM; });
    winterM.emissiveIntensity = (0.8 + 0.3 * Math.sin(t * 9) * Math.sin(t * 5.3)) * wk;
    snow.update(t, t >= T0(13) && t < T0(14));
    pinPop(lWinter, t, T0(13) + 0.8, T0(14), 0.62);
    // S14 summer floor: timber, bigger windows, balcony, curtains
    const sk = t >= T0(14) ? 1 : 0;
    timbers.forEach((b, i) => { const k = prog(t, T0(14) + 0.2 + i * 0.03, 0.35, ease.back); b.visible = k > 0.01; b.scale.set(1, Math.max(0.01, k), 1); });
    tWins.forEach(w => { if (t >= T0(14)) { const k = 1 + 0.25 * prog(t, T0(14) + 0.5, 0.5, ease.back); w.scale.set(k, k, 1); } });
    { const k = prog(t, T0(14) + 0.8, 0.8, ease.out); balc.visible = k > 0.01; balc.position.z = -2.4 * (1 - k); balc.scale.set(1, 1, Math.max(0.01, k)); }
    curtains.forEach((c, i) => { c.visible = (t >= T0(14) + 1.2 && t < T0(15)) || t >= T0(18); c.rotation.x = -0.35 - 0.3 * Math.sin(t * 5 + i * 1.3); c.position.z = (HW + 1) / 2 + 0.35 + 0.25 * Math.max(0, Math.sin(t * 5 + i)); });
    pinPop(lSummer, t, T0(14) + 0.6, T0(15), 0.62);
    // S16 town wave + castle + heritage
    for (let i = 0; i < town.n; i++) town.set(i, t >= T0(16) && t < T0(17) ? prog(t, T0(16) + 0.1 + hDelay[i], 0.5, ease.back) : 1);
    town.dirty();
    const hT = at(/^heritage/i) ?? T0(16) + 3.6;
    pinPop(lCastle, t, (at(/^castle/i) ?? T0(16) + 1.6) - 0.1, hT - 0.4, 0.6);
    pinPop(lWH, t, hT - 0.4, T0(17), 0.6);
    // S17 titles
    pinPop(title, t, T0(17) + 0.4, T0(18), 0.64); pinPop(sub, t, T0(17) + 0.9, T0(18), 0.4);

    // Gus: S15 gag on the roof, S18 final on the balcony rail
    let gOn = false; gus.rotation.set(0, 0, 0); gus.position.set(0, 0, 0);
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const u = t - T0(15);
      const land = prog(t, T0(15), 0.9, ease.out);
      gusRig.position.set(GG.x - (1 - land) * 6, GG.y + (1 - land) * 4, GG.z + (1 - land) * 4);
      gusRig.rotation.set(0, Math.PI / 2, 0);
      gus.userData.flap(t, land < 0.98);
      if (u > 1.0 && u < 3.1) { const tg = Math.max(0, Math.sin((u - 1.0) * 7)); gus.rotation.z = 0.12 + 0.32 * tg; gus.position.x = -0.12 * tg; gWings.forEach(w => (w.rotation.x = (0.3 + 0.7 * tg + 0.5 * Math.sin(t * 26)) * w.userData.side)); }
      if (u >= 3.1) { const k = prog(t, T0(15) + 3.1, 0.35, ease.out); gus.rotation.z = -0.25 * k + 0.1 * Math.sin(t * 3) * k; gus.position.x = -0.35 * k; }
      showPop(bub, t, T0(15) + 3.1, T0(16)); if (bub.visible) bub.position.set(GG.x + 0.35, GG.y + 1.75, GG.z + 0.5);
    } else bub.visible = false;
    if (t >= T0(18) - 0.02) {
      gOn = true; gusRig.rotation.set(0, -0.3 + Math.sin(t * 2.1) * 0.08, 0);
      gusRig.position.set(GF.x, GF.y + Math.abs(Math.sin(t * 4)) * 0.03, GF.z);
      gWings.forEach(w => (w.rotation.x = (0.2 + 0.45 * Math.max(0, Math.sin(t * 7))) * w.userData.side)); gus.rotation.z = 0.06 * Math.sin(t * 6);
      nextB.position.set(GF.x + 0.9, GF.y + 1.35, GF.z + 0.3); showPop(nextB, t, T0(18) + 0.5, 1e9);
    }
    gusRig.visible = gOn;
  });
  function LANE() { return L.LANE_UP; }
  // smoke from the chimney in winter, dust when the house digs in, dust when the door lands
  for (let k = 0; k < 9; k++) fx.add(T0(13) + 0.6 + k * 0.38, V3(2.6, G3 + 5.6, 1.4), 0.9, { rise: 2.4, life: 2.2, color: 0xe8e4dc, n: 2, spread: 0.3 });
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; fx.add(T0(6) + 0.1 + k * 0.05, V3(Math.cos(a) * 7, 0.5, Math.sin(a) * 7), 2.2, { rise: 1.5, life: 1.8 }); }
  for (let k = 0; k < 6; k++) fx.add(T0(3) + 0.4 + k * 0.08, V3(-4 + k * 1.6, 2.4, 6), 1.2, { rise: 1, life: 1.2 });
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; fx.add(T0(11) + 1.0, V3(Math.cos(a) * 6.6, G3, Math.sin(a) * 6.6), 1.0, { rise: 0.8, life: 1.3, n: 2 }); }

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6, u = clamp((t - s.t0) / (t1 - s.t0));
      const { pos, look } = s.fn(t, u); camera.position.set(...pos); camera.lookAt(V3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn, fov = 55) => dir.add({ t0, fn, fov, from: { pos: [0, 0, 1], look: [0, 0, 0] }, to: { pos: [0, 0, 1], look: [0, 0, 0] }, push: 0, drift: 0 });
  // S0 hook: fast run up the stepped street between the towers, ending on the empty cliff spot
  dir.follow(0, (t, u) => { const k = ease.cruise(u), z = lerp(128, 50, k), x = 0.8 * Math.sin(u * 3); const zl = z - 26; return { pos: [x, height(0, z) + 3.2 + 6 * k * k, z], look: [0, height(0, zl) + 3.5 + 4 * k, zl] }; }, 64);
  // S1 naive house rises
  dir.add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 30, radius2: 24, height: 7, height2: 9, a0: 0.75, a1: 0.35, lookY: 6 }, push: 0, drift: 0 });
  // S2 low windows: wind + thief
  dir.add({ t0: T0(2), from: { pos: [12, 2.4, 19], look: [1, 2.6, 5] }, to: { pos: [7, 2.2, 13.5], look: [0, 2.6, 5] }, push: 0, drift: 0 });
  // S3-S4 fortress then x-ray inside
  dir.add({ t0: T0(3), from: { pos: [-11, 4, 20], look: [0, 3, 4] }, to: { pos: [-5.5, 4.6, 10.5], look: [-0.5, 1.4, 1] }, push: 0, drift: 0.3 });
  // S5 side view: two lanes, one floor apart
  dir.add({ t0: T0(5), from: { pos: [27, 10, 12], look: [0, 4.5, 0] }, to: { pos: [15, 5.5, 1], look: [0, 4.0, 0] }, push: 0, drift: 0.35 });
  // S6 other side, goats below, people above
  dir.add({ t0: T0(6), from: { pos: [-24, 10, 10], look: [0, 3.5, 0] }, to: { pos: [-15, 6.5, -2], look: [0, 3.5, 0] }, push: 0, drift: 0.3 });
  // S7 rise and look down to the far river
  dir.add({ t0: T0(7), from: { pos: [10, 15, 22], look: [0, 4, 4] }, to: { pos: [30, 42, 52], look: [0, -50, 170] }, ease: ease.inOut, push: 0, drift: 0 });
  // S8 rain into the cistern
  dir.add({ t0: T0(8), from: { pos: [-18, 9, 17], look: [-1.5, 4, 1] }, to: { pos: [-12, 6.5, 13], look: [-1.5, 3, 1] }, push: 0, drift: 0 });
  // S9 slabs laid: high orbit over the roof
  dir.add({ t0: T0(9), orbit: { center: [0, G3, 0], radius: 19, radius2: 15, height: 9, height2: 7, a0: 1.2, a1: 2.1, lookY: 1.2 }, push: 0, drift: 0 });
  // S10-S11 the weight
  dir.add({ t0: T0(10), from: { pos: [12, 17, 16], look: [0, 11, 0] }, to: { pos: [12, 11.5, 12], look: [0, 10.5, 0] }, push: 0, drift: 0.35 });
  // S12 x-ray timbers
  dir.add({ t0: T0(12), from: { pos: [-13, 17, 12], look: [0, 12.5, 0] }, to: { pos: [-8, 14, 7], look: [0, 12.8, 0] }, push: 0, drift: 0.4 });
  // S13-S14 winter floor up to the summer floor
  dir.add({ t0: T0(13), from: { pos: [-7, 4.0, 14], look: [0, 6.4, 5] }, to: { pos: [-1, 12.5, 15], look: [0, 10, 5] }, ease: ease.linear, push: 0, drift: 0.5 });
  // S15 Gus vs the slab
  dir.follow(T0(15), (t, u) => { const th = lerp(0.15, 1.05, ease.cruise(u)), r = lerp(5.0, 3.9, u); return { pos: [GG.x + Math.cos(th) * r, GG.y + 1.2 - 0.2 * u, GG.z + Math.sin(th) * r * 0.8], look: [GG.x, GG.y + 1.0, GG.z - 0.3] }; }, 55);
  // S16 grand orbit: houses pop up the hill, castle on top
  dir.add({ t0: T0(16), orbit: { center: [0, 10, -10], radius: 210, radius2: 160, height: 75, height2: 55, a0: 0.5, a1: -0.15, lookY: 8 }, push: 0, drift: 0 });
  // S17 golden hero
  dir.add({ t0: T0(17), from: { pos: [24, 1.2, 34], look: [0, 9, -2] }, to: { pos: [13, 4, 20], look: [0, 10.5, -2] }, push: 0, drift: 0.3 });
  // S18 Gus on the balcony rail, camera moving in alongside
  dir.add({ t0: T0(18), from: { pos: [GF.x + 4.4, GF.y + 2.2, GF.z + 5.6], look: [GF.x - 0.2, GF.y + 1.9, GF.z] }, to: { pos: [GF.x + 2.6, GF.y + 1.85, GF.z + 4.6], look: [GF.x - 0.2, GF.y + 1.8, GF.z] }, ease: ease.linear, push: 0, drift: 0.9 });
  dir.punch([T0(2) + 0.2, T0(3) + 2.0, T0(5) + 1.6, T0(6) + 0.8, at(/^280/), at(/^28$/), T0(12) + 0.9, T0(15) + 3.1, at(/^castle/i), at(/^heritage/i), T0(17) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 1.6, type: 'thud' }, { t: T0(3) + 2.2, type: 'thud' }, { t: T0(11) + 1.0, type: 'thud' }, { t: T0(15) + 3.0, type: 'thud' });
  for (let r = 0; r < roof.R; r++) sfx.push({ t: T0(9) + 0.25 + r * 0.42 + 0.3, type: 'thud' });
  [T0(3) + 1.0, T0(4) + 0.8, T0(5) + 1.6, T0(6) + 0.8, T0(7) + 1.2, T0(8) + 1.0, T0(9) + 1.2, (at(/^280/) ?? T0(10)) - 0.1, (at(/^28$/) ?? T0(11)) - 0.1, T0(12) + 0.9, T0(13) + 0.8, T0(14) + 0.6, T0(15) + 3.1, (at(/^castle/i) ?? T0(16)) - 0.1, T0(17) + 0.4, T0(18) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: (at(/^heritage/i) ?? T0(16) + 3.6) - 0.4, type: 'ding' }, { t: T0(8) + 2.5, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`gjirokaster: ${town.n} town houses, ${roof.n} roof slabs`);
  if (DEBUG) {
    const realCam = camera.clone();
    window.gusBox = () => { realCam.copy(camera); realCam.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / ASP)); realCam.aspect = ASP; realCam.updateProjectionMatrix(); realCam.updateMatrixWorld();
      const b = new THREE.Box3().setFromObject(gus); const pts = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(V3(x, y, z).project(realCam));
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return { w: +((Math.max(...xs) - Math.min(...xs)) / 2).toFixed(3), cy: +((1 - (Math.max(...ys) + Math.min(...ys)) / 2) / 2).toFixed(3), top: +((1 - Math.max(...ys)) / 2).toFixed(3), bot: +((1 - Math.min(...ys)) / 2).toFixed(3) }; };
    const upd = updaters.slice(); updaters.length = 0;
    updaters.push(t => { upd.forEach(f => f(t)); if (t >= T0(18)) { dir.apply(t); console.error('GUS ' + t.toFixed(2) + ' ' + JSON.stringify(window.gusBox())); } });
  }
  return { director: dir, update: t => { dir.apply(t); updaters.forEach(f => f(t)); }, sfx };
}
