// Tokyo Tower — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import * as L from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, a = 0, b = 1e9) => (W.find(w => re.test(w.w) && w.s >= a - 0.05 && w.s < b) || {}).s;

  // ---------------- ground: park block (x-ray-able) + city ground around it ----------------
  const PK = 128;
  const earthMat = kit.mat(0x6e5038, { unique: true, transparent: true, opacity: 1 });
  const earth = kit.box(scene, [PK * 2, 40, PK * 2], 0, [0, -40, 0], { material: earthMat });
  const lawnMat = kit.mat(P.grass, { unique: true, transparent: true, opacity: 1 });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(PK * 2, PK * 2), lawnMat); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.03; lawn.receiveShadow = true; scene.add(lawn);
  const GW = 3000;
  for (const [x, z, w, d] of [[0, (GW / 2 + PK) / 2 + 0, GW, GW / 2 - PK], [0, -(GW / 2 + PK) / 2, GW, GW / 2 - PK], [(GW / 2 + PK) / 2, 0, GW / 2 - PK, PK * 2], [-(GW / 2 + PK) / 2, 0, GW / 2 - PK, PK * 2]])
    kit.plane(scene, [w, d], P.ground, [x, 0, z]);
  // paths in the park
  const pathMat = kit.mat(0xe8dcc0);
  for (const r of [78, 100]) { const m = new THREE.Mesh(new THREE.RingGeometry(r - 2.5, r + 2.5, 64), pathMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.06; m.receiveShadow = true; scene.add(m); }

  // roads
  const ROADS = [-600, -480, -360, -240, -135, 135, 240, 360, 480, 600];
  const roadMat = kit.mat(0x8b8f94);
  for (const c of ROADS) {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(1320, 12), roadMat); a.rotation.x = -Math.PI / 2; a.position.set(0, 0.04, c); a.receiveShadow = true; scene.add(a);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(12, 1320), roadMat); b.rotation.x = -Math.PI / 2; b.position.set(c, 0.045, 0); b.receiveShadow = true; scene.add(b);
  }
  const nearRoad = v => ROADS.some(c => Math.abs(v - c) < 13);

  // ---------------- city (instanced) ----------------
  const PLAZA = { x0: -215, x1: -128, z0: 145, z1: 215 };
  const inPlaza = (x, z) => x > PLAZA.x0 && x < PLAZA.x1 && z > PLAZA.z0 && z < PLAZA.z1;
  const rC = rng(1958), bodyA = [], bodyB = [], winB = [], aer = [], roofs = [];
  for (let x = -660; x < 660; x += 22) for (let z = -660; z < 660; z += 22) {
    const cx = x + 11, cz = z + 11;
    if (Math.abs(cx) < PK + 6 && Math.abs(cz) < PK + 6) continue;
    if (nearRoad(cx) || nearRoad(cz) || inPlaza(cx, cz)) continue;
    if (rC() > 0.86) continue;
    const w = 13 + rC() * 6, d = 13 + rC() * 6;
    let h = 6 + Math.pow(rC(), 2.4) * 26; if (rC() < 0.04) h = 34 + rC() * 14;
    (rC() > 0.5 ? bodyA : bodyB).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 2.6; y < h - 1.5; y += 3.4) winB.push({ p: [cx, y, cz], s: [w + 0.2, 1.1, d * 0.8] });
    roofs.push({ x: cx, z: cz, h, w, d });
    if (rC() < 0.55) {
      const ax = cx + (rC() - 0.5) * w * 0.5, az = cz + (rC() - 0.5) * d * 0.5;
      aer.push({ p: [ax, h + 2, az], s: [0.25, 4, 0.25] }, { p: [ax, h + 3.6, az], s: [3.2, 0.18, 0.18] }, { p: [ax, h + 2.8, az], s: [2.2, 0.18, 0.18] });
    }
  }
  const city = new THREE.Group(); scene.add(city);
  L.instBoxes(city, kit.mat(P.building, { unique: true }), bodyA);
  L.instBoxes(city, kit.mat(0xd6c8b4, { unique: true }), bodyB);
  L.instBoxes(city, kit.mat(0x7f97ab, { unique: true, roughness: 0.4 }), winB, false);
  L.instBoxes(city, kit.mat(0x3d4247, { unique: true }), aer, false);

  // the plaza with a big street screen + TV shop (Gus gag)
  const plaza = new THREE.Group(); scene.add(plaza);
  kit.box(plaza, [34, 36, 40], 0xc9c2b4, [-195, 0, 182]);
  for (let y = 3; y < 34; y += 3.6) kit.box(plaza, [34.2, 1.2, 32], 0x7f97ab, [-195, y, 182], { roughness: 0.4 });
  kit.box(plaza, [1.2, 21, 30], 0x2a2d31, [-177.6, 11, 182]);
  const scrMats = { bars: new THREE.MeshBasicMaterial({ map: L.tvTexture('bars'), fog: false }), gus: new THREE.MeshBasicMaterial({ map: L.tvTexture('gus'), fog: false }) };
  const bigScreen = new THREE.Mesh(new THREE.PlaneGeometry(27, 19), scrMats.bars); bigScreen.rotation.y = Math.PI / 2; bigScreen.position.set(-176.9, 21.5, 182); plaza.add(bigScreen);
  kit.box(plaza, [16, 8, 26], 0xe9e2d4, [-170, 0, 158]);
  kit.box(plaza, [17, 1.2, 27], 0xe86a5c, [-170, 8, 158]);
  const tvs = [];
  for (let k = 0; k < 4; k++) {
    kit.box(plaza, [2.2, 2.0, 2.6], 0x4a3a2e, [-161.6, 1.2, 149 + k * 6]);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.6), scrMats.bars); s.rotation.y = Math.PI / 2; s.position.set(-160.45, 2.2, 149 + k * 6); plaza.add(s); tvs.push(s);
    kit.box(plaza, [2.2, 1.2, 2.6], 0x6d5a48, [-161.6, 0, 149 + k * 6]);
  }
  const watchers = [];
  for (let k = 0; k < 14; k++) watchers.push(kit.person(plaza, [-150 + (k % 4) * 2.2 + (k % 3) * 0.6, 0, 150 + k * 2.6]));

  // ---------------- park: trees, people ----------------
  const rT = rng(33);
  for (let i = 0; i < 90; i++) {
    const a = rT() * Math.PI * 2, r = 55 + rT() * 68;
    if (Math.abs(r - 78) < 5 || Math.abs(r - 100) < 5) continue;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(Math.abs(x) - 42) < 10 && Math.abs(Math.abs(z) - 42) < 10) continue;
    if (Math.abs(x) < 42 && z > 44 && z < 112) continue;
    kit.tree(scene, [x, 0, z], 1.6 + rT() * 1.2);
  }
  const walkers = [];
  for (let i = 0; i < 70; i++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1.1), r: (i % 2 ? 78 : 100) + (rT() - 0.5) * 3, a0: rT() * 6.28, v: (i % 3 ? 1 : -1) * (0.012 + rT() * 0.01) });

  // cars on the roads
  const cars = [];
  for (let i = 0; i < 46; i++) {
    const road = ROADS[i % ROADS.length], alongX = i % 2 === 0, dir = (i % 4 < 2) ? 1 : -1;
    const c = kit.car(scene, [0, 0, 0], P.cars[i % P.cars.length], 0); c.scale.setScalar(1.3);
    cars.push({ c, road, alongX, dir, off: (i * 197) % 1280, v: 13 + (i % 5) * 2.5 });
  }

  // ---------------- 1950s rooftop masts (S1) ----------------
  const masts = [], rM = rng(51);
  const cand = roofs.filter(b => { const r = Math.hypot(b.x, b.z), rc = Math.hypot(b.x + 170, b.z - 130); return r > 150 && rc < 210; });
  for (let k = 0; k < 70 && cand.length; k++) {
    const b = cand.splice(Math.floor(rM() * cand.length), 1)[0];
    const g = new THREE.Group(); g.position.set(b.x, b.h, b.z); scene.add(g);
    const H = 22 + rM() * 14;
    for (let s = 0; s < 4; s++) kit.box(g, [1.8, H / 4, 1.8], s % 2 ? 0xf4f1ea : 0xe8603a, [0, s * H / 4, 0]);
    kit.box(g, [5, 0.3, 0.3], 0x3d4247, [0, H - 1, 0]);
    g.visible = false; masts.push({ g, d: Math.hypot(b.x + 200, b.z - 200), k });
  }

  // ---------------- the naive pole (S2-S4) ----------------
  const poleMat = kit.mat(0x9aa1a8, { unique: true });
  const poleGeo = new THREE.CylinderGeometry(1.4, 1.6, 1, 10); poleGeo.translate(0, 0.5, 0);
  const poleLo = new THREE.Mesh(poleGeo, poleMat); poleLo.castShadow = true; scene.add(poleLo);
  const poleHiPiv = new THREE.Group(); scene.add(poleHiPiv);
  const poleHi = new THREE.Mesh(poleGeo, poleMat); poleHi.castShadow = true; poleHiPiv.add(poleHi);
  const poleTip = kit.box(poleHiPiv, [6, 0.6, 0.6], 0x3d4247, [0, 0, 0]);
  [poleLo, poleHiPiv].forEach(o => (o.visible = false));

  // ---------------- the tower ----------------
  const Wp = y => 3 + 39 * Math.exp(-y / 72);
  const levels = [0]; while (levels[levels.length - 1] < 300) { const y = levels[levels.length - 1]; levels.push(Math.min(300, y + clamp(Wp(y) * 0.55, 5, 20))); }
  const towerG = new THREE.Group(); scene.add(towerG);
  const tower = L.lattice(towerG, kit, { profile: Wp, levels, chord: y => 0.6 + 1.5 * Math.exp(-y / 80), brace: 0.42, color: 0x9aa1a8, archH: 30 });
  // antenna mast 300 -> 333 m
  const ant = new THREE.Group(); towerG.add(ant);
  const antSeg = [];
  for (let k = 0; k < 4; k++) { const h = 33 / 4, r0 = 1.5 - k * 0.3, m = new THREE.Mesh(new THREE.CylinderGeometry(r0 - 0.3, r0, h, 10), kit.mat(0x9aa1a8, { unique: true })); m.position.y = 300 + h * (k + 0.5); m.castShadow = true; ant.add(m); antSeg.push(m); }
  const antTop = 333;
  // leg footings + roots (x-ray beat)
  const foot = new THREE.Group(); scene.add(foot);
  const roots = [];
  const concrete = kit.mat(0xb9b4aa, { unique: true });
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const lx = sx * Wp(0), lz = sz * Wp(0);
    kit.box(foot, [14, 9, 14], 0, [lx, -9, lz], { material: concrete });
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * Math.PI * 2, rr = 5 + (k % 3) * 3;
      roots.push(kit.rod(foot, [lx + Math.cos(a) * 3, -8.5, lz + Math.sin(a) * 3], [lx + Math.cos(a) * rr * 1.6, -24 - (k % 3) * 5, lz + Math.sin(a) * rr * 1.6], 1.4, 0, { material: concrete }));
    }
  }
  // decks
  const deckMain = new THREE.Group(), deckTop = new THREE.Group(); towerG.add(deckMain, deckTop);
  const winGlow = kit.mat(0x8fb8d6, { unique: true, roughness: 0.3, emissive: 0xffd28a, emissiveIntensity: 0 });
  kit.box(deckMain, [26, 4, 26], 0xe9e2d4, [0, 0, 0]);
  kit.box(deckMain, [27, 4.2, 27], 0, [0, 4, 0], { material: winGlow });
  kit.box(deckMain, [26, 3.5, 26], 0xe9e2d4, [0, 8.2, 0]);
  kit.box(deckMain, [29, 0.8, 29], 0xd6cfc2, [0, 11.7, 0]);
  kit.box(deckTop, [13, 2, 13], 0xe9e2d4, [0, 0, 0]);
  kit.box(deckTop, [13.5, 2.6, 13.5], 0, [0, 2, 0], { material: winGlow });
  kit.box(deckTop, [14, 0.6, 14], 0xd6cfc2, [0, 4.6, 0]);
  const MAIN_Y = 138, TOP_Y = 246, ROOF = MAIN_Y + 12.5;
  const lifts = [kit.box(towerG, [2.4, 3, 2.4], 0xf2c14e, [2.2, 0, 0]), kit.box(towerG, [2.4, 3, 2.4], 0xf2c14e, [-2.2, 0, 0])];

  // the Paris-style ghost tower (S9)
  const Wg = y => 5 + 57 * Math.exp(-y / 70);
  const glev = [0]; while (glev[glev.length - 1] < 290) { const y = glev[glev.length - 1]; glev.push(Math.min(290, y + clamp(Wg(y) * 0.5, 6, 22))); }
  const ghostG = new THREE.Group(); ghostG.position.set(175, 0, -40); scene.add(ghostG);
  const ghost = L.lattice(ghostG, kit, { profile: Wg, levels: glev, chord: y => 0.8 + 1.4 * Math.exp(-y / 80), brace: 0.5, color: 0x9a6a48, opacity: 0.55 });
  ghost.pose({ grow: 999, m: 1, w0: 0 });
  const gsp = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, 28, 8), kit.mat(0x9a6a48, { unique: true, transparent: true, opacity: 0.55 })); gsp.position.y = 304; ghostG.add(gsp);
  ghostG.visible = false;

  // steel piles (S10)
  const piles = new THREE.Group(); scene.add(piles);
  const beamsA = [], beamsB = [];
  const steelA = kit.mat(0x9aa1a8, { unique: true, metalness: 0.3 }), steelB = kit.mat(0x9a6a48, { unique: true });
  const pileA = V3(-12, 0, 66), pileB = V3(12, 0, 66);
  for (let n = 0; n < 40; n++) beamsA.push(kit.box(piles, [1.1, 0.8, 12], 0, [pileA.x + ((n % 8) - 3.5) * 1.3, Math.floor(n / 8) * 0.85, pileA.z], { material: steelA }));
  for (let n = 0; n < 73; n++) beamsB.push(kit.box(piles, [1.1, 0.8, 12], 0, [pileB.x + ((n % 8) - 3.5) * 1.3, Math.floor(n / 8) * 0.85, pileB.z], { material: steelB }));
  [...beamsA, ...beamsB].forEach(b => (b.userData.y0 = b.position.y));
  piles.visible = false;

  // plane (S11-S12)
  const pl = L.plane(scene, kit, 1.6); pl.visible = false;

  // painters (S13)
  const PY = 100, PZ = Wp(PY) + 1.8;
  const paintG = new THREE.Group(); scene.add(paintG);
  kit.box(paintG, [16, 0.4, 2.4], 0xc9b48a, [0, PY - 0.2, PZ]);
  kit.box(paintG, [16, 1.1, 0.12], 0xf2c14e, [0, PY + 0.2, PZ + 1.15]);
  for (const x of [-7.8, 7.8]) kit.rod(paintG, [x, PY, PZ], [x * 0.7, PY + 14, PZ - 1.4], 0.06, 0x333333);
  const painters = [];
  for (let k = 0; k < 3; k++) {
    const p = kit.person(paintG, [-5 + k * 5, PY, PZ - 0.2], 1.15);
    const arm = new THREE.Group(); arm.position.set(0, 1.25, -0.2); p.add(arm);
    kit.box(arm, [0.14, 0.75, 0.14], 0x161616, [0, 0, 0]);
    kit.box(arm, [0.34, 0.24, 0.12], k === 1 ? 0xf4f1ea : 0xf0561e, [0, 0.75, 0]);
    p.rotation.y = Math.PI; painters.push({ p, arm });
  }
  const fresh = kit.box(paintG, [1, 0.7, 0.3], 0xf0561e, [0, PY + 1.8, PZ - 1.9], { unique: true, emissive: 0xf0561e, emissiveIntensity: 0.15 });
  const puffMat = new THREE.MeshBasicMaterial({ color: 0xffb08a, transparent: true, opacity: 0.7, depthWrite: false });
  const puffs = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), puffMat); paintG.add(m); puffs.push(m); }
  paintG.visible = false;

  // the newer, taller tower (S16) — far off, neutral grey
  const newT = new THREE.Group(); newT.position.set(-380, 0, -200); scene.add(newT);
  { const g = new THREE.CylinderGeometry(4, 20, 620, 12); g.translate(0, 310, 0); const m = new THREE.Mesh(g, kit.mat(0xdfe6ec, { unique: true })); newT.add(m);
    for (const y of [340, 445]) kit.box(newT, [34 - y * 0.03, 10, 34 - y * 0.03], 0xb8c4ce, [0, y, 0]); }
  newT.visible = false;

  // signal rings
  const rings = []; for (let k = 0; k < 4; k++) rings.push(L.ring(scene));
  const newRings = []; for (let k = 0; k < 4; k++) newRings.push(L.ring(scene, 0x9fe0ff));

  // wind streaks
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
  const streaks = []; const rS = rng(9);
  for (let k = 0; k < 110; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), streakMat); scene.add(m); streaks.push({ m, x: rS(), y: rS(), z: rS(), l: 0.6 + rS() * 0.8 }); }

  // Gus + bubbles
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const gWings = gus.children.filter(o => o.isGroup);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.5); nextB.visible = false;

  // labels
  const lab = (t, h, o = {}) => { const s = kit.label(scene, t, [0, 0, 0], h, o); s.visible = false; return s; };
  const l150km = lab('150 km', 26), l220 = lab('220 km/h', 6), l1923 = lab('2× 1923 QUAKE', 5.5), l333 = lab('333 m', 44);
  const l4000 = lab('≈ 4,000 t', 3.2), l3000 = lab('3,000 t LESS', 3.2), l5 = lab('EVERY 5 YEARS', 2.2);
  const lFoot = lab('DEEP FOOTINGS', 7);
  const lDeck1 = lab('150 m', 18), lDeck2 = lab('250 m', 18), lOrange = lab('ORANGE + WHITE', 55, { color: '#ffd2b8' });
  const title = lab('TOKYO TOWER', 40), sub = lab('Tokyo · 1958', 18);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const ORANGE = new THREE.Color(0xf0561e), WHITE = new THREE.Color(0xf4f1ea), GREY = new THREE.Color(0x9aa1a8);
  const band = y => (Math.floor(y / 30) % 2 === 0 ? ORANGE : WHITE);
  const shake = { a: 0 };

  // ---------------- timeline ----------------
  const tSnap = T0(4) + 1.7;
  const poleH = t => t < T0(3) ? 60 * prog(t, T0(2) + 0.6, 1.8, ease.out) : 60 + 240 * prog(t, T0(3) + 1.0, 3.2, ease.inOut);
  on(t => {
    // sun / sky / fog
    const sunAt = t >= T0(15) + 2.3 && t < T0(16) ? [-170, 175] : t >= T0(0) && t < T0(1) ? [-250, 130] : [0, 0];
    focusSun(...sunAt);
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    let fn = 260, ff = 900;
    if (t >= T0(11) && t < T0(13)) { const h = prog(t, T0(11), 1.2) * (1 - prog(t, T0(12) + 0.5, 2.0)); fn = lerp(260, 40, h); ff = lerp(900, 560, h); }
    if (t >= T0(16) && t < T0(17)) { fn = 500; ff = 2600; }
    if (t >= T0(17)) { fn = 420; ff = 1500; }
    scene.fog.near = fn; scene.fog.far = ff;

    // traffic + park life
    cars.forEach(o => { const s = ((o.off + o.dir * o.v * t) % 1280 + 1280) % 1280 - 640; const lane = o.dir * 3;
      if (o.alongX) { o.c.position.set(s, 0, o.road + lane); o.c.rotation.y = o.dir > 0 ? 0 : Math.PI; } else { o.c.position.set(o.road + lane, 0, s); o.c.rotation.y = o.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
      o.c.position.y = shake.a * Math.abs(Math.sin(t * 31 + o.off)) * 0.5; });
    walkers.forEach((w, n) => { const a = w.a0 + w.v * t * 8; w.p.position.set(Math.cos(a) * w.r, Math.abs(Math.sin(t * 8 + n)) * 0.1 + shake.a * Math.abs(Math.sin(t * 27 + n)) * 0.4, Math.sin(a) * w.r); w.p.rotation.z = shake.a * Math.sin(t * 23 + n) * 0.25; });
    watchers.forEach((p, n) => (p.position.y = t > T0(15) + 2.6 ? Math.abs(Math.sin(t * 9 + n)) * 0.35 : 0));

    // S0 rings from the centre / S3 rings from pole top / S16 rings from the new tower
    const ringOn = t < T0(2) ? [0, 55, 0, 520] : (t >= T0(3) && t < T0(4)) ? [0, poleH(t), 0, 700] : null;
    rings.forEach((r, k) => {
      r.visible = !!ringOn; if (!ringOn) return;
      const u = ((t * 0.65 + k / 4) % 1);
      r.position.set(ringOn[0], ringOn[1], ringOn[2]); r.scale.setScalar(Math.max(1, u * ringOn[3])); r.material.opacity = 0.85 * (1 - u);
    });
    const nOn = t >= T0(16) + 1.0 && t < T0(17);
    newRings.forEach((r, k) => { r.visible = nOn; if (!nOn) return; const u = ((t * 0.55 + k / 4) % 1); r.position.set(newT.position.x, 560, newT.position.z); r.scale.setScalar(Math.max(1, u * 900)); r.material.opacity = 0.9 * (1 - u); });

    // S1 masts pop up everywhere, S2 they sink away
    masts.forEach((m, n) => {
      const a = T0(1) + 0.4 + (n % 23) * 0.1, b = T0(2) + 0.2 + (n % 11) * 0.06;
      const k = prog(t, a, 0.4, ease.back) * (1 - prog(t, b, 0.5, ease.in));
      m.g.visible = k > 0.01; m.g.scale.set(1, Math.max(0.01, k), 1);
    });

    // S2-S4 naive pole: rises, stretches, bends, snaps
    const poleOn = t >= T0(2) + 0.5 && t < T0(5) + 0.2;
    poleLo.visible = poleHiPiv.visible = poleOn;
    if (poleOn) {
      const H = poleH(t), cut = H * 0.45;
      poleLo.scale.y = Math.max(0.01, cut);
      const bend = t >= T0(4) ? Math.sin((t - T0(4)) * 6) * 0.05 * prog(t, T0(4), 1.0) + 0.12 * prog(t, T0(4) + 0.4, 1.2) : 0;
      const brk = prog(t, tSnap, 1.3, ease.in);
      poleHiPiv.position.set(-brk * 30, cut - brk * (cut - 8), 0);
      poleHiPiv.rotation.z = bend + brk * 1.45;
      poleHi.scale.y = Math.max(0.01, H - cut); poleTip.position.y = H - cut - 1;
    }

    // tower
    const grow = t < T0(5) ? 0 : t < T0(9) ? 300 * prog(t, T0(5) + 0.2, D(5) * 0.85, ease.inOut) : 300;
    const morph = prog(t, T0(5) + 0.2, D(5) * 0.6, ease.out);
    towerG.visible = t >= T0(5);
    tower.pose({ grow: Math.max(0.01, grow), m: morph, w0: 1.6 });
    const antK = t < T0(9) ? 0 : prog(t, T0(9) + 0.3, 1.4, ease.out);
    ant.visible = antK > 0.01; ant.scale.y = Math.max(0.01, antK); ant.position.y = 300 * (1 - antK);
    const paintY = t < T0(12) ? -1 : 360 * prog(t, T0(12) + 0.2, 2.6, ease.inOut);
    tower.paint(y => (y < paintY ? band(y) : GREY), paintY.toFixed(0));
    antSeg.forEach((m, k) => m.material.color.copy(300 + 33 / 4 * (k + 0.5) < paintY ? (k % 2 ? WHITE : ORANGE) : GREY));
    const glow = t >= T0(16) ? 0.18 * prog(t, T0(16) + 1.2, 1.5) : 0;
    tower.material.emissive.setHex(0xff8a3a); tower.material.emissiveIntensity = glow;
    winGlow.emissiveIntensity = t >= T0(16) ? prog(t, T0(16) + 1.2, 1.5) * 0.9 : 0;
    // sway in the quake
    towerG.rotation.z = shake.a * Math.sin(t * 5) * 0.006;
    // decks + lifts
    const dk = t < T0(14) ? 0 : prog(t, T0(14) + 0.5, 2.2, ease.out), dk2 = t < T0(14) ? 0 : prog(t, T0(14) + 1.2, 2.4, ease.out);
    deckMain.visible = dk > 0; deckTop.visible = dk2 > 0;
    deckMain.position.y = MAIN_Y * dk; deckTop.position.y = TOP_Y * dk2;
    lifts.forEach((m, k) => { m.visible = t >= T0(14) + 2.5; const u = ((t * 0.08 + k * 0.5) % 1), y = (u < 0.5 ? u * 2 : 2 - u * 2) * (MAIN_Y - 2); m.position.y = ease.smooth(y / (MAIN_Y - 2)) * (MAIN_Y - 2); });

    // S8 x-ray foundations
    const xr = t >= T0(8) - 0.01 && t < T0(9) ? prog(t, T0(8) + 0.1, 0.6) : 0;
    earthMat.opacity = 1 - 0.6 * xr; earthMat.depthWrite = xr < 0.3; lawnMat.opacity = 1 - 0.85 * xr; lawnMat.depthWrite = xr < 0.3;
    foot.visible = xr > 0.05;
    roots.forEach((r, n) => kit.growRod(r, xr > 0.05 ? clamp(prog(t, T0(8) + 0.7 + (n % 7) * 0.12, 1.3, ease.out)) : 0));

    // S9 ghost tower
    ghostG.visible = t >= T0(9) + 0.8 && t < T0(10);
    if (ghostG.visible) { const k = prog(t, T0(9) + 0.8, 1.0, ease.out); ghostG.scale.set(1, Math.max(0.01, k), 1); }

    // S10 steel piles
    piles.visible = t >= T0(10) - 0.01 && t < T0(11);
    const dropA = (n, a, list) => list.forEach((b, i) => { const ta = a + i * 0.035; b.visible = t > ta; b.position.y = b.userData.y0 + 25 * (1 - prog(t, ta, 0.35, ease.in)); });
    if (piles.visible) { dropA(0, T0(10) + 0.3, beamsA); dropA(0, T0(10) + 0.5, beamsB); }

    // S11-S12 plane
    pl.visible = t >= T0(11) && t < T0(13);
    if (pl.visible) {
      const u = (t - T0(11)) / (T0(13) - T0(11));
      const turn = prog(t, T0(12) + 0.6, 2.2, ease.inOut);
      const x = lerp(330, 120, Math.min(u * 1.25, 1)) - turn * 40, z = lerp(150, 70, Math.min(u * 1.25, 1)) + turn * 160;
      pl.position.set(x, 255 + turn * 15, z);
      pl.rotation.set(-turn * 0.6, Math.PI - 0.35 + turn * 1.2, 0);
      pl.userData.prop.rotation.x = t * 40;
    }

    // S13 painters
    paintG.visible = t >= T0(13) && t < T0(14);
    if (paintG.visible) {
      painters.forEach((o, k) => (o.arm.rotation.z = Math.sin(t * 9 + k * 1.7) * 0.6 - 2.6));
      const fk = prog(t, T0(13) + 0.2, D(13) - 0.3, ease.linear); fresh.scale.x = Math.max(0.01, 14 * fk); fresh.position.x = -7 + 7 * fk;
      puffs.forEach((m, k) => { const life = ((t - T0(13)) * 0.9 + k / puffs.length) % 1; const sp = (t - T0(13)) > 1.2;
        m.visible = sp; m.position.set(5 - life * 5, PY + 2 + life * 5 + Math.sin(k) * 0.6, PZ + 0.5 + life * 5 + Math.cos(k * 2) * 0.8); m.scale.setScalar(0.4 + life * 2.2); });
      puffMat.opacity = 0.6;
    }

    // S16 the newer tower
    newT.visible = t >= T0(16) && t < T0(17);

    // wind streaks: S4 at the pole, S5 around the tower, S6 at the leg
    let field = null;
    if (t >= T0(4) && t < T0(5)) field = { c: V3(0, poleH(t) * 0.5, 0), s: V3(260, 220, 120), v: 110 };
    else if (t >= T0(5) && t < T0(6)) field = { c: V3(0, 150, 0), s: V3(380, 300, 160), v: 120 };
    else if (t >= T0(6) && t < T0(7)) field = { c: V3(40, 55, 40), s: V3(160, 70, 90), v: 90 };
    streaks.forEach(o => {
      o.m.visible = !!field; if (!field) return;
      const x = field.c.x - field.s.x / 2 + (((o.x * field.s.x + field.v * t) % field.s.x) + field.s.x) % field.s.x;
      o.m.position.set(x, field.c.y + (o.y - 0.5) * field.s.y, field.c.z + (o.z - 0.5) * field.s.z);
      o.m.scale.set(field.s.x * 0.06 * o.l, 0.35, 0.35);
    });

    // Gus: lands on the antenna tip (S15), then the deck roof (S18)
    let gOn = false;
    if (t >= T0(15) && t < T0(15) + 2.4) {
      gOn = true; const k = prog(t, T0(15), 1.4, ease.out);
      gus.scale.setScalar(1.6);
      gus.position.set(lerp(-14, 0, k), antTop + lerp(10, 0, k), lerp(8, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.1 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(18) - 0.02) {
      gOn = true; gus.scale.setScalar(1.6);
      gus.position.set(GF.x, GF.y + Math.abs(Math.sin(t * 4)) * 0.04, GF.z);
      gus.rotation.set(0, GF.ry + Math.sin(t * 2.2) * 0.08, 0); gWings.forEach(w => (w.rotation.x = (0.15 + 0.12 * Math.max(0, Math.sin(t * 5))) * w.userData.side));
      camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), cu = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      nextB.position.copy(gus.position).addScaledVector(cr, 2.6).addScaledVector(cu, 0.9);
      showPop(nextB, t, T0(18) + 0.5, 1e9);
    }
    gus.visible = gOn; if (!gOn) nextB.visible = false;

    // screens show test bars, then Gus
    const gusTV = t >= T0(15) + 2.75 && t < T0(16);
    bigScreen.material = gusTV ? scrMats.gus : scrMats.bars; tvs.forEach(s => (s.material = bigScreen.material));

    // labels
    l150km.position.set(0, poleH(t) + 40, 0); showPop(l150km, t, (at(/^150/, T0(3), T1(3)) ?? T0(3) + 1.5) - 0.1, T0(4));
    l220.position.set(32, 78, 44); showPop(l220, t, (at(/^220/, T0(6), T1(6)) ?? T0(6) + 2.8) - 0.1, T0(7));
    l1923.position.set(40, 50, 52); showPop(l1923, t, (at(/^19/, T0(7), T1(7)) ?? T0(7) + 2.0) - 0.1, T0(8));
    l333.position.set(0, antTop + 34, 0); showPop(l333, t, (at(/^333/, T0(9), T1(9)) ?? T0(9) + 1.8) - 0.1, T0(10));
    l4000.position.set(pileA.x, 8, pileA.z); showPop(l4000, t, (at(/^4/, T0(10), T1(10)) ?? T0(10) + 1.2) - 0.1, T0(11));
    l3000.position.set(pileA.x, 13, pileA.z); showPop(l3000, t, (at(/^3/, T0(10), T1(10)) ?? T0(10) + 3.0) - 0.1, T0(11));
    lOrange.position.set(0, 370, 0); showPop(lOrange, t, T0(12) + 1.4, T0(13));
    l5.position.set(0, PY + 6.5, PZ); showPop(l5, t, (at(/^five|^5/i, T0(13), T1(13)) ?? T0(13) + 0.6), T0(14));
    lDeck1.position.copy(deckLabelPos(MAIN_Y + 6)); showPop(lDeck1, t, (at(/^150/, T0(14), T1(14)) ?? T0(14) + 2.4) - 0.1, T0(15));
    lDeck2.position.copy(deckLabelPos(TOP_Y + 10)); showPop(lDeck2, t, (at(/^250/, T0(14), T1(14)) ?? T0(14) + 3.4) - 0.1, T0(15));
    lFoot.position.set(42, 17, 42); showPop(lFoot, t, T0(8) + 1.0, T0(9));
    title.position.set(0, 402, 0); showPop(title, t, T0(17) + 0.5, T0(18));
    sub.position.set(0, 346, 0); showPop(sub, t, T0(17) + 1.0, T0(18));
  });

  // deck labels sit to the camera's left of the shaft in the S14 shot
  const S14from = V3(150, 175, 240);
  function deckLabelPos(y) { const f = V3(0, 0, 0).sub(S14from).setY(0).normalize(); const left = V3(f.z, 0, -f.x); return V3(0, y, 0).addScaledVector(left, -50); }

  // Gus final spot: on the main deck roof, outer corner facing the city
  const GF = { x: 10.5, y: ROOF + 0.4, z: 12.0, ry: -0.5 };

  // ---------------- camera ----------------
  const dir = L.withFollow(new Director(camera));
  const baseApply = dir.apply.bind(dir);
  dir.apply = t => { const i = baseApply(t); if (shake.a > 0) { camera.position.x += Math.sin(t * 47) * shake.a * 0.6; camera.position.y += Math.sin(t * 61 + 1) * shake.a * 0.5; } return i; };
  on(t => { shake.a = t >= T0(7) + 0.2 && t < T0(8) ? Math.sin(Math.PI * clamp((t - T0(7) - 0.2) / (D(7) - 0.1))) : 0; });

  // S0 hook: race down a street canyon toward the pulsing centre
  dir.follow(0, (t, u) => {
    const x = -505 + 120 * t, y = 10 + 3 * u;
    return { pos: [x, y, 130], look: [x + 60, 17 + 8 * u, 130 - 12 - 16 * u] };
  })
    // S1 masts popping up over the rooftops
    .add({ t0: T0(1), from: { pos: [-330, 78, 300], look: [-190, 18, 150] }, to: { pos: [-255, 62, 250], look: [-130, 20, 110] }, ease: ease.linear, push: 0, drift: 0.25 })
    // S2 one pole rises in the park
    .follow(T0(2), (t) => { const u = clamp((t - T0(2)) / D(2)), a = 0.35 + 1.1 * u, r = lerp(72, 50, u);
      return { pos: [Math.sin(a) * r, lerp(18, 12, u), Math.cos(a) * r], look: [0, lerp(22, 34, u), 0] }; })
    // S3-S4 rise with the pole, then the typhoon snaps it
    .follow(T0(3), (t) => {
      const H = poleH(t), w = prog(t, T0(4), 0.8);
      const yC = lerp(H * 0.8, H * 0.5, w), d = lerp(110 + H * 0.35, 150, w), a = 0.7 + (t - T0(3)) * 0.2;
      return { pos: [Math.sin(a) * d, yC - 10, Math.cos(a) * d], look: [0, yC + 6, 0] };
    })
    // S5 lattice legs spread and climb
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 150, radius2: 220, height: 30, height2: 160, a0: 0.2, a1: 1.9, lookY: 120 }, ease: ease.linear, push: 0 })
    // S6-S7 storm at the leg, then the quake
    .follow(T0(6), (t) => {
      const u = clamp((t - T0(6)) / (T0(8) - T0(6))), k = ease.smooth(clamp((t - T0(7) + 0.3) / 1.2));
      const pos = V3(lerp(86, 120, u), lerp(64, 56, u), lerp(70, 112, u)).lerp(V3(lerp(112, 120, u), lerp(16, 12, u), lerp(118, 132, u)), k);
      const look = V3(40, 58, 40).lerp(V3(30, 34, 30), k);
      return { pos: pos.toArray(), look: look.toArray() };
    })
    // S8 x-ray: footings + roots under a leg
    .add({ t0: T0(8), from: { pos: [92, 10, 100], look: [42, -12, 42] }, to: { pos: [76, 5, 84], look: [42, -13, 42] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S9 333 m, beside the Paris ghost
    .add({ t0: T0(9), from: { pos: [140, 150, 430], look: [80, 180, 0] }, to: { pos: [60, 175, 400], look: [85, 185, 0] }, ease: ease.linear, push: 0, drift: 0.25 })
    // S10 steel piles
    .add({ t0: T0(10), from: { pos: [16, 12, 104], look: [0, 6, 66] }, to: { pos: [-14, 9, 96], look: [0, 6, 66] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S11-S12 haze, plane, paint sweep
    .follow(T0(11), (t) => {
      let a, r, y, ly;
      if (t < T0(12)) { const u = (t - T0(11)) / D(11); a = lerp(0.95, 0.62, u); r = 170; y = lerp(50, 70, u); ly = lerp(150, 170, u); }
      else { const k = prog(t, T0(12) + 0.2, 2.6, ease.inOut), u = (t - T0(12)) / (T0(13) - T0(12)); a = lerp(0.62, -0.15, u); r = lerp(170, 190, k); y = lerp(70, 280, k); ly = lerp(170, 300, k); }
      return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, ly, 0] };
    })
    // S13 painters by hand
    .add({ t0: T0(13), from: { pos: [9, PY + 7, PZ + 8], look: [0, PY + 1.2, PZ] }, to: { pos: [-4, PY + 6, PZ + 7], look: [1, PY + 1.2, PZ] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S14 decks slide up
    .add({ t0: T0(14), from: { pos: S14from.toArray(), look: [0, 190, 0] }, to: { pos: [120, 195, 250], look: [0, 195, 0] }, ease: ease.linear, push: 0, drift: 0.12 })
    // S15 Gus on the antenna tip
    .follow(T0(15), (t) => { const u = clamp((t - T0(15)) / 2.4), a = 0.6 + (t - T0(15)) * 0.5, r = lerp(17, 10, u);
      return { pos: [Math.sin(a) * r, antTop + 3 - u, Math.cos(a) * r], look: [0, antTop + 0.6, 0] }; })
    // S15b every TV shows a pigeon
    .add({ t0: T0(15) + 2.4, from: { pos: [-125, 4, 197], look: [-172, 15, 176] }, to: { pos: [-140, 7, 184], look: [-176, 18, 178] }, ease: ease.linear, push: 0, drift: 0.12 })
    // S16 the newer, taller tower takes the signal; ours glows
    .add({ t0: T0(16), from: { pos: [-600, 40, 560], look: [-170, 270, -100] }, to: { pos: [-540, 75, 500], look: [-170, 280, -100] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S17 golden-hour reveal
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 330, radius2: 300, height: 150, height2: 190, a0: 0.2, a1: 0.9, lookY: 205 }, ease: ease.linear, push: 0 })
    // S18 Gus on the deck roof
    .add({ t0: T0(18), from: { pos: [GF.x + 11.5, GF.y + 3.6, GF.z + 18], look: [GF.x, GF.y + 6.2, GF.z] }, to: { pos: [GF.x + 5.5, GF.y + 3.3, GF.z + 15.5], look: [GF.x, GF.y + 6.0, GF.z] }, ease: ease.linear, push: 0, drift: 0.9 });

  dir.punch([at(/mast/, 0, T1(0)), at(/^150/, T0(3), T1(3)), tSnap + 0.3, at(/^220/, T0(6), T1(6)), at(/^19/, T0(7), T1(7)), at(/^333/, T0(9), T1(9)),
    at(/^4/, T0(10), T1(10)), at(/^3/, T0(10), T1(10)), T0(12) + 0.2, T0(15) + 2.75, T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.4, T0(3) + 1.5, T0(9) + 1.8, T0(12) + 1.4, T0(14) + 2.4, T0(17) + 0.5, T0(18) + 0.5, T0(15) + 2.75].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tSnap + 0.2, type: 'thud' }, { t: tSnap + 1.3, type: 'thud' }, { t: T0(10) + 1.8, type: 'thud' }, { t: T0(9) + 1.5, type: 'ding' }, { t: T0(12) + 2.8, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`tokyo-tower: ${tower.bars.length} bars, ${bodyA.length + bodyB.length} buildings, ${masts.length} masts`);
  if (DEBUG) {
    const upd = updaters.slice(); updaters.length = 0;
    updaters.push(t => { upd.forEach(f => f(t)); if (t >= T0(18)) { dir.apply(t); console.error('GUS ' + t.toFixed(2) + ' ' + JSON.stringify(window.gusBox(t))); } });
    window.gusBox = t => { const b = new THREE.Box3().setFromObject(gus); const pts = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z).project(camera)); const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return { w: +((Math.max(...xs) - Math.min(...xs)) / 2).toFixed(3), cy: +((1 - (Math.max(...ys) + Math.min(...ys)) / 2) / 2).toFixed(3), top: +((1 - Math.max(...ys)) / 2).toFixed(3), bot: +((1 - Math.min(...ys)) / 2).toFixed(3) }; };
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
