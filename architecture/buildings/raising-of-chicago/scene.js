// The raising of Chicago (1850s–60s) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, bandGuard, hud, instBoxes, brickBlock, woodHouse, horse, wagon, jack } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, a = 0) => (W.find(w => w.s >= a - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  scene.add(camera);                                    // HUD labels ride on the camera
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const win = (t, a, b) => t >= a && t < b;

  // ---------------- key dimensions ----------------
  const R = 2.6;                     // the raise (≈ 8.5 ft, inside the 4–14 ft range)
  const XW = -272, XE = 176;         // Lake Street extent; Lake Michigan beyond XE
  const CROSS = [-160, -58, 58];     // cross streets (16 m wide)
  const MUD = 0x7a5f44, FILL = 0xa3896a;

  // ---------------- ground, lake, filler city ----------------
  kit.water(scene, [4000, 4000], [0, -0.45, 0]);
  const gnd = kit.plane(scene, [XE + 1500, 3000], MUD, [(XE - 1500) / 2, 0, 0]);
  kit.box(scene, [2.4, 0.5, 400], 0x6e6152, [XE + 1, -0.5, 0]);     // shore timbers
  const rM = rng(9);
  // puddles + ruts on the muddy street (gone once the street is filled)
  const mudBits = new THREE.Group(); scene.add(mudBits);
  const puddleM = kit.mat(0x5d6b66, { roughness: 0.15, metalness: 0.2 });
  for (let n = 0; n < 70; n++) { const p = new THREE.Mesh(new THREE.CircleGeometry(1, 10), puddleM); p.rotation.x = -Math.PI / 2; p.scale.set(1.2 + rM() * 2.5, 0.7 + rM() * 1.2, 1); p.position.set(XW + rM() * (XE - XW), 0.03, (rM() - 0.5) * 14); mudBits.add(p); }
  instBoxes(mudBits, kit.mat(0x5a4532), Array.from({ length: 40 }, (_, n) => ({ p: [XW + (n + 0.5) * (XE - XW) / 40, 0.03, n % 2 ? 2.6 : -2.6], s: [(XE - XW) / 40 - 1, 0.05, 0.4] })), false);

  // filler city behind Lake Street (rises with the late wave)
  const filler = new THREE.Group(); scene.add(filler);
  const fl = [], roofs = [];
  for (const sz of [1, -1]) for (let row = 0; row < 6; row++) for (let x = XW + 6; x < XE - 6; x += 13) {
    if (CROSS.some(c => Math.abs(x - c) < 12) || rM() < 0.18) continue;
    const z = sz * (44 + row * 17), h = 5 + Math.pow(rM(), 1.5) * 10, w = 9 + rM() * 3, d = 10 + rM() * 4;
    fl.push({ p: [x, h / 2, z], s: [w, h, d], c: [0xa0503a, 0x8f4636, 0xc4ae86, 0xb4644a, 0x9a8a72, 0xcdb48e][Math.floor(rM() * 6)] });
    roofs.push({ p: [x, h + 0.25, z], s: [w + 0.4, 0.5, d + 0.4] });
  }
  instBoxes(filler, kit.mat(0xffffff), fl);
  instBoxes(filler, kit.mat(0x4a4440), roofs);
  const fwin = []; fl.forEach(o => { for (let y = 2; y < o.s[1] - 1; y += 3.4) for (const s of [1, -1]) fwin.push({ p: [o.p[0], y, o.p[2] + s * (o.s[2] / 2 + 0.02)], s: [o.s[0] * 0.7, 1.2, 0.05] }); });
  instBoxes(filler, kit.mat(0x2c3640, { roughness: 0.3 }), fwin, false);
  for (let n = 0; n < 40; n++) kit.tree(filler, [XW + rM() * (XE - XW), 0, (rM() < 0.5 ? -1 : 1) * (32 + rM() * 10)], 1 + rM() * 0.6);

  // ---------------- street fill (sewer pipes get buried under it) ----------------
  const fillMat = kit.mat(FILL);
  const fills = [];
  const unitUp = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const mkFill = (x0, x1, z0, z1) => { const m = new THREE.Mesh(unitUp, fillMat); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.scale.set(x1 - x0, 0.001, z1 - z0); m.receiveShadow = m.castShadow = true; scene.add(m); fills.push(m); m.visible = false; };
  mkFill(XW, XE, -8, 8);
  CROSS.forEach(c => { mkFill(c - 8, c + 8, 8, 140); mkFill(c - 8, c + 8, -140, -8); });
  // plank crossings + kerb timbers on top of the new road
  const roadTop = new THREE.Group(); scene.add(roadTop); roadTop.visible = false;
  instBoxes(roadTop, kit.mat(0x6e5236), [{ p: [(XW + XE) / 2, 0.1, 7.8], s: [XE - XW, 0.2, 0.4] }, { p: [(XW + XE) / 2, 0.1, -7.8], s: [XE - XW, 0.2, 0.4] }], false);
  const fillH = t => R * prog(t, T0(5) + 1.3, T0(6) + 1.8 - (T0(5) + 1.3), ease.inOut);
  const roadY = t => fillH(t);

  // ---------------- Lake Street buildings ----------------
  const BRICKS = [0xa0503a, 0x8f4636, 0xb4644a, 0xc9b68f, 0x9a5842, 0xa96a4c];
  const AWN = [0x3f6f8a, 0x8a3b3b, 0x3f7a55, 0xc9a24a, 0x5a4a7a];
  const WOODS = [0xc4ae86, 0x9a8a72, 0x8fa3ad, 0xb9a07a, 0xd6c7a6];
  const blds = [];
  const deckMat = kit.mat(0x8a6a48), foundMat = kit.mat(0x9a948a);
  function addB(kind, x0, x1, side, opts = {}) {
    const w = x1 - x0, d = opts.d ?? 16;
    const g0 = kind === 'wood' ? woodHouse(kit, { w, d, floors: opts.floors ?? 2, wall: opts.color }) : brickBlock(kit, { w, d, floors: opts.floors ?? 4, color: opts.color, awning: opts.awning, shop: opts.shop ?? true });
    const holder = new THREE.Group(); holder.position.set((x0 + x1) / 2, 0, side * (13 + d / 2)); holder.rotation.y = side > 0 ? Math.PI : 0; scene.add(holder);
    const body = new THREE.Group(); holder.add(body); body.add(g0);
    const deck = new THREE.Group(); body.add(deck);
    kit.box(deck, [w - 0.1, 0.3, 5], 0, [0, 0, d / 2 + 2.5], { material: deckMat });
    const rr = rng(Math.round(x0 * 7 + side * 3));
    if (rr() < 0.7) kit.box(deck, [0.7, 0.9, 0.7], 0x6b4a2e, [-w / 2 + 1 + rr() * (w - 2), 0.3, d / 2 + 1]);       // crate / barrel
    if (rr() < 0.5) kit.box(deck, [0.15, 3.2, 0.15], 0x2d2d2d, [w / 2 - 0.6, 0.3, d / 2 + 4.6]);                    // lamp post
    const found = new THREE.Mesh(unitUp, foundMat); found.scale.set(w, 0.001, d + 5); found.position.set(0, 0, 2.5); found.castShadow = found.receiveShadow = true; holder.add(found);
    const B = { kind, x0, x1, side, d, w, body, deck, found, holder, g: g0, lift: opts.lift || null, work: opts.work || null, jacks: [], workers: [], y: 0 };
    blds.push(B); return B;
  }
  const wave = (t, x) => R * prog(t, T0(17) + 0.05 + ((x - XW) / (XE - XW)) * 1.7, 0.7, ease.out);
  const stepped = (t, a, b, steps, y0 = 0, y1 = R) => { const u = clamp((t - a) / (b - a)) * steps, n = Math.floor(u); return lerp(y0, y1, Math.min(steps, n + ease.inOut(u - n)) / steps); };

  // West block (wooden town), both sides
  const rB = rng(21);
  for (const side of [1, -1]) { let x = XW + 2; while (x < -170) { const w = 8 + Math.round(rB() * 3); if (x + w > -168) break; addB('wood', x, x + w, side, { color: WOODS[Math.floor(rB() * 5)], d: 12, floors: rB() < 0.6 ? 2 : 1 }); x += w + 1.5; } }
  // Block A south: hero (first masonry raise) + the sidewalk-steps stretch
  const heroA = addB('brick', -150, -129, 1, { floors: 4, color: 0x9a4a36, awning: 0x3f6f8a, d: 18 });
  const SW = [8, 7, 9, 8, 8, 9, 7, 6], SL = [0.6, 1.8, 0.2, R, 1.0, 2.0, 0.5, 1.5];
  const stretch = []; { let x = -128; SW.forEach((w, i) => { stretch.push(addB(i % 3 === 2 ? 'wood' : 'brick', x, x + w, 1, { floors: 2 + (i % 3), color: i % 3 === 2 ? WOODS[i % 5] : BRICKS[i % 6], awning: AWN[i % 5], d: 14 })); x += w; }); }
  // Block A north: brick fillers
  { let x = -151, i = 0; while (x < -68) { const w = 10 + (i * 7) % 5; addB(i % 4 === 3 ? 'wood' : 'brick', x, Math.min(x + w, -66), -1, { floors: 3 + (i % 2), color: i % 4 === 3 ? WOODS[i % 5] : BRICKS[(i + 2) % 6], awning: AWN[(i + 1) % 5] }); x += w; i++; } }
  // Block C north: the Lake Street row (320 ft ≈ 98 m)
  const row = []; for (let k = 0; k < 8; k++) row.push(addB('brick', -49 + k * 12.25, -49 + (k + 1) * 12.25, -1, { floors: [4, 5, 4, 4, 5, 4, 5, 4][k], color: BRICKS[k % 6], awning: AWN[k % 5], d: 18 }));
  // Block C south: fillers + Tremont House
  addB('brick', -50, -34, 1, { floors: 3, color: BRICKS[1], awning: AWN[2] }); addB('brick', -34, -20, 1, { floors: 4, color: BRICKS[3], awning: AWN[0] });
  addB('wood', -20, -10, 1, { color: WOODS[0], d: 12 }); addB('brick', -10, 10, 1, { floors: 3, color: BRICKS[4], awning: AWN[3] });
  const trem = addB('brick', 12, 48, 1, { floors: 5, color: 0x8f4636, awning: 0x2f4f6a, d: 26 });
  // Block E (warehouses by the lake), both sides
  for (const side of [1, -1]) { let x = 67, i = side > 0 ? 0 : 2; while (x < 168) { const w = 11 + (i * 5) % 6; addB(i % 3 === 1 ? 'wood' : 'brick', x, Math.min(x + w, 174), side, { floors: 2 + (i % 3), color: i % 3 === 1 ? WOODS[i % 5] : BRICKS[(i + 1) % 6], awning: AWN[i % 5], d: 14 }); x += w + 0.5; i++; } }

  // lift schedules
  heroA.work = [T0(8), T0(10) + 3.6];
  heroA.lift = t => t < T0(9) + 0.4 ? 0 : t < T0(10) + 0.1 ? stepped(t, T0(9) + 0.4, T0(9) + 0.4 + 1.1 * 5, 5, 0, 1.0) : stepped(t, T0(10) + 0.1, T0(10) + 3.4, 4, 1.0, R);
  stretch.forEach((B, i) => (B.lift = t => t < T0(10) + 1 ? 0 : t < T0(17) ? SL[i] : lerp(SL[i], R, wave(t, B.x0) / R)));
  row.forEach(B => { B.work = [T0(12), T1(13) - 0.2]; B.lift = t => t < T0(13) + 0.5 ? 0 : stepped(t, T0(13) + 0.5, T1(13) - 0.6, 6); });
  trem.work = [T0(14), T1(15)];
  trem.lift = t => t < T0(14) + 0.4 ? 0 : stepped(t, T0(14) + 0.4, T1(15) - 0.3, 7);
  blds.forEach(B => { if (!B.lift) B.lift = t => wave(t, B.x0); });

  // jacks + workers for the buildings raised on camera
  const allJacks = [];
  function rig(B, spacing, workerEvery) {
    const zF = B.side * 13.4;
    for (let x = B.x0 + 0.9, k = 0; x < B.x1 - 0.5; x += spacing, k++) {
      const j = jack(kit); j.position.set(x, 0, zF); j.rotation.y = B.side > 0 ? 0 : Math.PI; scene.add(j); j.visible = false;
      const J = { j, B, x, z: zF, k }; B.jacks.push(J); allJacks.push(J);
      if (k % workerEvery === 0) { const p = kit.person(scene, [x, 0, zF - B.side * 1.4]); p.visible = false; B.workers.push({ p, J }); }
    }
    // timber cribbing stacks inside the gap
    B.cribs = [0.25, 0.5, 0.75].map(f => { const g = new THREE.Group(); g.position.set(lerp(B.x0, B.x1, f), 0, B.side * 15); scene.add(g);
      const bars = []; for (let n = 0; n < 10; n++) { const b = kit.box(g, [n % 2 ? 0.45 : 1.8, 0.28, n % 2 ? 1.8 : 0.45], 0x7b5a38, [0, n * 0.28, 0]); bars.push(b); } g.userData.bars = bars; g.visible = false; return g; });
  }
  rig(heroA, 1.6, 1); row.forEach(B => rig(B, 1.75, 2)); rig(trem, 1.6, 1);
  // the pulse everyone turns to: quarter-swing of the capstan bar each 1.1 s
  const swing = (t, a) => { const u = Math.max(0, t - a) / 1.1, f = u - Math.floor(u); return -0.75 + 1.5 * ease.inOut(clamp(f * 1.25)); };

  // sidewalk stairs between decks of different heights (stretch, S11–S16)
  const stairs = new THREE.Group(); scene.add(stairs); stairs.visible = false;
  const chain = [heroA, ...stretch], LV = [R, ...SL];
  const bounds = [];
  for (let i = 0; i < chain.length - 1; i++) {
    const xb = chain[i].x1, yL = LV[i] + 0.3, yR = LV[i + 1] + 0.3, dy = Math.abs(yL - yR), n = Math.max(2, Math.ceil(dy / 0.22)), run = n * 0.3;
    bounds.push({ xb, yL, yR, run });
    const lo = Math.min(yL, yR), list = [];
    for (let k = 0; k < n; k++) {
      const top = lo + dy * (n - k) / (n + 0.0001) - dy / n * 0.0, xs = yL > yR ? xb + k * 0.3 + 0.15 : xb - k * 0.3 - 0.15;
      list.push({ p: [xs, (lo + top) / 2, 9.6], s: [0.3, Math.max(0.05, top - lo), 2.8] });
    }
    instBoxes(stairs, deckMat, list);
    instBoxes(stairs, kit.mat(0x5a4532), [{ p: [yL > yR ? xb + run / 2 : xb - run / 2, Math.max(yL, yR) + 0.45, 11.1], s: [run, 0.08, 0.08] }], false);
  }
  const walkY = x => {
    for (const b of bounds) {
      if (b.yL > b.yR && x >= b.xb && x <= b.xb + b.run) return lerp(b.yL, b.yR, (x - b.xb) / b.run);
      if (b.yR > b.yL && x >= b.xb - b.run && x <= b.xb) return lerp(b.yL, b.yR, (x - (b.xb - b.run)) / b.run);
    }
    for (let i = 0; i < chain.length; i++) if (x >= chain[i].x0 && x < chain[i].x1) return LV[i] + 0.3;
    return R;
  };

  // ---------------- people + traffic ----------------
  const hat = p => { kit.box(p, [0.36, 0.42, 0.36], 0x111111, [0, 1.62, 0]); kit.box(p, [0.55, 0.05, 0.55], 0x111111, [0, 1.62, 0]); return p; };
  const deckAt = (side, x, t) => { for (const B of blds) if (B.side === side && x >= B.x0 && x < B.x1) return (B.work && win(t, ...B.work)) ? null : B.y + 0.3; return roadY(t); };
  const walkers = [], rW = rng(33);
  for (let n = 0; n < 110; n++) { const p = kit.person(scene, [0, 0, 0]); if (n % 5 === 0) hat(p); walkers.push({ p, side: n % 2 ? 1 : -1, x0: XW + rW() * (XE - XW), v: (rW() < 0.5 ? -1 : 1) * (1.1 + rW() * 0.7), z: 10 + rW() * 2 }); }
  const roadWalkers = []; for (let n = 0; n < 40; n++) { const p = kit.person(scene, [0, 0, 0]); roadWalkers.push({ p, x0: XW + rW() * (XE - XW), v: (rW() < 0.5 ? -1 : 1) * (1 + rW() * 0.6), z: (rW() < 0.5 ? -1 : 1) * (5.6 + rW() * 1.6) }); }
  const teams = [];
  function team(color, loaded = true) { const g = new THREE.Group(); scene.add(g); const wg = wagon(kit, color, loaded ? 0xc9b07a : null); g.add(wg); const hs = [horse(kit, 0x6b4630), horse(kit, 0x3e2b1e)]; hs[0].position.set(5.2, 0, 0.6); hs[1].position.set(5.2, 0, -0.6); hs.forEach(h => g.add(h)); const dr = hat(kit.person(g, [1.3, 1.15, 0], 0.9)); return { g, wg, hs, dr }; }
  for (let n = 0; n < 9; n++) { const T = team([0x8a6440, 0x6f5a3e, 0x9b7a52][n % 3]); T.x0 = XW + n * 50 + 13; T.v = (n % 2 ? -1 : 1) * (3.2 + (n % 3) * 0.6); T.z = T.v > 0 ? -3.4 : 3.4; teams.push(T); }
  // the stuck wagon of the hook
  const stuck = team(0x7a5a3a); stuck.g.position.set(84, -0.35, 2.2); stuck.g.rotation.y = Math.PI * 0.03;
  const splash = []; for (let n = 0; n < 36; n++) { const m = kit.box(scene, [0.22, 0.22, 0.22], 0x5a4030, [0, 0, 0], { center: true }); splash.push(m); }

  // ---------------- naive sewer: trench by the lake (S1–S3) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const TX0 = 112, TX1 = 175;
  kit.box(naive, [TX1 - TX0, 0.04, 2.8], 0x2f2218, [(TX0 + TX1) / 2, 0.01, 0]);
  const piles = []; for (let x = TX0 + 2; x < TX1; x += 4) for (const s of [1, -1]) piles.push({ p: [x, 0.35, s * 2.4], s: [3.6, 0.7 + ((x * 13) % 5) * 0.08, 1.2], r: 0.1 * s });
  instBoxes(naive, kit.mat(0x5e4630), piles);
  const pipeMat = kit.mat(0xb7a99a);
  const trenchPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, TX1 - TX0 + 1, 14), pipeMat); trenchPipe.rotation.z = Math.PI / 2; trenchPipe.castShadow = true; naive.add(trenchPipe);
  const sewage = kit.box(naive, [TX1 - TX0, 0.06, 2.5], 0, [(TX0 + TX1) / 2, 0, 0], { material: kit.mat(0x6b5030, { unique: true, roughness: 0.2, metalness: 0.1 }) });
  const diggers = []; for (let n = 0; n < 7; n++) { const p = kit.person(naive, [TX0 + 4 + n * 8.5, 0, (n % 2 ? 1 : -1) * 3.4]); const sh = kit.rod(p, [0, 0.9, 0], [0, 0.1, -(n % 2 ? 1 : -1) * 0.9], 0.04, 0x6b4a2e); diggers.push({ p, sh, n }); }
  const flies = []; for (let n = 0; n < 30; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4), kit.mat(0x111111)); naive.add(m); flies.push(m); }
  const levelLine = kit.rod(naive, [150, 0.55, 1.4], [196, 0.55, 1.4], 0.05, 0xffd54a, { emissive: 0xffc400, emissiveIntensity: 0.8 });

  // ---------------- Chesbrough's pipes on top of the old street ----------------
  const pipes = [];
  for (const z of [-3.6, 3.6]) for (let x = XW + 6; x < XE; x += 10.5) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 10.2, 14), pipeMat); m.rotation.z = Math.PI / 2; m.castShadow = true; m.position.set(x, 0.7, z); scene.add(m); m.visible = false;
    pipes.push({ m, x, z, td: T0(4) + 0.15 + clamp((x - 0) / 130, 0, 1) * 1.5 + (z > 0 ? 0.12 : 0) });
  }

  // ---------------- hero-A extras: a door stuck below the road (S7) ----------------
  const peer = hat(kit.person(scene, [-139, 0, 7.3])); peer.visible = false;
  const downstairs = kit.person(scene, [-141.5, 0.3, 12.0]); downstairs.visible = false;
  const foreman = hat(kit.person(scene, [-127.5, 0, 11.2])); foreman.visible = false;

  // ---------------- Lake Street row: plank bridges to the doors while it rises ----------------
  const ramps = [];
  row.forEach(B => { const x = (B.x0 + B.x1) / 2; const plank = kit.box(scene, [1.4, 0.12, 1], 0x9a7a52, [0, 0, 0], { center: true }); plank.visible = false; const sh = [kit.person(scene, [0, 0, 0]), kit.person(scene, [0, 0, 0])]; sh.forEach(p => (p.visible = false)); if (ramps.length % 2) hat(sh[0]); ramps.push({ B, x, plank, sh }); });

  // ---------------- Tremont House: balcony with guests, Pullman ----------------
  const tb = trem.g; const tw = trem.w, td = trem.d;
  kit.box(tb, [tw - 3, 0.25, 1.8], 0xe9dfc8, [0, 3.6, td / 2 + 0.9]);
  kit.box(tb, [tw - 3, 0.9, 0.12], 0x2d2d2d, [0, 3.85, td / 2 + 1.75]);
  for (let x = -tw / 2 + 2; x < tw / 2 - 1; x += 4) kit.box(tb, [0.25, 3.3, 0.25], 0xe9dfc8, [x, 0.3, td / 2 + 1.7]);
  const guests = []; for (let n = 0; n < 11; n++) guests.push(kit.person(tb, [-tw / 2 + 3 + n * 3.0, 3.85, td / 2 + 1.0], 0.95));
  const pullman = hat(kit.person(scene, [17, 0, 6.6], 1.05)); pullman.rotation.y = 0.3;
  kit.rod(pullman, [0.3, 0, 0.1], [0.4, 1.0, 0.1], 0.035, 0x1a1a1a);
  const pullLbl = kit.label(scene, 'GEORGE PULLMAN', [17, 6, 6.6], 0.6); pullLbl.userData.prefer = 1;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.62); gus.visible = false;
  const gusJ = trem.jacks[4];
  const gusHelper = trem.workers.find(w => w.J === trem.jacks[5]) || trem.workers[5];

  // ---------------- rolling wooden house (S16) ----------------
  const roller = new THREE.Group(); scene.add(roller);
  const rh = woodHouse(kit, { w: 9, d: 11, floors: 2, wall: 0x8fa3ad }); rh.position.y = 0.75; roller.add(rh);
  const logs = []; for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 12, 9), kit.mat(0x7b5a38)); l.rotation.x = Math.PI / 2; l.position.set(-3.6 + k * 2.4, 0.36, 0); l.castShadow = true; roller.add(l); logs.push(l); }
  const keeper = kit.person(rh, [0, 0.2, 5.9]);
  const rHorses = [horse(kit, 0x6b4630), horse(kit, 0x3e2b1e), horse(kit, 0x5a3a26)]; rHorses.forEach((h, k) => { h.rotation.y = Math.PI; h.position.set(-9.5 - (k === 2 ? 3 : 0), 0, k === 2 ? 0 : (k ? 0.8 : -0.8)); roller.add(h); });
  kit.rod(roller, [-4.5, 1.3, 0], [-8.4, 1.3, 0], 0.06, 0x3a2a1c);
  const mover = hat(kit.person(roller, [-6.5, 0, 2.2]));
  roller.visible = false;
  const openB = kit.bubble(scene, 'Still open!', [0, 0, 0], 1.1); openB.userData.prefer = 1;

  // ---------------- overlays ----------------
  const hudAt = (txt, x, y, h) => hud(kit, camera, txt, y, h, {}, x);
  const H0 = hudAt('CHICAGO · 1850s', 0, 0.78, 0.17);
  const Hslope = hudAt('NO SLOPE', 0, -0.7, 0.2);
  const Hft = hudAt('+4 TO 14 FT', 0, 0.76, 0.22);
  const H750 = hudAt('750 TONS', -0.5, 0.8, 0.17), H200 = hudAt('200 JACKS', 0.48, 0.8, 0.17), H6 = hudAt('+6 FT 2 IN', 0, -0.72, 0.17);
  const H600 = hudAt('600 MEN', -0.52, 0.8, 0.17), H6000 = hudAt('6,000 JACKS', 0.42, 0.8, 0.17), H320 = hudAt('320 FT LONG', 0, -0.72, 0.17);
  const Htrem = hudAt('TREMONT HOUSE', 0, 0.78, 0.18);
  const H20 = hudAt('20+ YEARS', 0, 0.76, 0.22);
  const Htitle = hudAt('THE RAISING OF CHICAGO', 0, 0.78, 0.16), Hsub = hudAt('Chicago · 1850s–60s', 0, -0.72, 0.12);
  const huds = [[H0, 0.3, T1(0)], [Hslope, T0(3) + 1.2, T1(3)], [Hft, at(/^four$/i, T0(6)) ?? T0(6) + 1, T1(6) + 0.1],
    [H750, at(/750/, T0(10)) ?? T0(10) + 1.5, T1(10)], [H200, at(/^200/, T0(10)) ?? T0(10) + 2.5, T1(10)], [H6, at(/^six$/i, T0(10)) ?? T0(10) + 4, T1(10)],
    [H600, at(/^600/, T0(13)) ?? T0(13) + 1, T1(13)], [H6000, at(/^6/, (at(/^600/, T0(13)) ?? T0(13)) + 0.3) ?? T0(13) + 2, T1(13)], [H320, at(/^320/, T0(13)) ?? T0(13) + 4, T1(13)],
    [Htrem, at(/Tremont/i, T0(14)) ?? T0(14) + 2.5, T1(14)], [H20, at(/^20/, T0(17)) ?? T0(17) + 1, T1(17)], [Htitle, T0(18) + 0.5, END + 1], [Hsub, T0(18) + 1.0, END + 1]];
  const bubbles = [];
  const mkB = (txt, h) => { const b = kit.bubble(scene, txt, [0, 0, 0], h); b.visible = false; b.userData.prefer = 1; bubbles.push(b); return b; };
  const Bdoor = mkB('Where did my door go?', 1.3), Bturn = mkB('TURN!', 1.2), Bagain = mkB('Again?!', 1.0), Bthanks = mkB('Uh… thanks?', 0.42), Bnext = mkB('Next?', 0.9);
  bubbles.push(openB, pullLbl);

  // ---------------- sun follows the action ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  const camP = new THREE.Vector3();
  on(t => {
    dir.apply(t); camP.copy(camera.position);
    const near = (x, z, r) => Math.hypot(x - camP.x, z - camP.z) < r;
    const ry = roadY(t), filled = ry > 0.02;
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    const fx = t < T0(4) ? 110 : t < T0(7) ? 60 : t < T0(12) ? -130 : t < T0(16) ? 10 : t < T0(17) ? -190 : t < T0(18) ? -20 : 20;
    focusSun(fx, 0);

    // street fill + pipes
    fills.forEach(m => { m.visible = filled; m.scale.y = Math.max(0.001, ry); });
    roadTop.visible = ry > R - 0.01; roadTop.position.y = ry;
    mudBits.visible = !filled || ry < 0.05;
    pipes.forEach(P => { const k = prog(t, P.td, 0.45, ease.in); P.m.visible = t >= P.td && ry < 1.45; P.m.position.y = 0.7 + 26 * (1 - k) + (t > P.td + 0.45 ? Math.max(0, Math.sin((t - P.td - 0.45) * 14) * 0.25 * Math.exp(-(t - P.td - 0.45) * 6)) : 0); });

    // buildings
    blds.forEach(B => {
      const y = B.lift(t); B.y = y; B.body.position.y = y;
      const working = B.work && win(t, ...B.work);
      B.deck.visible = !working;
      const fShow = working ? 0 : (B === heroA ? prog(t, B.work[1], 0.6) : 1);
      B.found.scale.y = Math.max(0.001, y * (B.work && t >= B.work[1] ? fShow : (B.work ? 0 : 1))); B.found.visible = B.found.scale.y > 0.01;
      const jOn = B.work && win(t, B.work[0] - 0.01, B.work[1] + 0.6);
      const base = B.work ? B.work[0] : 0;
      B.jacks.forEach(J => {
        const pk = prog(t, base + 0.05 + J.k * 0.06, 0.35, ease.back);
        J.j.visible = jOn && pk > 0.01;
        J.j.position.z = J.z - B.side * 2.5 * (1 - clamp(pk));
        J.j.userData.set(y, (J === gusJ && win(t, T0(15), T0(16)) ? (t - T0(15)) * 5.5 : swing(t, base) * 0.8));
      });
      B.workers.forEach(({ p, J }) => {
        p.visible = jOn && !(B === trem && win(t, T0(15), T0(16)) && J !== trem.jacks[5] && Math.abs(J.x - gusJ.x) < 4); if (!jOn) return;
        const a = J.j.userData.head.rotation.y, s = B.side;
        // stand at the outer end of the capstan bar (street side), leaning in
        const bx = Math.cos(a) * 1.25, bz = -Math.sin(a) * 1.25;   // bar end in jack-local frame (bar along +x)
        const wx = J.x + (s > 0 ? bx : -bx), wz = J.j.position.z + (s > 0 ? bz : -bz);
        p.position.set(wx, 0, wz - s * 0.55); p.rotation.z = 0.12 * Math.sin(t * 5.7 + J.k);
      });
      if (B.cribs) B.cribs.forEach(g => { g.visible = jOn && y > 0.2; const n = Math.min(10, Math.floor(y / 0.28)); g.userData.bars.forEach((b, i) => (b.visible = i < n)); });
    });
    stairs.visible = win(t, T0(10) + 1, T0(17) + 0.4);

    // walkers on decks / road
    walkers.forEach(w => {
      const span = XE - XW, x = XW + ((((w.x0 - XW) + w.v * t) % span) + span) % span;
      const y = deckAt(w.side, x, t);
      const inStretch = w.side > 0 && x > -151 && x < -66 && win(t, T0(10) + 1, T0(17));
      w.p.visible = y != null && !inStretch && !near(x, w.side * w.z, 3);
      if (y == null) return;
      w.p.position.set(x, y + Math.abs(Math.sin(t * 8 + w.x0)) * 0.06, w.side * w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
    });
    roadWalkers.forEach(w => { const span = XE - XW, x = XW + ((((w.x0 - XW) + w.v * t * (filled ? 1 : 0.5)) % span) + span) % span; w.p.position.set(x, ry - (filled ? 0 : 0.12) + Math.abs(Math.sin(t * 7 + w.x0)) * 0.06, w.z); w.p.visible = !near(x, w.z, 6) && !(x > TX0 - 6 && x < TX1 + 4 && t < T0(5)); });
    teams.forEach((T, n) => {
      const span = XE - XW, mud = filled ? 1 : 0.55, x = XW + ((((T.x0 - XW) + T.v * t * mud) % span) + span) % span;
      T.g.position.set(x, ry - (filled ? 0 : 0.18) + (filled ? 0 : Math.sin(t * 6 + n) * 0.05), T.z); T.g.rotation.y = T.v > 0 ? 0 : Math.PI; T.g.rotation.x = filled ? 0 : Math.sin(t * 5 + n) * 0.03;
      T.wg.userData.roll(T.v * t * mud * (T.v > 0 ? 1 : -1)); T.hs.forEach(h => h.userData.walk(t, 1));
      T.g.visible = !near(x + 2 * Math.sign(T.v), T.z, 9) && !(x > -12 && x < 45 && win(t, T0(14), T0(15))) && !(x > TX0 - 8 && x < TX1 + 2 && t < T0(5)) && !(x > -205 && x < -168 && win(t, T0(16), T1(16)));
    });
    // stuck wagon: wheels spin, rocks, flings mud
    stuck.g.visible = t < T0(4);
    if (stuck.g.visible) {
      stuck.g.rotation.z = Math.sin(t * 9) * 0.035; stuck.wg.userData.roll(t * 9); stuck.hs.forEach((h, k) => { h.userData.walk(t * 1.6, 1.3); h.position.x = 5.2 + Math.sin(t * 9 + k) * 0.15; });
    }
    splash.forEach((m, n) => {
      const ph = ((t * 1.3 + n / splash.length) % 1), side = n % 2 ? 1 : -1, wx = 84 - 1.2 + (n % 4 < 2 ? 0 : 2.4);
      m.visible = t < T0(1); m.position.set(wx - ph * 3.5, -0.2 + ph * 4.2 - ph * ph * 5.0, 2.2 + side * (1.0 + ph * 1.8)); m.rotation.set(t * 5 + n, t * 3, 0);
    });

    // naive trench (S1–S3)
    naive.visible = t < T0(4) + 0.4;
    const lower = prog(t, T0(1) + 0.3, 1.6, ease.out);
    trenchPipe.position.set((TX0 + TX1) / 2, lerp(4.5, -0.05, lower), 0);
    diggers.forEach(({ p, sh, n }) => { p.rotation.x = Math.sin(t * 6 + n) * 0.25; p.position.y = 0; });
    const fillW = prog(t, T0(2) - 0.2, 2.2, ease.out);
    sewage.visible = t > T0(2) - 0.2; sewage.position.y = lerp(-0.1, 0.06, fillW) + Math.sin(t * 3) * 0.012; sewage.scale.y = 1;
    flies.forEach((m, n) => { const a = t * (2 + (n % 5) * 0.4) + n, cx = 150 + (n % 10) * 2.4; m.visible = t > T0(3) && t < T0(4) + 0.4; m.position.set(cx + Math.cos(a) * 0.8, 0.6 + Math.sin(a * 1.7) * 0.4 + (n % 3) * 0.3, Math.sin(a) * 0.8); });
    levelLine.visible = win(t, T0(3) + 1.0, T0(4)); if (levelLine.visible) kit.growRod(levelLine, prog(t, T0(3) + 1.0, 0.8, ease.out));

    // S7: a man on the new road looks down at a door below it
    peer.visible = win(t, T0(7) - 0.05, T0(8)); peer.position.y = ry; peer.rotation.y = -Math.PI / 2; peer.rotation.x = 0.25;
    downstairs.visible = win(t, T0(7) - 0.05, T0(8)); downstairs.position.y = 0.3 + Math.abs(Math.sin(t * 4)) * 0.15;
    Bdoor.visible = win(t, T0(7) + 0.9, T0(8)); Bdoor.position.set(-139, ry + 2.4, 7.3); if (Bdoor.visible) pop(Bdoor, t, T0(7) + 0.9);
    // S9: foreman signals
    foreman.visible = win(t, T0(8), T0(10) + 3.6);
    Bturn.visible = win(t, T0(9) + 0.3, T1(9)); Bturn.position.set(-127.5, 2.3, 11.2); if (Bturn.visible) { const u = ((t - T0(9) - 0.4) / 1.1) % 1; kit.popScale(Bturn, 0.85 + 0.15 * Math.max(0, Math.cos(u * Math.PI * 2))); }

    // S11 walker up and down the steps
    const wk = win(t, T0(11) - 0.05, T0(12));
    stepWalkers.forEach((s, n) => { s.p.visible = wk; if (!wk) return; const x = s.x0 + (t - T0(11)) * s.v; s.p.position.set(x, walkY(x) + Math.abs(Math.sin(t * 9 + n)) * 0.06, s.z); s.p.rotation.y = 0; });
    const lead = stepWalkers[0].p.position;
    Bagain.visible = win(t, T0(11) + 3.6, T0(12)); Bagain.position.set(lead.x, lead.y + 2.2, lead.z); if (Bagain.visible) pop(Bagain, t, T0(11) + 3.6);

    // S13 ramps to the row's doors, shoppers keep shopping
    ramps.forEach((r, n) => {
      const on = win(t, T0(12), T1(13) - 0.2); r.plank.visible = on; r.sh.forEach(p => (p.visible = on)); if (!on) return;
      const a = new THREE.Vector3(r.x, ry + 0.05, -7.9), b = new THREE.Vector3(r.x, r.B.y + 0.35, -13.2);
      r.plank.position.copy(a).lerp(b, 0.5); r.plank.scale.z = a.distanceTo(b); r.plank.lookAt(b);
      r.sh.forEach((p, k) => { const u = (((t * 0.22 + n * 0.37 + k * 0.5) % 1) + 1) % 1, s = u < 0.5 ? u * 2 : 2 - u * 2; p.position.copy(a).lerp(b, s); p.position.y += 0.06; p.rotation.y = u < 0.5 ? Math.PI : 0; });
    });

    // Tremont guests wave, Pullman watches
    guests.forEach((g, n) => (g.rotation.z = Math.sin(t * 4 + n * 1.3) * 0.18));
    pullman.visible = win(t, T0(14) - 0.05, T0(16)); pullman.position.y = ry;
    pullLbl.visible = win(t, T0(14) + 0.6, T1(14)); pullLbl.position.set(17, ry + 2.5, 6.6); if (pullLbl.visible) pop(pullLbl, t, T0(14) + 0.6);

    // Gus: lands on the naive pipe (S2), spins on a jack bar (S15), Tremont roof (S19)
    let gOn = false;
    if (win(t, T0(2) - 0.4, T0(4))) {
      gOn = true; const k = prog(t, T0(2) - 0.4, 0.9, ease.out), py = trenchPipe.position.y + 0.5;
      gus.position.set(lerp(140, 150, k), py + lerp(6, 0, k), lerp(-5, 0, k)); gus.rotation.set(0, -0.4, 0); gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gus.rotation.y = -0.4 + Math.sin(t * 2.5) * 0.3;
    } else if (win(t, T0(15) - 0.05, T0(16))) {
      gOn = true; const h = gusJ.j.userData.head, a = h.rotation.y, hy = h.position.y + 0.02, rr2 = 1.15;
      const k = prog(t, T0(15), 0.6, ease.out);
      const bx = gusJ.x + Math.cos(a) * rr2, bz = gusJ.j.position.z - Math.sin(a) * rr2;
      gus.position.set(lerp(gusJ.x - 4, bx, k), lerp(hy + 3, hy, k), lerp(gusJ.j.position.z - 4, bz, k));
      gus.rotation.set(Math.sin(t * 9) * 0.25 * (k > 0.9), a + Math.PI / 2, Math.sin(t * 7) * 0.2); gus.userData.flap(t, k < 0.95 || Math.sin(t * 3) > 0.6);
    } else if (t >= T0(19) - 0.05) {
      gOn = true; const top = trem.y + trem.g.userData.h + 0.05; const k = prog(t, T0(19), 1.0, ease.out);
      gus.position.set(lerp(18, 26, k), top + lerp(6, 0, k), lerp(4, 14.2, k)); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.2, 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
    Bthanks.visible = win(t, T0(15) + 1.6, T0(16)); Bthanks.position.set(gusJ.x - 1.8, 2.3, gusJ.z - 0.6); if (Bthanks.visible) pop(Bthanks, t, T0(15) + 1.6);
    Bnext.visible = t >= T0(19) + 1.0; Bnext.position.set(gus.position.x + 0.2, gus.position.y + 1.3, gus.position.z); if (Bnext.visible) pop(Bnext, t, T0(19) + 1.0);

    // S16 a wooden house rolls away on logs, shop still open
    roller.visible = win(t, T0(16) - 0.05, T0(17));
    if (roller.visible) {
      const hx = -178 - (t - T0(16)) * 3.2; roller.position.set(hx, ry, -2.8);
      logs.forEach(l => (l.rotation.y = -(t - T0(16)) * 3.2 / 0.36));
      rh.position.x = Math.sin(t * 3) * 0.05; rHorses.forEach(h => h.userData.walk(t, 0.9)); keeper.rotation.z = Math.sin(t * 3) * 0.1;
    }
    openB.visible = win(t, T0(16) + 1.4, T0(17)); openB.position.set(roller.position.x + 0.8, ry + 0.75 + 3.4, 3.2); if (openB.visible) pop(openB, t, T0(16) + 1.4);

    // filler rises in the late wave
    filler.position.y = wave(t, 0);

    // HUD labels
    huds.forEach(([s, a, b]) => { s.visible = win(t, a, b); if (s.visible) pop(s, t, a); });
  });

  // walkers for the sidewalk-steps beat
  const stepWalkers = [{ x0: -134, v: 5.4, z: 9.7 }, { x0: -139, v: 5.4, z: 9.3 }, { x0: -126, v: 5.0, z: 10.2 }].map((s, n) => ({ ...s, p: n === 0 ? hat(kit.person(scene, [0, 0, 0])) : kit.person(scene, [0, 0, 0]) }));
  stepWalkers.forEach(s => (s.p.visible = false));

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const hA = heroA, jA = heroA.jacks[6];
  // S0 hook: low fast dolly down the mud street toward the stuck wagon and the lake
  dir.follow(0, (t, u) => ({ pos: [lerp(4, 78, u), 2.0 + Math.sin(t * 3) * 0.15, -5.8 + u * 3.5], look: [lerp(22, 92, u), 1.3, lerp(-9, 2, u)] }));
  dir.add({ t0: T0(1), from: { pos: [104, 7.5, 13], look: [126, 0.2, 0] }, to: { pos: [124, 5.2, 9.5], look: [140, 0.2, 0] }, drift: 0.2, push: 0.1 });
  dir.add({ t0: T0(2), from: { pos: [146.5, 1.6, 4.2], look: [150.5, 0.5, 0] }, to: { pos: [173, 4.8, 8.5], look: [155, 0.3, -1] }, ease: ease.linear, push: 0, drift: 0.1 });
  dir.add({ t0: T0(4), from: { pos: [22, 6.5, -5.5], look: [44, 1, 0] }, to: { pos: [70, 4.5, 4.5], look: [92, 0.5, -1] }, ease: ease.linear, drift: 0.25, push: 0.05 });
  dir.follow(T0(6), (t, u) => ({ pos: [lerp(112, 78, u), 1.6 + u * 1.4, lerp(11.2, 9.5, u)], look: [lerp(92, 52, u), 2.0 + u * 1.6, lerp(-2, 3, u)] }));
  dir.add({ t0: T0(7), from: { pos: [-156, R + 3.6, -1.0], look: [-141, 1.2, 12.5] }, to: { pos: [-132, R + 1.9, 4.2], look: [-140.5, 1.0, 13] }, ease: ease.linear, push: 0, drift: 0.35 });
  dir.add({ t0: T0(8), from: { pos: [-117, R + 2.2, 5.8], look: [-133, 0.6, 13.2] }, to: { pos: [-140, R + 1.6, 6.6], look: [-149, 0.8, 13.2] }, ease: ease.linear, push: 0, drift: 0.08 });
  dir.add({ t0: T0(10), from: { pos: [-112, R + 2.5, -5], look: [-136, 4.5, 14] }, to: { pos: [-152, R + 9, -2], look: [-140, 6, 16] }, ease: ease.linear, push: 0, drift: 0.2 });
  dir.follow(T0(11), (t, u) => { const p = stepWalkers[0].p.position; return { pos: [p.x + 5.5, Math.max(p.y, R) + 1.9, 6.4], look: [p.x - 0.5, p.y + 0.6, 10] }; });
  dir.follow(T0(12), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-54, 26, k), R + lerp(2.6, 8.5, k), lerp(-3.5, 7, k)], look: [lerp(-42, 36, k), lerp(0.8, 6, k), -13.5] }; });
  dir.add({ t0: T0(14), from: { pos: [2, R + 2.2, 2.5], look: [20, 5, 13] }, to: { pos: [42, R + 6.5, -3.5], look: [34, 8, 14] }, ease: ease.linear, push: 0, drift: 0.15 });
  dir.follow(T0(15), (t, u) => { const jx = gusJ.x, jz = gusJ.j.position.z, a = lerp(-0.8, 0.6, u), r = lerp(4.6, 3.6, u); return { pos: [jx + Math.sin(a) * r, 2.7 - 0.4 * u, jz - Math.cos(a) * r], look: [jx, 1.0, jz] }; });
  dir.follow(T0(16), (t, u) => { const x = roller.position.x, z = roller.position.z, a = lerp(1.2, -0.7, u), r = lerp(17, 14, u); return { pos: [x + Math.sin(a) * r, R + 4.6 - u, Math.min(10.8, z + Math.cos(a) * r)], look: [x - 1.5, R + 2.8, z] }; });
  dir.follow(T0(17), (t, u) => { const x = lerp(-120, 50, ease.cruise(u)); return { pos: [x, lerp(42, 32, u), -20], look: [x + 34, 2, 6] }; });
  dir.add({ t0: T0(18), from: { pos: [-22, R + 2.0, -1], look: [26, 9, 16] }, to: { pos: [2, 13, -7], look: [30, 8, 14] }, ease: ease.inOut, push: 0, drift: 0.25 });
  dir.follow(T0(19), (t, u) => { const g = gus.position, a = 2.6 - 1.4 * u; return { pos: [g.x + Math.sin(a) * lerp(5, 3.2, u), g.y + lerp(2.6, 1.5, u), g.z + Math.cos(a) * lerp(5, 3.2, u)], look: [g.x, g.y + 0.8, g.z] }; });
  dir.post.push(bandGuard(camera, bubbles, 0.2));

  dir.punch([T0(2), T0(4), T0(8), at(/^14/, T0(6)), at(/750/), at(/^200/), at(/^600/), at(/^320/), at(/^20/, T0(17)), T0(12), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(([, a]) => a > 0.2 && sfx.push({ t: a, type: 'pop' }));
  [T0(7) + 0.9, T0(11) + 3.6, T0(15) + 1.6, T0(16) + 1.4, T0(19) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  [0, 1, 2, 3, 4].forEach(k => sfx.push({ t: T0(4) + 0.6 + k * 0.32, type: 'thud' }));
  [0, 1, 2, 3, 4].forEach(k => sfx.push({ t: T0(9) + 0.4 + k * 1.1 + 0.5, type: 'thud' }));
  sfx.push({ t: T0(10) + 3.4, type: 'ding' }, { t: T1(13) - 0.6, type: 'ding' }, { t: T0(17) + 1.6, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`chicago: ${blds.length} buildings, ${allJacks.length} jacks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
