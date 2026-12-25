// Munich Olympic Park cable-net roof: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { makeChain, netLines, skin, panels, tube, unitRod, setRod } from './lib.js';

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
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  scene.add(camera);

  // ---------------- materials ----------------
  const M = {
    steel: kit.mat(0x9aa3ab, { metalness: 0.35, roughness: 0.5 }),
    mast: kit.mat(0xb7bec4, { metalness: 0.3, roughness: 0.45 }),
    cable: kit.mat(0x41464d, { roughness: 0.5 }),
    edge: kit.mat(0x3a3f47, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0 }),
    anchor: kit.mat(0xa9a397),
    skinM: new THREE.MeshStandardMaterial({ color: 0x9fb4c4, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6 }),
    panel: new THREE.MeshStandardMaterial({ color: 0xcfe9f7, transparent: true, opacity: 0.62, side: THREE.DoubleSide, roughness: 0.12, metalness: 0.25, emissive: 0x5d8fb0, emissiveIntensity: 0.12, depthWrite: false }),
    shell: kit.mat(0x7f7b74, { unique: true, side: THREE.DoubleSide }),
    film: new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, roughness: 0.05, metalness: 0.3, emissive: 0xff88cc, emissiveIntensity: 0.6, depthWrite: false }),
    film2: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false }),
  };
  M.shell.side = THREE.DoubleSide;

  // ---------------- park ground, lake, hills, city ----------------
  kit.plane(scene, [3000, 3000], P.grass, [0, -0.05, 0]);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 48), kit.mat(P.water, { roughness: 0.3, metalness: 0.1 }));
  lake.rotation.x = -Math.PI / 2; lake.scale.set(170, 45, 1); lake.position.set(-20, 0.04, 190); lake.receiveShadow = true; scene.add(lake);
  for (const [x, z, r, h] of [[-90, 300, 75, 0.42], [40, 320, 90, 0.36], [170, 290, 60, 0.3], [-230, 250, 60, 0.3]]) {
    const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), kit.mat(0x8fc46c)); hill.scale.y = h; hill.position.set(x, -4, z); hill.receiveShadow = hill.castShadow = true; scene.add(hill);
  }
  kit.city(scene, [-460, -640, 460, -250], { seed: 72, minH: 10, maxH: 55, cell: 26, fill: 0.75 });
  kit.box(scene, [900, 0.2, 16], 0x8d939a, [0, 0, -215]);                          // ring road
  for (let x = -440; x < 440; x += 14) kit.box(scene, [6, 0.22, 0.4], 0xf4f1ea, [x, 0, -215]);
  const cars = [];
  for (let n = 0; n < 22; n++) { const dirn = n % 2 ? 1 : -1; cars.push({ c: kit.car(scene, [0, 0.1, -215 + dirn * 3.6], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI), v: dirn * (11 + (n % 5)), x0: n * 41 }); }
  on(t => cars.forEach(c => { c.c.position.x = -440 + ((((c.x0 + c.v * t) % 880) + 880) % 880); }));
  // Olympic tower (context landmark)
  const tw = new THREE.Group(); tw.position.set(95, 0, -175); scene.add(tw);
  kit.box(tw, [8, 150, 8], 0xd9d4cb, [0, 0, 0]);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(13, 10, 10, 20), kit.mat(0xe9e5dc)); pod.position.y = 128; pod.castShadow = true; tw.add(pod);
  kit.rod(tw, [0, 150, 0], [0, 185, 0], 0.8, 0xc9473b);
  const rT = rng(9);
  for (let i = 0; i < 130; i++) {
    const a = rT() * Math.PI * 2, r = 150 + rT() * 160, x = Math.cos(a) * r * 1.4, z = Math.sin(a) * r;
    if (z > 135 && z < 245 && Math.abs(x + 20) < 190) continue;
    if (z < -200 && z > -232) continue;
    kit.tree(scene, [x, 0, z], 1.6 + rT() * 1.6);
  }

  // ---------------- the stadium bowl ----------------
  const AX = 58, AZ = 38;                         // inner edge of the stands (ellipse radii)
  const ell = (th, d, y = 0) => V3(Math.cos(th) * (AX + d), y, Math.sin(th) * (AZ + d));
  const disc = (rx, rz, y, color) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 64), kit.mat(color)); m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
  disc(AX + 1, AZ + 1, 0.05, 0xc0634a);           // running track
  disc(AX - 9, AZ - 9, 0.09, 0x7fbf5a);           // infield
  for (let k = 1; k < 6; k++) { const l = disc(AX - k * 1.6, AZ - k * 1.6, 0.07 + k * 0.001, 0xc0634a); l.scale.multiplyScalar(1); }
  kit.box(scene, [60, 0.05, 36], 0x8fd06a, [0, 0.1, 0]);
  const NSEG = 84, TIERS = [[2, 14, 3], [14, 27, 6.5], [27, 41, 10]];
  const tierBoxes = [], seatTops = [], fans = [];
  const r = rng(1972);
  for (let s = 0; s < NSEG; s++) {
    const th = (s + 0.5) / NSEG * Math.PI * 2;
    const dx = -(AX) * Math.sin(th), dz = AZ * Math.cos(th), rot = -Math.atan2(dz, dx);
    TIERS.forEach(([d0, d1, h], k) => {
      const dm = (d0 + d1) / 2, p = ell(th, dm), len = Math.hypot((AX + dm) * Math.sin(th), (AZ + dm) * Math.cos(th)) * (Math.PI * 2 / NSEG) * 1.06;
      tierBoxes.push({ p: [p.x, h / 2, p.z], s: [len, h, d1 - d0], r: rot });
      seatTops.push({ p: [p.x, h + 0.1, p.z], s: [len * 0.98, 0.3, (d1 - d0) * 0.9], r: rot, c: [0x7fb7d9, 0x86c26a, 0x5fa3c9][k] });
      for (let q = 0; q < 4; q++) { const pp = ell(th + (r() - 0.5) * (Math.PI * 2 / NSEG), d0 + 1 + r() * (d1 - d0 - 2)); fans.push([pp.x, h + 0.25, pp.z]); }
    });
  }
  const inst = (geo, material, list, color) => {
    const m = new THREE.InstancedMesh(geo, material, list.length), d = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (o.c != null) m.setColorAt(i, c.set(o.c)); });
    m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  };
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  inst(unitBox, kit.mat(0xd9d4cb), tierBoxes);
  inst(unitBox, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), seatTops);
  // spectators: instanced bodies + heads with varied shirt colours
  const fanCols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47, 0xff9f43];
  const bodyGeo = new THREE.CylinderGeometry(0.28, 0.36, 1.2, 6); bodyGeo.translate(0, 0.6, 0);
  const headGeo = new THREE.SphereGeometry(0.26, 8, 6); headGeo.translate(0, 1.45, 0);
  const fanList = fans.map((p, i) => ({ p, c: fanCols[i % fanCols.length], s: [1.15, 1.15, 1.15] }));
  const fanBodies = inst(bodyGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), fanList);
  const fanHeads = inst(headGeo, kit.mat(0x2a2522), fanList.map(f => ({ p: f.p, s: f.s })));
  // the crowd bobs (cheering): animate a subset of instances
  const _o = new THREE.Object3D();
  on(t => {
    const cheer = t < T0(1) ? 1 : t > T0(16) ? 1 : 0.3;
    for (let i = 0; i < fanList.length; i += 3) {
      const p = fanList[i].p; _o.position.set(p[0], p[1] + Math.max(0, Math.sin(t * 8 + i * 0.7)) * 0.45 * cheer, p[2]); _o.scale.setScalar(1.15); _o.updateMatrix();
      fanBodies.setMatrixAt(i, _o.matrix); fanHeads.setMatrixAt(i, _o.matrix);
    }
    fanBodies.instanceMatrix.needsUpdate = true; fanHeads.instanceMatrix.needsUpdate = true;
  });
  // runners on the track
  const runners = [];
  for (let n = 0; n < 8; n++) runners.push({ p: kit.person(scene, [0, 0, 0], 1.25), lane: n, ph: (n % 3) * 0.035 + Math.floor(n / 3) * 0.02 });
  const runPos = (n, t) => { const ru = runners[n]; const ph = 1.95 - 0.165 * t + ru.ph; return [ph, ell(ph, -1.6 - ru.lane * 1.15, 0.1)]; };
  on(t => runners.forEach((ru, n) => {
    const [ph, p] = runPos(n, t); ru.p.position.copy(p); ru.p.position.y = 0.1 + Math.abs(Math.sin(t * 11 + n)) * 0.3;
    ru.p.rotation.z = 0.12; ru.p.rotation.y = -Math.atan2(-AZ * Math.cos(ph), AX * Math.sin(ph));
  }));
  // flags on the east rim
  const flags = [];
  for (let n = 0; n < 18; n++) {
    const th = -0.9 + n * 0.1, p = ell(th, 44);
    kit.rod(scene, [p.x, 0, p.z], [p.x, 16, p.z], 0.18, 0xe9e5dc);
    const f = new THREE.Group(); f.position.set(p.x, 14.2, p.z); scene.add(f);
    const cloth = kit.box(f, [3.4, 2.2, 0.12], [0x7fb7d9, 0x86c26a, 0xf2c14e, 0xff9f43, 0xffffff][n % 5], [1.75, -1.1, 0]);
    flags.push({ f, cloth, n });
  }
  on(t => flags.forEach(({ f, n }) => { f.rotation.y = 0.6 + Math.sin(t * 3.2 + n) * 0.5; }));
  // walking visitors around the bowl
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1.15), a0: r() * Math.PI * 2, d: 48 + r() * 10, v: (r() < 0.5 ? -1 : 1) * (0.012 + r() * 0.01) });
  on(t => walkers.forEach((w, n) => { const a = w.a0 + w.v * t; const p = ell(a, w.d); w.p.position.set(p.x, Math.abs(Math.sin(t * 7 + n)) * 0.12, p.z); w.p.visible = Math.cos(a) > -0.2 || t < T0(4); }));

  // ---------------- arena + pool (under the second roof) ----------------
  const X2 = 150, Z2a = -38, Z2b = -122;
  kit.box(scene, [74, 9, 34], 0xe3ddd0, [X2 + 40, 0, -80]);                      // Olympic hall
  kit.box(scene, [75, 2.2, 35], 0x6d8ea8, [X2 + 40, 4, -80], { roughness: 0.3 });
  kit.box(scene, [30, 6, 30], 0xe3ddd0, [X2 + 100, 0, -80]);                     // swimming hall
  kit.box(scene, [22, 0.4, 14], P.water, [X2 + 100, 6, -80], { roughness: 0.3 });
  kit.crowd(scene, 40, [X2 + 5, -40, X2 + 115, -30], 0, 4);

  // ---------------- the roofs: two chains of saddle patches ----------------
  const TH0 = 110 * Math.PI / 180, TH1 = 250 * Math.PI / 180, DIN = 2, DOUT = 62;
  const c1 = makeChain({ N: 6, plan: (U, v) => { const p = ell(lerp(TH0, TH1, U / 6), lerp(DIN, DOUT, v)); return [p.x, p.z]; },
    hIn: j => (j % 2 ? 20 : 34), hOut: j => (j % 2 ? 30 : 6), fIn: 26, fOut: 15 });
  const c2 = makeChain({ N: 4, plan: (U, v) => [X2 - 10 + U * 32, lerp(Z2a, Z2b, v)],
    hIn: j => (j % 2 ? 17 : 30), hOut: j => (j % 2 ? 28 : 8), fIn: 24, fOut: 14 });
  const chains = [c1, c2];
  const roof1 = new THREE.Group(), roof2 = new THREE.Group(); scene.add(roof1, roof2);
  const net1 = netLines(roof1, c1, { LU: 9, NV: 10 }), net2 = netLines(roof2, c2, { LU: 9, NV: 10 });
  const sk1 = skin(roof1, c1, M.skinM), sk2 = skin(roof2, c2, M.skinM);
  net2.userData.update((U, v) => c2.p(U, v)); sk2.userData.update((U, v) => c2.p(U, v));
  const pan1 = panels(roof1, c1, M.panel, { order: (U, v) => U + v * 0.8 });
  const pan2 = panels(roof2, c2, M.panel, { order: (U, v) => U + v * 0.8 });
  // masts: one per high corner. chain 1: inner high = even j, outer high = odd j
  const masts = [];
  const mkMast = (base, top, corner, back) => {
    const m = { base, top, corner, back, rod: unitRod(scene, 1.15, M.mast, 0.6), sus: unitRod(scene, 0.32, M.cable), bk: unitRod(scene, 0.3, M.cable) };
    m.foot = kit.box(scene, [5, 1.2, 5], 0xa9a397, [base.x, 0, base.z]); masts.push(m); return m;
  };
  for (let j = 0; j <= 6; j++) {
    const th = lerp(TH0, TH1, j / 6);
    const b = ell(th, 96), tp = ell(th, 84, 66), bk = ell(th, 122);
    mkMast(b, tp, { ch: c1, U: j, v: j % 2 ? 1 : 0 }, bk).chain = 1;
  }
  for (let j = 0; j <= 4; j++) {
    const x = X2 - 10 + j * 32, front = j % 2 === 0;
    const b = V3(x, 0, front ? -2 : -160), tp = V3(x, 58, front ? -10 : -150), bk = V3(x, 0, front ? 22 : -182);
    mkMast(b, tp, { ch: c2, U: j, v: front ? 0 : 1 }, bk).chain = 2;
  }
  // edge cables (final saddle shape) + anchors at low outer corners
  const edges = [];
  for (const ch of chains) {
    const grp = ch === c1 ? roof1 : roof2, n = 48;
    const line = (f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    edges.push(tube(grp, line(s => ch.p(s * ch.N * 0.9999, 0)), 0.7, M.edge));
    edges.push(tube(grp, line(s => ch.p(s * ch.N * 0.9999, 1)), 0.7, M.edge));
    edges.push(tube(grp, line(s => ch.p(0, s)), 0.55, M.edge));
    edges.push(tube(grp, line(s => ch.p(ch.N - 1e-4, s)), 0.55, M.edge));
  }
  const anchors = [];
  for (let j = 0; j <= 6; j += 2) { const th = lerp(TH0, TH1, j / 6), cp = c1.p(Math.min(j, 5.9999), 1), g = ell(th, 74); anchors.push({ corner: cp, pos: g, chain: 1 }); }
  for (let j = 0; j <= 4; j += 2) { const cp = c2.p(Math.min(j, 3.9999), 1); anchors.push({ corner: cp, pos: V3(cp.x, 0, Z2b - 14), chain: 2 }); }
  anchors.forEach(a => {
    a.block = new THREE.Group(); scene.add(a.block);
    kit.box(a.block, [7, 2.6, 7], 0xa9a397, [0, -0.6, 0]); kit.box(a.block, [2.4, 1.4, 2.4], 0x6c7177, [0, 2.0, 0]);
    a.block.position.copy(a.pos);
    a.tie = unitRod(scene, 0.45, M.edge);
  });
  // saddle arrows (S8)
  const arrows = [];
  const arrowMat = { up: kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.3 }), dn: kit.mat(0x2f7fe8, { emissive: 0x2f7fe8, emissiveIntensity: 0.3 }) };
  for (let j = 0; j <= 6; j++) for (const v of [0, 1]) {
    const high = (v === 0) === (j % 2 === 0);
    const g = new THREE.Group(); scene.add(g);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 8, 8), high ? arrowMat.up : arrowMat.dn); shaft.position.y = high ? 4 : -4;
    const head = new THREE.Mesh(new THREE.ConeGeometry(2, 4, 10), high ? arrowMat.up : arrowMat.dn); head.position.y = high ? 10 : -10; if (!high) head.rotation.z = Math.PI;
    g.add(shaft, head); g.userData = { j, v, high }; g.visible = false; arrows.push(g);
  }

  // ---------------- the naive version: a heavy concrete shell ----------------
  const shell = new THREE.Group(); scene.add(shell);
  const shellTop = (U, v) => { const p = ell(lerp(TH0 - 0.04, TH1 + 0.04, U / 6), lerp(-3, DOUT - 14, v)); return V3(p.x, 22 + 8 * Math.sin(Math.PI * clamp(v)), p.z); };
  const sTop = skin(shell, { N: 6 }, M.shell, { RU: 6, RV: 10 }); sTop.userData.update(shellTop);
  const sBot = skin(shell, { N: 6 }, M.shell, { RU: 6, RV: 10 }); sBot.userData.update((U, v) => shellTop(U, v).add(V3(0, -5, 0)));
  const sFront = skin(shell, { N: 6 }, M.shell, { RU: 6, RV: 1 }); sFront.userData.update((U, v) => shellTop(U, 0).add(V3(0, -5 * v, 0)));
  for (let U = 0; U <= 6; U += 0.75) { const p = shellTop(U, 1); kit.box(shell, [4, p.y, 4], 0x7d7a74, [p.x, 0, p.z]); }
  shell.visible = false;

  // ---------------- wind streaks (S6) ----------------
  const streaks = [];
  for (let n = 0; n < 40; n++) { const s = kit.box(scene, [14, 0.25, 0.25], 0xffffff, [0, 0, 0], { unique: true, transparent: true, opacity: 0.7 }); s.castShadow = false; s.visible = false; streaks.push({ s, y: 18 + r() * 26, z: -70 + r() * 140, x0: r() * 200, v: 45 + r() * 25 }); }

  // ---------------- football pitches (S18 scale comparison) ----------------
  const pitches = [];
  for (let n = 0; n < 10; n++) {
    const g = new THREE.Group(); g.position.set(-20 + (n % 5) * 28, 0, 74 + Math.floor(n / 5) * 21); scene.add(g);
    kit.box(g, [26, 0.3, 17], 0x5fb54a, [0, 0, 0]);
    kit.box(g, [26, 0.36, 0.4], 0xffffff, [0, 0, 8.3]); kit.box(g, [26, 0.36, 0.4], 0xffffff, [0, 0, -8.3]);
    kit.box(g, [0.4, 0.36, 17], 0xffffff, [0, 0, 0]); kit.box(g, [0.4, 0.36, 17], 0xffffff, [12.8, 0, 0]); kit.box(g, [0.4, 0.36, 17], 0xffffff, [-12.8, 0, 0]);
    g.visible = false; pitches.push(g);
  }

  // ---------------- the workshop (studio) ----------------
  const SX = 0, SZ = 720, studio = new THREE.Group(); studio.position.set(SX, 0, SZ); scene.add(studio);
  kit.box(studio, [70, 0.4, 44], 0xdcd6cb, [0, -0.4, 0]);
  kit.box(studio, [70, 14, 0.6], 0xf2efe8, [0, 0, -22]);
  for (let x = -30; x <= 30; x += 10) kit.box(studio, [6, 5, 0.7], 0x8fb8d6, [x, 5, -21.9], { roughness: 0.3 });
  for (let x = -34; x <= 34; x += 1.5) kit.box(studio, [0.05, 0.02, 44], 0xb9b2a6, [x, 0, 0]);
  for (let z = -21; z <= 21; z += 1.5) kit.box(studio, [70, 0.02, 0.05], 0xb9b2a6, [0, 0, z]);
  // drafting table (S9)
  const DT = V3(-14, 0, 0);
  const dtab = new THREE.Group(); dtab.position.copy(DT); studio.add(dtab);
  for (const [x, z] of [[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]]) kit.box(dtab, [0.12, 1.0, 0.12], 0x6b5a48, [x, 0, z]);
  const board = kit.box(dtab, [2.6, 0.08, 1.8], 0xf4f1ea, [0, 1.05, 0]); board.rotation.x = 0.35;
  kit.person(dtab, [0, 0, -1.5], 1); kit.person(dtab, [-1.9, 0, -0.6], 1);
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.7, 10, 1, true), kit.mat(0x5d6470, { side: THREE.DoubleSide })); bin.position.set(DT.x + 2.2, 0.35, 1.6); studio.add(bin);
  const sheets = [];
  for (let n = 0; n < 16; n++) { const s = kit.box(studio, [0.5, 0.02, 0.7], 0xffffff, [0, 0, 0]); s.castShadow = true; sheets.push(s); }
  const balls = [];
  for (let n = 0; n < 6; n++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), kit.mat(0xffffff)); studio.add(b); balls.push(b); }
  // soap tub (S10-S11)
  const TB = V3(0, 0, 0);
  const tub = new THREE.Group(); tub.position.copy(TB); studio.add(tub);
  kit.box(tub, [3.6, 0.9, 0.12], 0x7d8a96, [0, 0, 1.3]); kit.box(tub, [3.6, 0.9, 0.12], 0x7d8a96, [0, 0, -1.3]);
  kit.box(tub, [0.12, 0.9, 2.7], 0x7d8a96, [1.8, 0, 0]); kit.box(tub, [0.12, 0.9, 2.7], 0x7d8a96, [-1.8, 0, 0]);
  kit.box(tub, [3.6, 0.1, 2.7], 0x7d8a96, [0, 0, 0]);
  const soapW = kit.box(tub, [3.5, 0.05, 2.6], 0x9fd3ea, [0, 0.78, 0], { unique: true, roughness: 0.1, emissive: 0x6fb3d2, emissiveIntensity: 0.15 });
  for (const [x, z] of [[-2.6, 0.6], [2.7, -0.4]]) kit.person(tub, [x, 0, z], 1);
  // wire frame: a hypar has straight edges; corners alternate up/down
  const FS = 1.1, FH = 0.38, fc = [V3(-FS, FH, -FS), V3(FS, -FH, -FS), V3(FS, FH, FS), V3(-FS, -FH, FS)];
  const frame = new THREE.Group(); studio.add(frame);
  for (let i = 0; i < 4; i++) kit.rod(frame, fc[i].toArray(), fc[(i + 1) % 4].toArray(), 0.035, 0x30343a);
  kit.rod(frame, [-FS, FH, -FS], [-0.2, 1.9, -0.2], 0.03, 0x30343a); kit.rod(frame, [FS, FH, FS], [0.2, 1.9, 0.2], 0.03, 0x30343a);
  kit.rod(frame, [-0.2, 1.9, -0.2], [0.2, 1.9, 0.2], 0.05, 0x8a6a4a);
  const filmGeo = new THREE.PlaneGeometry(2 * FS, 2 * FS, 12, 12); filmGeo.rotateX(-Math.PI / 2);
  { const p = filmGeo.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + FS) / (2 * FS), w = (p.getZ(i) + FS) / (2 * FS); p.setY(i, (1 - u) * (1 - w) * FH + u * (1 - w) * -FH + u * w * FH + (1 - u) * w * -FH); } filmGeo.computeVertexNormals(); filmGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3), 3)); }
  const film = new THREE.Mesh(filmGeo, M.film2); frame.add(film);
  const bubbles = [];
  for (let n = 0; n < 14; n++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.08 + (n % 4) * 0.03, 10, 8), M.film); studio.add(b); bubbles.push({ b, x: (r() - 0.5) * 3, z: (r() - 0.5) * 2.2, ph: r() * 3, v: 0.4 + r() * 0.4 }); }
  // wire measuring model + photo camera + computer (S12-S13)
  const MT = V3(14, 0, 0);
  const mtab = new THREE.Group(); mtab.position.copy(MT); studio.add(mtab);
  kit.box(mtab, [6.4, 0.9, 4.4], 0x8a6a4a, [0, 0, 0]);
  kit.box(mtab, [6.2, 0.06, 4.2], 0xf4f1ea, [0, 0.9, 0]);
  const MS = 0.016, mc = new THREE.Vector3(100, 0, 0);       // model scale + centring
  const mini = new THREE.Group(); mini.position.set(0.2, 0.95, -0.1); mini.scale.setScalar(MS); mtab.add(mini);
  const miniInner = new THREE.Group(); miniInner.position.set(mc.x, 0, 0); mini.add(miniInner);
  const mnet = netLines(miniInner, c1, { LU: 5, NV: 8, color: 0x30343a }); mnet.userData.update((U, v) => c1.p(U, v));
  masts.filter(m => m.chain === 1).forEach(m => { kit.rod(miniInner, m.base.toArray(), m.top.toArray(), 1.4, 0x9aa3ab); kit.rod(miniInner, m.top.toArray(), m.corner.ch.p(Math.min(m.corner.U, 5.9999), m.corner.v).toArray(), 0.5, 0x30343a); });
  const dotList = [];
  for (let U = 0; U <= 6; U += 0.5) for (let v = 0; v <= 1; v += 0.25) dotList.push(c1.p(Math.min(U, 5.9999), v));
  const dotMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(3, 8, 6), kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.6 }), dotList.length); miniInner.add(dotMesh);
  const tri = new THREE.Group(); tri.position.set(MT.x - 1.5, 0, MT.z + 3.6); studio.add(tri);
  for (const a of [0, 2.1, 4.2]) kit.rod(tri, [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [0, 1.6, 0], 0.03, 0x30343a);
  const camBody = kit.box(tri, [0.5, 0.36, 0.36], 0x30343a, [0, 1.6, 0]);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0 })); flash.position.set(0.05, 2.0, -0.1); tri.add(flash);
  tri.rotation.y = 0.35;
  const comp = new THREE.Group(); comp.position.set(MT.x + 6.5, 0, MT.z - 3.2); studio.add(comp);
  const reels = [], lamps = [];
  for (let n = 0; n < 4; n++) {
    const x = (n - 1.5) * 1.5;
    kit.box(comp, [1.35, 2.4, 0.8], 0xc9cdd1, [x, 0, 0]);
    for (const y of [1.75, 1.05]) {
      const rl = new THREE.Group(); rl.position.set(x, y, 0.42); comp.add(rl);
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16), kit.mat(0x30343a)); disk.rotation.x = Math.PI / 2; rl.add(disk);
      const sp = kit.box(rl, [0.5, 0.06, 0.06], 0xdfe3e6, [0, 0, 0.03], { center: true }); reels.push(rl);
    }
    for (let q = 0; q < 6; q++) lamps.push(kit.box(comp, [0.12, 0.12, 0.05], 0xffc94a, [x - 0.35 + (q % 3) * 0.35, 0.35 + Math.floor(q / 3) * 0.2, 0.42], { unique: true, emissive: 0xffa400, emissiveIntensity: 0 }));
  }
  const printout = kit.box(comp, [0.6, 0.02, 1], 0xffffff, [-3.2, 0.9, 0.9]); kit.box(comp, [0.9, 0.9, 0.7], 0xc9cdd1, [-3.2, 0, 0.2]);
  const team = [[-2.2, 2.6], [0.4, 2.8], [2.6, 2.4], [-3.6, 0.4], [3.6, -0.6]].map(([x, z]) => kit.person(mtab, [x, 0, z], 1));
  team.forEach(p => (p.visible = false));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.4); gus.visible = false;
  const GU = 2.25, gusPath = v => c1.p(GU, v).add(V3(0, 0.7, 0));
  const gMast = masts[0];        // outro perch (south end of the stadium roof)

  // ---------------- HUD labels + bubbles (screen rows above/below the caption band) ----------------
  const huds = [];
  const HUD = (text, fy, h, t0, t1, o = {}) => {
    const s = o.bubble ? kit.bubble(camera, text, [0, 0, -10], h) : kit.label(camera, text, [0, 0, -10], h, o);
    s.visible = false; huds.push({ s, fy, fx: o.fx || 0, t0, t1, base: s.scale.clone(), bubble: !!o.bubble });
    if (t0 != null) sfx.push({ t: t0, type: 'pop' });
    return s;
  };
  HUD('MUNICH 1972', 0.15, 1.15, T0(0) + 0.5, T0(1));
  HUD('HEAVY CONCRETE', 0.83, 0.8, T0(1) + 1.6, T0(2));
  HUD('So dark…', 0.36, 0.75, T0(3) + 0.9, T0(4), { bubble: true, fx: -0.62 });
  HUD('Where\u2019s the park?', 0.24, 0.75, T0(3) + 2.0, T0(4), { bubble: true, fx: 0.02 });
  HUD('80 m', 0.17, 1.3, (at(/^80/, T0(5)) ?? T0(5) + 1.2), T0(6));
  HUD('SAGS', 0.17, 1.1, T0(6) + 0.9, T0(7));
  HUD('FLAPS', 0.83, 1.1, T0(6) + 1.9, T0(7));
  HUD('SADDLE = TAUT', 0.16, 1.0, T0(8) + 1.8, T0(9));
  HUD('?', 0.2, 2.2, T0(9) + 0.7, T0(10));
  HUD('SOAP FILM', 0.16, 1.0, T0(11) + 2.2, T0(12));
  HUD('WIRE MODEL', 0.15, 0.9, T0(12) + 0.4, T0(13));
  HUD('EARLY COMPUTERS', 0.83, 0.8, T0(12) + 3.2, T0(13));
  HUD('BEHNISCH & PARTNER', 0.13, 0.72, T0(13) + 0.6, T0(14));
  HUD('FREI OTTO', 0.235, 0.72, T0(13) + 1.9, T0(14));
  HUD('LEONHARDT + ANDR\u00c4', 0.84, 0.72, T0(13) + 3.0, T0(14));
  HUD('EDGE CABLES', 0.16, 0.95, T0(15) + 0.3, T0(16));
  HUD('ANCHORS', 0.83, 0.95, T0(15) + 2.4, T0(16));
  HUD('\u2248 8,000 PANELS', 0.16, 0.95, (at(/^8/, T0(16)) ?? T0(16) + 1.2), T0(17));
  HUD('\u2248 3 \u00d7 3 m', 0.83, 0.95, (at(/^three/i, T0(16)) ?? T0(16) + 3.6), T0(17));
  HUD('Wheee!', 0.3, 0.8, T0(17) + 1.6, T0(17) + 3.4, { bubble: true, fx: -0.25 });
  HUD('Meant that.', 0.3, 0.8, T0(17) + 3.4, T0(18), { bubble: true, fx: -0.3 });
  HUD('\u2248 75,000 m\u00b2', 0.16, 1.2, (at(/^75/, T0(18)) ?? T0(18) + 4), T0(19));
  HUD('> 10 FOOTBALL PITCHES', 0.83, 0.75, (at(/^10$|^ten$/i, T0(18)) ?? T0(18) + 6.5), T0(19));
  HUD('OLYMPIC ROOF', 0.14, 1.25, T0(19) + 0.6, 1e9);
  HUD('Munich \u00b7 1972', 0.84, 0.75, T0(19) + 1.1, 1e9, { weight: 700 });
  HUD('Next?', 0.3, 0.85, T0(20) + 0.9, 1e9, { bubble: true, fx: 0.1 });

  let gusSide = null;
  const getGusSide = () => {
    if (gusSide == null) {
      scene.updateMatrixWorld(true);
      const occ = []; masts.forEach(m => occ.push(m.rod, m.sus, m.bk)); edges.forEach(e => occ.push(e));
      const tests = [0.12, 0.5, 0.88].map(vv => gusPath(vv));
      gusSide = [0.4, 1.2, -0.4, 2.0, -1.2, 2.8, 3.6, 4.4, 5.2].find(a => tests.every(g => [0, 0.5, 1].every(uu => {
        const o = V3(lerp(12, 9, uu), lerp(10, 7, uu), lerp(9, 11, uu)).applyAxisAngle(V3(0, 1, 0), a - uu * 0.5);
        return kit.isClear(occ, g.clone().add(o).toArray(), g.clone().add(V3(0, 1, 0)).toArray(), 0.5); }))) ?? 0.4;
      console.error('gus side', gusSide);
    }
    return gusSide;
  };
  // ---------------- timeline ----------------
  const morph = t => prog(t, T0(7) + 0.15, 2.6, ease.inOut);
  const netOn = T0(5) + 1.9;
  let lastNetKey = '';
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S1-S4 concrete shell: drops in, sits, then is thrown away
    shell.visible = t >= T0(1) && t < T0(5);
    if (shell.visible) {
      const drop = prog(t, T0(1) + 0.3, 1.1, ease.in);
      const fly = prog(t, T0(4) + 0.5, 1.8, ease.in);
      shell.position.set(-fly * 160, (1 - drop) * 70 + fly * 140, -fly * 40);
      shell.rotation.z = fly * 0.6;
      shell.position.y += t > T0(1) + 1.4 && t < T0(1) + 1.8 ? Math.sin((t - T0(1) - 1.4) * 40) * 0.6 : 0;
    }

    // S5 masts rise, cables reach out, net drops in
    const k = morph(t), flap = t < T0(8) + 1 ? 1 - k : 0;
    masts.forEach((m, i) => {
      const t0 = m.chain === 1 ? T0(5) + 0.1 + i * 0.12 : T0(14) - 0.2 + (i - 7) * 0.08;
      const g = prog(t, t0, 1.0, ease.out);
      m.rod.visible = m.foot.visible = t >= t0; if (!m.rod.visible) { m.sus.visible = m.bk.visible = false; return; }
      setRod(m.rod, m.base, m.top, g);
      const kk = m.chain === 1 ? k : 1, fl = m.chain === 1 ? flap : 0;
      const cp = m.corner.ch.p(Math.min(m.corner.U, m.corner.ch.N - 1e-4), m.corner.v, kk, t, fl);
      const dropY = m.chain === 1 ? (1 - prog(t, netOn, 1.2, ease.out)) * 20 : (1 - prog(t, T0(14) + 0.3, 0.8, ease.out)) * 20;
      cp.y += dropY;
      setRod(m.sus, m.top, cp, prog(t, t0 + 1.0, 0.8));
      setRod(m.bk, m.top, m.back, prog(t, t0 + 0.9, 0.6));
    });
    roof1.visible = t >= netOn;
    roof1.position.y = (1 - prog(t, netOn, 1.2, ease.out)) * 20;
    const key = k >= 1 ? 'final' : `${t}`;
    if (roof1.visible && key !== lastNetKey) {
      lastNetKey = key;
      const f = (U, v) => c1.p(Math.min(U, 5.9999), v, k, t, flap);
      net1.userData.update(f); sk1.userData.update(f);
    }
    roof2.visible = t >= T0(14) + 0.3;
    roof2.position.y = (1 - prog(t, T0(14) + 0.3, 0.8, ease.out)) * 20;
    edges.forEach((e, i) => { e.visible = (i < 4 ? t >= T0(8) + 2.6 : t >= T0(14) + 1.0); });
    const glow = t >= T0(15) && t < T0(16) + 0.3 ? 0.4 + 0.6 * Math.max(0, Math.sin((t - T0(15)) * 5)) : 0;
    M.edge.emissiveIntensity = glow * 1.4;

    // anchors drop in during S15 (stadium) / appear with roof 2
    anchors.forEach((a, i) => {
      const ta = a.chain === 1 ? T0(15) + 1.6 + i * 0.25 : T0(15) + 2.4 + i * 0.2;
      const show = t >= ta || t >= T0(16);
      a.block.visible = show; a.block.position.y = (1 - prog(t, ta, 0.45, ease.in)) * 30;
      setRod(a.tie, a.pos.clone().add(V3(0, 2.6 + a.block.position.y, 0)), a.corner, show ? prog(t, ta + 0.45, 0.5) : 0);
    });

    // S8 saddle arrows
    arrows.forEach(g => {
      g.visible = t >= T0(8) + 0.3 && t < T0(9);
      if (!g.visible) return;
      const p = c1.p(Math.min(g.userData.j, 5.9999), g.userData.v, k, t, 0); const bob = Math.sin(t * 6 + g.userData.j) * 1.2;
      g.position.set(p.x, p.y + (g.userData.high ? 1.5 + bob : -1.5 - bob), p.z);
      kit.popScale(g, prog(t, T0(8) + 0.3 + g.userData.j * 0.08, 0.4, ease.back));
    });

    // S6 wind streaks
    streaks.forEach(s => { s.s.visible = t >= T0(6) && t < T0(8); if (!s.s.visible) return; s.s.position.set(-200 + ((s.x0 + s.v * t) % 200), s.y, s.z); });

    // panels: S16 (stadium first, then the halls)
    pan1.userData.reveal(prog(t, T0(16) + 0.2, D(16) * 0.75, ease.inOut));
    pan2.userData.reveal(prog(t, T0(16) + D(16) * 0.45, D(16) * 0.5, ease.inOut));
    M.skinM.opacity = 0.22 * (1 - prog(t, T0(16), 2));

    // S18 pitches
    pitches.forEach((g, n) => { const ta = (at(/^10$|^ten$/i, T0(18)) ?? T0(18) + 6.5) - 0.6 + n * 0.09; g.visible = t >= ta && t < T0(19); if (g.visible) kit.popScale(g, prog(t, ta, 0.4, ease.back)); });

    // ---- workshop ----
    sheets.forEach((s, n) => {
      const cyc = 1.3, u = ((t - T0(9)) / cyc + n / sheets.length) % 1;
      const on9 = t >= T0(9) - 0.2 && t < T0(10);
      s.visible = on9 && u > 0;
      const a = n * 2.4, dist = 0.5 + u * 3.2;
      s.position.set(DT.x + Math.cos(a) * dist, 1.2 + Math.sin(u * Math.PI) * 1.8, DT.z + Math.sin(a) * dist * 0.8);
      s.rotation.set(u * 9 + n, u * 5, u * 7);
    });
    balls.forEach((b, n) => { const u = ((t - T0(9)) * 0.9 + n / balls.length) % 1; b.visible = t >= T0(9) - 0.2 && t < T0(10); b.position.set(lerp(DT.x, DT.x + 2.2, u), 1.3 + Math.sin(u * Math.PI) * 1.4 - u * 0.6, lerp(0.3, 1.6, u)); });
    // soap frame: hovers (S10), dips, rises with a film (S11)
    const dip = prog(t, T0(11) + 0.3, 0.8, ease.inOut), rise = prog(t, T0(11) + 1.5, 1.0, ease.out);
    frame.position.set(TB.x, lerp(lerp(2.0, 0.5, dip), 2.0, rise) + Math.sin(t * 2) * 0.05, TB.z);
    frame.rotation.y = 0.4 + Math.sin(t * 0.9) * 0.25 + (t - T0(10)) * 0.15;
    film.visible = t >= T0(11) + 1.3;
    if (film.visible) { kit.popScale(film, prog(t, T0(11) + 1.3, 0.5, ease.out)); { const pc = filmGeo.attributes.position, cc = filmGeo.attributes.color, cl = new THREE.Color(); for (let i = 0; i < pc.count; i++) { cl.setHSL(((pc.getX(i) + pc.getZ(i) * 0.6) * 0.35 + t * 0.25 + 10) % 1, 0.9, 0.6); cc.setXYZ(i, cl.r, cl.g, cl.b); } cc.needsUpdate = true; } }
    soapW.position.y = 0.78 + Math.sin(t * 5) * 0.02 + (dip > 0 && rise < 1 ? 0.05 * Math.sin(t * 14) : 0);
    bubbles.forEach(bb => { const u = ((t * bb.v + bb.ph) % 2.2); bb.b.position.set(TB.x + bb.x + Math.sin(t * 2 + bb.ph) * 0.2, 0.9 + u * 1.5, TB.z + bb.z); bb.b.visible = t >= T0(10) - 0.2 && t < T0(12); });
    // S12 dots measured, flash, reels spin
    const nd = Math.floor(dotList.length * prog(t, T0(12) + 0.6, D(12) * 0.6, ease.linear));
    dotList.forEach((p, i) => { _o.position.copy(p); _o.scale.setScalar(i < nd ? 1 : 0.0001); _o.updateMatrix(); dotMesh.setMatrixAt(i, _o.matrix); });
    dotMesh.instanceMatrix.needsUpdate = true;
    flash.material.emissiveIntensity = t >= T0(12) && t < T0(13) ? Math.max(0, 1 - ((t - T0(12)) % 0.8) * 5) * 4 : 0;
    reels.forEach((rl, n) => (rl.rotation.z = t * (n % 2 ? -5 : 4) * (t >= T0(12) ? 1 : 0.2)));
    lamps.forEach((l, n) => (l.material.emissiveIntensity = Math.sin(t * 9 + n * 1.7) > 0.2 ? 1.2 : 0));
    printout.scale.z = 1 + ((t * 0.6) % 1.5); printout.position.z = 0.9 + printout.scale.z * 0.5 - 0.5;
    team.forEach((p, n) => { p.visible = t >= T0(13) - 0.1 && t < T0(14); p.rotation.y = Math.sin(t * 2 + n) * 0.4; p.position.y = Math.abs(Math.sin(t * 3 + n)) * 0.05; });

    // ---- Gus: slides down the roof (S17), perches on a mast (S19-S20) ----
    let gOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; const land = prog(t, T0(17) + 0.1, 1.2, ease.out), slide = prog(t, T0(17) + 1.5, 1.9, ease.in);
      const v = lerp(0.12, 0.93, slide), p = gusPath(v), ahead = gusPath(Math.min(1, v + 0.03));
      if (land < 1) { const od = V3(12, 10, 9).applyAxisAngle(V3(0, 1, 0), getGusSide()).normalize(); p.addScaledVector(od, lerp(26, 0, land)); gus.rotation.set(0, Math.atan2(od.z, -od.x), 0); gus.userData.flap(t, true); }
      else {
        const dvec = ahead.clone().sub(p).normalize(); gus.quaternion.setFromUnitVectors(V3(1, 0, 0), dvec);
        gus.userData.flap(t, false);
        if (slide >= 1) { gus.rotation.set(0, Math.atan2(-dvec.z, dvec.x) + Math.PI * 0.7, 0); p.y += Math.abs(Math.sin((t - T0(17) - 3.4) * 6)) * 0.4 * Math.max(0, 1 - (t - T0(17) - 3.4)); }
        else p.y += Math.sin(t * 30) * 0.08;
      }
      gus.position.copy(p);
    } else if (t >= T0(19) + 1.2) {
      gOn = true; const k2 = prog(t, T0(19) + 1.2, 1.8, ease.out), tp = gMast.top;
      gus.position.set(tp.x + lerp(-40, 0, k2), tp.y + 1.2 + lerp(25, 0, k2), tp.z + lerp(30, 0, k2));
      gus.rotation.set(0, 0.9 + (k2 >= 1 ? Math.sin(t * 2.5) * 0.3 : 0), 0); gus.userData.flap(t, k2 < 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const shot = (t0, p0, l0, p1, l1, o = {}) => dir.add({ t0, from: { pos: p0, look: l0 }, to: { pos: p1, look: l1 }, ...o });
  const follow = {};
  // A hook: chase the runners along the track (custom follow)
  shot(0, [0, 3, 40], [10, 2, 30], [40, 6, 20], [50, 3, 0], { push: 0, drift: 0 }); follow[0] = t => {
    const lead = 1.95 - 0.165 * t, cp = ell(lead + 0.16, -10 + t * 0.4, 2.2 + t * 0.55), lk = ell(lead - 0.12, 4, 2.5);
    return [cp, lk];
  };
  shot(T0(1), [40, 22, 70], [-60, 18, 0], [20, 16, 50], [-70, 20, -12], { drift: 0.25 });                                             // B shell drops
  shot(T0(2), [-36, 5, 30], [-82, 13, 8], [-46, 7, -24], [-90, 15, -22], { push: 0.08, drift: 0.35 });                                   // C under the lid
  shot(T0(4), [120, 50, 130], [-50, 25, 0], [95, 62, 160], [-60, 45, -10], { drift: 0.2 });                                           // D throw it away
  shot(T0(5), [-10, 26, 75], [-130, 30, 10], [-35, 20, 45], [-140, 36, -25], { push: 0.05, drift: 0.2 });                               // E masts
  shot(T0(6), [-45, 42, 80], [-95, 20, 25], [-30, 36, 40], [-95, 20, -20], { drift: 0.2 });                                            // F sag + flap
  dir.add({ t0: T0(7), orbit: { center: [-95, 12, 0], radius: 120, radius2: 95, height: 58, height2: 40, a0: -0.45, a1: -1.35, lookY: 14 }, push: 0 });   // G saddle
  const SW = V3(SX, 0, SZ), dt = SW.clone().add(DT), tb = SW.clone().add(TB), mt = SW.clone().add(MT);
  dir.add({ t0: T0(9), orbit: { center: [dt.x + 0.3, 0, dt.z], radius: 6.2, radius2: 4.4, height: 4.2, height2: 3.0, a0: 1.3, a1: 0.0, lookY: 1.1 }, push: 0 });   // H drafting table
  dir.add({ t0: T0(10), orbit: { center: [tb.x, 0, tb.z], radius: 5.6, radius2: 4.4, height: 5.2, height2: 4.4, a0: 0.7, a1: -1.5, lookY: 1.4 }, push: 0 });   // I soap
  shot(T0(12), [mt.x - 6.5, 3.2, mt.z + 2.5], [mt.x, 1.2, mt.z], [mt.x + 3.5, 2.4, mt.z + 4.6], [mt.x + 5, 1.4, mt.z - 2.2], { push: 0.04, drift: 0.2 });   // J model + computer
  dir.add({ t0: T0(13), orbit: { center: [mt.x, 0, mt.z], radius: 8.5, radius2: 6.2, height: 4.6, height2: 3.2, a0: 2.4, a1: 0.6, lookY: 1.2 }, push: 0 });   // K team
  shot(T0(14), [-150, 70, 130], [-90, 22, 10], [-60, 75, 120], [10, 18, -40], { ease: ease.linear, push: 0, drift: 0.1 });                 // L over the roofs
  const a2 = anchors[1], ac = a2.corner;
  const thA = lerp(TH0, TH1, 2 / 6), tg = V3(-Math.sin(thA), 0, Math.cos(thA)), outw = V3(Math.cos(thA), 0, Math.sin(thA));
  const mP = (k1, k2, y) => a2.pos.clone().addScaledVector(tg, k1).addScaledVector(outw, k2).setY(y);
  shot(T0(15), mP(-34, -6, 9).toArray(), mP(0, -8, 8).toArray(), mP(-26, 4, 16).toArray(), mP(6, -14, 14).toArray(), { push: 0.06, drift: 0.2 });   // M edge cables + anchors
  shot(T0(16), [-60, 55, 85], [-92, 22, 22], [-55, 52, -45], [-95, 22, -20], { drift: 0.15 });                                       // N panels
  shot(T0(17), [0, 0, 0], [0, 0, 1], [0, 0, 0], [0, 0, 1], { push: 0, drift: 0 }); follow[14] = (t) => {                                // O Gus follow
    const g = gus.position, u = (t - T0(17)) / D(17);
    getGusSide();
    const off = V3(lerp(12, 9, u), lerp(10, 7, u), lerp(9, 11, u)).applyAxisAngle(V3(0, 1, 0), gusSide - u * 0.5);
    return [g.clone().add(off), g.clone().add(V3(0, lerp(6, 4.2, clamp(u * 2)), 0))];
  };
  dir.add({ t0: T0(18), orbit: { center: [40, 0, -30], radius: 300, radius2: 215, height: 175, height2: 120, a0: 0.3, a1: -0.75, lookY: 10 }, push: 0 });   // P aerial finale
  const gt = gMast.top;
  shot(T0(19), [210, 42, 190], [-40, 28, 20], [gt.x + 14, gt.y + 5.5, gt.z + 16], [gt.x, gt.y + 6, gt.z], { ease: ease.inOut, push: 0, drift: 0.35 });   // Q golden + Gus

  // after the camera moves: custom follow shots, HUD rows, sun focus
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t);
    if (follow[i]) { const [p, l] = follow[i](t); camera.position.copy(p); camera.lookAt(l); }
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), half = 10 * tanH, fs = tanH / Math.tan(THREE.MathUtils.degToRad(25));
    for (const h of huds) {
      h.s.visible = t >= h.t0 && t < h.t1;
      if (!h.s.visible) continue;
      const k = prog(t, h.t0, 0.4, ease.back);
      h.s.position.set(h.fx * half, (1 - 2 * h.fy) * half, -10); h.s.scale.copy(h.base).multiplyScalar(Math.max(0.001, k) * fs);
    }
    const s = dir.shots[i];
    const c = s.orbit ? V3(...s.orbit.center) : follow[i] ? camera.position.clone() : V3(...s.from.look).lerp(V3(...s.to.look), 0.5);
    const gk = prog(t, T0(19) - 0.3, 1.6);
    sun.target.position.set(c.x, 0, c.z); sun.position.set(c.x + 120 + 120 * gk, 200 - 140 * gk, c.z + 140);
    return i;
  };

  const pt = [T0(2), T0(7), T0(10), T0(14), at(/^80/, T0(5)), at(/^8/, T0(16)), at(/^75/, T0(18)), at(/^10$|^ten$/i, T0(18)), T0(19) + 0.6].filter(x => x != null);
  dir.punch(pt.map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 1.4, type: 'thud' }, { t: T0(7), type: 'ding' }, { t: T0(10), type: 'ding' }, { t: T0(11) + 1.6, type: 'ding' });
  anchors.forEach((a, i) => i < 4 && sfx.push({ t: T0(15) + 1.6 + i * 0.25 + 0.45, type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`munich roof: ${masts.length} masts, ${pan1.userData.cells + pan2.userData.cells} panels, ${fanList.length} fans`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
