// Sydney Harbour Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 2.5 m. Bridge along X (city / Dawes Point at -X, North Shore / Milsons Point at +X); harbour along Z.
import { XB, BY, TOP_END, TOP_CROWN, BOT_CROWN, DY, TZ, DW, NP, nodeX, topY, botY, seg, growSeg, chop, withFollow, roadTexture, graniteTexture, ferry, sailboat, liner, loco, trainCar, miniCar, operaHouse } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 380; scene.fog.far = 1500;
  const labels = [];
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; labels.push(l); return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; labels.push(b); return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };

  // ---------------- world ----------------
  kit.water(scene, [5000, 5000], [0, -0.6, 0]);
  const sea = chop(scene, 0x67acd0, 300, 70); sea.position.y = -0.45;
  const LAND = 0xc9c0a8, ROCK = 0xd9b98a;
  const land = (x0, x1, z0, z1) => kit.box(scene, [x1 - x0, 10, z1 - z0], LAND, [(x0 + x1) / 2, -6, (z0 + z1) / 2]);
  land(-1400, -94, -1400, 60); land(-1400, -230, 60, 1400); land(-230, -120, 110, 176);     // city side + Bennelong Point
  land(94, 1400, -1400, 1400);                                                               // North Shore
  const rR = rng(9);
  for (let z = -400; z < 60; z += 9) kit.box(scene, [6 + rR() * 4, 5 + rR() * 2, 9.5], ROCK, [-95 - rR() * 2, -2.5, z]);
  for (let z = -400; z < 400; z += 9) kit.box(scene, [6 + rR() * 4, 5 + rR() * 2, 9.5], ROCK, [95 + rR() * 2, -2.5, z]);
  // city: CBD towers behind Dawes Point, lower North Sydney across the water
  kit.city(scene, [-700, -420, -280, -30], { seed: 21, minH: 10, maxH: 95, cell: 26, fill: 0.85 }).position.y = 4;
  kit.city(scene, [-760, 190, -300, 560], { seed: 22, minH: 10, maxH: 80, cell: 26, fill: 0.8 }).position.y = 4;
  kit.city(scene, [-700, 40, -330, 60], { seed: 24, minH: 8, maxH: 30, cell: 20, fill: 0.9 }).position.y = 4;
  kit.city(scene, [280, -420, 700, -30], { seed: 23, minH: 8, maxH: 55, cell: 24, fill: 0.8 }).position.y = 4;
  kit.city(scene, [280, 30, 700, 420], { seed: 25, minH: 8, maxH: 45, cell: 24, fill: 0.8 }).position.y = 4;
  for (let n = 0; n < 90; n++) { const x = 115 + rR() * 150, z = -220 + rR() * 440; if (Math.abs(z) < 26) continue; kit.tree(scene, [x, 4, z], 2 + rR() * 1.5); }
  for (let n = 0; n < 50; n++) { const x = -260 + rR() * 140, z = -220 + rR() * 270; if (Math.abs(z) < 26) continue; kit.tree(scene, [x, 4, z], 2 + rR() * 1.2); }
  operaHouse(kit, scene, [-170, 4, 143], 0.95);
  // Circular Quay wharf + waiting crowd
  kit.box(scene, [70, 1.2, 8], 0x8a6a4a, [-190, 2.6, 64]);
  kit.box(scene, [14, 5, 6], 0xe9e2d4, [-205, 3.2, 63]);
  const waiting = kit.crowd(scene, 40, [-220, 60, -165, 67], 3.8, 5); waiting.forEach(p => p.scale.setScalar(0.6));

  // boats
  const boats = [];
  const addBoat = (g, x, v, z0, range = 700) => { boats.push({ g, x, v, z0, range }); return g; };
  const hero = ferry(kit, scene);                                         // hook ferry (S0)
  [[-70, 7, 0], [55, -6, 200], [-15, 8, 420], [75, 6, 90], [30, -7, 520]].forEach(([x, v, z0]) => addBoat(ferry(kit, scene), x, v, z0));
  [[0xffffff, -60, 4, 60], [0xe86a5c, 40, -3.5, 300], [0x4f8fd6, -25, 3, 500], [0xf2c14e, 65, -4, 150], [0xffffff, 20, 3.8, 380], [0x6cc3a0, -80, -3, 640], [0xffffff, 80, 4.5, 30], [0xe86a5c, -34, -8, 330], [0x4f8fd6, -57, -6, 312]]
    .forEach(([c, x, v, z0]) => addBoat(sailboat(kit, scene, c), x, v, z0));
  on(t => boats.forEach(b => { const z = -350 + (((b.z0 + b.v * t) % b.range) + b.range) % b.range; b.g.position.set(b.x, 0, z); b.g.rotation.y = b.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  const heroZ = t => -62 + 9.5 * t, HX = -46;
  // gulls around the hook ferry
  const gulls = [];
  for (let n = 0; n < 14; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.9, 0.26, 0.3], 0xffffff, [0, 0, 0], { center: true });
    kit.box(g, [0.25, 0.09, 0.14], 0xf2b632, [0.52, 0, 0], { center: true });
    const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.14; g.add(pv); kit.box(pv, [0.4, 0.05, 1.05], 0xe9edf0, [0, 0, s * 0.52], { center: true }); pv.userData.s = s; return pv; });
    gulls.push({ g, wings, r: 4 + (n % 5) * 1.6, h: 3.5 + (n % 4) * 1.2, w: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.25), ph: n * 0.7 });
  }

  // ---------------- naive piers (S1-S4) ----------------
  const piers = [];
  for (let i = 0; i < 12; i++) { const g = new THREE.Group(); g.position.set(-82 + i * 15, 0, 0); scene.add(g); kit.box(g, [3, 9.6, 5], 0xcfc8bb, [0, -1.6, 0]); piers.push(g); }
  const flat = new THREE.Group(); flat.position.set(-94, 0, 0); scene.add(flat);
  kit.box(flat, [188, 1.2, 6], 0xb8bec4, [94, 8, 0]); kit.box(flat, [188, 0.6, 0.3], 0xe9e5dc, [94, 9.2, 2.9]);
  const flatCars = []; for (let n = 0; n < 22; n++) { const c = miniCar(kit, flat, P.cars[n % 7]); c.position.set(10 + n * 8, 9.2, n % 2 ? 1.2 : -1.2); flatCars.push(c); }
  const ship = liner(kit, scene); ship.rotation.y = -Math.PI / 2; const SHX = 10;
  const xMark = L('X', [4, 18, 0], 11, { color: '#ff4a2e', stroke: '#ffffff' });
  const honk = B('HONK!', [0, 0, 0], 5);

  // dashed concept arch + span label (S4-S6)
  const dashes = [];
  for (let k = 0; k < 40; k++) {
    const x0 = -XB + (k + 0.2) * (2 * XB / 40), x1 = -XB + (k + 0.8) * (2 * XB / 40);
    const m = seg(scene, V3(x0, topY(x0), 0), V3(x1, topY(x1), 0), 2.2, kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 })); m.castShadow = false; dashes.push(m);
  }
  const lbl503 = L('503 M', [0, TOP_CROWN + 12, 0], 12);

  // falsework tower that can't stand in the harbour (S5)
  const fw = new THREE.Group(); fw.position.set(-30, -1, 0); scene.add(fw);
  const fwMat = kit.mat(0xb08a5a);
  for (const [x, z] of [[-4, -4], [4, -4], [4, 4], [-4, 4]]) seg(fw, V3(x, 0, z), V3(x, 40, z), 0.7, fwMat);
  for (let y = 4; y <= 40; y += 6) for (const [a, b] of [[[-4, -4], [4, -4]], [[4, -4], [4, 4]], [[4, 4], [-4, 4]], [[-4, 4], [-4, -4]]]) {
    seg(fw, V3(a[0], y, a[1]), V3(b[0], y, b[1]), 0.45, fwMat); seg(fw, V3(a[0], y - 6, a[1]), V3(b[0], y, b[1]), 0.3, fwMat);
  }
  const fwFerry = ferry(kit, scene);
  const xFw = L('X', [-30, 30, 0], 12, { color: '#ff4a2e', stroke: '#ffffff' });

  // ---------------- the arch: two halves of riveted steel trusses ----------------
  const steel = kit.mat(0x8e959c, { unique: true, roughness: 0.75 });
  const steelDark = kit.mat(0x737b83, { unique: true, roughness: 0.8 });
  const arch = new THREE.Group(); arch.position.y = BY; scene.add(arch);
  const halves = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * XB, 0, 0); arch.add(g);
    const members = [];
    const loc = (x, y, z) => V3(x - s * XB, y - BY, z);
    const add = (j, A, Bp, w, m = steel) => members.push({ j, m: seg(g, A, Bp, w, m) });
    for (let j = 0; j < NP / 2; j++) {
      const ka = s < 0 ? j : NP - j, kb = s < 0 ? j + 1 : NP - j - 1;
      const xa = nodeX(ka), xb = nodeX(kb);
      for (const z of [-TZ, TZ]) {
        add(j, loc(xa, topY(xa), z), loc(xb, topY(xb), z), 1.4);
        add(j, loc(xa, botY(xa), z), loc(xb, botY(xb), z), 1.6);
        add(j, loc(xa, botY(xa), z), loc(xa, topY(xa), z), 0.7, steelDark);
        if (j % 2 === 0) add(j, loc(xa, botY(xa), z), loc(xb, topY(xb), z), 0.5, steelDark);
        else add(j, loc(xa, topY(xa), z), loc(xb, botY(xb), z), 0.5, steelDark);
      }
      add(j, loc(xa, topY(xa), -TZ), loc(xa, topY(xa), TZ), 0.5, steelDark);
      add(j, loc(xa, botY(xa), -TZ), loc(xa, botY(xa), TZ), 0.55, steelDark);
      add(j, loc(xa, topY(xa), -TZ), loc(xb, topY(xb), TZ), 0.3, steelDark);
      add(j, loc(xa, topY(xa), TZ), loc(xb, topY(xb), -TZ), 0.3, steelDark);
    }
    if (s < 0) {   // the crown vertical closes the arch
      const xc = 0; for (const z of [-TZ, TZ]) add(NP / 2, loc(xc, botY(xc), z), loc(xc, topY(xc), z), 0.7, steelDark);
      add(NP / 2, loc(xc, topY(xc), -TZ), loc(xc, topY(xc), TZ), 0.5, steelDark);
    }
    return { s, g, members, loc };
  });
  const archTop = x => topY(x), crownTop = V3(0, TOP_CROWN, 0);

  // bearings: abutments, shoes, pins (S12)
  const pins = [];
  for (const s of [-1, 1]) {
    kit.box(scene, [12, 6, 20], 0xcfc6b4, [s * (XB + 2), -2, 0]);
    for (const z of [-TZ, TZ]) {
      kit.box(scene, [4.4, 1.6, 3.6], 0x5a6168, [s * XB, BY - 1.6 - 1.1, z]);
      kit.box(scene, [1.2, 2.6, 3.8], 0x5a6168, [s * XB + 1.5, BY - 2.7, z]); kit.box(scene, [1.2, 2.6, 3.8], 0x5a6168, [s * XB - 1.5, BY - 2.7, z]);
      const pg = new THREE.Group(); pg.position.set(s * XB, BY, z); scene.add(pg);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 4.6, 14), kit.mat(0xb8bfc6, { metalness: 0.3, roughness: 0.4 })); pin.rotation.x = Math.PI / 2; pin.castShadow = true; pg.add(pin);
      kit.box(pg, [2.4, 0.35, 4.3], 0xe8402f, [0, -0.17, 0], { center: false });
      for (const dz of [-2.25, 2.25]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.5, 6), kit.mat(0xe8402f)); cap.rotation.x = Math.PI / 2; cap.position.z = dz; pg.add(cap); }
      pins.push({ s, pg });
    }
  }
  const lblPin = L('STEEL PIN', [-XB + 1, BY + 4.6, TZ + 3], 1.5);

  // erection cables to rock tunnels (S6-S10)
  const tunnels = [];
  for (const s of [-1, 1]) for (const z of [-TZ, TZ]) {
    const g = new THREE.Group(); g.position.set(s * 150, 4, z); scene.add(g);
    kit.box(g, [1.2, 5.2, 6.4], 0xc9a878, [0, 0, 0]); kit.box(g, [0.6, 3.6, 3.8], 0x1d1a17, [-s * 0.4, 0, 0]);
    tunnels.push(g);
  }
  for (const s of [-1, 1]) { kit.box(scene, [16, 7, 34], ROCK, [s * 158, 3, 0]); kit.box(scene, [10, 4, 26], 0xcfae80, [s * 161, 10, 0]); }
  const cableMat = kit.mat(0x2b2b2b, { unique: true });
  const cables = [];
  for (const s of [-1, 1]) for (const z of [-TZ, TZ]) for (let c = 0; c < 8; c++) {
    const xa = s * 150 - s * 0.5, ya = 3.3 + (c % 4) * 0.5, za = z + (c < 4 ? -0.9 : 0.9);
    const xe = nodeX(s < 0 ? 1 + (c % 2) : NP - 1 - (c % 2));
    cables.push({ s, m: seg(scene, V3(xa, ya, za), V3(xe, topY(xe), z + (c < 4 ? -0.4 : 0.4)), 0.22, cableMat) });
  }
  const lbl128 = L('128 CABLES', [-128, 33, 16], 5);

  // creeper cranes ride the top chord of each half (S7-S10)
  const cranes = [-1, 1].map(s => {
    const g = new THREE.Group(); halves[s < 0 ? 0 : 1].g.add(g);
    const Y = P.crane;
    kit.box(g, [6, 1.2, 15], Y, [0, 0.6, 0]);
    kit.box(g, [3.4, 3.6, 3.4], 0x555b61, [-1.4, 1.8, 0]);
    const jib = new THREE.Group(); jib.position.set(1, 2.6, 0); g.add(jib);
    kit.box(jib, [16, 0.9, 0.9], Y, [8, 0, 0], { center: true });
    kit.rod(g, [-1, 1.8, 0], [-1, 9, 0], 0.3, Y); kit.rod(g, [-1, 9, 0], [12, 4.5, 0], 0.12, 0x333333);
    const hook = new THREE.Group(); g.add(hook);
    const line = kit.rod(hook, [0, 0, 0], [0, -1, 0], 0.08, 0x222222);
    const piece = kit.box(hook, [7, 1.2, 1.2], 0x8e959c, [0, -6.6, 0]);
    const man = kit.person(g, [1.8, 1.2, 4], 0.7), man2 = kit.person(g, [-2, 1.2, -5], 0.7);
    return { s, g, jib, hook, line, piece };
  });

  // ---------------- deck, hangers, approaches (S14+) ----------------
  const road = roadTexture();
  const sideMat = kit.mat(0x6f7780), roadMat = new THREE.MeshStandardMaterial({ map: road, roughness: 0.9 });
  const deck = new THREE.Group(); scene.add(deck);
  const dLen = 2 * XB / NP;
  const deckSecs = [];
  const dGeo = new THREE.BoxGeometry(dLen + 0.05, 1.6, 2 * DW);
  for (let k = 0; k < NP; k++) {
    const m = new THREE.Mesh(dGeo, [sideMat, sideMat, roadMat, sideMat, sideMat, sideMat]); m.castShadow = m.receiveShadow = true;
    const xc = (nodeX(k) + nodeX(k + 1)) / 2; m.position.set(xc, DY - 0.8, 0); deck.add(m);
    deckSecs.push({ m, j: Math.min(k, NP - 1 - k) });
  }
  const approach = new THREE.Group(); scene.add(approach);
  const road2 = road.clone(); road2.repeat.x = 3; road2.needsUpdate = true;
  const roadMat2 = new THREE.MeshStandardMaterial({ map: road2, roughness: 0.9 });
  const aGeo = new THREE.BoxGeometry(20.05, 1.6, 2 * DW);
  for (const s of [-1, 1]) for (let x = XB + 10; x < 330; x += 20) {
    const m = new THREE.Mesh(aGeo, [sideMat, sideMat, roadMat2, sideMat, sideMat, sideMat]); m.castShadow = m.receiveShadow = true; m.position.set(s * x, DY - 0.8, 0); approach.add(m);
    if (x > XB + 15) for (const z of [-7, 7]) kit.box(approach, [3, DY - 1.6 - 4, 3.5], 0xcfc6b4, [s * (x - 10), 4, z]);
  }
  const hangers = [];
  for (let k = 1; k < NP; k++) {
    const x = nodeX(k), yb = botY(x);
    for (const z of [-TZ, TZ]) {
      if (yb > DY + 0.5) hangers.push({ m: seg(scene, V3(x, yb, z), V3(x, DY - 1.6, z), 0.35, steelDark), k });
      else if (yb < DY - 2) hangers.push({ m: seg(scene, V3(x, yb, z), V3(x, DY - 1.6, z), 0.8, steelDark), k });
    }
  }
  // parapets along the deck edges
  kit.box(deck, [2 * XB, 1, 0.3], 0xd8d2c4, [0, DY, DW - 0.15]); kit.box(deck, [2 * XB, 1, 0.3], 0xd8d2c4, [0, DY, -DW + 0.15]);
  kit.box(approach, [460, 1, 0.3], 0xd8d2c4, [-330 + 120, DY, DW - 0.15]).position.x = -215; kit.box(approach, [460, 1, 0.3], 0xd8d2c4, [0, DY, -DW + 0.15]).position.x = -215;
  kit.box(approach, [460, 1, 0.3], 0xd8d2c4, [0, DY, DW - 0.15]).position.x = 215; kit.box(approach, [460, 1, 0.3], 0xd8d2c4, [0, DY, -DW + 0.15]).position.x = 215;
  const lbl49 = L('49 M WIDE', [-20, DY + 9, 0], 4.2);

  // traffic: cars, trains, walkers
  const traffic = new THREE.Group(); deck.add(traffic);
  const cars = [];
  for (let n = 0; n < 54; n++) {
    const lane = [-4.5, -2.7, -0.9, 0.9, 2.7, 4.5][n % 6], dir = lane > 0 ? 1 : -1;
    const c = miniCar(kit, traffic, P.cars[n % 7]); c.rotation.y = dir > 0 ? 0 : Math.PI;
    cars.push({ c, lane, dir, x0: (n * 53) % 560, v: 11 + (n % 5) * 1.6 });
  }
  const trains = [[-7.9, 1, 0x8b2c22, 0], [7.9, -1, 0x3f7f4f, 250]].map(([z, dir, col, x0]) => {
    const g = new THREE.Group(); traffic.add(g);
    for (let c = 0; c < 4; c++) { const tc = trainCar(kit, g, col); tc.position.x = -c * 12.4 * dir; }
    return { g, z, dir, x0 };
  });
  const walkers = [];
  for (let n = 0; n < 40; n++) { const p = kit.person(traffic, [0, DY, 0], 0.55); walkers.push({ p, z: (n % 2 ? 1 : -1) * (DW - 0.5), x0: (n * 37) % 520, v: (n % 3 ? 1 : -1) * (1.6 + (n % 4) * 0.3) }); }

  // locomotive load test (S15-S16): 4 tracks x 24 = 96 locomotives
  const locoGroup = new THREE.Group(); deck.add(locoGroup);
  const locos = [], puffs = [];
  const puffGeo = new THREE.IcosahedronGeometry(0.9, 0), puffMat = kit.mat(0xf1f1ee, { unique: true });
  [-8.6, -7.2, 7.2, 8.6].forEach((z, tr) => {
    for (let i = 0; i < 24; i++) {
      const xf = -138 + i * 12 + (tr % 2) * 3, dir = xf < 0 ? 1 : -1;
      const g = loco(kit, locoGroup); g.rotation.y = dir > 0 ? 0 : Math.PI;
      const ord = dir > 0 ? i : 23 - i;
      locos.push({ g, xf, z, dir, ord, tr });
      for (let p = 0; p < 2; p++) { const m = new THREE.Mesh(puffGeo, puffMat); locoGroup.add(m); puffs.push({ m, L: locos[locos.length - 1], ph: p * 0.5 + (i % 5) * 0.13 }); }
    }
  });
  const lbl96 = L('96 LOCOMOTIVES', [-30, DY + 12, -8], 5);
  // Gus's locomotive: west track, nearest x = -40
  const gusLoco = locos.filter(l => l.tr === 0).sort((a, b) => Math.abs(a.xf + 40) - Math.abs(b.xf + 40))[0];
  const gus = kit.pigeon(scene, 1.25); gus.visible = false;
  const brag = B('That was me!', [0, 0, 0], 2.6);

  // granite pylons that hold up nothing (S17)
  const gran = graniteTexture(); gran.repeat.set(2, 6);
  const granMat = new THREE.MeshStandardMaterial({ map: gran, roughness: 0.9 });
  const pylons = [];
  for (const s of [-1, 1]) for (const z of [-16.5, 16.5]) {
    const g = new THREE.Group(); g.position.set(s * (XB + 9), 4, z); scene.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(14, 32, 11), granMat); body.position.y = 16; body.castShadow = body.receiveShadow = true; g.add(body);
    kit.box(g, [15, 1.4, 12], 0xc9bea6, [0, 22, 0]);
    kit.box(g, [12, 4, 9], 0xd6ccb4, [0, 32, 0]);
    kit.box(g, [9, 1.2, 6], 0xc9bea6, [0, 36, 0]);
    for (const dz of [-1, 1]) kit.box(g, [1.6, 2.6, 0.2], 0x2d3a46, [0, 33, dz * 4.55]);
    for (const dx of [-1, 1]) kit.box(g, [0.2, 2.6, 1.6], 0x2d3a46, [dx * 6.05, 33, 0]);
    pylons.push(g);
  }
  const lblNothing = L('HOLDS UP: NOTHING', [-(XB + 9), 46, 16.5], 4.2);

  // rivets sparkle (S18)
  const rivMats = [0, 1, 2, 3, 4, 5].map(() => kit.mat(0xfff1c0, { unique: true, emissive: 0xffc860, emissiveIntensity: 0 }));
  const rivGeo = new THREE.SphereGeometry(0.55, 6, 4), rivets = [];
  for (let k = 0; k <= NP; k++) for (const z of [-TZ, TZ]) for (const f of [topY, botY]) {
    const x = nodeX(k) + (k < NP ? 1.5 : 0); const m = new THREE.Mesh(rivGeo, rivMats[(k * 7 + (z > 0 ? 3 : 0)) % 6]);
    m.position.set(x, f(x) + (f === topY ? 0.8 : -0.9), z + (z > 0 ? 0.8 : -0.8)); m.visible = false; scene.add(m); rivets.push({ m, k });
  }
  const lblRiv = L('6,000,000 RIVETS', [-36, DY + 15, 0], 4.5);
  const lbl1932 = L('1932', [-36, DY + 15, 0], 7);
  const opening = kit.crowd(traffic, 70, [-110, -5, 40, 5], DY, 19); opening.forEach(p => { p.scale.setScalar(0.55); p.userData.x0 = p.position.x; });

  // sun for the heat beat (S11)
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd25a, fog: false }));
  sunDisc.position.set(-90, 150, -420); scene.add(sunDisc);
  const lbl18 = L('18 CM', [0, 36, 8], 8);
  const flash = L('★', [0, TOP_CROWN - 2, TZ + 1], 7, { color: '#ffe15a', stroke: '#ff8a2b' });

  // titles
  const title = L('SYDNEY HARBOUR BRIDGE', [0, TOP_CROWN + 30, 0], 17);
  const sub = L('Sydney · 1932', [0, TOP_CROWN + 15, 0], 9);
  const next = B('Next?', [0, 0, 0], 2.4);

  // ---------------- timeline ----------------
  const tClose = T0(10) + 2.6;                       // halves meet
  const tCables = T0(10) + 3.6;                      // cables released
  const buildN = t => 14 * prog(t, T0(7) + 0.4, T1(8) - T0(7) - 0.4, ease.linear);
  const focus = [[0, -46, 0], [T0(1), 0, 0], [T0(6), -110, 0], [T0(19), -40, 60]];
  on(t => {
    let f = focus[0]; for (const q of focus) if (t >= q[0]) f = q;
    sun.target.position.set(f[1], 0, f[2]); sun.position.set(f[1] + 120 + (t >= T0(19) ? 120 : 0), sun.position.y, f[2] + 140);
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    // water patch follows the action
    const sp = t < T0(1) ? [HX, heroZ(t)] : t < T0(4) ? [0, -60] : t < T0(6) ? [-30, 20] : t < T0(13) ? [0, 40] : [-60, 60];
    sea.position.x = Math.round(sp[0] / 10) * 10; sea.position.z = Math.round(sp[1] / 10) * 10; sea.userData.update(t, t < T0(1) ? 1.0 : 0.7);

    // S0 hook ferry + gulls
    hero.position.set(HX, 0, heroZ(t)); hero.rotation.y = -Math.PI / 2; hero.rotation.z = Math.sin(t * 3.1) * 0.03; hero.position.y = Math.sin(t * 2.4) * 0.25;
    gulls.forEach(g => { const vis = t < T0(1); g.g.visible = vis; if (!vis) return; const a = g.ph + t * g.w; g.g.position.set(HX + Math.cos(a) * g.r, g.h + Math.sin(t * 2 + g.ph) * 0.6, heroZ(t) + Math.sin(a) * g.r); g.g.rotation.y = -a - (g.w > 0 ? Math.PI / 2 : -Math.PI / 2); g.wings.forEach(w => (w.rotation.x = Math.sin(t * 13 + g.ph) * 0.7 * w.userData.s)); });
    waiting.forEach((p, n) => (p.position.y = 3.8 + Math.abs(Math.sin(t * 7 + n)) * 0.12));

    // S1 piers pop, deck slides; S4 they sink
    const sink = prog(t, T0(4) + 0.2, 1.2, ease.in);
    piers.forEach((g, i) => { const k = prog(t, T0(1) + 0.2 + i * 0.13, 0.4, ease.back); g.visible = t >= T0(1) && t < T0(5); g.scale.y = Math.max(0.01, k); g.position.y = -14 * sink; });
    const slide = prog(t, T0(1) + 1.4, 1.5, ease.out);
    flat.visible = t >= T0(1) + 1.4 && t < T0(5); flat.scale.x = Math.max(0.01, slide); flat.position.y = -14 * sink;
    flatCars.forEach((c, n) => { c.visible = slide > 0.95; c.position.x = 4 + (((n * 8.3 + (t - T0(1)) * 22 * (n % 2 ? 1 : -1)) % 180) + 180) % 180; });

    // S2-S4 liner
    ship.visible = t >= T0(2) - 0.4 && t < T0(5);
    const lz = t < T0(4) ? lerp(-210, -52, prog(t, T0(2) - 0.4, T0(3) + 1.6 - T0(2), ease.out)) : lerp(-52, 60, prog(t, T0(4) + 0.6, D(4) + 0.4, ease.inOut));
    ship.position.set(SHX, Math.sin(t * 1.7) * 0.2, lz);
    show(xMark, t, T0(3) + 1.8, T0(4)); honk.position.set(SHX - 3, 19, lz + 20); show(honk, t, T0(3) + 0.4, T0(4));
    // S4-S6 concept dashes
    dashes.forEach((m, k) => { const tk = T0(4) + 0.3 + k * 0.045; m.visible = t >= tk && t < T0(7) + 1.5; });
    show(lbl503, t, at(/503/, T0(4)) ?? T0(4) + 2, T0(5));

    // S5 falsework + ferry bump
    const fwUp = prog(t, T0(5) + 0.1, 1.5, ease.out), hit = T0(5) + 2.1, fall = prog(t, hit + 0.2, 1.6, ease.in);
    fw.visible = t >= T0(5) && t < T0(6); fw.scale.y = Math.max(0.01, fwUp);
    fw.rotation.x = (t > hit ? Math.sin((t - hit) * 14) * 0.05 * (1 - fall) : 0) + fall * 0.5; fw.position.y = -1 - fall * 30;
    fwFerry.visible = t >= T0(5) - 0.1 && t < T0(6);
    const fz = t < hit ? lerp(-70, -8.5, prog(t, T0(5), hit - T0(5), ease.linear)) : -8.5 - Math.sin(clamp((t - hit) / 0.6) * Math.PI) * 2 + (t - hit) * 0.0;
    fwFerry.position.set(-30, Math.sin(t * 2.6) * 0.2, fz); fwFerry.rotation.y = -Math.PI / 2;
    show(xFw, t, hit + 0.6, T0(6));

    // S6 tunnels
    tunnels.forEach((g, n) => { const k = t < T0(6) ? 0 : prog(t, T0(6) + 0.05 + n * 0.08, 0.4, ease.back); g.visible = k > 0.001; g.scale.setScalar(Math.max(0.01, k)); });

    // arch halves grow, gap, close, breathe, rock
    const n = t < T0(7) ? 0 : buildN(t);
    const gapA = 0.03 * (1 - prog(t, T0(10) + 0.4, tClose - T0(10) - 0.4, ease.inOut));
    const breathe = t >= T0(11) && t < T0(12) ? Math.sin((t - T0(11)) * 4.2) * prog(t, T0(11) + 0.2, 0.6) * (1 - prog(t, T1(11) - 0.5, 0.5)) : 0;
    arch.scale.y = 1 + 0.045 * breathe;
    const rock = t >= T0(12) && t < T0(13) ? Math.sin((t - T0(12)) * 4.4) * 0.03 * prog(t, T0(12) + 0.3, 0.5) : 0;
    halves.forEach(h => {
      h.g.rotation.z = -h.s * (gapA + rock);
      h.members.forEach(({ j, m }) => growSeg(m, j >= 14 ? (t >= tClose - 0.05 ? prog(t, tClose - 0.05, 0.25) : 0) : clamp(n - j)));
    });
    pins.forEach(p => (p.pg.rotation.z = -p.s * rock * 1));
    show(lblPin, t, T0(12) + 0.6, T0(13));
    // cables grow with the halves, vanish after closing
    cables.forEach(({ m }, c) => growSeg(m, t < T0(7) || t >= tCables + 0.3 ? 0 : prog(t, T0(7) + 0.2 + (c % 8) * 0.06, 1.2, ease.out) * (1 - prog(t, tCables, 0.3))));
    show(lbl128, t, at(/128/, T0(7)) ?? T0(7) + 3, T0(8));
    // cranes at the build front
    cranes.forEach((c, i) => {
      const vis = t >= T0(7) && t < T0(11); c.g.visible = vis; if (!vis) return;
      const nn = Math.min(n, 13.2), xw = c.s < 0 ? -XB + nn * dLen : XB - nn * dLen;
      const p = halves[i].loc(xw, topY(xw), 0), slope = -2 * (TOP_CROWN - TOP_END) * xw / (XB * XB);
      c.g.position.set(p.x, p.y + 0.7, 0); c.g.rotation.set(0, c.s < 0 ? 0 : Math.PI, Math.atan(Math.abs(slope)) * (c.s < 0 ? 1 : 1) * (xw < 0 ? 1 : 1));
      c.g.rotation.z = c.s < 0 ? Math.atan(slope) : -Math.atan(slope);
      const lift = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.3);
      c.jib.rotation.z = 0.45 + 0.12 * Math.sin(t * 1.3 + i);
      const tip = V3(1 + Math.cos(c.jib.rotation.z) * 14, 2.6 + Math.sin(c.jib.rotation.z) * 14, 0);
      c.hook.position.copy(tip); c.line.scale.y = 4 + 5 * lift; c.piece.position.y = -(4 + 5 * lift) - 0.6;
      c.hook.rotation.x = Math.sin(t * 2.7 + i) * 0.08;
    });
    flash.position.set(0, TOP_CROWN - 1, TZ + 1.5); show(flash, t, tClose, tClose + 1.4);
    // S11 sun + 18 cm
    sunDisc.visible = t >= T0(11) && t < T0(12); sunDisc.scale.setScalar(1 + 0.12 * Math.sin(t * 6));
    show(lbl18, t, T0(11) + 1.2, T0(12));

    // S14 hangers + deck, approaches
    const dOn = t >= T0(14);
    hangers.forEach(({ m, k }) => growSeg(m, dOn ? prog(t, T0(14) + 0.1 + Math.abs(k - NP / 2) * 0.03, 0.7, ease.out) : 0));
    deckSecs.forEach(({ m, j }) => { const tk = T0(14) + 0.6 + j * 0.16; m.visible = t >= tk; m.position.y = DY - 0.8 - 6 * (1 - prog(t, tk, 0.4, ease.out)); });
    approach.visible = dOn || t >= T0(17); deck.children.filter(o => o.isMesh && o.geometry !== dGeo).forEach(o => (o.visible = t >= T0(14) + 2.8));
    approach.position.y = -6 * (1 - prog(t, T0(14) + 0.2, 0.8, ease.out));
    show(lbl49, t, at(/^49/, T0(14)) ?? T0(14) + 2.5, T0(15));
    const testOn = t >= T0(15) && t < T0(17);
    const traffOn = t >= T0(14) + 3 && !testOn;
    cars.forEach(c => { c.c.visible = traffOn; if (!traffOn) return; const x = -280 + (((c.x0 + c.dir * c.v * t) % 560) + 560) % 560; c.c.position.set(x, DY, c.lane); });
    trains.forEach(tr => { tr.g.visible = traffOn && t < T0(18); const x = -280 + (((tr.x0 + tr.dir * 26 * (t - T0(14))) % 560) + 560) % 560; tr.g.position.set(x, DY, tr.z); tr.g.rotation.y = tr.dir > 0 ? 0 : Math.PI; });
    walkers.forEach(w => { w.p.visible = traffOn; const x = -260 + (((w.x0 + w.v * t) % 520) + 520) % 520; w.p.position.set(x, DY + Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, w.z); });

    // S15-S16 locomotives
    locoGroup.visible = testOn;
    const dip = testOn ? 0.5 * prog(t, T0(15) + 2.2, 1.0) + (t >= T0(16) + 0.9 ? 0.35 * prog(t, T0(16) + 0.9, 0.25, ease.out) * (1 + 0.4 * Math.sin((t - T0(16) - 0.9) * 18) * Math.exp(-(t - T0(16) - 0.9) * 3)) : 0) : 0;
    deck.position.y = -dip;
    if (testOn) {
      locos.forEach(l => { const k = prog(t, T0(15) + 0.05 + l.ord * 0.06, 1.6, ease.out); l.g.position.set(l.xf - l.dir * 110 * (1 - k), DY, l.z); });
      puffs.forEach(p => { const u = ((t * 0.9 + p.ph) % 1); p.m.position.set(p.L.g.position.x + 3.6 * p.L.dir, DY + 4 + u * 5, p.L.z); p.m.scale.setScalar(0.25 + u * 0.7); });
    }
    show(lbl96, t, at(/^96/, T0(15)) ?? T0(15) + 1.5, T0(16));
    // S16 Gus lands on his locomotive
    const gl = gusLoco.g.position, gTop = V3(gl.x - 2.2 * gusLoco.dir, DY + 4 - dip, gl.z);
    let gusOn = false;
    if (t >= T0(16) - 0.1 && t < T0(17)) {
      gusOn = true; const k = prog(t, T0(16) - 0.1, 1.0, ease.out);
      gus.position.set(gTop.x + lerp(-14, 0, k), gTop.y + lerp(12, 0, k), gTop.z + lerp(-12, 0, k)); gus.rotation.y = -Math.PI * 0.75 + (k > 0.98 ? Math.sin(t * 3) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(20) - 0.1) {
      gusOn = true; const k = prog(t, T0(20) - 0.1, 1.2, ease.out);
      gus.position.set(lerp(-16, 0.5, k), TOP_CROWN + 0.7 + lerp(12, 0, k), lerp(14, TZ + 0.2, k)); gus.rotation.y = -Math.PI * 0.6 + (k > 0.98 ? Math.sin(t * 2.5) * 0.25 : 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    brag.position.set(gTop.x + 0.6, gTop.y + 2.6, gTop.z - 0.4); show(brag, t, T0(16) + 1.6, T0(17));

    // S17 pylons rise
    pylons.forEach((g, i) => { const k = prog(t, T0(17) + 0.2 + i * 0.25, 1.3, ease.out); g.visible = t >= T0(17); g.scale.y = Math.max(0.01, k); });
    show(lblNothing, t, at(/absolutely/, T0(17)) ?? T0(17) + 2.6, T0(18));

    // S18 rivets + opening day
    const rivOn = t >= T0(18) && t < T0(19);
    rivets.forEach(r => (r.m.visible = rivOn));
    rivMats.forEach((m, i) => (m.emissiveIntensity = rivOn ? Math.max(0, Math.sin(t * 9 + i * 1.05)) * 2.2 : 0));
    const t1932 = at(/1932/, T0(18)) ?? T0(18) + 1.8;
    show(lblRiv, t, T0(18) + 0.15, t1932 - 0.1); show(lbl1932, t, t1932, T0(19));
    opening.forEach((p, i) => { p.visible = t >= T0(18); p.position.x = p.userData.x0 + (t - T0(18)) * (2.2 + (i % 4) * 0.4); p.position.y = DY + Math.abs(Math.sin(t * 8 + i)) * 0.1; });

    // S19-S20 titles
    show(title, t, T0(19) + 0.5, T0(20) - 0.1); show(sub, t, T0(19) + 1.0, T0(20) - 0.1);
    next.position.set(1.5, TOP_CROWN + 3.4, TZ + 0.2); show(next, t, T0(20) + 1.0, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const fp = V3(-XB + 11 * dLen, 0, 0);       // approx crane spot in S8
  dir
    // S0 hook: orbit a ferry close over the chop, gulls wheeling
    .follow(0, (t, u) => { const z = heroZ(t), a = lerp(1.35, -1.1, u), r = lerp(14, 11, u); return { pos: [HX + Math.sin(a) * r, lerp(3.6, 5.5, u), z + Math.cos(a) * r], look: [HX + 1, 1.4, z + 1.5] }; })
    // S1 piers pop across
    .add({ t0: T0(1), from: { pos: [-118, 22, -62], look: [-40, 6, 0] }, to: { pos: [-48, 16, -52], look: [10, 6, 0] }, drift: 0.2 })
    // S2-S3 the liner meets the piers
    .follow(T0(2), (t, u) => { const z = ship.position.z; return { pos: [lerp(40, 56, u), lerp(10, 22, u), z + lerp(44, 64, u)], look: [lerp(14, 0, u), 8, z + lerp(30, 46, u)] }; })
    // S4 leap the gap
    .add({ t0: T0(4), from: { pos: [32, 6, 48], look: [6, 16, -20] }, to: { pos: [38, 9, 72], look: [0, 22, 10] }, push: 0, drift: 0.2, ease: ease.linear })
    // S5 falsework
    .add({ t0: T0(5), from: { pos: [12, 10, -40], look: [-30, 16, -4] }, to: { pos: [-4, 7, -32], look: [-30, 10, -4] }, drift: 0.25 })
    // S6 easy fix: rock tunnels
    .add({ t0: T0(6), from: { pos: [-122, 15, 38], look: [-150, 4, 6] }, to: { pos: [-139, 7, 17], look: [-150, 5, 4] }, push: 0.05, drift: 0.5, ease: ease.linear })
    // S7 half arches grow out
    .add({ t0: T0(7), from: { pos: [-175, 14, 62], look: [-110, 18, 0] }, to: { pos: [-70, 52, 118], look: [-10, 26, 0] }, drift: 0.2 })
    // S8 creeper crane
    .follow(T0(8), (t, u) => { const c = cranes[0].g; const p = new THREE.Vector3(); c.getWorldPosition(p); const a = lerp(0.6, -0.2, u); return { pos: [p.x - 26 * Math.cos(a) + 4, p.y + lerp(12, 7, u), 26 * Math.sin(a) + 14], look: [p.x + 6, p.y + 1, 0] }; })
    // S9-S10 the gap at the crown closes
    .add({ t0: T0(9), from: { pos: [24, 58, 40], look: [0, 48, 0] }, to: { pos: [-14, 52, 34], look: [0, 49, 0] }, drift: 0.3 })
    // S11 sun: arch breathes
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 112, radius2: 88, height: 14, height2: 26, a0: 0.6, a1: 0.05, lookY: 34 }, push: 0 })
    // S12 the pin
    .add({ t0: T0(12), from: { pos: [-72, 15, 34], look: [-98, 8, TZ] }, to: { pos: [-90, 7, 17], look: [-98, 6, TZ] }, push: 0, drift: 0.6 })
    // S13-S14 fly under the arch, deck builds
    .add({ t0: T0(13), from: { pos: [-75, 9, 34], look: [-20, 30, 0] }, to: { pos: [14, 30, 44], look: [-14, 22, 0] }, drift: 0.15 })
    // S15 locomotives roll on
    .add({ t0: T0(15), from: { pos: [-75, 27, -30], look: [-30, 22, -8] }, to: { pos: [-48, 32, -34], look: [0, 22, -6] }, drift: 0.15 })
    // S16 Gus
    .follow(T0(16), (t, u) => { const g = gusLoco.g.position; const a = lerp(-0.4, 0.3, u), r = lerp(13, 8, u); return { pos: [g.x - 2.2 * gusLoco.dir + Math.sin(a) * r, DY + lerp(9, 6, u), g.z - Math.cos(a) * r], look: [g.x - 2.2 * gusLoco.dir, DY + 4, g.z] }; })
    // S17 pylons
    .add({ t0: T0(17), from: { pos: [-168, 12, 66], look: [-109, 20, 14] }, to: { pos: [-140, 38, 56], look: [-104, 26, 4] }, drift: 0.2 })
    // S18 rivets + opening day
    .add({ t0: T0(18), from: { pos: [-96, 31, 16], look: [-44, 30, 0] }, to: { pos: [-62, 28, 13], look: [-12, 30, 0] }, drift: 0.12 })
    // S19-S20 golden-hour fly past to Gus on the crown
    .add({ t0: T0(19), from: { pos: [-150, 16, 175], look: [-30, 32, 0] }, to: { pos: [6, TOP_CROWN + 3.5, 15], look: [0.5, TOP_CROWN + 1.5, TZ] }, ease: ease.inOut, push: 0, drift: 0.3 });
  dir.punch([T0(2), at(/503/), T0(6), at(/128/), T0(9), at(/^18/), at(/^49/), at(/^96/), T0(16) + 1.6, at(/absolutely/), at(/million/), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // keep labels on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity: close shots should see their subject
  const occ = []; scene.traverse(o => o.isMesh && o.visible && o.geometry && occ.push(o));
  for (const [name, from, to] of [['pin', [-93, 6, 15], [-100, 5, TZ]], ['crown', [-14, 52, 34], [0, 49, 0]]])
    if (!kit.isClear(occ.filter(m => !halves.some(h => h.g === m.parent)), from, to, 2)) console.error('framing blocked:', name);

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.2, T0(3) + 0.4, at(/503/), T0(6) + 0.05, at(/128/), at(/^18/), T0(12) + 0.6, at(/^49/), at(/^96/), T0(16) + 1.6, at(/absolutely/), T0(18) + 0.15, T0(19) + 0.5, T0(20) + 1.0]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tClose, type: 'thud' }, { t: tClose + 0.1, type: 'ding' }, { t: T0(5) + 2.1, type: 'thud' }, { t: T0(16) + 0.9, type: 'thud' }, { t: T0(17) + 0.4, type: 'thud' });

  console.error(`harbour bridge: ${halves[0].members.length + halves[1].members.length} arch members, ${hangers.length} hangers, ${locos.length} locomotives`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
