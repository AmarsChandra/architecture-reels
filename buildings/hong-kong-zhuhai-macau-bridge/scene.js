// Hong Kong–Zhuhai–Macau Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x runs west (Zhuhai / Macau shore, x < -900) -> east (airport island, x > 560). Ships in the main channel sail along z.
// Vertical scale ~0.5 (1 unit ≈ 2 m). Tunnel between the two islands: x = 15 .. 385.
import { withFollow, liveLabel, colorMesh, colorGeo, vcMat, beam, rectMinus, ship, sailboat, airliner, truck, tug, girderGeo, hzElement, cylGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  scene.fog.near = 380; scene.fog.far = 1700;

  // ---------------- layout ----------------
  const SL = 60, PX = k => -900 + SL * k, NP = 25;               // piers at x = -900 .. 540
  const DECK = 8, TOP = 2.3, TUNY = -14.6;
  const WI = { x0: -130, x1: 40, cx: -45, a: 51 }, EI = { x0: 355, x1: 505, cx: 430, a: 41 }, IR = 34;
  const SLOT_W = [-50, 15, -12, 12], SLOT_E = [385, 450, -12, 12];
  const TX0 = 15, TX1 = 385, NEL = 10, EL = (TX1 - TX0) / NEL;
  const elX = i => TX0 + EL / 2 + i * EL;
  const PY1 = -480, PY2 = -360, PYH = 70;                         // cable-stayed navigation span (west part)
  const GH = [140, 260], GHH = 150;                               // ghost towers over the main channel
  const YARD = { x0: -430, x1: -150, z0: 250, z1: 350 };          // casting yard island (north)
  const roadY = x => x <= -120 ? DECK : x <= -80 ? lerp(DECK, TOP, sm((x + 120) / 40)) : x <= -50 ? TOP : x <= 15 ? lerp(TOP, TUNY, sm((x + 50) / 65))
    : x <= 385 ? TUNY : x <= 450 ? lerp(TUNY, TOP, sm((x - 385) / 65)) : x <= 480 ? lerp(TOP, DECK, sm((x - 450) / 30)) : x <= 560 ? DECK : x <= 600 ? lerp(DECK, TOP, sm((x - 560) / 40)) : TOP;
  const naiveY = x => x < -940 ? TOP : x < -900 ? lerp(TOP, DECK, sm((x + 940) / 40)) : x <= 560 ? DECK : x <= 600 ? lerp(DECK, TOP, sm((x - 560) / 40)) : TOP;
  const appear = x => T0(1) + 0.1 + clamp((x + 900) / 1460) * (D(1) - 0.3);
  const sinkStart = x => T0(6) + 0.25 + clamp((x + 120) / 600) * 1.1;
  const sinkK = (x, t) => prog(t, sinkStart(x), 0.9, ease.in);
  const tSwitch = T0(6) + 0.2;
  const T_FILL = T0(10) + D(10) * 0.62;                           // islands fill with sand
  const T_ISL = T_FILL + 1.0;                                      // islands finished

  // ---------------- water + seabed ----------------
  const waterMat = kit.mat(P.water, { unique: true, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1 });
  for (const [x0, x1, z0, z1] of rectMinus([-940, 600, -2600, 2600], [SLOT_W, SLOT_E])) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), waterMat); m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, -0.8, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m);
  }
  const lids = [SLOT_W, SLOT_E].map(([x0, x1, z0, z1]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), waterMat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, -0.8, (z0 + z1) / 2); scene.add(m); return m; });
  const inIsl = (x, z, m = 0) => [WI, EI].some(I => x > I.x0 - m && x < I.x1 + m && Math.abs(z) < IR + m);
  // wave flecks (texture for low cameras), gently drifting
  const flecks = new THREE.Group(); scene.add(flecks);
  {
    const rf = rng(321), list = [];
    for (let i = 0; i < 14000; i++) { const x = -930 + rf() * 1500, z = -620 + rf() * 1240; if (inIsl(x, z, 12)) continue; if (x > YARD.x0 - 10 && x < YARD.x1 + 10 && z > YARD.z0 - 10 && z < YARD.z1 + 10) continue; list.push([x, z, rf()]); }
    const fg = new THREE.BoxGeometry(3.2, 0.06, 0.5), fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ color: 0xd4edf5, roughness: 0.5 }), list.length);
    const o = new THREE.Object3D(); list.forEach(([x, z, r], i) => { o.position.set(x, -0.74, z); o.rotation.set(0, r * 0.5 - 0.25, 0); o.scale.set(0.6 + r, 1, 1); o.updateMatrix(); fm.setMatrixAt(i, o.matrix); });
    flecks.add(fm);
  }
  const seabed = new THREE.Group(); scene.add(seabed);
  { const rr = rng(55), rl = []; for (let i = 0; i < 700; i++) { const x = -120 + rr() * 620, z = -140 + rr() * 280; if (Math.abs(z) < 34) continue; rl.push({ s: [1 + rr() * 3, 0.6 + rr() * 1.4, 1 + rr() * 3], p: [x, -12, z], c: [0x56705f, 0x8a9a7a, 0x6d7f6a][i % 3], ry: rr() * 3 }); }
    colorMesh(seabed, rl); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1200, 900), waterMat); m.rotation.x = Math.PI / 2; m.position.set(200, -0.82, 0); seabed.add(m); }
  for (const [x0, x1, z0, z1] of rectMinus([-300, 700, -500, 500], [[TX0 - 30, TX1 + 30, -14, 14]])) kit.plane(seabed, [x1 - x0, z1 - z0], 0x6f8a72, [(x0 + x1) / 2, -12, (z0 + z1) / 2]);
  kit.plane(seabed, [TX1 - TX0 + 60, 28], 0x5f7f78, [(TX0 + TX1) / 2, -16.2, 0]);
  for (const z of [-14, 14]) kit.box(seabed, [TX1 - TX0 + 60, 4.2, 0.4], 0x56705f, [(TX0 + TX1) / 2, -16.2, z]);
  { const rg = rng(12), gl = []; for (let i = 0; i < 260; i++) gl.push({ s: [0.8, 0.3, 0.8], p: [TX0 - 20 + rg() * (TX1 - TX0 + 40), -16.05, -12 + rg() * 24], c: 0x9d9a90 }); colorMesh(seabed, gl); }
  seabed.visible = false;

  // ---------------- land ----------------
  const landMat = kit.mat(0xd8cfb8), grassMat = kit.mat(0xa6cf82);
  const landBox = (parent, [x0, x1, z0, z1], top, bottom, mat) => kit.box(parent, [x1 - x0, top - bottom, z1 - z0], 0, [(x0 + x1) / 2, bottom, (z0 + z1) / 2], { material: mat });
  landBox(scene, [-2600, -940, -2600, 2600], 2, -20, landMat);
  kit.plane(scene, [1500, 2000], 0xa6cf82, [-1800, 2.02, 0]);
  landBox(scene, [600, 2600, -2600, 2600], 2, -20, landMat);
  // west: Zhuhai (north) and Macau (south) waterfronts
  kit.city(scene, [-1500, 60, -980, 700], { seed: 21, minH: 8, maxH: 60, cell: 26, fill: 0.75 });
  kit.city(scene, [-1500, -700, -980, -60], { seed: 25, minH: 8, maxH: 70, cell: 24, fill: 0.78 });
  for (let x = -1400; x < -940; x += 10) for (const z of [-3.8, 3.8]) kit.box(scene, [10.2, 0.2, 7.6], 0x4f545a, [x + 5, 2.05, z]);
  colorMesh(scene, [beam([-960, TOP, 0], [-900, DECK - 0.2, 0], 16.4, 1.0, 0xd6d8d6), beam([540, DECK - 0.2, 0], [600, TOP, 0], 16.4, 1.0, 0xd6d8d6)]);
  // east: airport island + Lantau hills + city
  const RWZ = -150;
  kit.box(scene, [640, 0.12, 18], 0x55595f, [1020, 2, RWZ]);
  for (let x = 720; x < 1330; x += 18) kit.box(scene, [9, 0.04, 0.7], 0xf4f2ec, [x, 2.13, RWZ]);
  kit.box(scene, [640, 0.1, 10], 0x6b6f73, [1020, 2, RWZ + 34]);
  kit.box(scene, [260, 0.1, 110], 0x8d9399, [1040, 2, RWZ + 110]);
  colorMesh(scene, [{ s: [220, 12, 26], p: [1040, 8, RWZ + 160], c: 0xe8eaec }, { s: [221, 3, 27], p: [1040, 10, RWZ + 160], c: 0x6d8ea8 },
    { s: [3.5, 38, 3.5], p: [900, 21, RWZ + 80], c: 0xe8eaec }, { s: [9, 6, 9], p: [900, 42, RWZ + 80], c: 0x6d8ea8 }]);
  for (let i = 0; i < 4; i++) { const a = airliner(scene, [0x2f5fa8, 0xc8452e, 0x2f8f6a, 0x2f5fa8][i]); a.position.set(990 + i * 40, 5.2, RWZ + 118); a.rotation.y = Math.PI / 2; }
  for (let x = 600; x < 1300; x += 10) for (const z of [-3.8, 3.8]) kit.box(scene, [10.2, 0.2, 7.6], 0x4f545a, [x + 5, 2.05, z]);
  { const hl = [], rh = rng(17); for (let i = 0; i < 26; i++) hl.push({ x: 700 + rh() * 900, z: 260 + rh() * 500, s: 40 + rh() * 90 });
    hl.forEach(h => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x7fae66)); m.scale.set(h.s * 1.4, h.s * 0.6, h.s); m.position.set(h.x, 0, h.z); m.castShadow = m.receiveShadow = true; scene.add(m); }); }
  kit.city(scene, [1300, -700, 1800, 200], { seed: 23, minH: 10, maxH: 90, cell: 26, fill: 0.75 });
  for (let i = 0; i < 40; i++) { const r = rng(40 + i); kit.tree(scene, [620 + r() * 60, 2, 20 + r() * 150], 1.6 + r()); }

  // ---------------- the bridge ----------------
  const spanG = girderGeo(SL), spanM = vcMat();
  const spans = [];
  for (let i = 0; i < NP - 1; i++) { const m = new THREE.Mesh(spanG, spanM); m.castShadow = m.receiveShadow = true; scene.add(m); spans.push({ m, xa: PX(i), xb: PX(i + 1), xm: PX(i) + SL / 2 }); }
  const pierGeo = new THREE.BoxGeometry(4, 1, 9); pierGeo.translate(0, 0.5, 0);
  const pierMat = kit.mat(0xd0ccc4);
  const piers = [];
  for (let k = 0; k < NP; k++) { const x = PX(k); if (x === -420) continue; const m = new THREE.Mesh(pierGeo, pierMat); m.castShadow = m.receiveShadow = true; m.position.set(x, -1, 0); scene.add(m); piers.push({ m, x, keep: x <= -120 || x >= 480 }); }
  const sinks = x => x > -120 && x < 480;
  // cable-stayed pylons with a knot-like frame at the top
  const pylons = new THREE.Group(); scene.add(pylons);
  for (const x of [PY1, PY2]) {
    colorMesh(pylons, [{ s: [5, PYH, 5], p: [x, PYH / 2 - 1, -10.5], c: 0xdcd9d2 }, { s: [5, PYH, 5], p: [x, PYH / 2 - 1, 10.5], c: 0xdcd9d2 },
      { s: [5, 3, 26], p: [x, DECK - 3.5, 0], c: 0xcfccc4 }, { s: [5, 3, 26], p: [x, PYH - 18, 0], c: 0xcfccc4 },
      beam([x, PYH - 16, -10.5], [x, PYH - 2, 10.5], 2.2, 2.2, 0xcfccc4), beam([x, PYH - 16, 10.5], [x, PYH - 2, -10.5], 2.2, 2.2, 0xcfccc4),
      { s: [16, 4, 30], p: [x, -1.8, 0], c: 0xc9c4ba }]);
  }
  const cableMat = kit.mat(0xf2f2ee, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.1 });
  const cables = [];
  for (const px of [PY1, PY2]) for (const z of [-10.5, 10.5]) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
    const xd = px + s * (10 + i * 6.5);
    cables.push({ r: kit.rod(pylons, [px, PYH - 22 - i * 3.6, z], [xd, DECK + 0.6, z * 0.72], 0.2, 0, { material: cableMat }), x: xd });
  }
  // ghost tall bridge over the main channel (the idea that fails)
  const ghostMat = kit.mat(0xff6b5a, { unique: true, transparent: true, opacity: 0.5, emissive: 0xff3b2a, emissiveIntensity: 0.25 });
  const ghost = new THREE.Group(); scene.add(ghost);
  for (const x of GH) for (const z of [-10, 10]) { const m = new THREE.Mesh(new THREE.BoxGeometry(6, GHH, 6), ghostMat); m.geometry.translate(0, GHH / 2, 0); m.position.set(x, -1, z); ghost.add(m); }
  for (const x of GH) { const m = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 26), ghostMat); m.position.set(x, GHH - 6, 0); ghost.add(m); }
  const ghostDeck = []; for (let i = 0; i < 12; i++) { const xa = 20 + i * 30, m = new THREE.Mesh(new THREE.BoxGeometry(30.5, 2.4, 16), ghostMat); ghost.add(m); ghostDeck.push({ m, xm: xa + 15 }); }
  const ghostDeckY = x => DECK + 52 * Math.sin(Math.PI * clamp((x - 20) / 360));
  ghostDeck.forEach(g => { const y0 = ghostDeckY(g.xm - 15), y1 = ghostDeckY(g.xm + 15); g.m.position.set(g.xm, (y0 + y1) / 2, 0); g.m.rotation.z = Math.atan2(y1 - y0, 30); });
  ghost.visible = false;
  const warn = kit.label(scene, '!', [GH[0], GHH + 18, 0], 16, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;

  const hudL0 = (text, h) => { const o = kit.label(scene, text, [0, 0, 0], h); o.visible = false; return o; };
  // ---------------- islands ----------------
  const halfZ = (I, x) => { const d = Math.max(0, Math.abs(x - I.cx) - I.a); return d >= IR ? 0 : Math.sqrt(IR * IR - d * d); };
  const islandList = (I, slot, ghostMode) => {
    const L = [];
    for (let x = I.x0; x < I.x1; x += 2.5) {
      const hz = halfZ(I, x + 1.25); if (hz < 1) continue;
      for (const [a, b, z0, z1] of rectMinus([x, x + 2.5, -hz, hz], [slot])) {
        L.push({ s: [b - a + 0.02, 24, z1 - z0], p: [(a + b) / 2, -10, (z0 + z1) / 2], c: 0xd8cfb8 });
        if (!ghostMode) { const g = hz - 6; for (const [c, d, y0, y1] of rectMinus([a, b, -g, g], [[slot[0] - 4, slot[1] + 4, -16, 16]])) L.push({ s: [d - c + 0.02, 0.2, y1 - y0], p: [(c + d) / 2, 2.1, (y0 + y1) / 2], c: 0x9ec476 }); }
      }
    }
    return L;
  };
  const islands = [[WI, SLOT_W], [EI, SLOT_E]].map(([I, slot]) => {
    const g = new THREE.Group(); scene.add(g);
    colorMesh(g, islandList(I, slot, false));
    const r = rng(I.cx * 7 + 3);
    for (let i = 0; i < 24; i++) { const x = I.x0 + 20 + r() * (I.x1 - I.x0 - 40), z = (r() < 0.5 ? -1 : 1) * (16 + r() * 10); if (Math.abs(z) < halfZ(I, x) - 5) kit.tree(g, [x, 2.2, z], 1.0 + r()); }
    colorMesh(g, [{ s: [30, 8, 12], p: [I.cx + (I === EI ? 30 : -40), 6.2, 22], c: 0xeef0f2 }, { s: [30.5, 2, 12.5], p: [I.cx + (I === EI ? 30 : -40), 8.2, 22], c: 0x6d8ea8 }]);
    return g;
  });
  const ghostIslMat = vcMat({ transparent: true, opacity: 0.6 });
  const ghostIsl = [[WI, SLOT_W], [EI, SLOT_E]].map(([I, slot]) => { const m = colorMesh(scene, islandList(I, slot, true), ghostIslMat); m.castShadow = false; return m; });
  // perimeter steel cylinders: 60 per island
  const stadium = (I, n) => {
    const per = 4 * I.a + 2 * Math.PI * IR, out = [];
    for (let k = 0; k < n; k++) {
      let s = (k + 0.5) / n * per, x, z;
      if (s < 2 * I.a) { x = I.cx - I.a + s; z = -IR; }
      else if ((s -= 2 * I.a) < Math.PI * IR) { const a = -Math.PI / 2 + s / IR; x = I.cx + I.a + Math.cos(a) * IR; z = Math.sin(a) * IR; }
      else if ((s -= Math.PI * IR) < 2 * I.a) { x = I.cx + I.a - s; z = IR; }
      else { s -= 2 * I.a; const a = Math.PI / 2 + s / IR; x = I.cx - I.a + Math.cos(a) * IR; z = Math.sin(a) * IR; }
      out.push([x, z]);
    }
    return out;
  };
  const cylG = cylGeo(3.3, 22), cylMat = kit.mat(0xb8653c, { roughness: 0.6, metalness: 0.2 });
  const cyls = [];
  [WI, EI].forEach((I, ii) => stadium(I, 60).forEach(([x, z], k) => { const m = new THREE.Mesh(cylG, cylMat); m.castShadow = m.receiveShadow = true; m.position.set(x, -18, z); scene.add(m); cyls.push({ m, x, z, idx: ii * 60 + k }); }));
  // the hero cylinder: east island, south side, just west of the island centre
  const heroC = cyls.filter(c => c.idx >= 60 && c.z < -33).sort((a, b) => Math.abs(a.x - 410) - Math.abs(b.x - 410))[0];
  const cylT = c => c === heroC ? T0(9) + D(9) - 0.2 : T0(10) + 0.15 + (c.idx / 120) * D(10) * 0.5;
  // ramps + portals
  const ramps = new THREE.Group(); scene.add(ramps);
  colorMesh(ramps, [beam([-120, DECK - 0.3, 0], [-80, TOP - 0.3, 0], 16.4, 0.6, 0xd6d8d6), beam([-80, TOP - 0.3, 0], [-50, TOP - 0.3, 0], 18, 0.6, 0x55595f),
    beam([450, TOP - 0.3, 0], [480, DECK - 0.3, 0], 16.4, 0.6, 0xd6d8d6), beam([385, TOP - 0.3, 0], [450, TOP - 0.3, 0], 0.1, 0.1, 0x55595f)]);
  for (let i = 0; i < 26; i++) { const xa = -50 + i * 2.5, xb = xa + 2.5; colorMesh(ramps, [beam([xa, roadY(xa) - 0.3, 0], [xb, roadY(xb) - 0.3, 0], 23.6, 0.6, 0x55595f)]); }
  for (let i = 0; i < 26; i++) { const xa = 385 + i * 2.5, xb = xa + 2.5; colorMesh(ramps, [beam([xa, roadY(xa) - 0.3, 0], [xb, roadY(xb) - 0.3, 0], 23.6, 0.6, 0x55595f)]); }
  colorMesh(ramps, [beam([450, TOP - 0.3, 0], [480, DECK - 0.3, 0], 16.4, 0.6, 0xd6d8d6)]);
  const portal = (x, face) => colorMesh(ramps, [{ s: [4, 20, 26], p: [x - face * 2, -6, 0], c: 0xd6d2c8 }, { s: [4.4, 1.4, 27], p: [x - face * 2, 4.4, 0], c: 0xbfbab0 },
    ...[-5.1, 5.1].map(z => ({ s: [0.5, 5, 7.8], p: [x - face * 0.05, TUNY + 2.6, z], c: 0x14171b }))]);
  portal(15, 1); portal(385, -1);
  const lblIsl = hudL0('ON-RAMP ISLANDS', 1.5); lblIsl.visible = false;

  // ---------------- floating crane + vibro hammers (S8-S9) ----------------
  const HC = heroC;
  const fcrane = new THREE.Group(); fcrane.position.set(HC.x, 0, HC.z - 34); scene.add(fcrane);
  colorMesh(fcrane, [{ s: [46, 4.5, 22], p: [0, -0.4, -6], c: 0xf2b632 }, { s: [46.2, 0.6, 22.2], p: [0, 1.9, -6], c: 0x7d848b },
    { s: [10, 8, 10], p: [-15, 6, -10], c: 0xf4f1ea }, { s: [10.2, 1.4, 10.2], p: [-15, 8, -10], c: 0x2d3a46 },
    beam([-6, 2, -6], [0, 44, 30], 2.4, 2.4, 0xe6a52a), beam([6, 2, -6], [0, 44, 30], 2.4, 2.4, 0xe6a52a), beam([0, 2, -14], [0, 44, 30], 1.2, 1.2, 0x7d848b)]);
  const hoist = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.25, 0x333333);
  const hammers = new THREE.Group(); scene.add(hammers);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; kit.box(hammers, [1.4, 1.8, 1.4], 0xf2c14e, [Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6]); }
  kit.box(hammers, [6.4, 0.5, 0.5], 0x3a3f47, [0, 1.8, 0]); kit.box(hammers, [0.5, 0.5, 6.4], 0x3a3f47, [0, 1.8, 0]);
  const splash = new THREE.Mesh(new THREE.RingGeometry(3.4, 5.5, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); splash.rotation.x = -Math.PI / 2; scene.add(splash);
  const lbl22 = kit.label(scene, '22 m', [HC.x, 12, HC.z], 4.2); lbl22.visible = false;
  const dim22 = kit.rod(scene, [HC.x - 3.3, 4.6, HC.z], [HC.x + 3.3, 4.6, HC.z], 0.22, 0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.7 }); dim22.visible = false;
  dim22.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)); dim22.position.set(HC.x - 3.3, 4.6, HC.z);
  const lblCount = liveLabel(scene, [EI.cx, 40, 0], 10, { maxChars: 4 }); lblCount.visible = false;
  const sandMat = kit.mat(0xe1c98f, { unique: true });
  const sand = [WI, EI].map(I => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32), sandMat); m.scale.set(I.a + IR - 2, 1, IR - 2); m.position.set(I.cx, -1, 0); scene.add(m); return m; });
  const dumpers = [WI, EI].map(I => { const s = ship(scene, { L: 40, W: 9, hull: 0x3a5a3f, bottom: 0x8a3b32, stack: 0, seed: 9 }); s.position.set(I.cx, 0, IR + 22); return s; });

  // ---------------- casting yard (S11-S12) ----------------
  const yard = new THREE.Group(); scene.add(yard);
  const YZ = 300;
  landBox(yard, [YARD.x0, YARD.x1, YARD.z0, YARD.z1], 2, -20, kit.mat(0xa59c8c));
  colorMesh(yard, [...[-410, -385, -360, -335, -310].map(x => ({ s: [1.4, 1.6, 64], p: [x, 26, YZ], c: 0xf2b632 })), { s: [110, 1.2, 1.2], p: [-360, 26, YZ - 32], c: 0x7d848b }, { s: [110, 1.2, 1.2], p: [-360, 26, YZ + 32], c: 0x7d848b }, { s: [110, 24, 1], p: [-360, 14, YZ + 32], c: 0xb8bec4 },
    ...[-410, -385, -360, -335, -310].flatMap(x => [{ s: [1.2, 24, 1.2], p: [x, 14, YZ - 32], c: 0x7d848b }, { s: [1.2, 24, 1.2], p: [x, 14, YZ + 32], c: 0x7d848b }]),
    { s: [260, 0.5, 4], p: [-290, 2.25, YZ - 16], c: 0x3f4347 }, { s: [260, 0.5, 4], p: [-290, 2.25, YZ + 16], c: 0x3f4347 }]);
  const elShellMat = vcMat({ transparent: true }), elInnerMat = vcMat();
  const yardEls = [0, 1, 2, 3].map(() => hzElement(yard, EL, elShellMat, elInnerMat));
  const yardPeople = kit.crowd(scene, 30, [-300, YZ - 30, -200, YZ - 22], 2, 13);
  const topPeople = kit.crowd(scene, 12, [-280, YZ - 6, -240, YZ + 6], 2 + 5.75, 14);
  const yardTrucks = [0, 1].map(i => { const tr = truck(scene, [0xf2c14e, 0x4f8fd6][i]); tr.position.set(-280 + i * 30, 2, YZ - 26); return tr; });
  const lblCnt33 = liveLabel(scene, [-360, 44, YZ], 12, { maxChars: 3 }); lblCnt33.visible = false;
  const lbl180 = kit.label(scene, '180 m', [-260, 16, YZ], 6); lbl180.visible = false;
  const dim180 = kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.4, 0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.7 }); dim180.visible = false;
  dim180.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)); dim180.position.set(-260 - EL / 2, 2 + 7.2, YZ); dim180.userData.len = EL;

  // ---------------- immersed tunnel ----------------
  const tunnel = new THREE.Group(); scene.add(tunnel);
  const tunEls = []; for (let i = 0; i < NEL; i++) tunEls.push(hzElement(tunnel, EL - 0.3, elShellMat, elInnerMat));
  const K13 = 6, K14 = 7;                       // element sunk in S13, element joined in S14
  const tugs = [0, 1].map(i => tug(scene, [0xe86a5c, 0xf2c14e][i]));
  const towLines = [0, 1].map(() => kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.15, 0x333333));
  const pontoons = [0, 1].map(() => colorMesh(scene, [{ s: [6, 2.2, 24], p: [0, 0.2, 0], c: 0xf2b632 }, { s: [6.4, 1, 2.6], p: [0, 1.8, 0], c: 0x7d848b }]));
  const winch = [0, 1, 2, 3].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.18, 0x333333));
  const rodTo = (r, A, B) => { const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B); r.position.copy(a); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); r.scale.y = Math.max(0.01, a.distanceTo(b)); };
  // joint close-up props (S14): gasket frame on the new element's west face, trapped water, pressure arrows
  const gasket = new THREE.Group(); scene.add(gasket);
  const gMat = kit.mat(0x1d1f22, { unique: true, emissive: 0x00ff88, emissiveIntensity: 0 });
  for (const [s, p] of [[[1, 0.9, 20.6], [0, 5.9, 0]], [[1, 0.9, 20.6], [0, -0.1, 0]], [[1, 6.6, 0.9], [0, 2.9, -9.9]], [[1, 6.6, 0.9], [0, 2.9, 9.9]]]) kit.box(gasket, s, 0, p, { material: gMat, center: true });
  const gapWaterMat = kit.mat(0x2f7fc4, { unique: true, transparent: true, opacity: 0.75, emissive: 0x1a5fa0, emissiveIntensity: 0.4 });
  const gapWater = kit.box(scene, [1, 5.2, 18.4], 0, [0, 0, 0], { material: gapWaterMat, center: true });
  const arrows = new THREE.Group(); scene.add(arrows);
  for (const z of [-6, 0, 6]) for (const y of [1.5, 4.2]) { const a = new THREE.Group(); a.position.set(0, y, z); arrows.add(a);
    kit.box(a, [6, 0.6, 0.6], 0xffd94a, [3.5, 0, 0], { center: true, emissive: 0xffb400, emissiveIntensity: 0.6 });
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2, 10), kit.mat(0xffd94a, { emissive: 0xffb400, emissiveIntensity: 0.6 })); c.rotation.z = Math.PI / 2; c.position.x = 0; a.add(c); }
  const lblSeal = kit.label(scene, 'RUBBER SEAL', [0, 0, 0], 1.5); lblSeal.visible = false;
  const lblShut = kit.label(scene, 'SEA PUSHES IT SHUT', [0, 0, 0], 1.5); lblShut.visible = false;

  // ---------------- ships, boats ----------------
  const ambient = [];
  [[-160, -6, 380, 80], [-240, 5, -300, 64], [140, -7, 100, 66], [200, 6, -600, 58], [-330, 7, 0, 60], [420, -5, -200, 50], [-420, 6, 200, 70]].forEach(([z, v, x0, L], i) => {
    const s = ship(scene, { L, W: L / 5.6, seed: 3 + i * 7, hull: [0x2f3a4a, 0x2a5d8f, 0x3d3d3d, 0x7a2f2f][i % 4] }); ambient.push({ s, z, v, x0 });
  });
  const channel = [[110, 8, -420, 70, 0x24324a], [290, -7, 380, 64, 0x7a2f2f], [75, 6, -80, 56, 0x2a5d8f]].map(([x, v, z0, L, hull], i) => { const s = ship(scene, { L, W: L / 5.6, seed: 50 + i * 5, hull, stack: 4 }); return { s, x, v, z0 }; });
  const sails = [];
  for (let i = 0; i < 12; i++) { const r = rng(100 + i); const b = sailboat(scene, [0xffffff, 0xe86a5c, 0x4f8fd6][i % 3]); sails.push({ b, x0: -800 + r() * 1300, z: (r() < 0.5 ? -1 : 1) * (40 + r() * 220), v: 2 + r() * 3 }); }
  const hero = ship(scene, { L: 76, W: 13.5, seed: 5, stack: 4, hull: 0x24324a }); hero.rotation.y = -Math.PI / 2;   // bow -> +z
  const TSTOP = T0(2) + 0.5;
  const heroZ = t => t < TSTOP ? -50 - 14 * (TSTOP - t) + 1.2 * Math.max(0, 1 - (TSTOP - t) * 3) ** 2
    : t < T0(6) + 1.0 ? -50 + Math.sin(clamp((t - TSTOP) / 0.6) * Math.PI) * -1.2 : -50 + 12 * (t - T0(6) - 1.0) + 2.5 * (t - T0(6) - 1.0) ** 2;
  on(t => {
    ambient.forEach(a => { const x = wrap(a.x0 + a.v * t, -880, 540); a.s.position.set(x, 0, a.z); a.s.rotation.y = a.v > 0 ? 0 : Math.PI; });
    channel.forEach(c => { c.s.position.set(c.x, 0, wrap(c.z0 + c.v * t, -500, 500)); c.s.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; c.s.visible = t >= T0(6) + 1.6 && !(Math.abs(c.s.position.z) < 60 && t < T0(7)); });
    sails.forEach((s, i) => { const x = wrap(s.x0 + s.v * t, -880, 540); s.b.position.set(x, 0, s.z); s.b.visible = !inIsl(x, s.z, 10); s.b.rotation.y = 0.3 + Math.sin(t * 0.7 + i) * 0.1; s.b.rotation.x = Math.sin(t * 1.3 + i) * 0.06; });
    flecks.position.set(Math.sin(t * 0.5) * 3, 0, Math.cos(t * 0.4) * 2);
  });

  // ---------------- planes ----------------
  const planeA = airliner(scene, 0x2f5fa8), planeB = airliner(scene, 0xc8452e), planeC = airliner(scene, 0x2f8f6a);
  const takeoffW = (pl, t, tStart, x0 = 1300, z = RWZ) => {        // heading -x (west)
    const d = Math.max(0, t - tStart), xr = 8 * d * d + 20 * d, x = x0 - xr;
    pl.position.set(x, 5.2 + Math.max(0, (xr - 150) * 0.24), z); pl.rotation.set(0, Math.PI, xr > 150 ? 0.22 : 0);
  };
  const appr = t => { const k = t - T0(4) + 0.4; return [lerp(-260, 135, clamp(k / (D(4) + 0.5))), 128 - 4 * k, 0]; };   // S4 approach

  // ---------------- traffic ----------------
  const laneZ = [-5.6, -2.0, 2.0, 5.6];
  const vehY = (x, t) => t < tSwitch ? naiveY(x) : roadY(x);
  const cars = [];
  const rC = rng(8);
  for (let i = 0; i < 70; i++) { const lane = i % 4, dir = lane < 2 ? -1 : 1; cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[i % P.cars.length]), lane, dir, x0: -1300 + rC() * 2500, v: 20 + rC() * 9 }); }
  const trucks = [0, 1, 2, 3, 4, 5].map(i => ({ c: truck(scene, [0xf2c14e, 0x4f8fd6, 0xe86a5c][i % 3]), lane: [0, 3, 1, 2, 3, 0][i], dir: [0, 3, 1, 2, 3, 0][i] < 2 ? -1 : 1, x0: -1200 + i * 410, v: 17 }));
  on(t => [...cars, ...trucks].forEach(o => {
    const x = wrap(o.x0 + o.dir * o.v * t, -1300, 1200), y = vehY(x, t);
    let vis = t >= T0(1) && x < 1200 && x > -1300;
    if (t < tSwitch) vis = vis && (x < -900 || x > 560 || t > appear(x) + 0.4);
    else if (sinks(x)) vis = t >= T_ISL && y > -0.5;
    o.c.visible = vis; if (!vis) return;
    const sl = (vehY(x + 1, t) - vehY(x - 1, t)) / 2;
    o.c.position.set(x, y, laneZ[o.lane]); o.c.rotation.set(0, o.dir > 0 ? 0 : Math.PI, Math.atan(sl * o.dir));
  }));

  // ---------------- Gus gag (S15): a towed element that sinks ----------------
  const GX = 150, gusEl = hzElement(scene, EL, elShellMat, elInnerMat);
  const gusTugs = [0, 1].map(i => tug(scene, [0x4f8fd6, 0xe86a5c][i]));
  const gusLines = [0, 1].map(() => kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.15, 0x333333));
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const myBoat = kit.bubble(scene, 'My boat!', [0, 0, 0], 2.6); myBoat.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 4.5); nextB.visible = false;
  const gusSink = T0(15) + D(15) * 0.58;
  const gusElY = t => lerp(-4.9, -16, prog(t, gusSink, 1.6, ease.in));
  const gusZ = t => 110 - 7 * (t - T0(15));

  // ---------------- storm (S16-S17) ----------------
  const rain = new THREE.Group(); scene.add(rain);
  { const rr = rng(5), N = 2200, geo = new THREE.BoxGeometry(0.08, 4.5, 0.08), m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.55 }), N * 2), o = new THREE.Object3D();
    for (let i = 0; i < N * 2; i++) { o.position.set(-620 + rr() * 400, rr() * 120 + (i >= N ? 120 : 0), -140 + rr() * 280); o.rotation.set(0.25, 0, 0.12); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    rain.add(m); }
  rain.visible = false;

  // ---------------- HUD labels (placed relative to the camera, kept out of the caption band) ----------------
  const hudL = (text, h) => { const s = kit.label(scene, text, [0, 0, 0], h); s.visible = false; return s; };
  const lblF16 = hudL('FORCE 16 WINDS', 1.5), lblM8 = hudL('MAGNITUDE 8 QUAKES', 1.5), lbl120y = hudL('120-YEAR LIFE', 1.5);
  const lbl55 = hudL('55 km', 2.0), lbl67 = hudL('6.7 km UNDER THE SEA', 1.5), lbl2018 = hudL('OPENED 2018', 1.5);
  const title1 = hudL('HONG KONG–ZHUHAI–MACAU', 1.45), title2 = hudL('BRIDGE', 2.2), sub = hudL('Pearl River Delta · 2018', 1.25);
  const HUD_D = 20;
  const hud = (o, ny, nx = 0) => {
    const f = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3();
    camera.getWorldDirection(f); r.setFromMatrixColumn(camera.matrixWorld, 0); u.setFromMatrixColumn(camera.matrixWorld, 1);
    const half = HUD_D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    o.position.copy(camera.position).addScaledVector(f, HUD_D).addScaledVector(u, ny * half).addScaledVector(r, nx * half);
  };

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const sentenceAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (t >= T0(k)) i = k; return i; };
  const focus = [[340, -160], [-200, 0], [200, -30], [200, 0], [60, 0], [-200, 0], [150, 0], [180, 0], [HC.x, HC.z], [HC.x, HC.z], [EI.cx, 0], [-300, YZ], [-300, YZ], [elX(K13), 20], [elX(K14), 0], [GX, 90], [-420, 0], [-420, 0], [0, 0], [380, 0], [PY2, 0]];
  const dayHor = new THREE.Color(style.PALETTE.skyHorizon), goldHor = new THREE.Color('#ffe2b8');
  const UW = new THREE.Color(0x4f8f98), STORM = new THREE.Color(0x8d99a3);
  let baseBg = scene.background;
  let dir;   // set below; used by update for HUD placement

  // ---------------- timeline ----------------
  on(t => {
    const si = sentenceAt(t), [fx, fz] = focus[si];
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120, sun.position.y, fz + 140);
    const gk = prog(t, T0(19) - 0.2, 1.4);
    setGolden(gk);
    if (scene.background && scene.background.isTexture) baseBg = scene.background;

    // ---- environment: normal / underwater x-ray / storm
    const xr = inS(t, 13, 14), xr18 = inS(t, 18), storm = inS(t, 16, 17);
    const stormK = storm ? Math.min(prog(t, T0(16), 0.4), 1 - 0.6 * prog(t, T0(17) + 2.5, 2.5)) : 0;
    if (xr) { scene.background = UW; scene.fog.color.copy(UW); scene.fog.near = 60; scene.fog.far = 380; }
    else if (storm) { scene.background = STORM; scene.fog.color.copy(STORM); scene.fog.near = 120; scene.fog.far = 900; }
    else { scene.background = baseBg; scene.fog.color.copy(dayHor).lerp(goldHor, gk); scene.fog.near = 380; scene.fog.far = 1700; }
    const flash = storm ? Math.max(0, Math.sin((t - T0(16)) * 9)) ** 12 * (t < T0(17) + 1 ? 1 : 0) : 0;
    if (storm) { hemi.intensity = 0.9 + 1.4 * flash; sun.intensity = 1.2; } else { if (gk === 0) hemi.intensity = 1.5; sun.intensity = 2.6; }
    rain.visible = storm && stormK > 0.2; rain.position.y = -wrap((t - T0(16)) * 95, 0, 120); rain.position.x = -((t * 20) % 30);
    if (storm) flecks.position.x += Math.sin(t * 7) * 1.5;
    waterMat.opacity = xr ? 0.42 : xr18 ? 0.62 : 1; waterMat.depthWrite = !(xr || xr18);
    seabed.visible = xr || xr18; tunnel.visible = xr || xr18 || false;

    // ---- naive bridge build + sinking
    spans.forEach(sp => {
      const a = appear(sp.xm);
      if (t < a) { sp.m.visible = false; return; }
      const drop = 14 * (1 - prog(t, a, 0.4, ease.out));
      let y = DECK, k = 0;
      if (sinks(sp.xm)) { k = sinkK(sp.xm, t); y = DECK - 40 * k; }
      sp.m.visible = k < 0.999;
      sp.m.position.set(sp.xm, y + drop, 0); sp.m.rotation.z = sinks(sp.xm) ? 0.12 * k * (sp.xm % 120 ? 1 : -1) : 0;
    });
    piers.forEach(p => {
      const a = appear(p.x) - 0.15;
      let h = t < a ? 0 : prog(t, a, 0.35, ease.out) * (DECK - 4 + 1);
      if (!p.keep) h *= 1 - sinkK(p.x, t);
      p.m.visible = h > 0.05; p.m.scale.y = Math.max(0.01, h);
    });
    const pk = prog(t, appear(PY1) - 0.1, 0.8, ease.out);
    pylons.visible = pk > 0.01; pylons.children.forEach(m => { if (!m.userData.len) { m.scale.y = Math.max(0.01, pk); } });
    cables.forEach((c, n) => kit.growRod(c.r, prog(t, appear(PY1) + 0.5 + (n % 8) * 0.06, 0.5, ease.out)));

    // ---- ghost tall bridge (S3-S4)
    const gh = t >= T0(3) && t < T0(5);
    ghost.visible = gh;
    if (gh) { const k = prog(t, T0(3) + 0.3, 1.8, ease.out); ghost.children.forEach((m, n) => { if (n < 4) m.scale.y = Math.max(0.01, k); else m.visible = k > 0.6; }); }
    showPop(warn, t, T0(4) + D(4) * 0.55, T0(5));

    // ---- islands
    const ghostOn = t >= T0(7) + 0.5 && t < T0(8);
    ghostIsl.forEach((m, i) => { m.visible = ghostOn; m.position.y = lerp(-24, 0, prog(t, T0(7) + 0.5 + i * 0.4, 1.2, ease.out)); });
    ramps.visible = (t >= T0(7) + 1.2 && t < T0(8)) || t >= T_FILL + 0.3;
    showPop(lblIsl, t, T0(7) + 1.8, T0(8));
    islands.forEach(g => { g.visible = t >= T_FILL; g.position.y = lerp(-23.5, 0, prog(t, T_FILL, 1.0, ease.out)); });
    lids.forEach(l => (l.visible = t < T_FILL + 0.5));
    sand.forEach((m, i) => { m.visible = t >= T0(10) + D(10) * 0.45 && t < T_FILL + 1.0; m.position.y = lerp(-2, 0.8, prog(t, T0(10) + D(10) * 0.45, 0.8)); });
    dumpers.forEach((s, i) => { s.visible = t >= T0(10) && t < T0(11); s.position.x = [WI, EI][i].cx - 30 + (t - T0(10)) * 8; });
    cyls.forEach(c => {
      const ta = cylT(c);
      if (c === heroC && t >= T0(8) && t < ta + 0.05) {
        c.m.visible = true;
        const lower = prog(t, T0(8), D(8) + 0.4, ease.inOut), drive = prog(t, T0(9) + 0.3, D(9) - 0.6, ease.inOut);
        const y = t < T0(9) + 0.3 ? lerp(10, -2, lower) : lerp(-2, -18, drive);
        const jit = t >= T0(9) + 0.3 ? Math.sin(t * 70) * 0.18 : 0;
        c.m.position.set(c.x + jit, y, c.z);
        return;
      }
      c.m.visible = t >= ta; c.m.position.set(c.x, -18 + 20 * (1 - prog(t, ta, 0.35, ease.in)), c.z);
    });
    const hcOn = t >= T0(8) && t < T0(10);
    fcrane.visible = hcOn; hammers.visible = hcOn && t >= T0(8);
    const hp = heroC.m.position;
    hammers.position.set(hp.x, hp.y + 22 + 0.9, hp.z);
    hoist.visible = hcOn; rodTo(hoist, [hp.x, hp.y + 22 + 2.2, hp.z], [HC.x, 44, HC.z - 4]);
    splash.visible = t >= T0(9) + 0.3 && t < T0(10); splash.position.set(HC.x, -0.7, HC.z); splash.scale.setScalar(1 + 0.15 * Math.sin(t * 30));
    showPop(lbl22, t, at(/^22/, T0(9), T0(9) + 2.2) - 0.15, T0(10)); dim22.visible = lbl22.visible; lbl22.position.set(HC.x, hp.y + 22 + 9.5, HC.z);
    dim22.position.y = hp.y + 22 + 3.4; if (dim22.visible) { dim22.scale.y = 6.6 * prog(t, at(/^22/, T0(9), T0(9) + 2.2) - 0.15, 0.4); }
    showPop(lblCount, t, T0(10) + 0.15, T0(11));
    if (lblCount.visible) lblCount.userData.set(String(Math.max(1, Math.min(120, cyls.filter(c => t >= cylT(c)).length))));

    // ---- casting yard (S11-S12)
    const yardOn = t >= T0(11) && t < T0(13);
    yard.visible = true;
    yardEls.forEach((e, j) => { const x = -420 + wrap((t - T0(11)) * 22 + j * 70, 0, 280); e.position.set(x, 2, YZ); e.visible = yardOn && x < -160; });
    showPop(lblCnt33, t, T0(12) + 0.2, T0(13));
    if (lblCnt33.visible) lblCnt33.userData.set(String(Math.max(1, Math.min(33, Math.floor(1 + 32 * prog(t, T0(12) + 0.2, (at(/^33/, T0(12), T0(12) + 1.5) - T0(12)) + 0.3, ease.linear))))));
    const e180 = yardEls.reduce((b, e) => (e.visible && Math.abs(e.position.x + 250) < Math.abs(b.position.x + 250) ? e : b), yardEls[0]);
    const t180 = at(/^180/, T0(12), T0(12) + 3.2) - 0.1;
    showPop(lbl180, t, t180, T0(13)); dim180.visible = lbl180.visible;
    lbl180.position.set(e180.position.x, 14, YZ); dim180.position.set(e180.position.x - EL / 2, 2 + 7.0, YZ); if (dim180.visible) dim180.scale.y = EL * prog(t, t180, 0.4);
    yardPeople.forEach((p, n) => { p.visible = yardOn; p.position.x = -300 + wrap(n * 5 + t * (1 + (n % 3) * 0.4) * (n % 2 ? 1 : -1), 0, 100); });
    topPeople.forEach((p, n) => { p.visible = yardOn && t >= T0(12); p.position.x = e180.position.x - 15 + wrap(n * 3 + t * 1.4 * (n % 2 ? 1 : -1), 0, 30); });
    yardTrucks.forEach((tr, i) => { tr.visible = yardOn; tr.position.x = -320 + wrap(i * 40 + t * 7, 0, 120); });

    // ---- tunnel elements (S13 sink, S14 joint)
    elShellMat.opacity = inS(t, 14) ? 0.35 : 1; elShellMat.depthWrite = !inS(t, 14);
    tunEls.forEach((e, i) => {
      let x = elX(i), y = -15.9, z = 0;
      if (i === K13 && xr) {
        const tow = prog(t, T0(13), D(13) * 0.45, ease.inOut), dn = prog(t, T0(13) + D(13) * 0.42, D(13) * 0.55, ease.inOut);
        z = t < T0(14) ? lerp(60, 0, tow) : 0; y = t < T0(14) ? lerp(-4.9, -15.9, dn) : -15.9;
      }
      if (i === K14) {
        const close = prog(t, T0(14) + 0.3, D(14) * 0.35, ease.out), squeeze = prog(t, T0(14) + D(14) * 0.55, D(14) * 0.3, ease.inOut);
        x = elX(i) + lerp(8, 1.0, close) - 0.9 * squeeze;
      }
      e.position.set(x, y, z);
      e.visible = (inS(t, 13) && i <= K13) || (inS(t, 14) && i <= K14) || xr18;
    });
    const e13 = tunEls[K13].position;
    tugs.forEach((g, i) => { g.visible = inS(t, 13); const zz = e13.z + 4; g.position.set(e13.x + (i ? 1 : -1) * 12, -0.4, zz - 34 - i * 4); g.rotation.y = Math.PI / 2;
      towLines[i].visible = g.visible && t < T0(13) + D(13) * 0.45; rodTo(towLines[i], [e13.x + (i ? 1 : -1) * 6, e13.y + 5.6, e13.z - 9], [g.position.x, 0.8, g.position.z + 5]); });
    pontoons.forEach((p, i) => { p.visible = inS(t, 13); p.position.set(e13.x + (i ? 12 : -12), -0.5, e13.z); });
    winch.forEach((w, i) => { const px = e13.x + (i < 2 ? -12 : 12), pz = e13.z + (i % 2 ? 6 : -6); w.visible = inS(t, 13); rodTo(w, [px, e13.y + 5.7, pz], [px, 0.6, pz]); });
    const e14 = tunEls[K14].position, jx = elX(K14) - EL / 2 + 0.15;     // joint face x (west end of the new element)
    gasket.visible = inS(t, 14); gasket.position.set(e14.x - EL / 2 + 0.15 - 0.5, e14.y, 0);
    const squeeze = prog(t, T0(14) + D(14) * 0.55, D(14) * 0.3, ease.inOut);
    gasket.scale.x = lerp(1, 0.35, squeeze); gMat.emissiveIntensity = 0.9 * prog(t, T0(14) + D(14) * 0.82, 0.3);
    const gapW = (e14.x - EL / 2) - (elX(K13 + 0) + EL / 2) + EL * 0 ;
    const pump = prog(t, T0(14) + D(14) * 0.3, D(14) * 0.3, ease.inOut);
    const prevEnd = elX(K14 - 1) + EL / 2 - 0.15;
    gapWater.visible = inS(t, 14) && pump < 0.98; const gw = Math.max(0.2, e14.x - EL / 2 - prevEnd);
    gapWater.scale.set(gw, Math.max(0.02, 1 - pump), 1); gapWater.position.set(prevEnd + gw / 2, e14.y + 0.3 + 5.2 * (1 - pump) / 2, 0);
    arrows.visible = inS(t, 14) && t > T0(14) + D(14) * 0.5; arrows.position.set(e14.x + EL / 2 + 1 + 1.5 * Math.sin(t * 8), e14.y, 0);
    showPop(lblSeal, t, T0(14) + 0.5, T0(14) + D(14) * 0.5);
    showPop(lblShut, t, T0(14) + D(14) * 0.6, T0(15));
    void jx; void gapW;

    // ---- Gus gag (S15)
    const gOn = inS(t, 15);
    gusEl.visible = gOn; const gz = gusZ(t), gy = gusElY(t); gusEl.position.set(GX, gy, gz); gusEl.rotation.y = Math.PI / 2;
    gusTugs.forEach((g, i) => { g.visible = gOn; g.position.set(GX + (i ? 7 : -7), -0.4, gz - EL / 2 - 26); g.rotation.y = -Math.PI / 2;
      gusLines[i].visible = gOn && t < gusSink + 0.4; rodTo(gusLines[i], [GX + (i ? 5 : -5), gy + 5.6, gz - EL / 2 + 1], [g.position.x, 0.8, g.position.z + 5]); });
    let gusOn = false;
    if (gOn) {
      gusOn = true; gus.scale.setScalar(1.6);
      const topY = gy + 5.7, lift = prog(t, gusSink + 0.9, 0.9, ease.out);
      const perch = Math.max(topY, -0.7);
      gus.position.set(GX + 1.5, lift > 0 ? lerp(-0.7, 7, lift) : perch, gz + 12 - lift * 3);
      gus.rotation.set(0, Math.PI * 0.6 + (lift > 0 ? 0.6 : 0), 0);
      gus.userData.flap(t, lift > 0 || Math.sin(t * 2.5) > 0.85);
      myBoat.position.set(gus.position.x - 0.5, gus.position.y + 4.6, gus.position.z); showPop(myBoat, t, gusSink + 1.0, T0(16));
    } else myBoat.visible = false;
    // finale: Gus to the pylon top
    const PT = [PY2, PYH - 0.6, 10.5];
    if (t >= T0(20) - 0.1) {
      gusOn = true; gus.scale.setScalar(2.4); const k = prog(t, T0(20) - 0.1, 1.2, ease.out);
      gus.position.set(PT[0] + lerp(-34, 0, k), PT[1] + lerp(18, 0, k), PT[2] + lerp(-30, 0, k)); gus.rotation.set(0, -2.2 + 0.12 * Math.sin(t * 2) * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    nextB.position.set(PT[0] + 1.5, PT[1] + 4.6, PT[2]); showPop(nextB, t, T0(20) + 0.9, 1e9);

    // ---- hero ship, planes
    hero.position.set(200, 0, heroZ(t)); hero.visible = t < T0(8);
    hero.rotation.z = t > TSTOP && t < TSTOP + 0.8 ? Math.sin((t - TSTOP) * 18) * 0.012 * (1 - (t - TSTOP) / 0.8) : 0;
    if (t < T0(1)) takeoffW(planeA, t, -1.4, 1250); else takeoffW(planeA, t, T0(19) - 1.5, 1300);
    planeA.visible = t < T0(1) + 0.5 || t >= T0(19);
    { const p = appr(t); planeB.position.set(...p); planeB.rotation.set(0, 0, 0.05); planeB.visible = inS(t, 4); }
    { const k = t - T0(18); planeC.position.set(-300 + 60 * k, 70 + 3 * k, -120); planeC.rotation.set(0, 0, 0); planeC.visible = inS(t, 18); }

    // ---- HUD labels (needs this frame's camera)
    if (dir) {
      dir.apply(t); camera.updateMatrixWorld();
      const hs = [[lblF16, at(/^16/, T0(17), T0(17) + 1.2) - 0.25, at(/^magnitude/i, T0(17), T0(17) + 2.2) - 0.15],
        [lblM8, at(/^magnitude/i, T0(17), T0(17) + 2.2) - 0.15, at(/^120/, T0(17), T0(17) + 3.6) - 0.15], [lbl120y, at(/^120/, T0(17), T0(17) + 3.6) - 0.15, T0(18)],
        [lbl55, at(/^55/, T0(18), T0(18) + 2) - 0.15, T0(19)], [lbl67, at(/^6/, T0(18) + 2, T0(18) + 3.5) - 0.1, T0(19)], [lbl2018, at(/^2018/, T0(18), T0(18) + 5.5) - 0.1, T0(19)]];
      hs.forEach(([o, a, b]) => showPop(o, t, a, b));
      hud(lblIsl, 0.62); hud(lblSeal, 0.62); hud(lblShut, 0.62); hud(lblF16, 0.62); hud(lblM8, 0.62); hud(lbl120y, 0.62);
      hud(lbl55, 0.66); hud(lbl67, 0.30); hud(lbl2018, -0.62);
      showPop(title1, t, T0(19) + 0.5, T0(20)); showPop(title2, t, T0(19) + 0.8, T0(20)); showPop(sub, t, T0(19) + 1.3, T0(20));
      hud(title1, 0.80); hud(title2, 0.42); hud(sub, -0.62);
    }
  });

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  const orb = (cf, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => {
    const c = cf(t), k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k);
    return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, k), c[2] + Math.cos(a) * r], look: [c[0], c[1] + ly, c[2]] };
  };
  const front = t => -900 + (t - T0(1) - 0.1) / (D(1) - 0.3) * 1460;
  // S0 hook: whip around a container ship, low over the waves, while a jet climbs out
  dir.follow(0, (t, u) => { const p = ambient[0].s.position, k = ease.inOut(u); return { pos: [p.x + lerp(-55, 52, u), lerp(3, 9, u), p.z - lerp(17, 30, k)], look: [p.x + lerp(-25, 90, k), lerp(6, 12, k), p.z + lerp(0, 10, k)] }; });
  // S1 the naive bridge marches across; chase the build front, low beside the piers
  dir.follow(T0(1), (t, u) => { const x = Math.max(-880, front(t)); return { pos: [x + 12, 15, -40], look: [x - 45, 6, 0] }; });
  // S2 hero ship stops short at the low deck
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(300, 222, u), 9.6, -9.6], look: [lerp(240, 200, u), 9, heroZ(t) + 22] }));
  // S3 ghost towers rise: low near the deck, looking up past the ship
  dir.follow(T0(3), (t, u) => ({ pos: [lerp(30, 150, u), lerp(6, 24, u), lerp(-40, -62, u)], look: [lerp(150, 200, u), lerp(25, 62, u), 0] }));
  // S4 the landing jet flies at the ghost towers
  dir.follow(T0(4), (t, u) => { const p = planeB.position, a = lerp(-2.8, -0.5, u), r = lerp(34, 28, u); return { pos: [p.x + Math.sin(a) * r, p.y + lerp(8, 3, u), p.z + Math.cos(a) * r], look: [p.x + 30, p.y + 2, p.z] }; });
  // S5-S6 low dolly along the deck as the middle dives away
  dir.follow(T0(5), (t, u) => { const x = lerp(-380, -125, u); return { pos: [x, lerp(9.5, 11, u), -10.5], look: [x + 110, lerp(7, 2, u), lerp(-2, 6, u)] }; });
  // S7 fly from island to island along the channel
  dir.follow(T0(7), (t, u) => { const z = heroZ(t), w = clamp((u - 0.42) / 0.58), zh = z + lerp(-62, 45, u);   // along the hull, up over the bow, down toward the east island
    return { pos: [lerp(170, 335, sm((w - 0.25) / 0.75)), lerp(4, 30, sm(w * 2.5)) - 15 * sm((w - 0.6) / 0.4), lerp(zh, -22, sm(w))], look: [lerp(lerp(260, 300, u), 440, sm(w * 1.4)), lerp(3, 0, w), lerp(z + lerp(-20, 40, u), 0, sm(w * 1.4))] }; });
  // S8-S9 the floating crane drops a cylinder; low orbit at the water
  dir.follow(T0(8), orb(t => [HC.x, Math.max(6, heroC.m.position.y + 17), HC.z], 20, 15, 0, -3, -4.6, 1.9, 3, u => 1 - (1 - u) * (1 - u)));
  // S10 rings fill, islands rise
  dir.follow(T0(10), orb(() => [EI.cx - 20, 0, 0], 100, 72, 24, 16, 4.1, 1.9, 0, ease.linear));
  // S11-S12 the casting yard
  dir.follow(T0(11), orb(t => [-280, 2, YZ], 50, 34, 14, 9, 4.2, 1.5, 4, ease.linear));
  // S13 x-ray: tow and sink
  dir.follow(T0(13), orb(() => [elX(K13), -8, 20], 46, 34, 3, 1, 3.0, 1.0, 0, ease.linear));
  // S14 x-ray close-up on the joint
  dir.follow(T0(14), orb(() => [elX(K14) - EL / 2, -13, 0], 26, 19, 5, 2, 2.0, -0.9, 0, ease.linear));
  // S15 Gus rides the element, low at the waves
  dir.follow(T0(15), orb(t => [GX, 1.5 + 7 * prog(t, gusSink + 0.9, 0.9, ease.out), gusZ(t) + 11], 17, 12, 0.5, 2, 0.2, 3.3, 1.5, ease.linear));
  // S16-S17 storm on the cable-stayed span
  dir.follow(T0(16), (t, u) => { const x = lerp(-560, -330, u), sh = inS(t, 16) && t > T0(16) + 0.8 ? 0.8 : 0;
    return { pos: [x + Math.sin(t * 41) * sh, 14 + lerp(0, 16, u) + Math.sin(t * 37) * sh, -42 + Math.cos(t * 29) * sh], look: [x + 50, 26, 0] }; });
  // S18 run the whole route, tunnel glowing under the water
  dir.follow(T0(18), (t, u) => { const x = lerp(-520, 520, u); return { pos: [x, lerp(50, 70, u), -110], look: [x + 80, -6, 0] }; });
  // S19 golden hero around the east island portal + bridge
  dir.follow(T0(19), orb(() => [410, 0, 0], 95, 62, 22, 14, 4.0, 2.0, 6, ease.linear));
  // S20 Gus lands on the pylon top
  dir.follow(T0(20), orb(() => [PY2, PYH, 10.5], 20, 12, 5, 2, 4.6, 2.9, 1, ease.linear));

  dir.punch([T0(2), T0(5), at(/^22/, T0(9)), at(/^120/, T0(10)), at(/^33/, T0(12)), at(/^180/, T0(12)), gusSink + 1.0, at(/^16/, T0(17)), at(/^55/, T0(18)), at(/^2018/, T0(18)), T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(7) + 1.8, at(/^22/, T0(9), T0(9) + 2) - 0.15, T0(10) + 0.15, T0(12) + 0.2, T0(14) + 0.5, gusSink + 1.0, T0(19) + 0.5, T0(20) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: TSTOP, type: 'thud' }, { t: T0(9) + D(9) - 0.3, type: 'thud' }, { t: T0(4) + D(4) * 0.55, type: 'ding' }, { t: T0(14) + D(14) * 0.82, type: 'ding' }, { t: T0(13) + D(13) * 0.95, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`hzmb: ${spans.length} spans, ${cyls.length} cylinders, ${NEL} elements`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
