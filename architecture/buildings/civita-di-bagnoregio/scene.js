// Civita di Bagnoregio: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const DEBUG = false;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const { GX, rimR, cliffAt, height, sOut, hash } = L;
  scene.fog.near = 520; scene.fog.far = 2300;

  // ---------------- world ----------------
  const ter = L.terrain(scene);
  const riv = L.streams(scene);
  on(t => riv.update(t));
  // distant hills
  { const r = rng(9), mats = [0x9fae8c, 0xa9b597, 0x93a383].map(c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 1 }));
    for (let n = 0; n < 40; n++) { const a = n / 40 * Math.PI * 2 + r() * 0.1, d = 1700 + r() * 500, h = 120 + r() * 200, rr = 320 + r() * 240;
      const m = new THREE.Mesh(new THREE.ConeGeometry(rr, h, 7), mats[n % 3]); m.position.set(Math.cos(a) * d, L.OUTER + h / 2 - 10, Math.sin(a) * d); m.rotation.y = r() * 3; scene.add(m); } }
  const dustFx = L.dust(scene); on(t => dustFx.update(t, dir.cutTimes()));
  const fall = L.faller(dustFx); on(t => fall.update(t));

  // ---------------- the town on the mesa ----------------
  const thQ = 2.45, thB = -1.2, thS = -1.75;       // big slab (1695), edge block, crack face
  const near = (th, x, z, dTh, dS) => { const a = Math.atan2(z, x); let d = Math.abs(a - th); d = Math.min(d, Math.PI * 2 - d); return d < dTh && sOut(x, z) > -dS; };
  const hl = [], rH = rng(21);
  for (let x = -84; x <= GX; x += 6.4) for (let z = -54; z <= 54; z += 6.4) {
    const jx = (rH() - 0.5) * 1.4, jz = (rH() - 0.5) * 1.4, px = x + jx, pz = z + jz;
    if (sOut(px, pz) > -4.2) continue;
    if (Math.abs(pz) < 3.6 && px > -70) continue;                 // main street
    if (Math.hypot(px + 12, pz) < 13) continue;                     // piazza
    if (near(thQ, px, pz, 0.3, 16) || near(thB, px, pz, 0.12, 9)) continue;
    if (rH() < 0.12) continue;
    hl.push([px, 0, pz, 4.6 + rH() * 1.6, 5.5 + rH() * 5, 4.6 + rH() * 1.6, (rH() - 0.5) * 0.25]);
  }
  const town = L.houses(scene, hl);
  const hDelay = hl.map(h => (h[0] + 90) / (GX + 90) * 2.4 + hash(Math.round(h[0] * 10), Math.round(h[2] * 10)) * 0.4);
  // bell tower + piazza paving
  const tuffM = kit.mat(0xc79f68), stoneM = kit.mat(0xb8956a);
  kit.box(scene, [5, 24, 5], 0, [-18, 0, 7], { material: tuffM });
  { const r = new THREE.Mesh(new THREE.ConeGeometry(3.9, 4, 4), kit.mat(0xa9533a)); r.rotation.y = Math.PI / 4; r.position.set(-18, 26, 7); r.castShadow = true; scene.add(r); }
  kit.box(scene, [16, 9, 10], 0, [-8, 0, 16], { material: stoneM });
  // gate at the bridge end
  const gate = new THREE.Group(); gate.position.set(GX - 2.5, 0, 0); scene.add(gate);
  kit.box(gate, [5, 10, 3.5], 0, [0, 0, -3.6], { material: tuffM }); kit.box(gate, [5, 10, 3.5], 0, [0, 0, 3.6], { material: tuffM });
  kit.box(gate, [5, 3.5, 10.7], 0, [0, 10, 0], { material: tuffM }); kit.box(gate, [5.6, 0.8, 11.2], 0xb08a5c, [0, 13.5, 0]);
  // little gardens
  const tl = [];
  for (let i = 0; i < 40; i++) { const a = rH() * Math.PI * 2, r = rimR(a) - 3 - rH() * 3; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (near(thQ, x, z, 0.32, 20) || near(thB, x, z, 0.14, 12)) continue; tl.push([x, 0, z, 0.9 + rH() * 0.5, rH() < 0.3 ? 1 : 0]); }
  // trees on the valley floor + outer plateau
  for (let i = 0; i < 700; i++) { const a = rH() * Math.PI * 2, s = 125 + rH() * 900; const r = rimR(a) + s, x = Math.cos(a) * r, z = Math.sin(a) * r; if (s > 250 && s < 305) continue; if (Math.abs(s - L.STREAM_S) < 9) continue; if (x > GX - 10 && Math.abs(z) < 30) continue; tl.push([x, height(x, z), z, 1.6 + rH() * 1.4, rH() < 0.25 ? 1 : 0]); }
  // streamside trees
  for (let i = 0; i < 160; i++) { const a = -Math.PI + rH() * Math.PI * 2; if (Math.abs(a) < 0.55) continue; const r = rimR(a) + L.STREAM_S + (rH() < 0.5 ? -1 : 1) * (8 + rH() * 6), x = Math.cos(a) * r, z = Math.sin(a) * r; tl.push([x, height(x, z), z, 1.8 + rH(), 0]); }
  L.trees(scene, tl);
  // people strolling on the main street and at the rim
  const strollers = [];
  for (let i = 0; i < 26; i++) { const p = kit.person(scene, [0, 0, 0], 1); strollers.push({ p, x0: -70 + i * 6, v: (i % 2 ? 1 : -1) * (1.1 + (i % 3) * 0.3), z: (i % 2 ? 1.3 : -1.3) }); }
  on(t => strollers.forEach(o => { const span = GX - 75; const x = -70 + (((o.x0 + 70 + o.v * t) % span) + span) % span; o.p.position.set(x, Math.abs(Math.sin(t * 7 + o.x0)) * 0.08, o.z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; }));
  const rimPeople = [];
  for (let i = 0; i < 14; i++) { const th = -2.5 + i * 0.12; const r = rimR(th) - 1.8; rimPeople.push(kit.person(scene, [Math.cos(th) * r, 0, Math.sin(th) * r], 1)); }

  // ---------------- Bagnoregio across the gap ----------------
  const BX = GX + 300, bl = [];
  for (let x = BX + 18; x < BX + 200; x += 8) for (let z = -100; z <= 100; z += 8) {
    if (Math.abs(z) < 7 || Math.abs(x - (BX + 90)) < 6) continue; if (rH() < 0.22) continue;
    if (x < BX + 60 && Math.abs(z) < 30) continue;              // parking + belvedere
    bl.push([x + (rH() - 0.5) * 2, height(x, z), z + (rH() - 0.5) * 2, 5 + rH() * 2, 6 + rH() * 6, 5 + rH() * 2, (rH() - 0.5) * 0.2]);
  }
  L.houses(scene, bl, [0xd8c4a0, 0xcbb38c, 0xe0cfae, 0xc2a77f]);
  kit.box(scene, [900, 0.25, 8], 0x8a8d90, [BX + 450, L.OUTER + 0.2, 0]);
  kit.box(scene, [7, 0.25, 400], 0x8a8d90, [BX + 90, L.OUTER + 0.2, 0]);
  kit.box(scene, [36, 0.22, 40], 0x9a9da0, [BX + 32, L.OUTER + 0.15, -20]);
  const parked = []; for (let i = 0; i < 14; i++) parked.push(kit.car(scene, [BX + 18 + (i % 7) * 4.6, L.OUTER + 0.2, -10 - Math.floor(i / 7) * 14], style.PALETTE.cars[i % 7], Math.PI / 2));
  const cars = []; for (let i = 0; i < 10; i++) cars.push({ c: kit.car(scene, [0, L.OUTER + 0.2, 0], style.PALETTE.cars[(i * 3) % 7]), x0: i * 85, v: i % 2 ? 11 : -9 });
  on(t => cars.forEach(o => { const x = BX + 10 + (((o.x0 + o.v * t) % 800) + 800) % 800; o.c.position.set(x, L.OUTER + 0.2, o.v > 0 ? -2 : 2); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }));

  // ---------------- the old land bridge (isthmus), gone by S8 ----------------
  const isth = [], isthM = kit.mat(0xc9a06a), roadM = kit.mat(0xbfae8e);
  for (let k = 0; k < 15; k++) {
    const u = 6 + k * 20, x = GX + u + 10, top = lerp(-0.5, L.OUTER, clamp((u + 10) / 300)), bot = L.spineTop(x) - 8, h = top - bot;
    const g = new THREE.Group(); g.position.set(x, bot, 0); scene.add(g);
    kit.box(g, [20.4, h, 22], 0, [0, 0, 0], { material: isthM });
    for (let yb = h - 4; yb > 2; yb -= 6) kit.box(g, [20.5, 0.6, 22.1], 0xb38a57, [0, yb, 0]);
    kit.box(g, [20.4, 0.3, 4], 0, [0, h, 0], { material: roadM });
    if (k % 2) kit.tree(g, [3, h, 7], 1.6), kit.tree(g, [-5, h, -8], 1.4);
    else { kit.box(g, [5, 4.5, 4.5], 0xc9a774, [4, h, -7]); kit.box(g, [14, 1, 0.6], 0xb8956a, [-2, h, 4]); kit.tree(g, [-6, h, 8], 1.5); }
    for (let q = 0; q < 6; q++) { const b = kit.box(g, [1.2 + hash(k, q) * 1.5, 0.8, 1.2], 0xa98a62, [-9 + q * 3.4, h, (q % 2 ? 9 : -9.5)]); b.rotation.y = q; }
    L.scatter(g, 160, 0, 0, 10.5, () => h, [0x8a9a5c, 0x6f8446, 0xa7b96a, 0xb38a57, 0x96a464], [0.9, 0.5], 30 + k);
    isth.push({ g, u: u + 10, x, bot, top });
  }
  const fleeing = [];
  for (let i = 0; i < 12; i++) fleeing.push({ p: kit.person(scene, [0, 0, 0], 1), u0: 72 + i * 6 + (i % 3) * 2, z: (i % 2 ? 0.9 : -0.9) });
  const isthTop = u => lerp(-0.5, L.OUTER, clamp(u / 300)) + 0.3;
    isth.forEach(o => { o.tf = o.u < 100 ? T0(7) + 0.4 + (o.u - 6) / 22 : T0(8) + 0.1 + (o.u - 100) / 70; fall.add(o.g, o.tf, [o.x, o.bot, 0], [0, -2, (hash(o.u, 3) - 0.5) * 6], [(hash(o.u, 1) - 0.5) * 0.6, 0, (hash(o.u, 2) - 0.5) * 0.5], { hideAfter: 1.2, puff: 3, showBefore: true, ground: (x, z) => height(x, z) - 40 }); });

  // ---------------- edge block with a house (S5) and the big slab (S6) ----------------
  function rimBlock(th, tang, rad, nHouse) {
    const g = new THREE.Group(), r = rimR(th) + rad / 2 - 2.5; g.position.set(Math.cos(th) * r, L.TUFF + 2, Math.sin(th) * r); g.rotation.y = -th; scene.add(g);
    kit.box(g, [rad, -L.TUFF - 2, tang], 0, [0, 0, 0], { material: tuffM });
    for (let b = 0; b < 4; b++) kit.box(g, [rad + 0.1, 0.5, tang + 0.1], 0xb38a57, [0, 4 + b * 7.5, 0]);
    const hs = [];
    for (let i = 0; i < nHouse; i++) {
      const hx = (i % 2 ? 0.25 : -0.2) * rad, hz = (i / Math.max(1, nHouse - 1) - 0.5) * (tang - 6), hh = 6 + (i % 3) * 2;
      kit.box(g, [4.8, hh, 4.8], [0xc9a774, 0xbf9b68, 0xd2b383][i % 3], [hx, -L.TUFF - 2, hz]);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2, 4), kit.mat(0xb5583a)); rf.rotation.y = Math.PI / 4; rf.position.set(hx, -L.TUFF - 2 + hh + 1, hz); rf.castShadow = true; g.add(rf);
    }
    return g;
  }
  const block = rimBlock(thB, 9, 10, 1);
  { const p = block.position; fall.add(block, T0(5) + 1.7, [p.x, p.y, p.z], [Math.cos(thB) * 5, 1, Math.sin(thB) * 5], [0, 0, -1.3], { hideAfter: 2.5, puff: 2.5, showBefore: true }); }
  const slab = rimBlock(thQ, 34, 16, 5);
  { const p = slab.position; fall.add(slab, T0(6) + 1.0, [p.x, p.y, p.z], [Math.cos(thQ) * 7, 0.5, Math.sin(thQ) * 7], [0, 0, -0.55], { hideAfter: 3.5, puff: 6, showBefore: true }); }
  // after it falls, a fresh scar
  const scar = new THREE.Group(); scene.add(scar);
  { const r = rimR(thQ) + 1; const s = kit.box(scar, [3, 34, 30], 0xe2c08a, [0, -34, 0]); scar.position.set(Math.cos(thQ) * r, 0, Math.sin(thQ) * r); scar.rotation.y = -thQ; }

  // ---------------- hook chunks + time-lapse chunks ----------------
  const hookTh = t => -2.95 + 2.5 * (t / T0(1));
  for (let i = 0; i < 16; i++) {
    const tt = 0.05 + i * 0.25, th = hookTh(tt + 0.7) + 0.06 * Math.sin(i * 2.3), sz = 0.8 + hash(i, 7) * 1.6;
    const c = L.chunk(scene, sz, [0xd4a86a, 0xc39a5f, 0xdcb57a][i % 3]); const p = cliffAt(th, -1.5 - hash(i, 4) * 8, 1.2);
    fall.add(c, tt, [p.x, p.y, p.z], [Math.cos(th) * 3, 2, Math.sin(th) * 3], [2 + hash(i, 1) * 3, 1, 2], { hideAfter: 1.5, puff: 1 });
  }
  for (let i = 0; i < 26; i++) {      // S15 time-lapse
    const tt = T0(15) + 0.2 + i * 0.12, th = -Math.PI + hash(i, 11) * Math.PI * 2; if (Math.abs(th) < 0.25) continue;
    const c = L.chunk(scene, 2 + hash(i, 12) * 2.5); const p = cliffAt(th, -3, 1.5);
    fall.add(c, tt, [p.x, p.y, p.z], [Math.cos(th) * 4, 2, Math.sin(th) * 4], [2, 1, 2], { hideAfter: 1.2, puff: 2 });
  }
  // S0 extra debris trickle
  const grit = []; for (let i = 0; i < 40; i++) grit.push(L.chunk(scene, 0.25 + hash(i, 5) * 0.3));
  on(t => grit.forEach((g, i) => { const on = t < T0(1); g.visible = on; if (!on) return; const ph = ((t * 0.9 + hash(i, 6)) % 1), th = hookTh(t + 0.6) + (hash(i, 8) - 0.5) * 0.25; const p = cliffAt(th, -1 - ph * 30, 1 + ph * 2); g.position.copy(p); g.rotation.set(t * 4 + i, t * 3, 0); }));

  // ---------------- cellars carved into the face (S2) ----------------
  const cellars = [];
  for (let i = 0; i < 10; i++) { const th = -2.2 + i * 0.13, y = -4 - (i % 3) * 5; const p = cliffAt(th, y, -0.2); const m = kit.box(scene, [1.2, 2.4, 2.0], 0x3a2e24, [p.x, p.y - 1.2, p.z]); m.rotation.y = -th; m.visible = false; cellars.push(m); }

  // ---------------- cracks (S3 -> closed in S12) ----------------
  const crackM = kit.mat(0xff5a2a, { unique: true, emissive: 0xff3a10, emissiveIntensity: 0.9 });
  const cracks = [];
  for (let c = 0; c < 5; c++) {
    const th0 = thS - 0.16 + c * 0.08; let th = th0; const segs = [];
    let prev = cliffAt(th, -0.5, 0.35);
    for (let k = 1; k <= 12; k++) {
      const y = -0.5 - k * 2.6; th = th0 + 0.012 * Math.sin(k * 2.1 + c) + (hash(c, k) - 0.5) * 0.02;
      const p = cliffAt(th, y, 0.35);
      const m = kit.rod(scene, [prev.x, prev.y, prev.z], [p.x, p.y, p.z], 0.22, 0, { material: crackM }); m.visible = false; segs.push(m); prev = p;
    }
    cracks.push(segs);
  }
  // ---------------- rain + clay slump (S4) ----------------
  const RC = cliffAt(thS + 0.25, -40, 25), NR = 2600;
  const rp = new Float32Array(NR * 6), rr = rng(4), rainBase = [];
  for (let i = 0; i < NR; i++) rainBase.push([RC.x + (rr() - 0.5) * 140, rr() * 90, RC.z + (rr() - 0.5) * 140]);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xdde8f2, transparent: true, opacity: 0.75 })); rain.frustumCulled = false; scene.add(rain);
  const slumpG = new THREE.Group(); scene.add(slumpG);
  { const th = thS + 0.25, a = cliffAt(th, L.TUFF, 3), b = (() => { const r = rimR(th) + 34; return V3(Math.cos(th) * r, height(Math.cos(th) * r, Math.sin(th) * r), Math.sin(th) * r); })();
    const len = a.distanceTo(b); const m = kit.box(slumpG, [len, 3, 26], 0x9a968d, [0, 0, 0], { center: true }); m.position.copy(a.clone().lerp(b, 0.5)).add(V3(0, 1.0, 0)); m.rotation.y = -th; m.rotation.z = -Math.atan2(a.y - b.y, Math.hypot(b.x - a.x, b.z - a.z));
    slumpG.userData.dir = b.clone().sub(a).normalize(); }

  // ---------------- old wooden walkway (S9) ----------------
  const wood = [], woodM = kit.mat(0x8a6a44), postM = kit.mat(0x6e5236);
  for (let k = 0; k < 40; k++) {
    const u = 4 + k * 7.4, x = GX + u, y = Math.max(L.spineTop(x) + 6, -40) ;
    const g = new THREE.Group(); g.position.set(x, y, 0); scene.add(g);
    kit.box(g, [7.6, 0.35, 2.2], 0, [0, 0, 0], { material: woodM });
    kit.box(g, [0.3, 1.1, 0.3], 0, [0, 0.3, 1.1], { material: postM }); kit.box(g, [7.6, 0.15, 0.15], 0, [0, 1.3, 1.1], { material: postM });
    kit.box(g, [0.4, 8, 0.4], 0, [0, -8, 0.8], { material: postM }); kit.box(g, [0.4, 8, 0.4], 0, [0, -8, -0.8], { material: postM });
    g.visible = false; wood.push({ g, x, y, k });
    fall.add(g, T0(9) + 1.3 + Math.abs(k - 20) * 0.035, [x, y, 0], [0, -3, (hash(k, 9) - 0.5) * 4], [(hash(k, 1) - 0.5) * 2, 0, (hash(k, 2) - 0.5) * 2], { hideAfter: 1.5, puff: 0.4, showBefore: false });
  }
  // ---------------- the 1965 footbridge ----------------
  const deckY = x => { const u = x - GX; return u <= 95 ? -0.2 - 0.2 * u : lerp(-19.2, L.OUTER + 0.1, clamp((u - 95) / 205)); };
  const concM = kit.mat(0xdcd7cd), concD = kit.mat(0xc9c3b8);
  const piers = [], spans = [];
  for (let k = 0; k <= 15; k++) {
    const x = GX + 2 + k * 20, top = deckY(x) - 0.9, bot = height(x, 0) - 1;
    if (top - bot < 1.5) continue;
    const g = new THREE.Group(); g.position.set(x, bot, 0); scene.add(g);
    kit.box(g, [1.4, top - bot, 1.2], 0, [0, 0, -1.0], { material: concD }); kit.box(g, [1.4, top - bot, 1.2], 0, [0, 0, 1.0], { material: concD });
    for (let y = 9; y < top - bot - 2; y += 12) kit.box(g, [1.0, 0.8, 3.2], 0, [0, y, 0], { material: concD });
    kit.box(g, [1.8, 0.9, 3.4], 0, [0, top - bot, 0], { material: concD });
    piers.push({ g, k, h: top - bot });
  }
  for (let k = 0; k < 15; k++) {
    const xa = GX + 2 + k * 20, xb = xa + 20, ya = deckY(xa), yb = deckY(xb), len = Math.hypot(20, yb - ya);
    const g = new THREE.Group(); g.position.set((xa + xb) / 2, (ya + yb) / 2, 0); g.rotation.z = Math.atan2(yb - ya, 20); scene.add(g);
    kit.box(g, [len, 0.9, 3.2], 0, [0, -0.9, 0], { material: concM });
    kit.box(g, [len, 1.0, 0.25], 0, [0, 0, 1.5], { material: concM }); kit.box(g, [len, 1.0, 0.25], 0, [0, 0, -1.5], { material: concM });
    kit.box(g, [len, 0.06, 2.8], 0xb9b2a5, [0, 0, 0]);
    spans.push({ g, k, x: (xa + xb) / 2, y: (ya + yb) / 2, rz: g.rotation.z });
  }
  // the gate ramp
  kit.box(scene, [6, 1, 3.2], 0, [GX - 1, -0.9, 0], { material: concM });
  const visitors = [];
  for (let i = 0; i < 46; i++) visitors.push({ p: kit.person(scene, [0, 0, 0], 1), u0: (i * 37) % 300, v: (i % 3 ? -1 : 1) * (1.6 + (i % 4) * 0.3), z: i % 3 ? 0.6 : -0.6 });
  on(t => visitors.forEach(o => { const on = t >= T0(10); o.p.visible = on; if (!on) return; const u = 3 + (((o.u0 + o.v * (t - T0(10)) * 2) % 297) + 297) % 297, x = GX + u; o.p.position.set(x, deckY(x) + Math.abs(Math.sin(t * 7 + o.u0)) * 0.08, o.z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; o.p.rotation.z = o.v < 0 && u < 95 ? 0.0 : 0; }));

  // ---------------- wells + steel rods (S11-S12) ----------------
  const wells = [], rods = [], rigs = [];
  const wellM = kit.mat(0x7fd3ff, { unique: true, emissive: 0x3aa8e8, emissiveIntensity: 0.9 });
  const rodM = kit.mat(0xff7a1a, { unique: true, emissive: 0xff6a00, emissiveIntensity: 0.8 });
  for (let k = 0; k < 7; k++) {
    const th = -Math.PI + (k + 0.5) * Math.PI * 2 / 7 + 0.12, r = rimR(th) - 7, x = Math.cos(th) * r, z = Math.sin(th) * r;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 1, 14).translate(0, -0.5, 0), wellM); w.position.set(x, 0.3, z); w.visible = false; scene.add(w);
    wells.push({ w, th, x, z, k });
    const rig = new THREE.Group(); rig.position.set(x, 0, z); scene.add(rig); rig.visible = false;
    kit.box(rig, [1.0, 9, 1.0], 0xf2b632, [0, 0, 0]); kit.box(rig, [4, 0.6, 4], 0x555b61, [0, 0, 0]); const bit = kit.box(rig, [0.5, 3, 0.5], 0x333333, [0, 9, 0]); rig.userData.bit = bit;
    rigs.push(rig);
    for (const y of [-7, -14, -21, -28]) for (const da of [-0.3, 0, 0.3]) {
      const a = th + da * 0.6, d = V3(Math.cos(a), 0, Math.sin(a));
      const p0 = V3(x, y, z), p1 = p0.clone().addScaledVector(d, 15);
      const m = kit.rod(scene, [p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], 0.6, 0, { material: rodM }); m.visible = false; rods.push({ m, k, y });
    }
  }

  // ---------------- radar station across the south valley (S13-S14) ----------------
  const RZ = -(rimR(-Math.PI / 2) + 318), RX = 24, RY = height(RX, RZ);
  const RP = V3(RX, RY, RZ);
  const radar = new THREE.Group(); radar.position.copy(RP); scene.add(radar);
  kit.box(radar, [6, 0.25, 1.2], 0x9a958c, [0, 0, 1.5]);
  for (const x of [-2.2, 2.2]) kit.box(radar, [0.25, 1.4, 0.25], 0x6a7078, [x, 0.4, 1.5]);
  kit.box(radar, [5, 0.25, 0.35], 0x8e959c, [0, 1.8, 1.5]);                 // the rail
  const ant = new THREE.Group(); radar.add(ant);
  kit.box(ant, [0.9, 0.7, 0.6], 0xf4f1ea, [0, 0, 0]);
  for (const x of [-0.22, 0.22]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.08, 0.5, 4), kit.mat(0xdedad2)); h.rotation.x = Math.PI / 2; h.position.set(x, 0.35, 0.5); ant.add(h); }
  kit.box(radar, [3, 2.6, 2.4], 0xe8e2d6, [-5.5, 0.2, -3.5]);                // cabin
  kit.box(radar, [0.5, 2.0, 0.5], 0x6a7078, [0, 0.2, 2.9]);                 // front instrument post
  const tbl = kit.box(radar, [1.6, 0.9, 0.9], 0x8a6a4a, [1.1, 0.2, 4.2]); tbl.rotation.y = 2.28;              // table
  const scr = L.screen(radar, 1.5, 0.95, 256); scr.mesh.position.set(1.1 + 0.76 * 0.12, 1.75, 4.2 - 0.65 * 0.12); scr.mesh.rotation.y = 2.28;
  { const bz = kit.box(radar, [1.6, 1.05, 0.08], 0x2a2a2a, [1.1 + 0.76 * 0.06, 1.22, 4.2 - 0.65 * 0.06]); bz.rotation.y = 2.28; }
  const tech = kit.person(scene, [RX - 0.9, RY + 0.2, RZ + 2.4], 1);
  L.scatter(scene, 2200, RX, RZ, 16, (x, z) => height(x, z) - 0.05, [0x9a958c, 0xb3aea4, 0x7f7a72, 0x8a9a5c, 0x6f8446, 0xc9c3b6], [0.45, 0.3], 7);
  const rings = [];
  const ringM = new THREE.MeshBasicMaterial({ color: 0x7ff0ff, transparent: true, opacity: 0.7, depthWrite: false });
  const RT = cliffAt(-Math.PI / 2, -18, 0);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 40), ringM.clone()); m.visible = false; scene.add(m); rings.push(m); }
  const drawScreen = (t, wild) => scr.draw((g, w, h) => {
    g.fillStyle = '#0d1b24'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f3a48'; g.lineWidth = 1;
    for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = wild ? '#ff4a2e' : '#57f2a0'; g.lineWidth = 5; g.beginPath();
    for (let x = 0; x <= w; x += 4) { const k = x / w, ph = t * 3 + k * 9; const y = h * 0.6 + (wild ? Math.sin(ph * 3.1) * h * 0.32 * Math.sin(t * 14 + k * 20) : Math.sin(ph) * 3 + Math.sin(ph * 2.7) * 2); x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    g.font = 'bold 30px Poppins'; g.textAlign = 'center';
    if (wild && Math.floor(t * 4) % 2 === 0) { g.fillStyle = '#ff4a2e'; g.fillText('MOVEMENT!', w / 2, 40); } else if (!wild) { g.fillStyle = '#57f2a0'; g.fillText('CLIFF: STABLE', w / 2, 40); }
  });
  drawScreen(0, false);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.8); gus.visible = false;
  const gHead = [];
  gus.traverse(o => { if (o.isMesh && o.position.x > 0.4 && o.position.y > 0.9) gHead.push({ o, p: o.position.clone() }); });
  const gWings = []; gus.children.forEach(o => { if (o.isGroup && o.userData.side) gWings.push(o); });
  const GF = V3(GX + 38, deckY(GX + 38) + 1.0, -1.5);               // final perch: south parapet

  // ---------------- labels ----------------
  const lab = (txt, h, opt) => { const l = kit.label(scene, txt, [0, 0, 0], h, opt); l.visible = false; return l; };
  const lTuff = lab('TUFF', 1.9), lAsh = lab('volcanic ash rock', 1.3);
  const lWeak = lab('SOFT = WEAK', 1.5, { color: '#ffd2c2' });
  const lClay = lab('CLAY', 1.6), lTuff2 = lab('TUFF', 1.6);
  const l1695 = lab('1695', 2.6), l1963 = lab('1963', 2.6), l300 = lab('≈ 300 m', 2.0), l1965 = lab('1965', 1.6);
  const l7 = lab('7 WELLS', 2.0), lRods = lab('STEEL RODS', 1.8, { color: '#ffb27a' }), lRadar = lab('RADAR', 1.6), l150 = lab('150+', 2.8), l150b = lab('LANDSLIDES', 1.3);
  const title = lab('CIVITA DI BAGNOREGIO', 1.55), sub = lab('Lazio · Italy', 1.25);
  const bub = kit.bubble(scene, "It's dancing?!", [0, 0, 0], 0.9); bub.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.55); nextB.visible = false;
  // pin a label at a screen position (ndc x, ndc y) at depth d, using the real (portrait) field of view
  const ASP = 9 / 16;
  const pin = (o, nx, ny, d = 20) => {
    const vf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / ASP);
    const hy = d * Math.tan(vf / 2), hx = hy * ASP;
    camera.updateMatrixWorld();
    const r = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 0), u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1), f = V3(0, 0, 0); camera.getWorldDirection(f);
    o.position.copy(camera.position).addScaledVector(f, d).addScaledVector(r, nx * hx).addScaledVector(u, ny * hy);
  };
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, 0.45, ease.back)); };

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const shakeK = t => (t >= T0(6) + 0.5 && t < T0(6) + 3.4 ? 1 - prog(t, T0(6) + 2.4, 1.0) : 0);
  on(t => {
    // sun follows the action
    if (t >= T0(13) && t < T0(15)) focusSun(RX, RZ + 20); else if (t >= T0(7) && t < T0(11) || t >= T0(16)) focusSun(GX + 120, 0); else focusSun(0, -30);
    setGolden(prog(t, T0(16) - 0.3, 1.6));

    // houses: regrow wave in S2, jitter in the quake
    const sk = shakeK(t);
    for (let i = 0; i < town.n; i++) {
      const k = t >= T0(2) && t < T0(3) ? prog(t, T0(2) + 0.15 + hDelay[i], 0.45, ease.back) : 1;
      town.set(i, k, 0, sk * 0.35 * Math.sin(t * 40 + i), sk * 0.35 * Math.cos(t * 37 + i * 2));
    }
    town.dirty();
    cellars.forEach((m, i) => { m.visible = t >= T0(2) + 0.8 + i * 0.22; });
    rimPeople.forEach((p, i) => { p.visible = t < T0(5); p.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.1; });

    // cracks
    cracks.forEach((segs, c) => segs.forEach((m, k) => {
      const ta = T0(3) + 0.3 + c * 0.25 + k * 0.12, close = prog(t, T0(12) + 1.6 + c * 0.2, 0.8);
      m.visible = t >= ta && close < 1 && t < T0(13);
      if (m.visible) m.scale.x = m.scale.z = Math.max(0.01, 1 - close);
    }));
    crackM.emissiveIntensity = 0.7 + 0.6 * Math.max(0, Math.sin(t * 6));
    showPop(lWeak, t, T0(3) + 1.6, T0(4));
    if (lWeak.visible) pin(lWeak, 0, 0.5);

    // rain + slump
    rain.visible = t >= T0(4) && t < T0(5);
    if (rain.visible) { for (let i = 0; i < NR; i++) { const [x, y0, z] = rainBase[i]; const y = RC.y + (((y0 - (t - T0(4)) * 55) % 90) + 90) % 90 - 20; rp.set([x, y, z, x - 0.3, y + 2.8, z], i * 6); } rg.attributes.position.needsUpdate = true; }
    slumpG.visible = t >= T0(4) && t < T0(6);
    slumpG.position.copy(slumpG.userData.dir).multiplyScalar(18 * prog(t, T0(4) + 1.0, 2.6, ease.inOut));
    showPop(lClay, t, T0(4) + 0.9, T0(5)); showPop(lTuff2, t, T0(4) + 0.4, T0(5));
    if (lClay.visible) lClay.position.copy(slumpG.children[0].position).add(slumpG.position).add(V3(0, 9, 0));
    if (lTuff2.visible) pin(lTuff2, -0.25, 0.62);

    // S1 labels
    showPop(lTuff, t, T0(1) + 1.2, T0(2)); showPop(lAsh, t, T0(1) + 2.6, T0(2));
    if (lTuff.visible) pin(lTuff, 0, 0.6); if (lAsh.visible) pin(lAsh, 0, 0.42);
    // S6 quake
    scar.visible = t >= T0(6) + 1.0;
    showPop(l1695, t, (at(/1695/) ?? T0(6) + 1.0) - 0.1, T0(7)); if (l1695.visible) pin(l1695, 0, 0.55);
    // S7 isthmus people
    fleeing.forEach((o, i) => {
      const u = o.u0 + 6 * Math.max(0, t - T0(7)); const x = GX + 10 + u;
      o.p.visible = t < T0(8) && u < 296; o.p.position.set(x, isthTop(u + 10) - 0.3 + Math.abs(Math.sin(t * 8 + i)) * 0.1, o.z); o.p.rotation.y = 0;
    });
    // S9 walkway + bridge construction
    wood.forEach(o => {
      const tf = T0(9) + 1.3 + Math.abs(o.k - 20) * 0.035;
      if (t < tf) { o.g.visible = t >= T0(8); const sag = prog(t, T0(9) + 0.4, 0.9, ease.in) * 5 * Math.sin(Math.PI * o.k / 39); o.g.position.y = o.y - sag; o.g.rotation.z = Math.sin(t * 20 + o.k) * 0.04 * (t > T0(9) + 0.4 ? 1 : 0); }
    });
    showPop(l1963, t, (at(/1963/) ?? T0(9) + 2) - 0.1, T0(10)); if (l1963.visible) pin(l1963, 0, 0.55);
    piers.forEach(o => { const k = t < T0(9) ? 0 : prog(t, T0(9) + 2.0 + o.k * 0.1, 0.7, ease.out); o.g.visible = k > 0.01; o.g.scale.y = Math.max(0.01, k); });
    spans.forEach(o => { const k = t < T0(9) ? 0 : prog(t, T0(9) + 2.6 + o.k * 0.1, 0.5, ease.out); o.g.visible = k > 0.01; o.g.position.y = o.y + (1 - k) * 12; });
    showPop(l300, t, (at(/^300/) ?? T0(10) + 2.4) - 0.1, T0(11)); showPop(l1965, t, (at(/1965/) ?? T0(10) + 0.5) - 0.1, T0(11));
    if (l300.visible) pin(l300, 0, 0.55); if (l1965.visible) pin(l1965, 0, 0.38);

    // S11-S12 x-ray wells and rods
    const xr = t >= T0(11) && t < T0(13) ? prog(t, T0(11), 0.5) * (1 - prog(t, T0(13) - 0.4, 0.4)) : 0;
    if (ter.mat.transparent !== (xr > 0)) { ter.mat.transparent = xr > 0; ter.mat.needsUpdate = true; } ter.mat.opacity = 1 - 0.68 * xr; ter.mat.depthWrite = xr < 0.5;  // mesa only (land has its own material)
    wells.forEach((o, i) => { const k = prog(t, T0(11) + 0.4 + i * 0.25, 1.3, ease.out); o.w.visible = t >= T0(11) + 0.4 + i * 0.25 && t < T0(13); o.w.scale.y = Math.max(0.01, 34 * k); });
    rigs.forEach((r, i) => { r.visible = t >= T0(11) && t < T0(12) + 0.6; r.userData.bit.rotation.y = t * 12; r.position.y = Math.sin(t * 30 + i) * 0.05; });
    rods.forEach((o, n) => { const ta = T0(12) + 0.2 + o.k * 0.16 + (-o.y / 7) * 0.12; kit.growRod(o.m, t >= T0(11) && t < T0(13) ? prog(t, ta, 0.55, ease.out) : 0); });
    rodM.emissiveIntensity = 0.6 + 1.2 * Math.max(0, Math.sin((t - T0(12)) * 5));
    showPop(l7, t, (at(/^seven/i) ?? T0(11) + 1.5) - 0.1, T0(12)); if (l7.visible) pin(l7, 0, 0.55);
    showPop(lRods, t, T0(12) + 0.5, T0(13)); if (lRods.visible) pin(lRods, 0, 0.55);

    // S13-S14 radar
    const ron = t >= T0(13) && t < T0(15);
    ant.position.set(t >= T0(14) - 0.1 && t < T0(15) ? Math.sin(t * 1.3) * 0.25 : Math.sin(t * 1.3) * 2.0, 2.3, 1.5);
    rings.forEach((m, i) => {
      const ph = ((t - T0(13)) * 0.6 + i / rings.length) % 1; m.visible = ron && t >= T0(13);
      const p = ant.getWorldPosition(V3(0, 0, 0)).lerp(RT, ph); m.position.copy(p); m.lookAt(RT); m.scale.setScalar(1 + ph * 36); m.material.opacity = 0.75 * (1 - ph);
    });
    const wild = t >= T0(14) + 1.2 && t < T0(15);
    if (ron) drawScreen(t, wild);
    showPop(lRadar, t, T0(13) + 0.5, T0(14)); if (lRadar.visible) pin(lRadar, 0, 0.55);
    tech.visible = ron; tech.rotation.y = wild ? Math.sin(t * 9) * 0.4 : 0; tech.position.x = RX - 0.9;
    tech.position.y = RY + 0.2 + (wild ? Math.abs(Math.sin(t * 9)) * 0.25 : 0);
    showPop(bub, t, T0(14) + 2.3, T0(15)); if (bub.visible) pin(bub, -0.05, 0.52, 7);

    // S15 label
    showPop(l150, t, (at(/^150/) ?? T0(15) + 2.5) - 0.1, T0(16)); showPop(l150b, t, (at(/^150/) ?? T0(15) + 2.5) + 0.2, T0(16));
    if (l150.visible) pin(l150, 0, 0.6); if (l150b.visible) pin(l150b, 0, 0.42);
    // S16 titles
    showPop(title, t, T0(16) + 0.5, T0(17)); showPop(sub, t, T0(16) + 1.0, T0(17));
    if (title.visible) pin(title, 0, 0.62); if (sub.visible) pin(sub, 0, 0.46);

    // Gus: S14 gag on the radar rail, S17 final on the parapet
    let gOn = false; gHead.forEach(h => h.o.position.copy(h.p));
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(0.8);
      const land = prog(t, T0(14), 1.0, ease.out), ax = ant.position.x;
      const perch = V3(RX, RY + 2.2, RZ + 2.9);
      gus.position.set(perch.x - (1 - land) * 10, perch.y + (1 - land) * 7, perch.z + (1 - land) * 10);
      gus.rotation.set(0, 1.2, 0);
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) { const b = Math.sin((t - T0(14)) * 15) * (t > T0(14) + 1.1 ? 1 : 0); gHead.forEach(h => { h.o.position.x = h.p.x + 0.22 * b; h.o.position.y = h.p.y - 0.12 * Math.abs(b); }); gus.rotation.z = -0.08 * b; }
    } else if (t >= T0(17) - 0.02) {
      gOn = true; gus.scale.setScalar(1.0); gus.rotation.z = 0;
      gus.position.set(GF.x, GF.y + Math.abs(Math.sin(t * 4)) * 0.03, GF.z);
      gus.rotation.set(0, 1.15 + Math.sin(t * 2.1) * 0.08, 0);
      gWings.forEach(w => (w.rotation.x = (0.15 + 0.1 * Math.max(0, Math.sin(t * 5))) * w.userData.side));
      nextB.position.set(GF.x - 0.1, GF.y + 0.62, GF.z - 1.3); showPop(nextB, t, T0(17) + 0.5, 1e9);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const Wd = words || [];
  function at(re) { return (Wd.find(w => re.test(w.w)) || {}).s; }
  const dir = L.withFollow(new Director(camera));
  dir.shake = t => { const k = shakeK(t); return [k * 1.2 * Math.sin(t * 47), k * 0.9 * Math.sin(t * 53 + 1), k * 1.2 * Math.sin(t * 41 + 2)]; };
  const cp = (th, y, off) => cliffAt(th, y, off).toArray();
  // S0 hook: fast low run along the crumbling south face
  dir.follow(0, (t, u) => { const th = hookTh(t), r = rimR(th) + 3.5, th2 = th + 0.42, r2 = rimR(th2) - 4; return { pos: [Math.cos(th) * r, 7 - 3 * u, Math.sin(th) * r], look: [Math.cos(th2) * r2, -9, Math.sin(th2) * r2] }; }, 64);
  // S1 wide orbit of the mesa
  dir.add({ t0: T0(1), orbit: { center: [0, -40, 0], radius: 225, radius2: 170, height: 45, height2: 32, a0: 3.85, a1: 2.9, lookY: -30 }, push: 0 });
  // S2 aerial over the town as it grows
  dir.add({ t0: T0(2), from: { pos: [-95, 42, -105], look: [-15, -8, 0] }, to: { pos: [25, 26, -70], look: [15, -6, 0] }, push: 0, drift: 0.45 });
  // S3 close on the cracking face
  dir.add({ t0: T0(3), from: { pos: cp(thS - 0.38, -12, 20), look: cp(thS - 0.12, -16, 0) }, to: { pos: cp(thS + 0.22, -18, 17), look: cp(thS + 0.06, -16, 0) }, push: 0, drift: 0 });
  // S4 rain and the clay slump, side-on
  dir.add({ t0: T0(4), from: { pos: cp(thS + 0.9, -28, 58), look: cp(thS + 0.25, -42, 12) }, to: { pos: cp(thS + 0.42, -44, 40), look: cp(thS + 0.22, -44, 12) }, push: 0, drift: 0 });
  // S5 from the stream up to the edge block
  dir.add({ t0: T0(5), from: { pos: cp(thB - 0.12, -93, 165), look: cp(thB, -60, 120) }, to: { pos: cp(thB - 0.16, -22, 62), look: cp(thB, -12, 0) }, ease: ease.inOut, push: 0, drift: 0 });
  // S6 the 1695 quake: the NW slab lets go
  dir.add({ t0: T0(6), from: { pos: cp(thQ + 0.45, 25, 120), look: cp(thQ, -25, 10) }, to: { pos: cp(thQ + 0.3, 12, 95), look: cp(thQ, -35, 20) }, push: 0, drift: 0 });
  // S7 the land bridge collapses behind the people leaving
  dir.follow(T0(7), (t, u) => { const uu = lerp(205, 105, ease.cruise(u)), x = GX + 10 + uu; return { pos: [x + 12, isthTop(uu + 10) + 16, -20], look: [x - 45, isthTop(uu - 35) - 6, 0] }; }, 58);
  // S8 dive into the gap
  dir.add({ t0: T0(8), from: { pos: [GX + 150, 18, 52], look: [GX + 140, -45, 0] }, to: { pos: [GX + 135, -40, 40], look: [GX + 40, -45, 0] }, ease: ease.inOut, push: 0, drift: 0 });
  // S9 walkway fails, piers rise
  dir.add({ t0: T0(9), from: { pos: [GX + 195, -10, -72], look: [GX + 140, -40, 0] }, to: { pos: [GX + 100, -6, -50], look: [GX + 130, -38, 0] }, push: 0, drift: 0 });
  // S10 run along the deck towards the town
  dir.follow(T0(10), (t, u) => { const x = GX + lerp(190, 55, ease.cruise(u)); return { pos: [x + 4, deckY(x) + 3.2, -4.5], look: [x - 30, deckY(x - 30) + 1.5, 0] }; }, 55);
  // S11-S12 x-ray orbit: wells then rods
  dir.add({ t0: T0(11), orbit: { center: [0, -18, 0], radius: 140, radius2: 92, height: 48, height2: 16, a0: 2.5, a1: 3.75, lookY: -8 }, push: 0 });
  // S13 behind the radar, looking across at the cliff
  dir.follow(T0(13), (t, u) => { const k = Math.pow(ease.smooth(u), 1.5), a = V3(RX + 4.5, RY + 6.0, RZ - 7), b = V3(RT.x + 6, RT.y + 6, RT.z - 60); const p = a.clone().lerp(b, k); p.y -= 38 * Math.sin(Math.PI * k); return { pos: p.toArray(), look: [RT.x - 4, RT.y - 6 * k, RT.z] }; }, 55);
  // S14 Gus on the rail
  dir.add({ t0: T0(14), from: { pos: [RX + 3.9, RY + 3.4, RZ - 0.5], look: [RX - 0.3, RY + 2.6, RZ + 2.9] }, to: { pos: [RX + 3.1, RY + 3.1, RZ + 0.2], look: [RX - 0.3, RY + 2.6, RZ + 2.9] }, push: 0, drift: 0.35 });
  // S15 grand orbit with the time-lapse rockfall
  dir.add({ t0: T0(15), orbit: { center: [0, -40, 0], radius: 255, radius2: 195, height: 125, height2: 80, a0: -2.5, a1: -1.25, lookY: -25 }, push: 0 });
  // S16 golden hero: up the bridge to the town
  dir.add({ t0: T0(16), from: { pos: [GX + 140, 4, -70], look: [GX - 30, -8, 0] }, to: { pos: [GX + 70, 0, -40], look: [GX - 30, -3, 0] }, push: 0, drift: 0.3 });
  // S17 Gus on the parapet, camera moving in alongside him
  dir.add({ t0: T0(17), from: { pos: [GF.x + 8.9, GF.y + 3.9, GF.z - 5.4], look: [GF.x - 1.5, GF.y + 3.3, GF.z + 0.4] }, to: { pos: [GF.x + 7.8, GF.y + 3.6, GF.z - 4.7], look: [GF.x - 1.5, GF.y + 3.1, GF.z + 0.4] }, ease: ease.linear, push: 0, drift: 0.4 });
  dir.punch([T0(3), T0(4), at(/1695/), T0(8), at(/1963/), at(/1965/), at(/^300/), at(/^seven/i), T0(14) + 1.3, at(/^150/), T0(16) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  fall.list.filter(e => e.obj.scale.x > 1.5 || e.obj.isGroup).forEach(e => e.t0 + e.tl < timing.duration && sfx.push({ t: e.t0 + e.tl, type: 'thud' }));
  [T0(1) + 1.2, T0(3) + 1.6, T0(4) + 0.9, (at(/1695/) ?? T0(6)) - 0.1, (at(/1963/) ?? T0(9)) - 0.1, (at(/^300/) ?? T0(10)) - 0.1, (at(/^seven/i) ?? T0(11)) - 0.1, T0(12) + 0.5, T0(13) + 0.5, T0(14) + 2.3, (at(/^150/) ?? T0(15)) - 0.1, T0(16) + 0.5, T0(17) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(12) + 1.6, type: 'ding' }, { t: T0(14) + 1.2, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`civita: ${town.n} houses, ${bl.length} Bagnoregio houses, ${piers.length} piers, ${rods.length} rods`);
  if (DEBUG) {
    const realCam = camera.clone();
    window.gusBox = t => { realCam.copy(camera); realCam.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / ASP)); realCam.aspect = ASP; realCam.updateProjectionMatrix(); realCam.updateMatrixWorld();
      const b = new THREE.Box3().setFromObject(gus); const pts = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(V3(x, y, z).project(realCam));
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return { w: +((Math.max(...xs) - Math.min(...xs)) / 2).toFixed(3), cy: +((1 - (Math.max(...ys) + Math.min(...ys)) / 2) / 2).toFixed(3), top: +((1 - Math.max(...ys)) / 2).toFixed(3), bot: +((1 - Math.min(...ys)) / 2).toFixed(3) }; };
    const upd = updaters.slice(); updaters.length = 0;
    updaters.push(t => { upd.forEach(f => f(t)); if (t >= T0(17)) { dir.apply(t); console.error('GUS ' + t.toFixed(2) + ' ' + JSON.stringify(window.gusBox(t))); } });
  }
  return { director: dir, update: t => { dir.apply(t); updaters.forEach(f => f(t)); }, sfx };
}
