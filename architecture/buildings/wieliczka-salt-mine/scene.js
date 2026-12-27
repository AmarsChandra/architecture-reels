// Wieliczka Salt Mine — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a cutaway diorama. Ground surface y = 0; the cut face is the plane z = 0 (camera side is +z).
// The town sits on top (z < 0); the mine is carved into an FD deep face layer (z in [-FD, 0]) so every
// chamber is open toward the camera like a dollhouse. Water-bearing sand sits east (x > 72).
import { instBoxes, withFollow, hudPlace, liveLabel, HUD_D, miner, house, horse, crib, lattice } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const wordAt = (re, from = 0) => (W.find(w => w.s >= from - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const R = rng(1290);

  // ---------------- constants ----------------
  const FD = 8;
  const yF = L => -12 - 8.5 * L;
  const NLEV = 9;
  const X0 = -100, X1 = 120, YB = -96, OB = -6, AQ = 72;
  const SALT = [0xb2b9ad, 0x9fa89d, 0xc3c7ba, 0x949e95];
  const CLAY = 0x9b7b58, SAND = 0x8fb1bf;
  const bandOf = y => (y > OB ? -1 : Math.floor((OB - y) / 9) % SALT.length);
  const FRESH = new THREE.Color(0xd2d6ca), OLD = new THREE.Color(0x9ea596);
  // light fill from the camera side so open chambers never go dark
  const fill = new THREE.DirectionalLight(0xffffff, 0.4); fill.position.set(10, 30, 160); scene.add(fill, fill.target); fill.target.position.set(0, -40, 0);

  // ---------------- mine layout (holes in the face layer) ----------------
  const holes = [];
  const hole = (x0, x1, y0, h, kind, L, extra = {}) => { const o = { x0, x1, y0, y1: y0 + h, kind, L, dir: 'x', ...extra }; holes.push(o); return o; };
  const SX0 = -31, SX1 = -28.5;                         // main shaft
  const shaft0 = hole(SX0, SX1, yF(0), -yF(0), 'shaft', 0, { dir: 'down' });
  const bigRoom = hole(SX1, 6, yF(0), 5.5, 'room', 0);
  // level 1: rooms separated by thick pillars
  const shaft1 = hole(SX0, SX1, yF(1), yF(0) - yF(1), 'shaft', 1, { dir: 'down' });
  const L1 = [[SX1, -19], [-15, -6], [-2, 7], [11, 20], [24, 33]].map(([a, b]) => hole(a, b, yF(1), 4.2, 'room', 1));
  const pillars = [[-19, -15], [-6, -2], [7, 11], [20, 24]];
  // leak (level 2, east)
  const leakRoom = hole(46, 60, yF(2), 4.2, 'room', 2);
  const leak = hole(60, AQ, yF(2) + 1.2, 2.0, 'leak', 2, { dir: 'left' });
  // horse mill chamber (level 3) + hoist shaft down to level 6 + loading room
  const mill = hole(30, 58, yF(3), 6.5, 'room', 3);
  const HX0 = 44, HX1 = 47.5, HXC = (HX0 + HX1) / 2;
  const hoist = hole(HX0, HX1, yF(6), yF(3) - yF(6), 'shaft', 4, { dir: 'down' });
  const bottom = hole(36, 58, yF(6), 4.4, 'room', 6);
  // chapel (level 2, west)
  const chapel = hole(-24, 8, yF(2), 7.0, 'chapel', 2);
  // remaining levels (procedural), avoiding the special chambers
  const special = [leakRoom, mill, hoist, bottom, chapel];
  const busy = (L, a, b) => special.some(h => b > h.x0 - 2.5 && a < h.x1 + 2.5 && yF(L) < h.y1 + 1 && yF(L) + 4.2 > h.y0 - 1);
  const shaftDeep = hole(SX0, SX1, yF(8), yF(1) - yF(8), 'shaft', 2, { dir: 'down' });
  const levelRooms = [[bigRoom], L1];
  for (let L = 2; L < NLEV; L++) {
    const list = []; let x = SX1;
    while (x < 64) {
      const w = 6 + R() * 7, x1 = Math.min(66, x + w);
      if (x1 - x < 4) break;
      if (!busy(L, x, x1)) list.push(hole(x, x1, yF(L), 3.8, 'room', L));
      const gap = 2.5 + R() * 3;
      if (x1 + gap < 64 && !busy(L, x1, x1 + gap) && R() < 0.7) hole(x1, x1 + gap, yF(L), 1.8, 'corr', L);
      x = x1 + gap;
    }
    // a few rooms west of the shaft too
    for (let x2 = SX0 - 4 - R() * 3; x2 > -60; x2 -= 9 + R() * 4) { const w = 5 + R() * 3; list.push(hole(x2 - w, x2, yF(L), 3.6, 'room', L)); if (R() < 0.7) hole(x2, x2 + 2.4 + 0.01, yF(L), 1.7, 'corr', L); }
    levelRooms.push(list);
  }
  // corridor joining main shaft to the west rooms on L1/L0 (west side) — and ramps (small winzes) between levels
  const winzes = [];
  for (let L = 1; L < NLEV - 1; L++) {
    const cand = (levelRooms[L] || []).filter(h => h.kind === 'room' && h.x0 > -60 && h.x1 - h.x0 > 6 && !special.includes(h));
    const a = cand[Math.floor(R() * cand.length)]; if (!a) continue;
    const xc = lerp(a.x0 + 1.5, a.x1 - 3, R());
    const below = holes.filter(h => h.L === L + 1 && h.kind === 'room' && h.x0 < xc && h.x1 > xc + 1.5);
    if (!below.length) continue;
    winzes.push(hole(xc, xc + 1.5, yF(L + 1) + 3.6, yF(L) - yF(L + 1) - 3.6, 'winze', L + 1, { dir: 'down' }));
  }

  // ---------------- rock: back block, face slices, speckles ----------------
  const rock = new THREE.Group(); scene.add(rock);
  kit.box(rock, [X1 - X0, -YB, 260], 0xb8beb5, [(X0 + X1) / 2, YB, -FD - 130]);
  kit.plane(scene, [X1 - X0, 260], 0x9fbf7a, [(X0 + X1) / 2, 0.02, -130]);
  kit.plane(scene, [3000, 3000], 0x8f8a7d, [0, YB, 0]);
  kit.plane(scene, [3000, 1400], 0xa9c486, [0, -0.05, -900]);
  const ys = new Set([0, YB, OB]); holes.forEach(h => { ys.add(h.y0); ys.add(h.y1); });
  for (let k = 0; k < 12; k++) ys.add(OB - 9 * k);
  const yl = [...ys].filter(y => y <= 0 && y >= YB).sort((a, b) => b - a);
  const lists = { clay: [], sand: [], s0: [], s1: [], s2: [], s3: [] };
  const pushSlice = (a, b, ya, yb) => {
    const ym = (ya + yb) / 2, bnd = bandOf(ym);
    const put = (p, q, key) => q - p > 0.01 && lists[key].push({ p: [(p + q) / 2, ym, -FD / 2], s: [q - p, ya - yb, FD] });
    if (bnd < 0) return put(a, b, 'clay');
    if (ym > -44 && b > AQ) { put(a, Math.max(a, AQ), 's' + bnd); put(Math.max(a, AQ), b, 'sand'); return; }
    put(a, b, 's' + bnd);
  };
  for (let i = 0; i < yl.length - 1; i++) {
    const ya = yl[i], yb = yl[i + 1], ym = (ya + yb) / 2;
    const act = holes.filter(h => h.y0 <= yb + 1e-6 && h.y1 >= ya - 1e-6).sort((a, b) => a.x0 - b.x0);
    let x = X0;
    for (const h of act) { if (h.x0 > x) pushSlice(x, h.x0, ya, yb); x = Math.max(x, h.x1); }
    pushSlice(x, X1, ya, yb);
  }
  const faceMeshes = [instBoxes(rock, kit.mat(CLAY), lists.clay), instBoxes(rock, kit.mat(SAND), lists.sand), ...SALT.map((c, k) => instBoxes(rock, kit.mat(c), lists['s' + k]))];
  const inHole = (x, y, m = 0.4) => holes.some(h => x > h.x0 - m && x < h.x1 + m && y > h.y0 - m && y < h.y1 + m);
  const speck = [], speck2 = [], crystals = [], pebbles = [];
  for (let n = 0; n < 9000; n++) {
    const x = X0 + 2 + R() * (X1 - X0 - 4), y = -0.6 - R() * (-YB - 2), s = 0.25 + R() * 1.0;
    if (inHole(x, y, s)) continue;
    if (y > OB) { pebbles.push({ p: [x, y, 0.02], s: [s, s * 0.6, 0.08] }); continue; }
    if (x > AQ && y > -44) { pebbles.push({ p: [x, y, 0.02], s: [s * 0.7, s * 0.5, 0.08] }); continue; }
    const r = R();
    (r < 0.45 ? speck : r < 0.85 ? speck2 : crystals).push({ p: [x, y, 0.02], s: [s * (1 + R() * 1.5), s * 0.45, 0.08], r: (R() - 0.5) * 0.5 });
  }
  for (let y = OB - 1.5; y > YB + 1; y -= 2.2 + R() * 1.6) for (let x = X0; x < X1;) { const len = 3 + R() * 10; if (!inHole(x + len / 2, y, len / 2)) speck.push({ p: [x + len / 2, y, 0.025], s: [len, 0.16 + R() * 0.12, 0.06], r: (R() - 0.5) * 0.04 }); x += len + 1 + R() * 6; }
  holes.forEach(h => { const n = Math.floor((h.x1 - h.x0) * (h.y1 - h.y0) * 0.35); for (let q = 0; q < n; q++) { const sz = 0.2 + R() * 0.5; (R() < 0.5 ? speck : speck2).push({ p: [h.x0 + R() * (h.x1 - h.x0), h.y0 + 0.3 + R() * (h.y1 - h.y0 - 0.5), -FD + 0.23], s: [sz * 2, sz * 0.5, 0.05] }); } });
  instBoxes(rock, kit.mat(0x5d665e), speck, false); instBoxes(rock, kit.mat(0xf4f6ef), speck2, false);
  instBoxes(rock, kit.mat(0xf6fbff, { emissive: 0xcfe6ff, emissiveIntensity: 0.35 }), crystals, false);
  instBoxes(rock, kit.mat(0x6f5a44), pebbles, false);

  // ---------------- chamber interiors + plugs ----------------
  const interior = new THREE.Group(); scene.add(interior);
  holes.forEach(h => {
    const w = h.x1 - h.x0, hh = h.y1 - h.y0, cx = (h.x0 + h.x1) / 2;
    h.mat = kit.mat(0x9ea596, { unique: true });
    if (h.kind === 'leak') h.mat.color.set(0x5aa6cf);
    h.back = kit.box(interior, [w, hh, 0.2], 0, [cx, h.y0, -FD + 0.1], { material: h.mat });
    h.floor = kit.box(interior, [w, 0.12, FD], 0, [cx, h.y0, -FD / 2], { material: h.mat });
    if (h.kind === 'room' && w > 6) h.lamp = kit.box(interior, [0.4, 0.4, 0.3], 0xffc361, [h.x0 + w * (0.3 + R() * 0.4), h.y0 + hh * 0.6, -FD + 0.3], { emissive: 0xffa21f, emissiveIntensity: 1.3 });
    const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0.5, 0.5, 0);
    const bc = bandOf((h.y0 + h.y1) / 2);
    h.plug = new THREE.Mesh(g, kit.mat(bc < 0 ? CLAY : h.kind === 'leak' && false ? SAND : SALT[bc])); h.plug.castShadow = h.plug.receiveShadow = true;
    h.plug.position.set(h.x0, h.y0, -FD / 2); h.plug.scale.set(w, hh, FD + 0.04); rock.add(h.plug);
  });
  // carve schedule
  shaft0.carve = [T0(1) + 0.1, 1.3];
  bigRoom.carve = [T0(1) + 1.3, D(1) - 1.0];
  shaft1.carve = [T0(5) - 0.05, 0.5];
  L1.forEach((h, i) => (h.carve = [T0(5) + 0.4 + i * (D(5) - 1.2) / 5, (D(5) - 1.2) / 5]));
  leakRoom.carve = [T0(9) - 0.3, 0.1];
  leak.carve = [T0(9) + 0.4, D(9) - 0.8];
  for (const h of [mill, hoist, bottom]) h.carve = [T0(11) - 0.3, 0.1];
  const wLevel = wordAt(/^level/i, T0(15)) ?? T0(15);
  shaftDeep.carve = [T0(15) + 0.1, D(15) * 0.55];
  holes.forEach(h => {
    if (h.carve) return;
    h.carve = [T0(15) + 0.2 + (h.L - 2) * (D(15) * 0.55) / (NLEV - 2) + (h.x0 + 60) / 130 * 0.3, 0.45];
    if (h.kind === 'winze') h.carve = [T0(15) + 0.2 + (h.L - 1.5) * (D(15) * 0.55) / (NLEV - 2), 0.3];
  });

  // ---------------- people ----------------
  const workers = [];
  holes.forEach(h => {
    if (h.kind !== 'room' || h === bigRoom || h === mill || h === leakRoom) return;
    const n = 1 + Math.floor(R() * 2.5);
    for (let k = 0; k < n; k++) workers.push({ p: miner(kit, interior, [0, h.y0 + 0.06, -2 - R() * 4], R() * 6), h, ph: R() * 6.28, sp: 0.3 + R() * 0.5, pick: R() < 0.5 });
  });
  const diggers = [0, 1, 2, 3].map(k => { const d = miner(kit, scene, [0, bigRoom.y0 + 0.06, -1.6 - k * 1.5], k * 1.7); d.rotation.y = Math.PI; return d; });
  const chips = []; for (let n = 0; n < 30; n++) { const c = kit.box(scene, [0.22, 0.22, 0.22], 0xf2f5ee, [0, 0, 0], { center: true }); c.castShadow = false; chips.push({ c, a: R(), b: R(), d: R() }); }
  const roomFolk = [0, 1, 2, 3, 4].map(k => miner(kit, scene, [-20 + k * 4.5, bigRoom.y0 + 0.06, -2 - (k % 3) * 1.6], k));

  // ---------------- creep: sagging ceiling + squeezing walls (S3) ----------------
  const bx = (bigRoom.x0 + bigRoom.x1) / 2, bw = bigRoom.x1 - bigRoom.x0;
  const sag = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), kit.mat(SALT[0]));
  sag.position.set(bx, bigRoom.y1, -FD / 2); sag.scale.set(bw / 2, 0.01, FD / 2); sag.castShadow = true; rock.add(sag);
  const squeeze = [-1, 1].map(s => kit.box(rock, [1, 5.5, FD], SALT[0], [s < 0 ? bigRoom.x0 : bigRoom.x1, bigRoom.y0, -FD / 2]));
  const arrowMat = kit.mat(0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.4 });
  const arrows = [-10, -1, 0, 1].slice(1).map((k, i) => { const a = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 4), arrowMat); a.rotation.x = Math.PI; a.position.set(bx + (i - 1) * 9, bigRoom.y1 - 1.5, 0.6); scene.add(a); return a; });

  // ---------------- pillar highlights (S5) ----------------
  const pilMat = new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: 0, depthWrite: false });
  const pilPanels = pillars.map(([a, b]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 4.2), pilMat); m.position.set((a + b) / 2, yF(1) + 2.1, 0.06); m.renderOrder = 3; scene.add(m); return m; });

  // ---------------- crack + falling chunks (S6) ----------------
  const crackRoom = L1[1];
  const crackSegs = []; { let x = crackRoom.x0 + 2.5, y = crackRoom.y1 - 0.2; for (let k = 0; k < 7; k++) { const nx = x + 0.6 + R() * 0.9, ny = y - 0.55; crackSegs.push(kit.rod(scene, [x, y, -FD + 0.25], [nx, ny, -FD + 0.25], 0.09, 0x2a2622)); x = nx; y = ny; } }
  const chunks = []; for (let n = 0; n < 9; n++) chunks.push({ m: kit.box(scene, [0.5 + R() * 0.5, 0.4 + R() * 0.4, 0.5 + R() * 0.4], SALT[1], [0, 0, 0], { center: true }), x: crackRoom.x0 + 1 + R() * 7, z: -1.5 - R() * 5, d: R() * 0.9 });

  // ---------------- timber cribs (S7) ----------------
  const cribs = [];
  for (const x of [-22, -12.5, -3]) cribs.push({ ...crib(kit, scene, [x, bigRoom.y0 + 0.06, -4], 2.6, 5.4), t: 0 });
  L1.forEach(h => cribs.push({ ...crib(kit, scene, [(h.x0 + h.x1) / 2 + 1, h.y0 + 0.06, -4.2], 2.2, 4.1), t: 0 }));
  cribs.forEach((c, i) => { c.t = T0(7) + 0.3 + i * 0.42; });

  // ---------------- water: drop, leak, plug, shield (S8-S10) ----------------
  const waterMat = kit.mat(0x4fa3cf, { roughness: 0.2, emissive: 0x2a7fb0, emissiveIntensity: 0.35 });
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), waterMat); drop.scale.set(1.6, 2.2, 1.6); scene.add(drop);
  const aqDrops = []; for (let n = 0; n < 70; n++) { const m = kit.box(scene, [0.35, 0.6, 0.1], 0x7fd0ff, [0, 0, 0], { center: true, emissive: 0x3aa0e0, emissiveIntensity: 0.6 }); aqDrops.push({ m, x: AQ + 1 + R() * 46, y: -6 - R() * 38, v: 1 + R() * 2 }); }
  const leakWater = kit.box(scene, [1, 1.6, FD - 0.8], 0, [0, leak.y0 + 0.2, -FD / 2], { material: waterMat });
  const roomWater = kit.box(scene, [leakRoom.x1 - leakRoom.x0 - 0.2, 1, FD - 0.6], 0, [(leakRoom.x0 + leakRoom.x1) / 2, leakRoom.y0 + 0.1, -FD / 2], { material: waterMat });
  const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x3f8fc4, transparent: true, opacity: 0.55, depthWrite: false })); blob.position.set(62, leak.y0 + 1, 0.07); blob.renderOrder = 3; scene.add(blob);
  const grout = kit.box(scene, [AQ - 60, 2.0, FD], 0x7c8288, [66, leak.y0, -FD / 2]);
  const shieldMat = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0, depthWrite: false });
  const shield = new THREE.Mesh(new THREE.PlaneGeometry(AQ - 62, 38), shieldMat); shield.position.set((62 + AQ) / 2, -25, 0.08); shield.renderOrder = 3; scene.add(shield);
  const shieldEdges = [[62, -6, 62, -44], [AQ, -6, AQ, -44]].map(([a, b, c, d]) => kit.rod(scene, [a, b, 0.3], [c, d, 0.3], 0.3, 0xffb02e, { emissive: 0xffb02e, emissiveIntensity: 0.6 }));
  const pump = [0, 1].map(k => miner(kit, scene, [50 + k * 3, leakRoom.y0 + 0.06, -2.5 - k * 1.5], k * 2));

  // ---------------- horse mill + hoist (S11-S14) ----------------
  const MY = mill.y0 + 0.06, DX = 52.5, DZ = -4;
  const millG = new THREE.Group(); millG.position.set(DX, MY, DZ); scene.add(millG);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 3.2, 14), kit.mat(0x8a6a4a)); drum.position.y = 2.2; drum.castShadow = true; millG.add(drum);
  for (let k = 0; k < 6; k++) kit.box(drum, [0.12, 3.25, 0.12], 0x5a3a28, [Math.cos(k) * 1.0, -1.6, Math.sin(k) * 1.0]);
  kit.box(millG, [0.4, 6.3, 0.4], 0x6b4f36, [0, 0, 0]);
  const arm = new THREE.Group(); arm.position.y = 1.6; millG.add(arm);
  kit.box(arm, [6.4, 0.25, 0.25], 0x6b4f36, [0, 0, 0], { center: true });
  const horses = [-1, 1].map(s => { const h = horse(kit, arm, s < 0 ? 0x6e4a2c : 0xc9b18f); h.position.set(s * 2.9, -1.6, 0); h.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; return h; });
  const pulley = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.18, 6, 16), kit.mat(0x5a3a28)); pulley.position.set(HXC, mill.y1 - 1.3, DZ); scene.add(pulley);
  kit.box(scene, [0.3, mill.y1 - pulley.position.y, 0.3], 0x6b4f36, [HXC, pulley.position.y, DZ - 0.7]);
  const ropeA = kit.rod(scene, [DX - 0.9, MY + 3.2, DZ], [HXC + 0.9, pulley.position.y, DZ], 0.08, 0xe2cf9f);
  const ropeB = kit.rod(scene, [HXC, pulley.position.y, DZ], [HXC, pulley.position.y - 1, DZ], 0.08, 0xe2cf9f);
  const load = new THREE.Group(); scene.add(load);
  kit.box(load, [2.0, 1.6, 2.0], 0xe9ece6, [0, 0, 0]);
  kit.box(load, [2.2, 0.2, 2.2], 0x6b4f36, [0, -0.1, 0]);
  kit.box(load, [1.2, 0.9, 1.2], 0xdfe3dc, [0.2, 1.6, 0.1]);
  const LOAD0 = bottom.y0 + 0.1, LOAD1 = mill.y0 + 0.3;
  const pile = []; for (let n = 0; n < 14; n++) pile.push(kit.box(scene, [1.6, 1.1, 1.6], n % 3 ? 0xe4e7e0 : 0xcfd4cc, [39 + (n % 5) * 1.9 - (n > 9 ? 0 : 0), bottom.y0 + 0.06 + Math.floor(n / 5) * 1.1, -2.6 - (n % 2) * 2.5]));
  const loaders = [0, 1, 2].map(k => miner(kit, scene, [49 + k * 2.4, bottom.y0 + 0.06, -2 - k * 1.4], k * 2.3));
  const millFolk = [0, 1].map(k => kit.person(scene, [34 + k * 3, MY, -2.5 - k * 2]));

  // ---------------- chapel (S16) ----------------
  const chap = new THREE.Group(); scene.add(chap);
  const cx0 = chapel.x0, cx1 = chapel.x1;
  for (let x = cx0 + 1; x < cx1 - 0.5; x += 2) for (let z = -FD + 1; z < -0.3; z += 2) kit.box(chap, [1.9, 0.06, 1.9], ((x - cx0) / 2 + z / 2) % 2 < 1 ? 0xe8e2cf : 0xb7b9ae, [x + 0.5, chapel.y0 + 0.13, z]);
  for (let x = cx0 + 3; x < cx1 - 2; x += 5) kit.box(chap, [3, 3.2, 0.3], 0xf0eee2, [x, chapel.y0 + 1.6, -FD + 0.3], { emissive: 0xfff2cf, emissiveIntensity: 0.15 });
  for (const x of [cx0 + 1, cx1 - 1]) for (let k = 0; k < 2; k++) kit.box(chap, [1.0, 6.8, 1.0], 0xe4e6dc, [x, chapel.y0, -FD + 1 + k * 4]);
  const chandeliers = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(); g.position.set(cx0 + 5 + k * 7.3, chapel.y1, -4); chap.add(g);
    kit.box(g, [0.08, 1.6, 0.08], 0xd9d2b8, [0, -1.6, 0]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.1, 6, 18), kit.mat(0xfff0c8, { emissive: 0xffd27a, emissiveIntensity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.y = -1.8; g.add(ring);
    for (let q = 0; q < 6; q++) kit.box(g, [0.18, 0.3, 0.18], 0xffffff, [Math.cos(q) * 1.0, -1.65, Math.sin(q) * 1.0], { center: true, emissive: 0xffe2a0, emissiveIntensity: 1.4 });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), kit.mat(0xffffff, { emissive: 0xfff3d0, emissiveIntensity: 1.1 })); gem.position.y = -2.4; g.add(gem);
    chandeliers.push(g);
  }
  const visitors = []; for (let n = 0; n < 12; n++) visitors.push({ p: kit.person(chap, [0, chapel.y0 + 0.15, -1.5 - (n % 4) * 1.5]), ph: R() * 6.28, sp: 0.25 + R() * 0.3 });
  chap.visible = false;

  // ---------------- route trace (S17) ----------------
  const routeMat = new THREE.MeshBasicMaterial({ color: 0xffc94a });
  const routes = [];
  const addRoute = (a, b, t0, dur) => { const m = kit.rod(scene, a, b, 0.45, 0, { material: routeMat }); m.castShadow = false; routes.push({ m, t0, dur }); };
  const tR = T0(17) + 0.2, dR = D(17) - 0.6;
  addRoute([-29.75, 0.5, 0.4], [-29.75, yF(8) + 0.6, 0.4], tR, dR * 0.5);
  for (let L = 0; L < NLEV; L++) {
    const hs = holes.filter(h => h.L === L && (h.kind === 'room' || h.kind === 'corr' || h.kind === 'chapel'));
    if (!hs.length) continue;
    const a = Math.min(...hs.map(h => h.x0)), b = Math.max(...hs.map(h => h.x1)), y = yF(L) + 0.6;
    const ta = tR + (L / NLEV) * dR * 0.5;
    addRoute([-29.75, y, 0.4], [b - 0.5, y, 0.4], ta, dR * 0.5);
    if (a < -31) addRoute([-29.75, y, 0.4], [a + 0.5, y, 0.4], ta, dR * 0.4);
  }
  winzes.forEach(h => addRoute([(h.x0 + h.x1) / 2, h.y1 + 0.5, 0.4], [(h.x0 + h.x1) / 2, h.y0 - 3, 0.4], tR + dR * 0.35, dR * 0.3));
  addRoute([HXC, yF(3) + 0.6, 0.4], [HXC, yF(6) + 0.6, 0.4], tR + dR * 0.3, dR * 0.3);

  // ---------------- surface: town, headframe ----------------
  const town = new THREE.Group(); scene.add(town);
  const houses = [];
  const WALLS = [0xf1e6d2, 0xe9d7b9, 0xf4efe6, 0xdcc6a4, 0xeadfcf], ROOFS = [0xb24a32, 0xa33f2c, 0xc0623f, 0x8e3a2a];
  for (let k = 0; k < 18; k++) {
    const x = -95 + k * 11.5 + R() * 2;
    if (Math.abs(x + 29.75) < 10) continue;
    houses.push(house(kit, town, [x, -24 - R() * 2], 7 + R() * 2, 6, 4 + R() * 3, WALLS[k % 5], ROOFS[k % 4], 0));
    houses.push(house(kit, town, [x + 4, -42 - R() * 3], 7 + R() * 2, 6, 4 + R() * 4, WALLS[(k + 2) % 5], ROOFS[(k + 1) % 4], 0));
  }
  for (let k = 0; k < 14; k++) houses.push(house(kit, town, [-95 + k * 15, -62 - R() * 10], 8, 7, 5 + R() * 5, WALLS[k % 5], ROOFS[k % 4], 0));
  for (let k = 0; k < 26; k++) kit.tree(town, [-100 + R() * 220, 0, -8 - R() * 70], 0.8 + R() * 0.5);
  const road = kit.box(scene, [220, 0.06, 6], 0x77736b, [10, 0.02, -15]);
  const cars = [0, 1, 2, 3, 4].map(k => kit.car(scene, [0, 0.05, -15 + (k % 2 ? 1.5 : -1.5)], P.cars[k + 1], k % 2 ? Math.PI : 0));
  const walkers = []; for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(town, [0, 0, 0]), x0: R() * 200, v: (R() < 0.5 ? -1 : 1) * (1 + R() * 0.8), z: -18.6 - R() * 2.2 });
  // salt carts (horse + cart with white blocks) on the road
  const saltCarts = [0, 1].map(k => {
    const g = new THREE.Group(); scene.add(g);
    const h = horse(kit, g, k ? 0x5e3d24 : 0x8a6038); h.position.set(2.2, 0, 0);
    kit.box(g, [3, 0.3, 1.8], 0x8a6a4a, [-1, 0.7, 0]);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 12), kit.mat(0x5a3a28)); w.rotation.x = Math.PI / 2; w.position.set(-1, 0.6, s * 0.95); g.add(w); }
    for (let q = 0; q < 4; q++) kit.box(g, [0.9, 0.7, 0.8], 0xeef0ea, [-1.9 + (q % 2) * 1.2, 1.0 + Math.floor(q / 2) * 0.7, (q % 2 - 0.5) * 0.6]);
    kit.person(g, [-0.4, 1.0, 0], 0.85);
    return { g, h, k };
  });
  // headframe over the main shaft
  const HF = new THREE.Group(); HF.position.set(-29.75, 0, -4); scene.add(HF);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.rod(HF, [sx * 2.4, 0, sz * 2.4], [sx * 0.9, 11, sz * 0.9], 0.22, 0x7a5638, { shadow: true });
  kit.box(HF, [2.6, 0.5, 2.6], 0x5a3a28, [0, 11, 0]);
  kit.box(HF, [5.2, 0.3, 5.2], 0x6b4f36, [0, 4.5, 0]);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.18, 6, 18), kit.mat(0x3a2f27)); wheel.position.set(0, 12.5, 0); HF.add(wheel);
  const shed = kit.box(scene, [8, 4, 6], 0xd8c4a2, [-40, 0, -6]);
  kit.box(scene, [8.6, 0.5, 6.6], 0x9b4a34, [-40, 4, -6]);
  const gus = kit.pigeon(scene, 0.42); gus.visible = false;

  // ---------------- props: depth ruler, tower ----------------
  const RX = -66;
  const ruler = kit.rod(scene, [RX, 0, 1], [RX, yF(8), 1], 0.45, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.3 });
  const ticks = []; for (let k = 0; k < NLEV; k++) ticks.push(kit.box(scene, [3, 0.5, 0.5], 0xffffff, [RX, yF(k), 1], { center: true }));
  const tower = lattice(kit, scene, [-80, yF(8), 8], -yF(8) + 1.0, 0x8e6f58);
  const towerBase = kit.box(scene, [20, 0.6, 20], 0x8e959c, [-80, yF(8) - 0.6, 8]);
  tower.visible = towerBase.visible = false;

  // ---------------- HUD overlays (camera-locked; above/below the caption band) ----------------
  const hud = [];
  const TOP = 0.62, BOTTOM = -0.64;
  const fit = (s, maxW = 9.2) => { if (s.scale.x > maxW) { s.scale.multiplyScalar(maxW / s.scale.x); s.userData.baseScale = s.scale.clone(); } return s; };
  const H = (text, h, oy, a, b, opts = {}) => { const s = fit(kit.label(scene, text, [0, 0, 0], h, opts)); s.visible = false; const e = { s, ox: opts.ox ?? 0, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  const HB = (text, h, ox, oy, a, b) => { const s = fit(kit.bubble(scene, text, [0, 0, 0], h), 8); s.visible = false; const e = { s, ox, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  const HL = (h, oy, a, b, maxChars = 10) => { const s = liveLabel(scene, [0, 0, 0], h, { maxChars }); s.visible = false; const e = { s, ox: 0, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  const w700 = wordAt(/^700|^seven/i, 0) ?? 3.6;
  const w10 = wordAt(/^10|^ten/i, T0(5)) ?? T1(5) - 1.2;
  const wTon = wordAt(/^two|^2/i, T0(12)) ?? T1(12) - 1.6;
  const w327 = wordAt(/^327|^three/i, T0(15)) ?? T0(15) + 3.0;
  const wEif = wordAt(/^Eiffel/i, T0(15)) ?? T1(15) - 1.2;
  const w54 = wordAt(/^54|^fifty/i, T0(16)) ?? T1(16) - 1.6;
  const w245 = wordAt(/^245|^two/i, T0(17)) ?? T1(17) - 2.2;
  const wNine = wordAt(/^nine/i, T0(15)) ?? T0(15) + 1.4;
  H('700 YEARS', 1.5, TOP, w700, T0(1));
  H('ROCK SALT', 1.3, BOTTOM, 0.6, T0(1));
  H('ONE BIG ROOM', 1.3, TOP, bigRoom.carve[0] + 0.4, T0(2));
  H('!', 2.4, TOP, T0(2) + 0.05, T0(3), { color: '#ff4a2e', stroke: '#ffffff' });
  H('SALT CREEPS', 1.4, TOP, T0(3) + 0.5, T0(4));
  H('PILLARS', 1.4, TOP, T0(5) + 1.0, w10);
  H('UP TO 10 m WIDE', 1.25, BOTTOM, w10, T0(6));
  H('CRACK!', 1.5, TOP, T0(6) + 0.4, T0(7), { color: '#ffdddd' });
  H('TIMBER CRIBS', 1.4, TOP, T0(7) + 0.6, T0(8));
  H('WATER', 1.5, TOP, T0(8) + 0.05, T0(9), { color: '#bfe8ff' });
  H('SALT DISSOLVES', 1.3, TOP, T0(9) + 0.6, T0(10));
  H('PLUGGED', 1.3, BOTTOM, T0(10) + 0.5, T0(11));
  H('SALT SHIELD', 1.4, TOP, T0(10) + 2.0, T0(11));
  H('TONNES OF SALT', 1.3, TOP, T0(11) + 0.4, T0(12));
  H('HORSE MILL', 1.4, TOP, T0(12) + 0.5, wTon);
  H('2+ TONNES', 1.4, BOTTOM, wTon, T0(13));
  HB('Wheee!', 1.8, -0.3, 0.3, T0(14) + 1.6, T0(14) + 3.4);
  HB('…dizzy', 1.8, -0.3, 0.3, T0(14) + 3.6, T0(15));
  H('9 LEVELS', 1.5, TOP, wNine, wEif - 0.1);
  const depthL = HL(1.4, BOTTOM, w327 - 0.1, T0(16), 6);
  H('EIFFEL TOWER', 1.4, TOP, wEif, T0(16));
  H('CARVED IN SALT', 1.3, TOP, T0(16) + 1.2, T0(17));
  H('≈ 54 m LONG', 1.3, BOTTOM, w54, T0(17));
  const kmL = HL(1.5, TOP, T0(17) + 0.4, T0(18), 7);
  H('WIELICZKA SALT MINE', 1.45, 0.68, T0(18) + 0.6, T0(19) + 0.4, { color: '#fff6e0' });
  H('near Kraków, Poland', 1.0, -0.66, T0(18) + 1.1, T0(19) + 0.4, { color: '#fff6e0' });
  HB('Next?', 1.8, -0.15, 0.3, T0(19) + 0.5, 1e9);

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const loadY = t => lerp(LOAD0, LOAD1, prog(t, T0(12) + 0.4, T0(14) + 0.4 - T0(12) - 0.4, ease.inOut));
  const millA = t => (t - T0(11)) * 1.1;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    focusSun(t < T0(8) ? -10 : t < T0(15) ? 45 : 0, -30, -4);

    hud.forEach(e => { e.s.visible = t >= e.a && t < e.b; if (e.s.visible) kit.popScale(e.s, popK(t, e.a)); });

    // carving
    holes.forEach(h => {
      const k = h.carve ? prog(t, h.carve[0], h.carve[1], ease.linear) : 0;
      const w = h.x1 - h.x0, hh = h.y1 - h.y0;
      h.plug.visible = k < 0.999;
      if (h.dir === 'down') { h.plug.position.set(h.x0, h.y0, -FD / 2); h.plug.scale.set(w, Math.max(0.001, (1 - k) * hh), FD + 0.04); }
      else if (h.dir === 'left') { h.plug.position.x = h.x0; h.plug.scale.x = Math.max(0.001, (1 - k) * w); }
      else { h.plug.position.x = h.x0 + k * w; h.plug.scale.x = Math.max(0.001, (1 - k) * w); }
      h.k = k;
      const tEnd = h.carve ? h.carve[0] + h.carve[1] : 1e9;
      if (h.kind !== 'leak') h.mat.color.copy(FRESH).lerp(OLD, prog(t, tEnd, 2.0));
    });

    // workers wander once their room is open (only after S15 for the new levels)
    workers.forEach(d => {
      const h = d.h; d.p.visible = (h.k ?? 0) > 0.95 && !(h === bottom && t < T0(11));
      if (!d.p.visible) return;
      const half = (h.x1 - h.x0) / 2 - 0.8;
      d.p.position.x = (h.x0 + h.x1) / 2 + Math.sin(t * d.sp + d.ph) * half;
      d.p.position.y = h.y0 + 0.06 + Math.abs(Math.sin(t * 7 + d.ph)) * 0.08;
      if (d.pick) d.p.userData.swing(t);
    });

    // S1 diggers at the big-room front
    const dOn = t >= bigRoom.carve[0] && t < T0(2);
    const fx = bigRoom.x0 + (bigRoom.k ?? 0) * bw;
    diggers.forEach((d, n) => { d.visible = dOn; if (dOn) { d.position.x = Math.max(bigRoom.x0 + 0.6, fx - 0.9 - n * 0.6); d.userData.swing(t); } });
    chips.forEach(({ c, a, b, d }) => {
      c.visible = dOn; if (!dOn) return;
      const u = (t * 1.6 + a) % 1;
      c.position.set(fx - u * (1.5 + b * 2), bigRoom.y0 + 1.2 + b * 2.4 + u * 2.2 - u * u * 4.2, -1 - d * 6); c.rotation.set(t * 5 + a * 9, t * 4 + b, 0);
    });

    // S2-S4 creep: ceiling bulges, walls squeeze, people back away; S4 resets
    const ck = prog(t, T0(3) + 0.2, D(3) - 0.4, ease.inOut) * (1 - prog(t, T0(4), 0.6, ease.inOut));
    sag.scale.y = Math.max(0.01, ck * 2.6); sag.visible = ck > 0.005;
    squeeze.forEach((m, i) => { m.visible = ck > 0.005; m.scale.x = Math.max(0.01, ck * 1.6); m.position.x = i ? bigRoom.x1 - ck * 0.8 : bigRoom.x0 + ck * 0.8; });
    arrows.forEach((a, i) => { a.visible = t >= T0(3) + 0.3 && t < T0(4); a.position.y = bigRoom.y1 - 1.6 - ((t * 2 + i * 0.3) % 1) * 1.4; });
    roomFolk.forEach((p, n) => {
      p.visible = t >= T0(2) && t < T0(7) + 0.1;
      const base = -22 + n * 5;
      const away = ck * (n < 2 ? -3 : 3);
      p.position.set(base + Math.sin(t * 1.3 + n) * 1.2 + away, bigRoom.y0 + 0.06 + Math.abs(Math.sin(t * 8 + n)) * 0.08, -2 - (n % 3) * 1.6);
      p.userData.swing(t * (t < T0(3) ? 1 : 0.2));
    });

    // S5 pillar glow
    pilMat.opacity = 0.42 * prog(t, T0(5) + 1.0, 0.5) * (1 - prog(t, T0(6) + 0.2, 0.5)) * (0.75 + 0.25 * Math.sin(t * 6));
    pilPanels.forEach(m => (m.visible = pilMat.opacity > 0.01));

    // S6 crack + chunks
    crackSegs.forEach((m, k) => { const kk = prog(t, T0(6) + 0.2 + k * 0.12, 0.15, ease.linear); kit.growRod(m, t < T0(6) ? 0 : Math.max(0.002, kk)); });
    chunks.forEach(c => {
      const tt = t - (T0(6) + 0.8 + c.d);
      c.m.visible = t >= T0(6) + 0.3 && t < T0(8);
      const y = Math.max(crackRoom.y0 + 0.3, crackRoom.y1 - 0.4 - (tt > 0 ? 9.8 * tt * tt / 2 : 0));
      c.m.position.set(c.x, y, c.z); c.m.rotation.set(tt > 0 ? Math.min(tt, 0.6) * 4 : 0, c.d * 3, 0);
    });

    // S7 cribs stack log by log
    cribs.forEach(c => c.layers.forEach((L, k) => {
      const kk = prog(t, c.t + k * 0.09, 0.22, ease.out);
      L.visible = kk > 0.001; L.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * kk));
      L.position.y = (L.userData.y0 ??= L.position.y) + (1 - kk) * 1.6;
    }));

    // S8 drop falls into the sand; aquifer droplets trickle (S8-S10)
    drop.visible = t >= T0(8) - 0.05 && t < T0(9) + 0.6;
    const dk = prog(t, T0(8), D(8) + 0.5, ease.in);
    drop.position.set(84, lerp(30, -3, dk), -3); drop.rotation.y = t;
    aqDrops.forEach(d => { d.m.visible = t >= T0(8) && t < T0(11); const y = -6 - (((-6 - d.y) + t * d.v * 3) % 38); d.m.position.set(d.x, y, 0.12); });
    // S9 leak eats into the salt
    const lk = leak.k ?? 0;
    leakWater.visible = lk > 0.01 && t < T0(10) + 0.6; leakWater.scale.x = Math.max(0.01, lk * (AQ - 60)); leakWater.position.x = AQ - lk * (AQ - 60) / 2;
    const rw = prog(t, T0(9) + 1.4, D(9) - 1.2) * (1 - prog(t, T0(10) + 0.8, 2.4));
    roomWater.visible = rw > 0.01; roomWater.scale.y = Math.max(0.01, rw * 3.2);
    const bk = prog(t, T0(9) + 0.8, D(9) - 0.6, ease.out) * (1 - prog(t, T0(10) + 0.4, 0.6));
    blob.visible = bk > 0.01; blob.scale.setScalar(Math.max(0.01, 1 + bk * 2.6 + Math.sin(t * 5) * 0.15));
    // S10 grout plug + shield
    const gk = popK(t, T0(10) + 0.3, 0.5);
    grout.visible = gk > 0.001 && t < T0(11); grout.scale.set(1, Math.max(0.01, gk), 1);
    shieldMat.opacity = 0.35 * prog(t, T0(10) + 1.8, 0.6) * (t < T0(11) ? 1 : 0) * (0.8 + 0.2 * Math.sin(t * 5));
    shield.visible = shieldMat.opacity > 0.01;
    shieldEdges.forEach(m => kit.growRod(m, t >= T0(10) + 1.6 && t < T0(11) ? Math.max(0.002, prog(t, T0(10) + 1.6, 0.9)) : 0));
    pump.forEach((p, n) => { p.visible = t >= T0(9) && t < T0(11); p.position.x = 49 + n * 3 + Math.sin(t * 2 + n) * 1.5 - prog(t, T0(9) + 1.2, 1) * 2; p.userData.swing(t); });

    // horse mill: rotates while hoisting (S11 on)
    const a = millA(t);
    arm.rotation.y = a; drum.rotation.y = a;
    horses.forEach(h => h.userData.walk(t));
    const ly = loadY(t);
    load.position.set(HXC, ly, DZ);
    load.visible = t >= T0(11) - 0.4;
    ropeB.scale.y = Math.max(0.01, pulley.position.y - ly - 2.4); ropeB.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
    pulley.rotation.z = -ly * 1.2;
    pile.forEach((m, n) => (m.visible = t >= T0(11) - 0.4));
    loaders.forEach((p, n) => { p.visible = t >= T0(11) - 0.4 && t < T0(15); p.position.x = 49 + n * 2.4 + Math.sin(t * 1.6 + n) * 1.2; p.userData.swing(t); });
    millFolk.forEach((p, n) => { p.visible = t >= T0(11) - 0.4; p.position.x = 33 + n * 4 + Math.sin(t * 0.9 + n * 2) * 2; });

    // Gus: S14 grabs rope, wound around the drum; S19 on the headframe
    let gOn = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true;
      const k1 = prog(t, T0(14), 1.2, ease.out);
      const rp = new THREE.Vector3(lerp(HXC + 0.9, DX - 0.9, 0.55), lerp(pulley.position.y, MY + 3.2, 0.55), DZ);
      if (t < T0(14) + 1.2) {
        gus.position.set(lerp(36, rp.x, k1), lerp(mill.y1 - 1, rp.y + 0.1, k1), lerp(1.5, rp.z, k1)); gus.rotation.set(0, 0, 0); gus.userData.flap(t, true); gus.scale.setScalar(0.5);
      } else {
        const u = t - T0(14) - 1.2, slide = prog(u, 0, 0.6, ease.in);
        if (slide < 1) { gus.position.copy(rp).lerp(new THREE.Vector3(DX - 1.1, MY + 3.0, DZ), slide); gus.rotation.set(0, 0, 0); }
        else { const ang = a + Math.PI; gus.position.set(DX + Math.cos(-ang) * 1.25, MY + 1.4 + Math.min(1.6, (u - 0.6) * 0.45), DZ + Math.sin(-ang) * 1.25); gus.rotation.set(0, ang + Math.PI / 2, Math.sin(t * 9) * 0.35); }
        gus.userData.flap(t, slide >= 1);
      }
    } else if (t >= T0(19) - 0.3) {
      gOn = true; const k = prog(t, T0(19) - 0.3, 1.1, ease.out);
      gus.scale.setScalar(0.85); gus.position.set(-29.75 + 0.6 + lerp(-10, 0, k), 11.75 + lerp(6, 0, k), -4 + 0.75 + lerp(8, 0, k)); gus.rotation.set(0, -0.5 + Math.sin(t * 2) * 0.25 * (k > 0.97), 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;

    // chapel lights up (S16 on)
    chap.visible = (chapel.k ?? 0) > 0.95;
    chandeliers.forEach((g, k) => { const s = popK(t, T0(16) + 0.2 + k * 0.25, 0.5); g.scale.setScalar(t < T0(16) ? 1 : Math.max(0.001, s)); g.rotation.y = t * 0.6; });
    visitors.forEach((v, n) => { v.p.visible = t >= T0(16) - 0.1; v.p.position.x = (cx0 + cx1) / 2 + Math.sin(t * v.sp + v.ph) * ((cx1 - cx0) / 2 - 2); });
    if (t >= T0(16)) chapel.mat.color.set(0xf3e9d2);

    // S15 ruler + tower
    const rOn = t >= T0(15) && t < T0(16);
    const rk = prog(t, T0(15) + 0.2, w327 - T0(15) + 0.4, ease.inOut);
    kit.growRod(ruler, rOn ? Math.max(0.002, rk) : 0);
    ticks.forEach((m, k) => (m.visible = rOn && rk * (NLEV - 1) >= k - 0.01));
    depthL.s.userData.set(`${Math.round(327 * rk)} m`);
    tower.visible = towerBase.visible = t >= wEif - 0.3 && t < T0(16);
    if (tower.visible) tower.scale.set(1, Math.max(0.001, prog(t, wEif - 0.3, 0.8, ease.out)), 1);

    // S17 route trace + km counter
    routes.forEach(r => { const k = prog(t, r.t0, r.dur, ease.inOut); kit.growRod(r.m, t >= T0(17) && t < T0(18) + 1.5 ? Math.max(0.002, k) : 0); });
    routeMat.color.setHSL(0.12, 1, 0.55 + 0.1 * Math.sin(t * 8));
    kmL.s.userData.set(`${Math.round(245 * prog(t, T0(17) + 0.4, w245 - T0(17) + 0.3, ease.out))} km`);

    // surface life
    walkers.forEach((v, n) => { const x = -100 + (((v.x0 + v.v * t * 1.4) % 200) + 200) % 200; v.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.1, v.z); v.p.rotation.y = v.v > 0 ? 0 : Math.PI; });
    cars.forEach((c, k) => { const v = (k % 2 ? -1 : 1) * (8 + k * 1.5); c.position.x = -100 + (((k * 47 + v * t) % 200) + 200) % 200; });
    saltCarts.forEach(({ g, h, k }) => { g.position.set(-70 + k * 22 + t * 3.0, 0.02, -13.2 + k * 0.3); h.userData.walk(t); });
    wheel.rotation.z = t * 2.5;
  });

  // ---------------- camera ----------------
  const hudPost = (t, cam) => hud.forEach(e => e.s.visible && hudPlace(e.s, cam, e.ox, e.oy, e.D));
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.2 }), hudPost);
  const y0 = yF(0), y1 = yF(1), y2 = yF(2);
  // S0 hook: skim low along the town street, salt carts and people close by, then tip over the cut edge
  dir.follow(0, (t, u) => {
    const e = prog(u, 0.66, 0.34, ease.inOut);
    const street = [lerp(-96, -30, u), 2.2, -17.0], streetL = [lerp(-84, -16, u), 1.2, -22];
    const edge = [lerp(-46, -44, e), lerp(3, -1, e), lerp(-6, 32, e)], edgeL = [lerp(-34, -26, e), lerp(-2, -8, e), -4];
    return { pos: street.map((v, i) => lerp(v, edge[i], e)), look: streetL.map((v, i) => lerp(v, edgeL[i], e)) };
  });
  // S1 shaft drills down, big room carves (diggers)
  dir.add({ t0: T0(1), from: { pos: [-60, 0, 28], look: [-34, -8, -3] }, to: { pos: [2, -9, 19], look: [-10, -9, -3] }, ease: ease.linear, push: 0.05, drift: 0.3 })
  // S2-S3 creep
    .add({ t0: T0(2), from: { pos: [-52, -5, 16], look: [-30, -9, -3] }, to: { pos: [14, -10.5, 14], look: [-2, -9.5, -3] }, ease: ease.linear, push: 0.08, drift: 0.45 })
  // S4-S5 track along level 1 as rooms carve, pillars glow
    .add({ t0: T0(4), from: { pos: [-52, y1 + 6, 17], look: [-36, y1 + 1.5, -3] }, to: { pos: [36, y1 + 3, 19], look: [34, y1 + 1.5, -3] }, ease: ease.linear, push: 0, drift: 0.3 })
  // S6 crack close
    .add({ t0: T0(6), from: { pos: [-24, y1 + 3, 9], look: [-12, y1 + 2.2, -4] }, to: { pos: [2, y1 + 4, 8], look: [-9.5, y1 + 2.0, -4] }, ease: ease.linear, push: 0, drift: 0.3 })
  // S7 cribs: big room then down to level 1
    .add({ t0: T0(7), from: { pos: [-42, y0 + 1.5, 14], look: [-24, y0 + 2.5, -4] }, to: { pos: [24, y1 + 4, 17], look: [8, y1 + 1.5, -4] }, ease: ease.linear, push: 0, drift: 0.3 });
  // S8-S9 water drop, then the leak eating in
  dir.follow(T0(8), t => {
    const e = prog(t, T0(9) - 0.1, 1.4, ease.inOut), m = t - T0(9);
    const top = [96 - (t - T0(8)) * 4, 9, 30], topL = [84, lerp(10, -3, prog(t, T0(8), D(8) + 0.4)), -3];
    const low = [lerp(74, 60, prog(m, 0, D(9))), y2 + 5, 22], lowL = [lerp(64, 56, prog(m, 0, D(9))), y2 + 1.5, -3];
    return { pos: top.map((v, i) => lerp(v, low[i], e)), look: topL.map((v, i) => lerp(v, lowL[i], e)) };
  });
  // S10 plug + shield
  dir.add({ t0: T0(10), from: { pos: [40, y2 + 4, 16], look: [54, y2 + 1, -3] }, to: { pos: [86, -14, 22], look: [68, -22, -3] }, ease: ease.linear, push: 0, drift: 0.3 })
  // S11 salt pile at the bottom of the hoist shaft
    .add({ t0: T0(11), from: { pos: [35, yF(6) + 3, 8.5], look: [42, yF(6) + 1, -3] }, to: { pos: [55, yF(6) + 3.6, 8.5], look: [48, yF(6) + 1.2, -3] }, ease: ease.linear, push: 0, drift: 0.3 })
  // S12 horse mill
    .add({ t0: T0(12), from: { pos: [57, MY + 6, 9], look: [52, MY + 1.6, -4] }, to: { pos: [34, MY + 3, 8], look: [48, MY + 1.8, -4] }, ease: ease.linear, push: 0, drift: 0.4 });
  // S13 ride up the shaft with the load
  dir.follow(T0(13), (t, u) => { const ly = loadY(t); return { pos: [HXC + 7 - u * 9, ly + 2.6, 7.5], look: [HXC, ly + 1, -3] }; });
  // S14 Gus on the rope / drum
  dir.add({ t0: T0(14), from: { pos: [36, MY + 5, 7], look: [47, MY + 2.6, -4] }, to: { pos: [56, MY + 3.6, 6.5], look: [52.5, MY + 2.4, -4] }, ease: ease.linear, push: 0, drift: 0.4 })
  // S15 levels pop in, ruler + tower
    .add({ t0: T0(15), from: { pos: [-40, -12, 62], look: [-30, -24, 0] }, to: { pos: [-28, -58, 88], look: [-60, -44, 0] }, ease: ease.inOut, push: 0.05, drift: 0.25 })
  // S16 chapel close
    .add({ t0: T0(16), from: { pos: [-28, y2 + 4.5, 10], look: [-16, y2 + 3, -4] }, to: { pos: [10, y2 + 4, 11], look: [0, y2 + 3, -4] }, ease: ease.linear, push: 0, drift: 0.15 })
  // S17 route trace
    .add({ t0: T0(17), from: { pos: [-10, -20, 48], look: [0, -30, 0] }, to: { pos: [30, -52, 64], look: [10, -44, 0] }, ease: ease.inOut, push: 0.05, drift: 0.3 });
  // S18-S19 golden reveal, then sweep up to Gus on the headframe
  dir.follow(T0(18), t => {
    const a = prog(t, T0(18), D(18) + 0.4, ease.inOut), b = prog(t, T0(19) - 0.2, T1(19) - T0(19) + 0.9, ease.inOut);
    const ang = lerp(-0.6, 0.15, a) + b * 0.4, r0 = lerp(150, 122, a);
    const wide = [Math.sin(ang) * r0 + 5, lerp(-6, 14, a), Math.cos(ang) * r0], wl = [5, lerp(-44, -34, a), -10];
    const close = [-29.75 + 3.6 + Math.sin(t * 0.9) * 0.4, 13.6, -4 + 4.6], cl = [-29.75 + 0.6, 12.4, -3.4];
    return { pos: wide.map((v, i) => lerp(v, close[i], b)), look: wl.map((v, i) => lerp(v, cl[i], b)) };
  });
  const occ = [...houses.flatMap(h => h.children), ...HF.children];
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => { if (!s.from) return; for (const u of [0, 0.5, 1]) { const p = s.from.pos.map((v, k) => lerp(v, s.to.pos[k], u)), l = s.from.look.map((v, k) => lerp(v, s.to.look[k], u)); if (!kit.isClear(occ, p, l, 2)) console.error(`wieliczka: shot ${i} blocked at u=${u}`); } });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  dir.punch([w700, T0(2), T0(4), w10, T0(6) + 0.4, T0(8), wTon, T0(13), w327, wEif, w54, w245, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: T0(6) + 1.0, type: 'thud' }, { t: T0(10) + 0.35, type: 'thud' }, { t: w327 + 0.2, type: 'ding' }, { t: w245 + 0.2, type: 'ding' }, { t: wTon + 0.1, type: 'ding' });
  cribs.forEach(c => sfx.push({ t: c.t + 0.3, type: 'pop' }));

  console.error(`wieliczka: ${holes.length} holes, ${workers.length} workers, ${routes.length} routes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
