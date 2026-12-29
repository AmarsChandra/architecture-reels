// Sacro Bosco, Bomarzo: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. A wooded valley floor around the origin; the ogre head faces +z at the back (z = -20), the elephant
// (west), tortoise (east) and sea monster (front) sit where their boulders lay; the leaning house is north-east.
// The hook flies in low from +z through the oak wood. Bomarzo village sits on a ridge far behind (-z).
import { withFollow, placeHud, checkLabels, terrain, inst, setInst, blob, elephant, tortoise, seaMonster, ogreHead, oakEntries } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const W = words || [];
  const wordIn = (i, re) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s <= T1(i)) || {}).s;
  const wb = (i, re, f) => (wordIn(i, re) ?? (T0(i) + f)) - 0.05;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  scene.fog.near = 120; scene.fog.far = 700;
  camera.near = 0.1; camera.far = 3000; camera.updateProjectionMatrix();
  const rP = rng(31);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const ico = new THREE.IcosahedronGeometry(1, 0);
  const white = kit.mat(0xffffff);
  const M = {
    stone: kit.mat(0x9a9384), dark: kit.mat(0x7f786b), light: kit.mat(0xb3ab98), moss: kit.mat(0x6f8a45),
    eye: kit.mat(0x2c2a26), cave: kit.mat(0x2a2622), tooth: kit.mat(0xcfc6b0), floor: kit.mat(0x5a544b),
  };

  // positions
  const OG = V3(0, 0, -20), ELE = V3(-12, 0, -6), TOR = V3(11, 0, -5), SEA = V3(-2, 0, 9), HOU = V3(21, 0, -23);
  const GEND = V3(3.4, 0.55, -11.4);

  // ======================= land =======================
  const Hf = (x, z) => {
    const ax = Math.max(0, Math.abs(x) - 42), bz = Math.max(0, -z - 48);
    return ax * 0.32 + bz * 0.28 + Math.sin(x * 0.11) * Math.cos(z * 0.09) * 0.35 * clamp((ax + bz) / 10 + 0.3);
  };
  terrain(scene, [-260, -260, 260, 260], 4, Hf, (c, y, steep) => c.set(steep > 0.6 ? 0x6f7f4a : 0x5f7d3c));
  const far = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), kit.mat(0x5d7a3c)); far.rotation.x = -Math.PI / 2; far.position.y = -0.3; scene.add(far);
  // village on the ridge behind
  const ridge = new THREE.Mesh(new THREE.ConeGeometry(160, 70, 12, 2), kit.mat(0x5f7a40)); ridge.position.set(-40, 20, -260); ridge.scale.set(1.6, 1, 0.8); scene.add(ridge);
  const vill = [];
  for (let n = 0; n < 70; n++) { const x = -90 + rP() * 100, z = -230 + rP() * 40; const h = 4 + rP() * 6; vill.push({ p: [x, 50 + (1 - Math.abs(x + 40) / 60) * 4 + h / 2, z], s: [5 + rP() * 4, h, 5 + rP() * 4], c: [0xd8c3a0, 0xc9a983, 0xe0d2b6, 0xb99a77][n % 4] }); }
  inst(scene, white, vill, unitBox, false);
  kit.box(scene, [30, 22, 18], 0xcbb08a, [-38, 52, -222]);        // the castle block
  kit.box(scene, [8, 34, 8], 0xbfa27c, [-22, 52, -222]);           // its tower
  // forest floor detail: leaf litter, ferns, rocks
  const litL = [], fernL = [], rockL = [];
  for (let n = 0; n < 14000; n++) {
    const x = -70 + rP() * 140, z = -60 + rP() * 210;
    litL.push({ p: [x, Hf(x, z) + 0.03, z], s: [0.18 + rP() * 0.25, 0.04, 0.12 + rP() * 0.2], r: rP() * 3, c: [0x8a6a3a, 0xa8833f, 0x6e5a32, 0x7f8f45, 0xb59a5a][Math.floor(rP() * 5)] });
  }
  const fernGeo = new THREE.ConeGeometry(0.5, 1, 5); fernGeo.translate(0, 0.5, 0);
  for (let n = 0; n < 6000; n++) {
    const x = -80 + rP() * 160, z = -60 + rP() * 220;
    if (Math.abs(x) < 17 && z > -14 && z < 15) continue;          // parterre / clearing
    if (Math.abs(x) < 2.2 && z > 15) continue;                     // hook corridor
    if (x > HOU.x - 12 && x < HOU.x - 1 && z > HOU.z + 1 && z < HOU.z + 7) continue;   // Gus gag path
    fernL.push({ p: [x, Hf(x, z), z], s: [0.8 + rP() * 0.9, 0.5 + rP() * 0.7, 0.8 + rP() * 0.9], r: rP() * 3, c: [0x4f7f35, 0x6a9a45, 0x3f6f2c, 0x86ad55][Math.floor(rP() * 4)] });
  }
  for (let n = 0; n < 1800; n++) {
    const x = -70 + rP() * 140, z = -60 + rP() * 210;
    if (Math.abs(x) < 1.6 && z > 15) continue;
    if (x > HOU.x - 12 && x < HOU.x - 1 && z > HOU.z + 1 && z < HOU.z + 7) continue;
    const s = 0.12 + Math.pow(rP(), 3) * 0.9;
    rockL.push({ p: [x, Hf(x, z) + s * 0.3, z], s: [s * 1.3, s * 0.8, s], r: rP() * 3, c: [0x9a9384, 0x857e70, 0xaaa290][Math.floor(rP() * 3)] });
  }
  inst(scene, kit.mat(0xffffff), litL, ico, false);
  inst(scene, kit.mat(0xffffff), fernL, fernGeo, false);
  inst(scene, kit.mat(0xffffff), rockL, ico, true);
  // oaks: dense wood, kept off the clearing, the sculptures and the hook corridor
  const trees = { trunks: [], crowns: [] };
  const keepOut = [[OG.x, OG.z, 10], [ELE.x, ELE.z, 9], [TOR.x, TOR.z, 8], [SEA.x, SEA.z, 9], [HOU.x, HOU.z, 11], [GEND.x, GEND.z + 4, 7]];
  const okTree = (x, z) => !(Math.abs(x) < 19 && z > -15 && z < 17) && !keepOut.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) && !(Math.abs(x) < 3.2 && z > 15);
  for (let z = 18; z < 150; z += 5.5) for (const s of [-1, 1]) { const x = s * (3.6 + rP() * 2.4) + (z % 11 < 5.5 ? 0.6 : -0.6); oakEntries(trees, [x, z], 0.9 + rP() * 0.35, rP); }   // corridor walls
  for (let n = 0; n < 900; n++) { const x = -90 + rP() * 180, z = -70 + rP() * 230; if (!okTree(x, z)) continue; oakEntries(trees, [x, z], 0.85 + rP() * 0.6, rP); }
  trees.trunks.forEach(t => { t.p[1] += Hf(t.p[0], t.p[2]); }); trees.crowns.forEach(t => { t.p[1] += Hf(t.p[0], t.p[2]); });
  const trunkGeo = new THREE.CylinderGeometry(0.8, 1.1, 1, 6);
  inst(scene, kit.mat(0x6b5236), trees.trunks, trunkGeo, true);
  const crowns = inst(scene, kit.mat(0xffffff), trees.crowns, ico, true);
  // falling leaves near the camera paths
  const leafL = []; for (let n = 0; n < 500; n++) leafL.push({ x: -25 + rP() * 50, z: -30 + rP() * 170, ph: rP() * 10, sp: 0.6 + rP() * 0.6, p: [0, 0, 0], s: [0.16, 0.03, 0.12], c: [0xc9a23f, 0x9fbf50, 0xd98b3a][n % 3] });
  const leaves = inst(scene, kit.mat(0xffffff), leafL, unitBox, false); leaves.frustumCulled = false;
  on(t => { leafL.forEach((l, i) => { const y = 7 - ((t * l.sp + l.ph) % 7); setInst(leaves, i, [l.x + Math.sin(t * 1.3 + l.ph) * 0.8, y, l.z + Math.cos(t + l.ph) * 0.5], l.s, t * 2 + l.ph, t * 3 + l.ph); }); leaves.instanceMatrix.needsUpdate = true; });
  // birds circling
  const birds = []; for (let n = 0; n < 10; n++) { const g = new THREE.Group(); scene.add(g); const wl = kit.box(g, [0.15, 0.03, 0.9], 0x333333, [0, 0, 0], { center: true }); kit.box(g, [0.35, 0.12, 0.12], 0x333333, [0, 0, 0], { center: true }); birds.push({ g, wl, a: rP() * 6.28, r: 14 + rP() * 22, y: 11 + rP() * 8, v: 0.25 + rP() * 0.2, cz: -5 + rP() * 30 }); }
  on(t => birds.forEach(b => { const a = b.a + b.v * t; b.g.position.set(Math.cos(a) * b.r, b.y + Math.sin(t * 2 + b.a) * 0.6, b.cz + Math.sin(a) * b.r); b.g.rotation.y = -a; b.wl.rotation.x = Math.sin(t * 12 + b.a) * 0.5; }));
  // clouds
  const clouds = [], rCl = rng(15);
  for (let n = 0; n < 18; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(22 + rCl() * 16, 1), kit.mat(0xffffff, { roughness: 1 })); m.position.set(k * 30 - 60, rCl() * 8, rCl() * 25); g.add(m); } g.scale.set(1, 0.38, 1);
    clouds.push({ g, a: rCl() * 6.28, r: 500 + rCl() * 250, y: 170 + rCl() * 70, v: 0.012 + rCl() * 0.01 });
  }
  on(t => clouds.forEach(c => { const a = c.a + c.v * t; c.g.position.set(Math.cos(a) * c.r, c.y, Math.sin(a) * c.r); c.g.rotation.y = -a; }));

  // ======================= boulders (raw) and the sculptures inside them =======================
  const place = (g, P, ry) => { g.position.copy(P); g.rotation.y = ry; scene.add(g); return g; };
  const rawMat = kit.mat(0x8f897b);
  const mkBoulder = (P, sc, ry) => { const g = new THREE.Group(); place(g, P, ry); const core = blob(kit, g, [0, sc[1] * 0.82, 0], sc, rawMat); for (let k = 0; k < 5; k++) blob(kit, g, [(rP() - 0.5) * sc[0], sc[1] * (0.3 + rP() * 0.9), (rP() - 0.5) * sc[2]], [sc[0] * 0.35, sc[1] * 0.35, sc[2] * 0.35], k % 2 ? M.moss : rawMat, 0); return g; };
  const rawE = mkBoulder(ELE, [4.6, 3.3, 2.9], -0.4), rawT = mkBoulder(TOR, [3.4, 2.4, 3.2], Math.PI + 0.5), rawS = mkBoulder(SEA, [5.2, 1.7, 2.7], -0.3), rawO = mkBoulder(OG.clone().add(V3(0, 0, -1.2)), [5.4, 5.0, 5.4], 0);
  const eleS = elephant(kit, scene, M); place(eleS.g, ELE, -0.4);
  const torS = tortoise(kit, scene, M); place(torS.g, TOR, Math.PI + 0.5);
  const seaS = seaMonster(kit, scene, M); place(seaS.g, SEA, -0.3);
  const ogS = ogreHead(kit, scene, M); place(ogS.g, OG, 0);
  const inLight = new THREE.PointLight(0xffc27a, 0, 9, 1.4); inLight.position.set(0, 3.2, OG.z - 1.0); scene.add(inLight);
  const carve = (raw, sc, k, base) => {        // raw boulder shrinks away as the sculpture grows out of it
    raw.visible = k < 0.999; raw.scale.setScalar(Math.max(0.01, 1 - k * 0.97));
    sc.visible = k > 0.001; sc.scale.setScalar(Math.max(0.01, base + (1 - base) * ease.out(k)));
  };
  // chips + dust that fly off a carving point
  const chipL = []; for (let n = 0; n < 220; n++) chipL.push({ a: rP() * 6.28, e: 0.3 + rP() * 0.9, v: 2 + rP() * 4, ph: rP(), p: [0, 0, 0], s: [0.12, 0.08, 0.1], c: [0xb3ab98, 0xd8d0bb, 0x8f897b][n % 3] });
  const chips = inst(scene, kit.mat(0xffffff), chipL, ico, false); chips.frustumCulled = false;
  const sparkM = new THREE.MeshBasicMaterial({ color: 0xfff0b0, fog: false });
  const sparks = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), sparkM); scene.add(m); sparks.push(m); }
  let chipSrc = [];     // [{p: Vector3, r}] active carving spots this frame
  on(t => {
    const n = chipSrc.length; chips.visible = n > 0; sparks.forEach(s => s.visible = false);
    if (!n) return;
    chipL.forEach((c, i) => {
      const src = chipSrc[i % n], u = (t * 1.4 + c.ph) % 1, d = u * c.v * 0.6;
      setInst(chips, i, [src.p.x + Math.cos(c.a) * (src.r + d), src.p.y + Math.sin(c.e) * d * 1.4 - u * u * 3, src.p.z + Math.sin(c.a) * (src.r + d)], c.s.map(v => v * (1 - u * 0.6)), t * 5 + i, t * 3);
    });
    chips.instanceMatrix.needsUpdate = true;
    sparks.forEach((s, i) => { const src = chipSrc[i % n], ph = (t * 7 + i * 0.37) % 1; s.visible = ph < 0.35; const a = i * 2.4 + t; s.position.set(src.p.x + Math.cos(a) * src.r * 0.9, src.p.y + Math.sin(i * 1.7) * src.r * 0.5, src.p.z + Math.sin(a) * src.r * 0.9); s.scale.setScalar(1 - ph * 2); });
  });

  // formal garden (S1-S3): box hedges in a grid, gravel paths, stopping at the boulders
  const hedgeL = [], pathL = [];
  const nearBoulder = (x, z) => [[ELE, 5.2], [TOR, 4.0], [SEA, 5.4], [OG, 5]].some(([P, r]) => Math.hypot(x - P.x, z - P.z) < r) || (Math.abs(x) < 7 && z < -5);
  for (let x = -16; x <= 16; x += 4) for (let z = -12; z <= 14; z += 0.9) if (!nearBoulder(x, z) && !nearBoulder(x, z + 0.9)) hedgeL.push({ p: [x, 0.45, z + 0.45], s: [0.8, 0.9, 1.0], c: 0x3f6f30, k: Math.hypot(x, z) });
  for (let z = -12; z <= 14; z += 4) for (let x = -16; x <= 16; x += 0.9) if (!nearBoulder(x, z) && !nearBoulder(x + 0.9, z)) hedgeL.push({ p: [x + 0.45, 0.45, z], s: [1.0, 0.9, 0.8], c: 0x477a35, k: Math.hypot(x, z) });
  for (let x = -14; x <= 14; x += 4) for (let z = -10; z <= 12; z += 4) if (!nearBoulder(x, z)) pathL.push({ p: [x, 0.04, z], s: [3.0, 0.06, 3.0], c: 0xd9cba8 });
  const hedges = inst(scene, kit.mat(0xffffff), hedgeL, unitBox, true);
  const paths = inst(scene, kit.mat(0xffffff), pathL, unitBox, false);
  const setHedges = k => {   // k: 0 hidden, 1 full; grows outward from the centre
    hedges.visible = paths.visible = k > 0.001; if (!hedges.visible) return;
    hedgeL.forEach((h, i) => { const kk = clamp(k * 2.2 - h.k / 30); setInst(hedges, i, [h.p[0], h.p[1] * kk, h.p[2]], [h.s[0], Math.max(0.01, h.s[1] * kk), h.s[2]]); }); hedges.instanceMatrix.needsUpdate = true;
    pathL.forEach((h, i) => setInst(paths, i, h.p, [h.s[0] * clamp(k * 1.5), h.s[1], h.s[2] * clamp(k * 1.5)])); paths.instanceMatrix.needsUpdate = true;
  };

  // people
  const dress = [0xa83232, 0x2f5a8a, 0x6a8a3a, 0x8a5a2a, 0x7a3a7a, 0xc9a04a, 0x3a6a6a];
  const dressed = (col, sc = 1) => { const p = kit.person(scene, [0, 0, 0], sc); p.children[0].material = kit.mat(col); p.visible = false; return p; };
  // S2 workers on ropes at the ogre boulder
  const ROPE_A = V3(0, 3.0, OG.z + 3.0);
  const workers = [0, 1, 2, 3, 4, 5].map(n => ({ p: dressed(dress[n % 7]), x: (n % 2 ? 1 : -1) * (1.2 + (n >> 1) * 1.1), z: OG.z + 7 + (n >> 1) * 2.1, rope: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.045, 0xc8a46a) }));
  // S4 mason at the elephant boulder
  const MAS = ELE.clone().add(V3(3.6, 0, 3.2));
  const mason = dressed(0x8a5a2a);
  const hammer = new THREE.Group(); scene.add(hammer); kit.rod(hammer, [0, 0, 0], [0, 0.7, 0], 0.04, 0x6b4630); kit.box(hammer, [0.3, 0.18, 0.18], 0x555555, [0, 0.7, 0], { center: true });
  const chisel = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.035, 0x888888);
  // S8 / S16 visitors
  const visitors = []; for (let n = 0; n < 16; n++) visitors.push({ p: dressed(dress[n % 7], 0.95 + rP() * 0.1), ph: rP() * 6, off: rP(), lane: (rP() - 0.5) * 2.4 });
  // S10 diners inside the mouth
  const diners = [[-0.6, -2.55], [0.6, -2.55], [-1.5, -1.2], [1.5, -1.6]].map(([x, z], n) => { const p = dressed(dress[(n + 2) % 7], 0.78); p.userData.at = V3(OG.x + x, 1.2 + 0.25, OG.z + z); return p; });
  const cups = [[-0.5, -1.4], [0.5, -1.3], [0, -1.55]].map(([x, z]) => kit.box(scene, [0.14, 0.18, 0.14], 0xd8cfb8, [OG.x + x, 1.2 + 0.81, OG.z + z]));
  const bread = blob(kit, scene, [OG.x, 2.1, OG.z - 1.4], [0.3, 0.12, 0.2], kit.mat(0xc99a5a), 0);

  // ======================= leaning house on its sloping boulder =======================
  const TILT = 0.25;
  const hb = new THREE.Group(); hb.position.copy(HOU).setY(1.0); hb.rotation.z = TILT; scene.add(hb);
  kit.box(hb, [10, 2.4, 7.5], 0, [0, 0, 0], { material: rawMat, center: true });
  [[-4.6, -0.6, 3.3, 1.2], [4.4, -0.4, -3.2, 1.4], [0, -1.2, 3.6, 1.6], [-2, -1.0, -3.6, 1.3], [4.8, -0.2, 3.0, 1.1]].forEach(([x, y, z, s]) => blob(kit, hb, [x, y, z], [s * 1.4, s, s], rawMat, 0));
  const sideRocks = [[-5.5, 0.6, -1.8, 1.6], [6.5, 1.8, -1.5, 2.2], [0, 0.7, -4.6, 1.6], [3.5, 0.8, -4.4, 1.4], [-3, 0.6, -4.5, 1.5]].map(([x, y, z, s]) => blob(kit, scene, [HOU.x + x, y, HOU.z + z], [s * 1.4, s, s * 1.1], rawMat, 0));
  const house = new THREE.Group(); house.position.set(0.6, 1.2, 0); hb.add(house);
  const HW = 5.2, HD = 4.2, SH = 2.7, wallM = kit.mat(0xd9c7a2), trimM = kit.mat(0xb59a72), roofM = kit.mat(0xa5523a);
  const frontMs = [];
  const storeys = [0, 1].map(k => {
    const g = new THREE.Group(); g.position.y = k * SH; house.add(g);
    kit.box(g, [HW + 0.3, 0.25, HD + 0.3], 0, [0, 0, 0], { material: trimM });
    kit.box(g, [HW, SH - 0.25, 0.25], 0, [0, 0.25, -HD / 2 + 0.125], { material: wallM });
    for (const s of [1, -1]) {
      if (s < 0 && k === 0) {      // low end wall with the door
        kit.box(g, [0.25, SH - 0.25, 1.3], 0, [s * (HW / 2 - 0.125), 0.25, -1.45], { material: wallM });
        kit.box(g, [0.25, SH - 0.25, 1.3], 0, [s * (HW / 2 - 0.125), 0.25, 1.45], { material: wallM });
        kit.box(g, [0.25, 0.55, 1.6], 0, [s * (HW / 2 - 0.125), SH - 0.55, 0], { material: wallM });
      } else kit.box(g, [0.25, SH - 0.25, HD], 0, [s * (HW / 2 - 0.125), 0.25, 0], { material: wallM });
    }
    const fm = kit.mat(0xd9c7a2, { unique: true }); frontMs.push(fm);
    const fw = kit.box(g, [HW, SH - 0.25, 0.25], 0, [0, 0.25, HD / 2 - 0.125], { material: fm });
    for (const x of [-1.4, 1.4]) { const wm = kit.mat(0x3a2f28, { unique: true }); frontMs.push(wm); kit.box(g, [0.9, 1.0, 0.1], 0, [x, 1.0, HD / 2 + 0.03], { material: wm }); }
    kit.box(g, [0.9, 1.0, 0.1], 0, [0, 1.0, -HD / 2 - 0.03], { material: kit.mat(0x3a2f28) });
    return g;
  });
  kit.box(house, [HW + 0.3, 0.25, HD + 0.3], 0, [0, 2 * SH, 0], { material: trimM });
  const roof = new THREE.Group(); roof.position.y = 2 * SH + 0.25; house.add(roof);
  { const sh = new THREE.Shape(); sh.moveTo(-(HD / 2 + 0.5), 0); sh.lineTo(HD / 2 + 0.5, 0); sh.lineTo(0, 1.6); sh.lineTo(-(HD / 2 + 0.5), 0);
    const rm = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: HW + 0.8, bevelEnabled: false }), roofM); rm.rotation.y = Math.PI / 2; rm.position.set(-(HW + 0.8) / 2, 0, 0); rm.castShadow = true; roof.add(rm); }
  // interior: table, a ball that rolls downhill, framed picture; staggering people
  const ballIn = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), kit.mat(0xd8452f)); ballIn.castShadow = true; storeys[0].add(ballIn);
  kit.box(storeys[0], [1.2, 0.8, 0.8], 0x7a5236, [0.9, 0.25, -0.9]);
  const pic = kit.box(storeys[0], [0.8, 0.6, 0.05], 0xc9a04a, [-0.6, 1.6, -HD / 2 + 0.28], { center: true });
  const staggers = [0, 1, 2].map(n => { const p = kit.person(storeys[0], [-1.4 + n * 1.3, 0.12, 0.6 - n * 0.4], 0.8); p.children[0].material = kit.mat(dress[(n + 4) % 7]); return p; });

  // ======================= overgrowth (S15) =======================
  const vineL = [];
  const addVines = (P, rx, ry, rz, y0, n, avoid = null) => { for (let k = 0; k < n; k++) { const a = rP() * 6.28, h = rP(); const x = P.x + Math.cos(a) * rx * (0.6 + rP() * 0.5), y = y0 + h * ry, z = P.z + Math.sin(a) * rz * (0.6 + rP() * 0.5); if (avoid && avoid(x, y, z)) continue; vineL.push({ p: [x, y, z], s0: 0.5 + rP() * 0.9, d: h * 0.6 + rP() * 0.4, r: rP() * 3, c: [0x3f6f2c, 0x4f7f35, 0x5f8f3a, 0x2f5f25][k % 4] }); } };
  addVines(ELE, 4.0, 5.0, 2.6, 0, 140); addVines(TOR, 3.0, 3.6, 2.8, 0, 100); addVines(SEA, 4.0, 2.0, 2.8, 0, 100);
  addVines(V3(OG.x, 0, OG.z - 1), 4.8, 8.6, 5.2, 0, 260, (x, y, z) => (Math.abs(Math.abs(x - OG.x) - 1.9) < 1.1 && Math.abs(y - 4.75) < 0.9 && z > OG.z + 1));
  addVines(V3(OG.x, 0, OG.z + 3.4), 4.2, 3.4, 0.6, 0, 120, (x, y, z) => (Math.abs(Math.abs(x - OG.x) - 1.9) < 1.15 && Math.abs(y - 4.75) < 0.95));
  addVines(V3(HOU.x, 0, HOU.z), 6, 7.5, 4.5, 0.5, 170);
  for (let n = 0; n < 140; n++) { const a = rP() * 6.28, r = 3 + rP() * 15; const x = rP() * 34 - 17, z = -14 + rP() * 28; if (nearBoulder(x, z)) continue; vineL.push({ p: [x, 0, z], s0: 1.2 + rP() * 1.4, d: rP(), r: rP() * 3, c: 0x3f6f2c, bush: true }); }
  const vines = inst(scene, kit.mat(0xffffff), vineL.map(v => ({ p: v.p, s: [0.01, 0.01, 0.01], c: v.c })), new THREE.IcosahedronGeometry(1, 0), false);
  let lastVine = -1;
  const setVines = k => { vines.visible = k > 0.001; if (!vines.visible || Math.abs(k - lastVine) < 1e-4) return; lastVine = k; vineL.forEach((v, i) => { const kk = clamp((k - v.d * 0.5) * 2); const s = v.s0 * Math.max(0.01, kk); setInst(vines, i, v.p, v.bush ? [s, s * 1.1, s] : [s, s * 0.8, s], v.r); }); vines.instanceMatrix.needsUpdate = true; };

  // ======================= Gus =======================
  const gusTilt = new THREE.Group(); scene.add(gusTilt);
  const gus = kit.pigeon(gusTilt, 0.55);
  const bubC = kit.bubble(scene, 'All crooked!', [0, 0, 0], 1); bubC.name = 'crooked';
  const gusEnd = kit.pigeon(scene, 0.6);
  const endStone = blob(kit, scene, [GEND.x, 0.2, GEND.z], [1.0, 0.36, 0.85], M.moss, 0);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1); next.name = 'next';

  // ======================= HUD labels (sized to fit the frame width) =======================
  const hud = [];
  const HUDL = (text, sy, frac, a, b, opts = {}) => {
    const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; s.name = text;
    const asp = s.userData.baseScale.x / s.userData.baseScale.y; frac = Math.min(frac, 0.84 / asp);
    hud.push({ s, sx: 0, sy, frac, a, b }); return s;
  };
  const RED_L = { color: '#ff4a2e', stroke: '#ffffff' }, GRN_L = { color: '#7dff8a', stroke: 'rgba(0,0,0,0.6)' };
  HUDL('BOULDER VALLEY', 1.0, 0.11, wb(0, /^boulders/i, 3.4) - 0.3, T1(0) + 0.05);
  HUDL('NEAT HEDGES', 1.0, 0.12, wb(1, /^hedges/i, 2.2), T1(1) + 0.05);
  HUDL("WON'T BUDGE!", 1.0, 0.13, wb(2, /^move/i, 2.6), T1(2) + 0.05, RED_L);
  HUDL('CARVE IN PLACE', 1.0, 0.11, wb(3, /^carve/i, 2.4), T1(3) + 0.05, GRN_L);
  HUDL('PEPERINO', 1.0, 0.13, wb(4, /^peperino/i, 0.8), wb(4, /^cheese/i, 3.6));
  HUDL('SOFT AS CHEESE', 1.0, 0.11, wb(4, /^cheese/i, 3.6), T1(4) + 0.05);
  HUDL('ELEPHANT', 1.0, 0.13, wb(5, /^elephant/i, 1.4), T1(5) + 0.05);
  HUDL('TORTOISE', 1.0, 0.13, wb(6, /^tortoise/i, 1.4), T1(6) + 0.05);
  HUDL('SEA MONSTER', 1.0, 0.12, wb(7, /^monster/i, 1.8), T1(7) + 0.05);
  HUDL('JUST LOOKING?', 1.0, 0.12, wb(8, /^looking/i, 1.4), T1(8) + 0.05, RED_L);
  HUDL('WALK-IN OGRE', 1.0, 0.12, wb(9, /^ogre/i, 2.4), T1(9) + 0.05);
  HUDL('DINING ROOM', 1.0, 0.12, wb(10, /^table/i, 1.8), T1(10) + 0.05);
  HUDL('SQUARE TO THE ROCK', 1.0, 0.11, wb(11, /^square/i, 3.0), T1(11) + 0.05);
  HUDL('DIZZY!', 1.0, 0.15, wb(12, /^argue/i, 2.8) - 0.6, T1(12) + 0.05, RED_L);
  HUDL('1552', 1.0, 0.15, wb(14, /^(fifteen|1552)/i, 1.6), wb(14, /^decades/i, 2.8));
  HUDL('FOR DECADES', 1.0, 0.12, wb(14, /^decades/i, 2.8), T1(14) + 0.05);
  HUDL('FORGOTTEN', 1.0, 0.13, wb(15, /^forgotten/i, 1.4), T1(15) + 0.05, RED_L);
  HUDL('1954', 1.0, 0.15, wb(16, /^(nineteen|1954)/i, 1.4), wb(16, /^restores/i, 3.8));
  HUDL('RESTORED', 1.0, 0.13, wb(16, /^restores/i, 3.8), T1(16) + 0.05, GRN_L);
  HUDL('SACRO BOSCO', 1.05, 0.11, T0(17) + 0.3, T0(18));
  HUDL('Bomarzo · Italy', 0.74, 0.058, T0(17) + 0.8, T0(18));

  // ======================= timeline =======================
  const ghost = (m, x) => { const tr = x > 0.001; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - 0.88 * x; m.depthWrite = x < 0.5; };
  const gagT = () => T0(13), GT = 0.36;
  const tmp = V3(0, 0, 0);
  const visitorPath = (n, u) => {     // a loop through the park: in front of the sea monster, past the elephant, tortoise, to the ogre steps
    const pts = [[-20, 13], [-6, 4], [-6, -1], [4, -2], [4, -10], [1.5, -13]]; const L = pts.length - 1, s = clamp(u) * L, i = Math.min(L - 1, Math.floor(s)), k = s - i;
    return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k), Math.atan2(-(pts[i + 1][1] - pts[i][1]), pts[i + 1][0] - pts[i][0])];
  };
  on(t => {
    setGolden(prog(t, T0(16) + 0.6, 2.4));
    chipSrc = [];
    // ---- formal garden
    const hk = inS(t, 1) ? prog(t, T0(1) + 0.3, 1.6, ease.out) : inS(t, 2) ? 1 : inS(t, 3) ? 1 - prog(t, T0(3) + 0.1, 0.9) : 0;
    setHedges(hk);
    // ---- carving states
    const kE = t < T0(5) ? 0 : inS(t, 5) ? prog(t, T0(5) + 0.15, 2.4, ease.inOut) : 1;
    const kT = t < T0(6) ? 0 : inS(t, 6) ? prog(t, T0(6) + 0.1, 2.0, ease.inOut) : 1;
    const kS = t < T0(7) ? 0 : inS(t, 7) ? prog(t, T0(7) + 0.1, 2.0, ease.inOut) : 1;
    const kO = t < T0(9) ? 0 : inS(t, 9) ? prog(t, T0(9) + 0.5, 2.6, ease.inOut) : 1;
    carve(rawE, eleS.g, kE, 0.55); carve(rawT, torS.g, kT, 0.55); carve(rawS, seaS.g, kS, 0.5); carve(rawO, ogS.g, kO, 0.7);
    ogS.plug.visible = !(t >= T0(9) && (inS(t, 9) ? prog(t, wb(9, /^mouth/i, 3.0) - 0.1, 0.6) > 0.5 : true));
    if (inS(t, 9) && t > wb(9, /^mouth/i, 3.0) - 0.1) { const k = prog(t, wb(9, /^mouth/i, 3.0) - 0.1, 0.6); ogS.plug.scale.set(1, Math.max(0.01, 1 - k), 1); ogS.plug.position.y = 1.2; } else ogS.plug.scale.set(1, 1, 1);
    if (inS(t, 3)) { [[ELE, 3.4, 2.6], [TOR, 2.8, 2.0], [SEA, 3.6, 1.4], [OG, 4.6, 4.2]].forEach(([P, r, y]) => chipSrc.push({ p: P.clone().setY(y), r })); }
    if (inS(t, 4)) chipSrc.push({ p: MAS.clone().add(V3(-0.75, 1.45, -0.7)), r: 0.15 });
    if (inS(t, 5) && kE < 0.97) chipSrc.push({ p: ELE.clone().setY(2.8), r: 3.2 });
    if (inS(t, 6) && kT < 0.97) chipSrc.push({ p: TOR.clone().setY(1.8), r: 2.6 });
    if (inS(t, 7) && kS < 0.97) chipSrc.push({ p: SEA.clone().setY(1.0), r: 3.0 });
    if (inS(t, 9) && kO < 0.97) chipSrc.push({ p: OG.clone().add(V3(0, 4, 3)), r: 3.6 });
    // ---- sculpture idle animation (stone, but alive on camera)
    eleS.head.rotation.z = inS(t, 5) ? Math.sin((t - T0(5)) * 2.2) * 0.06 * kE : 0;
    torS.head.rotation.z = inS(t, 6) ? 0.15 * Math.sin((t - T0(6)) * 3) * kT : 0;
    torS.top.scale.setScalar(inS(t, 6) ? Math.max(0.01, prog(t, T0(6) + 1.6, 0.6, ease.back)) : 1);
    const jaw = inS(t, 7) ? prog(t, T0(7) + 1.6, 0.9, ease.back) : 1;
    seaS.upper.rotation.z = 0.42 * jaw; seaS.lower.rotation.z = -0.12 * jaw;
    seaS.tail.rotation.x = inS(t, 7) ? Math.sin(t * 2.5) * 0.25 : 0;
    // ---- workers (S2)
    const wOn = inS(t, 2);
    workers.forEach((w, n) => { w.p.visible = w.rope.visible = wOn; if (!wOn) return; const tug = Math.max(0, Math.sin((t - T0(2)) * 4.5 + n * 0.4)); const z = w.z + tug * 0.25; w.p.position.set(w.x, 0, z); w.p.rotation.set(0.35 + tug * 0.2, 0, 0); const hand = V3(w.x, 1.1, z - 0.35); const A = ROPE_A.clone().add(V3(w.x * 0.25, 0, 0)); w.rope.position.copy(A); w.rope.quaternion.setFromUnitVectors(V3(0, 1, 0), hand.clone().sub(A).normalize()); w.rope.scale.set(1, hand.distanceTo(A), 1); });
    rawO.rotation.z = wOn ? Math.sin(t * 9) * 0.006 : 0;
    // ---- mason (S4)
    const mOn = inS(t, 4); mason.visible = hammer.visible = chisel.visible = mOn;
    if (mOn) {
      const u = t - T0(4); mason.position.copy(MAS); mason.rotation.y = Math.atan2(-(ELE.z - MAS.z), ELE.x - MAS.x) - Math.PI / 2 + 1.57;
      const sw = Math.max(0, Math.sin(u * 8)); hammer.position.copy(MAS).add(V3(-0.15, 1.35, -0.1)); hammer.rotation.set(-0.6 + sw * 1.2, 0.8, 0.3);
      const c0 = MAS.clone().add(V3(-0.35, 1.3, -0.35)), c1 = MAS.clone().add(V3(-0.85, 1.5, -0.8)); chisel.position.copy(c0); chisel.quaternion.setFromUnitVectors(V3(0, 1, 0), c1.clone().sub(c0).normalize()); chisel.scale.set(1, c0.distanceTo(c1), 1);
    }
    // ---- visitors (S8 strolling past the statues, S16-S17 streaming in)
    const vOn = inS(t, 8) || inS(t, 16, 18);
    visitors.forEach((v, n) => {
      v.p.visible = vOn && (inS(t, 8) ? n < 9 : inS(t, 18) ? n < 7 : true); if (!v.p.visible) return;
      if (inS(t, 18)) { const sp = (t - T0(18)) * 1.5 + n * 2.6 - 4; let x, z, y = 0, ry; if (sp < 11) { x = -11 + sp; z = -12.6 - sp * 0.05; ry = 0; } else { x = 0 + (n % 2 ? 0.5 : -0.5); z = -13.15 - (sp - 11); y = clamp((-14.0 - z) / 2.4) * 1.2; ry = Math.PI / 2; } v.p.visible = sp > 0 && z > -18.5; v.p.position.set(x, y + Math.abs(Math.sin(t * 7 + v.ph)) * 0.07, z); v.p.rotation.set(0, ry - Math.PI / 2 + Math.PI / 2, 0); return; }
      const base = inS(t, 8) ? (t - T0(8)) * 0.05 + n * 0.055 : (t - T0(16)) * 0.045 + n * 0.06 - 0.25;
      const [x, z, ry] = visitorPath(n, clamp(base)); const look = inS(t, 8) && n % 3 === 0 ? Math.sin(t * 2 + n) * 0.6 : 0;
      v.p.position.set(x + v.lane * Math.sin(ry + 1.57), Math.abs(Math.sin(t * 7 + v.ph)) * 0.07, z + v.lane * Math.cos(ry + 1.57)); v.p.rotation.set(0, ry - Math.PI / 2 + look, 0);
      if (base < 0 || base > 1) v.p.visible = false;
    });
    // ---- diners (S10)
    const dOn = inS(t, 10); diners.forEach((p, n) => { p.visible = dOn; if (!dOn) return; p.position.copy(p.userData.at); p.position.y += Math.abs(Math.sin(t * 3 + n)) * 0.05; p.rotation.set(Math.sin(t * 2 + n) * 0.08, 0, 0); }); cups.forEach(c => c.visible = dOn); bread.visible = dOn;
    inLight.intensity = dOn ? 3.2 : 0;
    // ---- leaning house: storeys stack up along the tilted axis (S11)
    const s0k = inS(t, 11) ? prog(t, T0(11) + 0.9, 0.5, ease.back) : t >= T0(12) ? 1 : 0, s1k = inS(t, 11) ? prog(t, T0(11) + 1.5, 0.5, ease.back) : t >= T0(12) ? 1 : 0, rk = inS(t, 11) ? prog(t, T0(11) + 2.1, 0.5, ease.back) : t >= T0(12) ? 1 : 0;
    house.visible = t >= T0(11) + 0.85;
    storeys[0].scale.set(1, Math.max(0.01, s0k), 1); storeys[1].scale.set(1, Math.max(0.01, s1k), 1); storeys[1].position.y = SH * s0k;
    roof.scale.setScalar(Math.max(0.01, rk)); roof.position.y = (SH * s0k + SH * s1k) + 0.25;
    const gh = inS(t, 12) ? prog(t, T0(12) + 0.2, 0.5) : 0; frontMs.forEach(m => ghost(m, gh));
    staggers.forEach((p, n) => { p.visible = inS(t, 12); const u = t - T0(12); p.rotation.set(Math.sin(u * 3 + n) * 0.25, 0, -TILT + Math.sin(u * 2.4 + n * 2) * 0.3); p.position.x = -1.4 + n * 1.3 + Math.sin(u * 1.8 + n) * 0.35; });
    { const u = inS(t, 12) ? t - T0(12) : 0; ballIn.position.set(lerp(1.8, -2.0, (u * 0.45) % 1), 0.34, 1.2); ballIn.rotation.z = u * 6; pic.rotation.z = inS(t, 12) ? Math.sin(u * 2) * 0.15 : 0; }
    // ---- overgrowth (S15) and clearing (S16)
    const vk = inS(t, 15) ? prog(t, T0(15) + 0.8, D(15) - 0.6, ease.inOut) : inS(t, 16) ? 1 - prog(t, T0(16) + 0.2, 2.2, ease.inOut) : 0;
    setVines(vk);
    // ---- Gus gag (S13): walks out of the low door still tilted like the house
    const g13 = inS(t, 13); gusTilt.visible = g13;
    if (g13) {
      const u = t - gagT();
      // door (house-local x=-HW/2, floor 1.2) -> boulder low end -> ground
      const door = V3(0.6 - HW / 2 - 0.2, 1.2, 0); door.applyAxisAngle(V3(0, 0, 1), TILT).add(HOU.clone().setY(1.0));
      const x0 = door.x, x1 = HOU.x - 5.2, x2 = HOU.x - 10.5;
      let x, y;
      const w1 = clamp((u - 0.3) / 1.0), hop = clamp((u - 1.3) / 0.45), w2 = clamp((u - 1.75) / 1.6);
      x = u < 1.3 ? lerp(x0, x1, w1) : u < 1.75 ? lerp(x1, x1 - 1.2, hop) : lerp(x1 - 1.2, x2, w2);
      const slopeY = xx => 1.0 + (xx - HOU.x) * Math.tan(TILT) + 1.2 / Math.cos(TILT);
      y = u < 1.3 ? slopeY(x) : u < 1.75 ? lerp(slopeY(x1), 0, hop) + Math.sin(hop * Math.PI) * 0.6 : 0;
      gusTilt.position.set(x, y, HOU.z + 2.4); gusTilt.rotation.set(0, 0, GT);
      gus.rotation.set(0, Math.PI, 0); gus.position.y = Math.abs(Math.sin(u * 9)) * 0.06;
      gus.userData.flap(t, u > 1.3 && u < 1.75);
    }
    // ---- end Gus
    gusEnd.visible = t >= T0(18) - 0.05;
    if (gusEnd.visible) { gusEnd.position.copy(GEND); const bt = (t * 1.6) % 1; gusEnd.position.y += bt < 0.15 ? Math.sin(bt / 0.15 * Math.PI) * 0.08 : 0; gusEnd.userData.flap(t, false); }
  });

  // ======================= camera =======================
  const dir = withFollow(new Director(camera));
  const orbit = (P, a0, a1, R0, R1, h0, h1, ly0, ly1 = ly0) => (t, u) => { const k = ease.cruise(u), a = lerp(a0, a1, k), R = lerp(R0, R1, k); return { pos: [P.x + Math.sin(a) * R, lerp(h0, h1, k), P.z + Math.cos(a) * R], look: [P.x, lerp(ly0, ly1, k), P.z] }; };
  // S0 hook: skim fast and low up the oak corridor, weaving, then rise over the boulder valley
  dir.follow(0, (t, u) => {
    const k = clamp(t / T0(1)), z = lerp(150, 22, 0.86 * k + 0.14 * ease.out(k)), rise = sm((k - 0.72) / 0.28);
    const wx = Math.sin(t * 3.1) * 1.1 * (1 - rise);
    return { pos: [wx, 1.0 + rise * 8 + Math.sin(t * 7) * 0.1, z], look: [wx * 1.6 + Math.sin(t * 3.1 + 1.0) * 2.5 * (1 - rise), lerp(1.6, 1.5, rise), lerp(z - 14, -6, rise)], roll: Math.sin(t * 3.1 + 0.6) * 0.06 * (1 - rise) };
  });
  // S1 hedges grow: high orbit over the parterre
  dir.follow(T0(1), orbit(V3(0, 0, 0), 0.8, -0.3, 30, 25, 15, 11, 0));
  // S2 workers tug the ogre boulder: low over their shoulders
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(8, 1.5, k), lerp(3.6, 2.6, k), lerp(-2.5, -6.5, k)], look: [lerp(1.5, -0.5, k), 2.6, OG.z + 1] }; });
  // S3 hedges sink, chips fly off every boulder: sweeping track across the valley
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-22, 18, k), lerp(4.5, 5.5, k), lerp(9, 6, k) + Math.sin(k * 3.14) * 6], look: [lerp(-10, 9, k), 2.2, lerp(-6, -6, k)] }; });
  // S4 the mason at work: tight circle round the chisel
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 1.6, k), R = lerp(3.2, 2.6, k), c = MAS.clone().add(V3(-0.6, 1.4, -0.6)); return { pos: [c.x + Math.sin(a) * R, lerp(2.2, 1.9, k), c.z + Math.cos(a) * R], look: c.toArray() }; });
  // S5 elephant: low orbit, looking up at the tower
  dir.follow(T0(5), orbit(ELE, 1.6, 0.4, 12, 10, 1.4, 2.4, 3.4, 3.8));
  // S6 tortoise
  dir.follow(T0(6), orbit(TOR, -0.4, 0.9, 10, 8.5, 1.6, 2.6, 2.4, 3.2));
  // S7 sea monster: low, in front of the opening jaws
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 1.4, k), R = lerp(10, 7.5, k), c = SEA.clone().add(V3(1.5, 0, 0.5)); return { pos: [c.x + Math.sin(a) * R, lerp(0.9, 1.6, k), c.z + Math.cos(a) * R], look: [c.x, 1.3, c.z] }; });
  // S8 visitors stroll past: track alongside them
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-14, 4, k), 2.4, lerp(11, 6, k)], look: [lerp(-6, 4, k), 1.8, lerp(-3, -6, k)] }; });
  // S9 the ogre face appears: push in up the axis
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(10, 1.0, k), lerp(1.4, 3.0, k), lerp(1, -8.0, k)], look: [lerp(2, 0, k), 4.0, OG.z + 3] }; });
  // S10 walk up the steps into the mouth
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(0.5, 0, k), lerp(1.7, 2.65, k), lerp(OG.z + 8.5, OG.z + 2.1, k)], look: [0, lerp(2.6, 2.1, k), OG.z - 1.6] }; });
  // S11 house builds on the sloping boulder: orbit from the front-left
  dir.follow(T0(11), orbit(HOU, -0.9, 0.7, 18, 13.5, 2.5, 5, 3.5, 4.2));
  // S12 inside (front wall ghosted): close, the camera rolls with the floor
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u); const c = HOU.clone().add(V3(0, 3.0, 0)); return { pos: [c.x + lerp(-4.5, 3.0, k), c.y + lerp(0.4, 1.4, k), c.z + lerp(9.5, 8.0, k)], look: [c.x + lerp(-1, 0.6, k), c.y, c.z], roll: TILT * 0.7 * Math.sin((t - T0(12)) * 1.7) }; });
  // S13 Gus gag: side-on tracking; the camera rolls to Gus's tilt, so the straight trees look crooked
  dir.follow(T0(13), (t, u) => { const g = gusTilt.position, rk = prog(t, gagT() + 3.2, 0.7); return { pos: [g.x + 0.9, g.y + 0.75, g.z + lerp(3.4, 2.7, u)], look: [g.x - 0.3, g.y + 0.65, g.z], roll: GT * rk }; });
  // S14 aerial over the whole park
  dir.follow(T0(14), orbit(V3(2, 0, -8), -0.5, 0.5, 40, 34, 30, 24, 0));
  // S15 forgotten: slow push toward the ogre as the wood swallows it
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-7, 6, k), lerp(3.2, 3.8, k), lerp(-1, -6.5, k) + Math.sin(k * 3.14) * 1.5], look: [0, 4.3, OG.z + 2] }; });
  // S16 1954: vines retreat, golden light, visitors stream in
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-14, -2, k), lerp(2.2, 4, k), lerp(15, 2, k)], look: [lerp(-5, 0, k), 2.5, lerp(-2, -12, k)] }; });
  // S17 golden hero orbit + title
  dir.follow(T0(17), orbit(V3(3, 0, -12), -0.9, 0.35, 30, 24, 12, 7, 4));
  // S18 Gus on a mossy stone in front of the ogre, camera glides alongside
  const GD = 5.6, GH = 0.85, GL = 1.35;
  dir.follow(T0(18), (t, u) => {
    const a = lerp(1.25, -0.35, u), d = lerp(GD, GD - 0.35, u), c = GEND.clone().add(V3(0, 0.4, 0));
    return { pos: [c.x + Math.sin(a) * d, c.y + GH, c.z + Math.cos(a) * d], look: c.clone().add(V3(0, GL, 0)).toArray() };
  });

  dir.punch([wordIn(0, /^boulders/i), wordIn(1, /^hedges/i), wordIn(2, /^move/i), wordIn(3, /^carve/i), wordIn(4, /^peperino/i), wordIn(5, /^elephant/i), wordIn(6, /^tortoise/i), wordIn(7, /^jaws/i), wordIn(8, /^inside/i), wordIn(9, /^ogre/i), wordIn(10, /^table/i), wordIn(11, /^square/i), wordIn(12, /^argue/i), gagT() + 3.3, wordIn(14, /^(fifteen|1552)/i), wordIn(15, /^forgotten/i), wordIn(16, /^(nineteen|1954)/i), T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // post: sun follows camera, HUD, bubbles, end Gus faces the camera
  const fwd = new THREE.Vector3(), _h = new THREE.Vector3();
  dir.post.push((t, cam) => {
    cam.getWorldDirection(fwd);
    const tg = cam.position.clone().addScaledVector(fwd, 25), g = prog(t, T0(16) + 0.6, 2.4);
    sun.target.position.copy(tg); sun.position.copy(tg).add(V3(110 + 90 * g, 190 - 120 * g, 130));
    hud.forEach(h => placeHud(h.s, cam, h.sx, h.sy, h.frac, t >= h.a && t < h.b ? prog(t, h.a, 0.35, ease.back) : 0));
    if (gusEnd.visible) { const toCam = cam.position.clone().sub(gusEnd.position); gusEnd.rotation.set(0, Math.atan2(-toCam.z, toCam.x) + 0.7 + Math.sin(t * 1.5) * 0.06, 0); }
    const bT = gagT() + 3.3;
    if (inS(t, 13) && t > bT) placeHud(bubC, cam, -0.12, 0.66, 0.13, prog(t, bT, 0.3, ease.back)); else bubC.visible = false;
    if (t >= T0(18) + 0.3) {
      _h.set(0.75 * 0.6, 1.2 * 0.6, 0).add(gusEnd.position).project(cam);
      placeHud(next, cam, _h.x * 0.5625 + 0.2, -0.43, 0.085, prog(t, T0(18) + 0.3, 0.4, ease.back));
    } else next.visible = false;
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const update = t => updaters.forEach(f => f(t));
  if (DEBUG) {
    const ASPECT = 9 / 16, realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / ASPECT));
    for (let t = T0(18); t < END; t += 0.1) {
      update(t); dir.apply(t);
      if (Math.abs(t - T0(18) - 0.1) < 0.05 || t + 0.1 >= END) {
        const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        gusEnd.updateMatrixWorld(true); const c = []; const vv = new THREE.Vector3();
        gusEnd.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { vv.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); c.push(vv.clone().project(camera)); } });
        const w = (Math.max(...c.map(v => v.x)) - Math.min(...c.map(v => v.x))) / 2, yt = (1 - Math.max(...c.map(v => v.y))) / 2, yb = (1 - Math.min(...c.map(v => v.y))) / 2;
        console.error(`GUS t=${t.toFixed(1)} width ${(w * 100).toFixed(1)}% y ${(yt * 100).toFixed(0)}-${(yb * 100).toFixed(0)}% centre ${((yt + yb) * 50).toFixed(0)}%`);
        camera.fov = lf; camera.updateProjectionMatrix();
      }
    }
    checkLabels(scene, camera, update, dir, 0, END, 0.2);
  }

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(2) + 1.0, type: 'thud' }, { t: T0(5) + 2.4, type: 'thud' }, { t: T0(6) + 2.1, type: 'thud' }, { t: T0(7) + 1.7, type: 'thud' }, { t: T0(9) + 3.0, type: 'thud' }, { t: T0(11) + 2.1, type: 'thud' }, { t: gagT() + 3.3, type: 'pop' }, { t: T0(17) + 0.3, type: 'ding' }, { t: T0(18) + 0.3, type: 'pop' });
  return { director: dir, update, sfx };
}
