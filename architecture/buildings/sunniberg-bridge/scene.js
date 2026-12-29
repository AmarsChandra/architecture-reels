// Sunniberg Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Deck top y = 0. Valley along Z (village downstream at +Z), bridge along X. East end (+X) = tunnel.
import { HALF, R, PIERS, RIVER, PYL, DW, center, frame, roadPoint, ROAD_DIR, ABUT, PORTAL_U, xc, STREET_X, height, sm, terrain, conifers, peaks, chalet, truck, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 450; scene.fog.far = 2000;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);

  // ---------------- world: valley, river, forest, peaks, village ----------------
  terrain(scene);
  peaks(scene, 5);
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(12, 3000, 1, 300), kit.mat(P.water, { roughness: 0.3, metalness: 0.1 }));
  riv.rotation.x = -Math.PI / 2; scene.add(riv);
  { const p = riv.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const z = -p.getY(i); p.setX(i, p.getX(i) + xc(z)); p.setZ(i, RIVER + 0.35); } riv.geometry.computeVertexNormals(); }
  const flecks = [];
  for (let n = 0; n < 110; n++) { const m = kit.box(scene, [1.0, 0.12, 0.5], 0xeaf6fb, [0, 0, 0]); m.castShadow = false; flecks.push({ m, z0: (n * 37) % 600 - 200, dx: ((n * 13) % 9 - 4) * 1.0 }); }
  on(t => flecks.forEach(f => { const z = -200 + (((f.z0 + 200) + t * 8) % 600); f.m.position.set(xc(z) + f.dx, RIVER + 0.45, z); }));

  // roads beyond the finished abutments + temporary straight stubs for the naive design
  const roadMat = kit.mat(0x5b6066), lineMat = kit.mat(0xf4f1ea);
  const rdRotE = -Math.atan2(ROAD_DIR[1], ROAD_DIR[0]), rdRotW = -Math.atan2(ROAD_DIR[1], -ROAD_DIR[0]);
  for (const sd of [-1, 1]) for (let u = 0; u < (sd > 0 ? PORTAL_U + 4 : 400); u += 4) {
    const [x, z] = roadPoint(sd, u + 2), y = Math.max(height(x, z), -0.4);
    const rot = sd > 0 ? rdRotE : rdRotW;
    const m = kit.box(scene, [4.4, 0.6, DW - 2], 0, [x, y - 0.5, z], { material: roadMat }); m.rotation.y = rot;
    if ((u / 4) % 2 === 0) { const l = kit.box(scene, [2.2, 0.62, 0.25], 0, [x, y - 0.5, z], { material: lineMat }); l.rotation.y = rot; }
  }
  const stubs = new THREE.Group(); scene.add(stubs);
  for (const sd of [-1, 1]) for (let u = 0; u < 60; u += 4) {
    const x = sd * (HALF + 13 + u), y = Math.max(height(x, 0), -0.4);
    kit.box(stubs, [4.4, 0.6, DW - 2], 0, [x, y - 0.5, 0], { material: roadMat });
  }

  // conifer forest on the slopes
  {
    const linePts = []; for (let q = -HALF; q <= HALF; q += 4) linePts.push(center(q, 1), center(q, 0));
    const nearLine = (x, z, r) => linePts.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < r * r);
    const nearRoad = (x, z, r) => { for (const sd of [-1, 1]) { const [ax, az] = roadPoint(sd, 0), dx = sd * ROAD_DIR[0], dz = ROAD_DIR[1]; const u = (x - ax) * dx + (z - az) * dz; if (u > -8 && u < (sd > 0 ? PORTAL_U + 30 : 420) && Math.abs(-(x - ax) * dz + (z - az) * dx) < r) return true; } return false; };
    const trees = [], rt = rng(9);
    for (let x = -760; x < 760; x += 6) for (let z = -700; z < 760; z += 6) {
      const jx = x + rt() * 5, jz = z + rt() * 5;
      if (nearLine(jx, jz, 13) || nearRoad(jx, jz, 10) || Math.abs(jx - xc(jz)) < 9) continue;
      if (PIERS.some(ps => { const [px, pz] = center(ps, 1); return (px - jx) ** 2 + (pz - jz) ** 2 < 22 * 22; })) continue;
      const y = height(jx, jz);
      if (y < -55 && jz > 240 && rt() > 0.08) continue;          // village floor: only a few trees
      if (y < -55 && Math.abs(jx - STREET_X) < 30 && jz > 240) continue;
      const sl = Math.abs(height(jx + 2, jz) - height(jx - 2, jz)) + Math.abs(height(jx, jz + 2) - height(jx, jz - 2));
      if (sl > 3.6 || y > 170) continue;
      if (rt() > (Math.abs(jz) < 120 ? 0.5 : 0.36)) continue;
      trees.push([jx, y, jz, 1.6 + rt() * 1.5]);
    }
    conifers(scene, trees);
  }

  // village: main street along Z on the valley floor, chalets both sides, jammed cars, people
  const floorY = (x, z) => height(x, z);
  const rv = rng(21), chalets = [];
  for (let z = 300; z < 700; z += 15) for (const side of [-1, 1]) {
    if (rv() < 0.12) continue;
    const x = STREET_X + side * (13 + rv() * 4), zz = z + rv() * 4;
    chalets.push(chalet(kit, scene, [x, floorY(x, zz) + 1.0, zz], 9 + rv() * 3, 8 + rv() * 2, side > 0 ? -Math.PI / 2 : Math.PI / 2, Math.floor(rv() * 3)));
  }
  for (let n = 0; n < 46; n++) {
    const z = 320 + rv() * 380, x = STREET_X + (rv() > 0.5 ? 1 : -1) * (34 + rv() * 70);
    if (Math.abs(x - xc(z)) < 14) continue;
    chalet(kit, scene, [x, floorY(x, z) + 1.0, z], 9 + rv() * 4, 8 + rv() * 3, rv() * 3, n);
  }
  // street surface
  for (let z = 290; z < 720; z += 10) kit.box(scene, [9, 0.3, 10.2], 0, [STREET_X, floorY(STREET_X, z) - 0.1, z], { material: roadMat });
  const jam = [];
  for (let n = 0; n < 116; n++) { const lane = n % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], P.cars[(n * 3) % 7], lane > 0 ? Math.PI / 2 : -Math.PI / 2); jam.push({ c, lane, z0: 300 + Math.floor(n / 2) * 6.6 + (n % 2) * 2.5, ph: (n * 0.37) % 1 }); }
  const walkers = [];
  for (let n = 0; n < 30; n++) { const side = n % 2 ? 1 : -1; const p = kit.person(scene, [0, 0, 0]); walkers.push({ p, x: STREET_X + side * (5.6 + (n % 3) * 0.5), z0: 300 + n * 13, v: (n % 3 ? 1 : -1) * (1.1 + (n % 4) * 0.2) }); }

  // ---------------- the bridge ----------------
  const NSEG = 132, SEGL = 2 * HALF / NSEG;
  const concrete = kit.mat(0xd9d4cb), girderMat = kit.mat(0xcbc4b8), asphalt = kit.mat(0x5b6066), railMat = kit.mat(0xe9e5dc);
  const bridge = new THREE.Group(); scene.add(bridge);
  const segs = [];
  for (let i = 0; i < NSEG; i++) {
    const s0 = -HALF + i * SEGL, s = s0 + SEGL / 2;
    const g = new THREE.Group(); bridge.add(g);
    kit.box(g, [SEGL + 0.06, 0.6, DW], 0, [0, -0.6, 0], { material: concrete });
    kit.box(g, [SEGL + 0.06, 0.08, DW - 1.6], 0, [0, -0.02, 0], { material: asphalt });
    if (i % 2 === 0) kit.box(g, [SEGL * 0.5, 0.1, 0.22], 0, [0, -0.01, 0], { material: lineMat });
    for (const sd of [-1, 1]) { kit.box(g, [SEGL + 0.04, 1.0, 0.3], 0, [0, 0, sd * (DW / 2 - 0.15)], { material: railMat }); kit.box(g, [SEGL + 0.06, 0.9, 0.9], 0, [0, -1.5, sd * (DW / 2 - 0.45)], { material: concrete }); }
    const gird = kit.box(g, [SEGL + 0.06, 1, 7], 0, [0, -0.6, 0], { material: girderMat }); gird.geometry.translate(0, -0.5, 0); gird.position.y = -0.6;
    segs.push({ g, s, gird });
  }
  // abutments (follow the deck ends)
  const abuts = [-1, 1].map(sd => { const g = new THREE.Group(); scene.add(g); const m = kit.box(g, [10, 9, DW + 3], 0xc9c2b6, [sd * 6.5, -9, 0]); return { g, sd, m }; });
  const lockMat = kit.mat(0x6be07a, { unique: true, emissive: 0x3fd25a, emissiveIntensity: 0 });
  const locks = abuts.map(a => { const m = kit.box(a.g, [1.2, 1.4, DW + 0.4], 0, [a.sd * 1.2, -1.4, 0], { material: lockMat }); m.visible = false; return m; });
  // expansion joint plates at the west end (naive design)
  const steel = kit.mat(0xf2b632, { emissive: 0xc07a10, emissiveIntensity: 0.35 });
  const plateA = kit.box(scene, [1.6, 0.15, DW - 1.8], 0, [0, 0, 0], { material: steel, center: true });
  const plateB = kit.box(scene, [1.6, 0.15, DW - 1.8], 0, [0, 0, 0], { material: steel, center: true });

  // piers: naive plain columns, and the forked pylons (built in place on the final curve)
  const colGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0);
  const colMat = kit.mat(0xd2ccc1);
  const legMat = kit.mat(0xe0dbd2);
  const legL = (y, gy) => y <= 0 ? 1.8 + 5.6 * Math.pow(clamp((y - gy) / -gy), 2.2) : 7.4 + 2.2 * Math.pow(y / PYL, 1.3);
  const piers = PIERS.map((ps, n) => {
    const col = new THREE.Mesh(colGeo, colMat); col.castShadow = col.receiveShadow = true; scene.add(col);
    const f = frame(ps, 1), gy = height(f.x, f.z) - 1;
    const fork = new THREE.Group(); fork.position.set(f.x, 0, f.z); fork.rotation.y = f.rotY; scene.add(fork);
    const below = new THREE.Group(), above = new THREE.Group(); fork.add(below, above);
    const legs = [];
    for (const sd of [-1, 1]) {
      const pb = [], pa = [];
      for (let k = 0; k <= 12; k++) { const y = gy + (-1.2 - gy) * k / 12; pb.push(new THREE.Vector3(0, y, sd * legL(y, gy))); }
      for (let k = 0; k <= 8; k++) { const y = -1.2 + (PYL + 1.2) * k / 8; pa.push(new THREE.Vector3(0, y, sd * legL(Math.max(y, 0.01), gy))); }
      const mb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pb), 24, 1.5, 6), legMat), ma = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pa), 16, 1.15, 6), legMat);
      [mb, ma].forEach(m => { m.castShadow = m.receiveShadow = true; m.scale.x = 1.5; });
      below.add(mb); above.add(ma); legs.push(ma);
    }
    kit.box(below, [5, 1.6, 15], 0, [0, -3.4, 0], { material: legMat });           // cross beam under the deck
    kit.box(below, [10, 2.5, 10], 0xbfb8ab, [0, gy - 1, 0]);                         // footing
    const tall = new THREE.Group(); fork.add(tall);                                  // naive tall towers
    for (const sd of [-1, 1]) kit.box(tall, [3, 85, 2.6], 0, [0, 0, sd * 7.6], { material: legMat });
    kit.box(tall, [3, 3, 18], 0, [0, 82, 0], { material: legMat });
    return { s: ps, n, col, fork, below, above, tall, gy, f };
  });

  // stay cables: fans from each leg to both deck edges
  const cableMat = kit.mat(0xf1efe9, { metalness: 0.2, roughness: 0.5 });
  const cables = [];
  piers.forEach(pr => {
    for (const sd of [-1, 1]) for (const dir of [-1, 1]) for (let j = 0; j < 6; j++) {
      const s1 = pr.s + dir * (12 + j * 8.5); if (Math.abs(s1) > HALF - 6) continue;
      const y0 = PYL - 1 - j * 1.3, L0 = legL(y0, pr.gy), f0 = pr.f, f1 = frame(s1, 1);
      const a = [f0.x + f0.nx * sd * L0, y0, f0.z + f0.nz * sd * L0], b = [f1.x + f1.nx * sd * (DW / 2 - 0.3), 0.6, f1.z + f1.nz * sd * (DW / 2 - 0.3)];
      cables.push({ m: kit.rod(scene, a, b, 0.16, 0, { material: cableMat }), j, n: pr.n });
    }
  });

  // tunnel portal (east end) + construction site
  const portal = new THREE.Group(); scene.add(portal);
  { const [x, z] = roadPoint(1, PORTAL_U); portal.position.set(x, 0, z); portal.rotation.y = rdRotE; }
  kit.box(portal, [4, 22, 34], 0, [0, -2, 0], { material: concrete });
  kit.box(portal, [4.3, 8.5, 11], 0x161a1f, [0.1, -0.5, 0]);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 4.3, 16, 1, false, 0, Math.PI), kit.mat(0x161a1f)); arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.position.set(0.1, 8, 0); portal.add(arch);
  kit.box(portal, [6, 30, 40], 0x8f877c, [4.5, 12, 0]);
  const site = new THREE.Group(); scene.add(site);
  const scaffold = new THREE.Group(); portal.add(scaffold);
  for (let k = 0; k < 5; k++) for (const h of [0, 5, 10]) kit.box(scaffold, [0.3, 5, 0.3], 0xf2b632, [-2.5, h - 0.5, -14 + k * 7]);
  for (const h of [4.5, 9.5, 14.5]) kit.box(scaffold, [2, 0.3, 30], 0xc79a2c, [-3, h - 0.5, 0]);
  const exc = new THREE.Group(); site.add(exc);
  { const [x, z] = roadPoint(1, PORTAL_U - 12); exc.position.set(x - 2, 0, z + 3.5); exc.rotation.y = rdRotE + Math.PI; }
  kit.box(exc, [5, 1.2, 3.4], 0x333333, [0, 0, 0]);
  const excBody = new THREE.Group(); excBody.position.y = 1.2; exc.add(excBody);
  kit.box(excBody, [4.4, 1.8, 3], 0xf2a33a, [0.3, 0, 0]); kit.box(excBody, [1.8, 1.6, 1.6], 0x2d3a46, [-1, 1.8, 0.6]);
  const boom = new THREE.Group(); boom.position.set(-1.8, 1.4, -0.7); excBody.add(boom);
  kit.box(boom, [6, 0.7, 0.7], 0xf2a33a, [-3, 0, 0]);
  const stick = new THREE.Group(); stick.position.set(-6, 0, 0); boom.add(stick);
  kit.box(stick, [0.6, 4, 0.6], 0xf2a33a, [0, -4, 0]); kit.box(stick, [1.4, 1, 1.4], 0x555b61, [0, -4.4, 0]);
  const rocks = [];
  { const r = rng(4); for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + r() * 1.3, 0), kit.mat(0x8a8276)); const [x, z] = roadPoint(1, PORTAL_U - 4 - r() * 8); m.position.set(x + (r() - 0.5) * 8, 0.4, z + 4 + r() * 2); m.castShadow = true; site.add(m); rocks.push(m); } }
  const siteCrew = [0, 1, 2, 3].map(n => { const [x, z] = roadPoint(1, PORTAL_U - 6 - n * 3); return kit.person(site, [x + (n % 2 ? 2 : -3), 0.05, z - 2 + n]); });

  // dump trucks shuttling over the deck (S10) + naive joint truck (S2)
  const trucks = [0, 1, 2, 3, 4].map(n => ({ g: truck(kit, scene, [0xf2a33a, 0xf2c14e, 0xe8902f][n % 3]), n }));
  const jtruck = truck(kit, scene, 0xf2c14e);

  // traffic on the finished deck
  const traffic = [];
  for (let n = 0; n < 16; n++) traffic.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n * 3) % 7], 0), s0: n * 34, v: 22 + (n % 3) * 2, dir: n % 3 === 2 ? -1 : 1 });

  // Gus + curling stone + broom
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const broom = new THREE.Group(); gus.add(broom); broom.position.set(0.7, 0.9, 0.5);
  kit.rod(broom, [0, 0, 0], [0.9, -0.85, 0.15], 0.05, 0x9a6b45);
  { const h = kit.box(broom, [0.9, 0.18, 0.35], 0xe8402f, [0.95, -0.95, 0.15]); h.rotation.y = 0.2; }
  const stone = new THREE.Group(); scene.add(stone);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.42, 16), kit.mat(0x7c8189, { roughness: 0.6 })); b.position.y = 0.27; b.castShadow = true; stone.add(b);
    kit.box(stone, [0.16, 0.2, 0.16], 0xf2c14e, [0, 0.48, 0]); kit.box(stone, [0.6, 0.12, 0.16], 0xf2c14e, [0.22, 0.62, 0]); }
  stone.visible = false;
  const gusF = kit.pigeon(scene, 1.4); gusF.visible = false;
  function fold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); } }); }

  // snow for the winter phase (S2)
  const FLAKES = 500, snow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }), FLAKES);
  snow.frustumCulled = false; scene.add(snow);
  const fl = []; { const r = rng(31); for (let n = 0; n < FLAKES; n++) fl.push([r() * 50, r() * 30, r() * 40, r() * 6]); }
  const _M = new THREE.Matrix4();
  const drips = [0, 1, 2, 3, 4, 5].map(n => kit.box(scene, [0.18, 0.4, 0.18], 0, [0, 0, 0], { material: kit.mat(0x6fb3d2, { emissive: 0x3a8fc0, emissiveIntensity: 0.5 }), center: true }));
  const anglers = [0, 1].map(n => { const p = kit.person(scene, [xc(40) + 9 + n * 3, RIVER + 0.3, 40 + n * 4]); kit.rod(p, [0.2, 1.1, 0], [-2.6, 2.6, -0.5], 0.04, 0x333333); return p; });

  // ---------------- overlays ----------------
  const dimMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const dim62 = [kit.rod(scene, [12, RIVER + 0.5, 30], [12, 0, 30], 0.5, 0, { material: dimMat }), kit.rod(scene, [8, RIVER + 0.5, 30], [16, RIVER + 0.5, 30], 0.5, 0, { material: dimMat }), kit.rod(scene, [8, 0, 30], [16, 0, 30], 0.5, 0, { material: dimMat })];
  const pA = frame(-76, 1), pB = frame(64, 1);
  const dim140 = [kit.rod(scene, [pA.x, 9, pA.z], [pB.x, 9, pB.z], 0.4, 0, { material: dimMat })];
  const p3 = piers[2].f;
  const dim15 = [kit.rod(scene, [p3.x + 6 * p3.dx, 0.2, p3.z + 6 * p3.dz], [p3.x + 6 * p3.dx, PYL, p3.z + 6 * p3.dz], 0.3, 0, { material: dimMat })];
  [...dim62, ...dim140, ...dim15].forEach(o => (o.visible = false));
  scene.add(camera);
  const hud = (text, h = 1.0, y = 4.4, color = '#ffffff') => { const l = kit.label(camera, text, [0, y, -10], h, { color }); l.visible = false; return l; };
  const lblSummer = hud('SUMMER', 1.0, 4.6, '#ffd27a'), lblWinter = hud('WINTER', 1.0, 4.6, '#bfe6ff');
  const lblJoint = hud('JOINT', 0.9, 3.2);
  const lblR = hud('R ≈ 500 m', 1.1), lblNoJ = hud('NO JOINTS', 1.1, 4.4, '#a8f0b4');
  const lbl140 = hud('140 m', 1.2), lbl15 = hud('15 m', 1.2), lbl62 = hud('62 m', 1.2);
  const lbl1998 = hud('1998', 1.2), lbl7 = hud('7 YEARS', 1.1, 4.4, '#ffd27a'), lbl2005 = hud('2005', 1.2), lbl526 = hud('526 m', 1.2);
  const title = hud('SUNNIBERG BRIDGE', 0.95, 5.4), sub = hud('Klosters · 2005', 0.6, 4.2);
  const bubHurry = kit.bubble(scene, 'Hurry up!', [0, 0, 0], 1.2); bubHurry.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); bubNext.visible = false;

  // ---------------- state per frame ----------------
  const bendK = t => prog(t, T0(3) + 0.5, 2.6);
  const bulgeAt = t => (t >= T0(4) && t < T0(5)) ? 4.5 * (0.5 - 0.5 * Math.cos(2 * Math.PI * 2 * clamp((t - T0(4) - 0.2) / (D(4) - 0.4)))) : 0;
  const shiftAt = t => (t >= T0(2) && t < T0(3)) ? 1.3 * Math.sin(2 * Math.PI * (t - T0(2)) / 3.0) : 0;
  const sagAt = (t, s) => { if (s <= -76 || s >= 64) return 0; const k = prog(t, T0(5) + 0.8, 1.6) * (1 - prog(t, T0(6) + 0.4, 1.2)); return -7 * k * Math.sin(Math.PI * (s + 76) / 140); };
  const slim = t => prog(t, T0(7) + 0.6, 1.4);     // 0 = heavy girder, 1 = slim slab
  const towerK = t => prog(t, T0(6) + 2.2, 1.3);    // tall -> short
  const splitK = t => prog(t, T0(6) + 3.0, 1.2, ease.back);
  const forksOn = t => t >= T0(6) + 3.0;
  const golden = t => prog(t, T0(14) - 0.3, 1.6);
  // Gus curling path (arc length on the deck, lateral offset)
  const LAT = -2.2;
  const stoneS = t => {
    if (t < T0(11) + 1.0) return -32 + 3 * prog(t, T0(11), 1.0);
    if (t < T0(12)) return -29 + 15 * prog(t, T0(11) + 1.0, T1(11) - T0(11) - 1.0, ease.out);
    return -14 + 9.2 * prog(t, T0(12), D(12) - 0.2, ease.out);
  };
  const gusS = t => {
    if (t < T0(11) + 1.0) return stoneS(t) - 1.4;
    if (t < T0(12)) return stoneS(t) + 1.6 + 0.4 * Math.sin(t * 9);
    return lerp(stoneS(T0(12)) + 1.6, -3.2, prog(t, T0(12) + 0.1, 0.6, ease.out));
  };
  const deckY = (s, t) => sagAt(t, s);
  const truckS = (n, t) => { const dir = n % 2 ? -1 : 1, L = 2 * HALF + 10; return -HALF + 8 + (((n * 105 + dir * 18 * (t - T0(9))) % L) + L) % L; };

  on(t => {
    const gk = golden(t); setGolden(gk);
    const focus = t < T0(1) ? [STREET_X, RIVER, 420] : [0, -20, 20];
    sun.target.position.set(...focus); sun.position.set(focus[0] + 120 + 120 * gk, focus[1] + 200 - 140 * gk, focus[2] + 140);
    const k = bendK(t), b = bulgeAt(t), sh = shiftAt(t);
    const bridgeOn = t >= T0(1);
    const sl = slim(t);
    segs.forEach(sg => {
      const f = frame(sg.s, k, b);
      const show = bridgeOn && prog(t, T0(1) + 0.9 + (1 - Math.abs(sg.s) / HALF) * 1.2, 0.25) > 0.01;
      sg.g.visible = show; if (!show) return;
      const drop = t < T0(2) ? 25 * (1 - prog(t, T0(1) + 0.9 + (1 - Math.abs(sg.s) / HALF) * 1.2, 0.35, ease.out)) : 0;
      sg.g.position.set(f.x + sh * f.dx, drop + deckY(sg.s, t), f.z + sh * f.dz); sg.g.rotation.y = f.rotY;
      sg.gird.scale.y = lerp(3.2, 0.05, sl); sg.gird.visible = sl < 0.98;
    });
    abuts.forEach(a => { const f = frame(a.sd * HALF, k, b); a.g.position.set(f.x + a.sd * 1.5 * f.dx, 0, f.z + a.sd * 1.5 * f.dz); a.g.rotation.y = f.rotY; a.g.visible = bridgeOn; });
    stubs.visible = k < 0.5;
    // joint plates at the west end (S1..S3 while straight)
    const jointOn = bridgeOn && k < 0.05;
    plateA.visible = plateB.visible = jointOn;
    { const fa = frame(-HALF, 0); plateA.position.set(-HALF - 1.5 + 0.6, -0.05, 0); plateB.position.set(-HALF + sh - 0.5, -0.02, 0); }
    locks.forEach(m => { m.visible = t >= T0(4) + 0.4; });
    lockMat.emissiveIntensity = t >= T0(4) && t < T0(5) ? 0.6 + 0.4 * Math.sin(t * 8) : 0.15;
    // piers
    piers.forEach(pr => {
      const f = frame(pr.s, k, b), gy = height(f.x, f.z);
      const top = -0.6 - lerp(3.2, 0.05, sl) + deckY(pr.s, t), h = Math.max(0.01, top - gy + 2);
      const rise = t < T0(2) ? prog(t, T0(1), 1.2, ease.out) : 1;
      pr.col.visible = bridgeOn && !forksOn(t);
      pr.col.position.set(f.x, top - (1 - rise) * h, f.z); pr.col.rotation.y = f.rotY; pr.col.scale.set(6, h, 6);
      const tallOn = t >= T0(6) && t < T0(6) + 3.6;
      pr.fork.visible = tallOn || forksOn(t);
      pr.tall.visible = tallOn; pr.tall.scale.y = lerp(1, 0.18, towerK(t)) * prog(t, T0(6), 0.8, ease.out) + 0.001;
      pr.below.visible = pr.above.visible = forksOn(t);
      const sp = forksOn(t) ? lerp(0.25, 1, splitK(t)) : 0.25;
      pr.below.scale.z = pr.above.scale.z = Math.max(0.05, sp);
    });
    // cables grow in S7
    cables.forEach(c => kit.growRod(c.m, t >= T0(7) ? prog(t, T0(7) + 0.1 + c.j * 0.12 + c.n * 0.1, 0.7, ease.out) : 0));

    // S2: seasons, snow, drips, truck over the joint
    const sOn = t >= T0(2) && t < T0(3);
    vis(lblSummer, t, T0(2) + 0.2, T0(3)); lblSummer.visible = lblSummer.visible && sh > 0.15;
    vis(lblWinter, t, T0(2) + 0.2, T0(3)); lblWinter.visible = lblWinter.visible && sh < -0.15;
    vis(lblJoint, t, T0(2) + 0.6, T0(3)); if (lblJoint.visible) pop(lblJoint, t, T0(2) + 0.6);
    snow.visible = sOn && sh < 0.2;
    if (snow.visible) { fl.forEach(([x, y, z, ph], n) => { const yy = ((y - t * 6) % 30 + 30) % 30; _M.makeTranslation(-HALF - 20 + x + Math.sin(t * 1.3 + ph) * 1.5, yy - 4, -18 + z + Math.cos(t + ph)); snow.setMatrixAt(n, _M); }); snow.instanceMatrix.needsUpdate = true; }
    drips.forEach((d, n) => { d.visible = sOn; const ph = ((t * 1.3 + n / 6) % 1); d.position.set(-HALF - 1.0 + sh * 0.5, -1 - ph * 9, -4.5 + n * 1.8); });
    jtruck.visible = sOn || (t >= T0(1) + 2 && t < T0(2));
    if (jtruck.visible) { const x = lerp(-HALF + 70, -HALF - 40, clamp((t - T0(2) - 1.0) / 5.2)); const bump = Math.abs(x - (-HALF - 0.8)) < 3 ? 0.35 * Math.abs(Math.sin(t * 30)) : 0; jtruck.position.set(x + (x > -HALF ? sh : 0), deckY(0, t) + bump, 2.2); jtruck.rotation.y = Math.PI; }

    // labels
    const tR = at(/^five$/i, T0(3)) ?? T0(3) + 2.5;
    vis(lblR, t, tR, T0(4)); if (lblR.visible) pop(lblR, t, tR);
    vis(lblNoJ, t, T0(4) + 1.4, T0(5)); if (lblNoJ.visible) pop(lblNoJ, t, T0(4) + 1.4);
    const t140 = at(/^one$/i, T0(5)) ?? T0(5) + 2;
    vis(lbl140, t, t140, T0(6)); if (lbl140.visible) pop(lbl140, t, t140);
    dim140.forEach(o => { o.visible = t >= t140 && t < T0(6); if (o.visible) kit.growRod(o, prog(t, t140, 0.6, ease.out)); });
    const t15 = Math.max(at(/^fifteen/i, T0(6)) ?? T0(6) + 2.5, T0(6) + 3.2);
    vis(lbl15, t, t15, T0(7)); if (lbl15.visible) pop(lbl15, t, t15);
    dim15.forEach(o => { o.visible = t >= t15 && t < T0(7); if (o.visible) kit.growRod(o, prog(t, t15, 0.5, ease.out)); });
    const t62 = at(/^sixty/i, T0(8)) ?? T0(8) + 2;
    vis(lbl62, t, t62, T0(9)); if (lbl62.visible) pop(lbl62, t, t62);
    dim62.forEach((o, n) => { o.visible = t >= T0(8) && t < T0(9); if (n === 0 && o.visible) kit.growRod(o, prog(t, T0(8) + 0.3, 1.0, ease.out)); });
    anglers.forEach((p, n) => { p.visible = t >= T0(8) && t < T0(9); p.rotation.y = 0.3 * Math.sin(t * 2 + n); });
    const t98 = at(/^nineteen/i, T0(9)) ?? T0(9) + 1.5;
    vis(lbl1998, t, t98, T0(10)); if (lbl1998.visible) pop(lbl1998, t, t98);
    vis(lbl7, t, T0(10) + 0.5, T0(11)); if (lbl7.visible) pop(lbl7, t, T0(10) + 0.5);
    const t05 = at(/^two$/i, T0(13)) ?? T0(13) + 1.2;
    vis(lbl2005, t, t05, T0(14)); if (lbl2005.visible) pop(lbl2005, t, t05);
    const t526 = at(/^five$/i, T0(14)) ?? T0(14) + 1.5;
    vis(lbl526, t, t526, T0(15)); if (lbl526.visible) pop(lbl526, t, t526);
    vis(title, t, T0(15) + 0.4, T0(16)); if (title.visible) pop(title, t, T0(15) + 0.4);
    vis(sub, t, T0(15) + 0.9, T0(16)); if (sub.visible) pop(sub, t, T0(15) + 0.9);

    // construction site (until the opening)
    const building = t < T0(13);
    site.visible = scaffold.visible = building;
    excBody.rotation.y = 0.6 * Math.sin(t * 1.4); boom.rotation.z = -0.25 + 0.2 * Math.sin(t * 2.1); stick.rotation.z = 0.3 * Math.sin(t * 2.1 + 1);
    siteCrew.forEach((p, n) => (p.position.y = 0.05 + Math.abs(Math.sin(t * 7 + n)) * 0.15));
    // dump trucks over the curve (S9-S10)
    trucks.forEach(tr => {
      tr.g.visible = t >= T0(9) && t < T0(11);
      if (!tr.g.visible) return;
      const dir = tr.n % 2 ? -1 : 1, s = truckS(tr.n, t);
      const ss = Math.min(s, HALF + 20), f = frame(Math.min(ss, HALF - 1), 1);
      const lat = dir > 0 ? -2.3 : 2.3;
      let x = f.x + f.nx * lat, z = f.z + f.nz * lat;
      if (ss > HALF - 1) { const [rx, rz] = roadPoint(1, ss - HALF); x = rx + f.nx * lat; z = rz + f.nz * lat; }
      tr.g.position.set(x, 0.05, z); tr.g.rotation.y = f.rotY + (dir > 0 ? 0 : Math.PI);
      tr.g.userData.rock.visible = dir < 0;
    });
    // traffic: finished bridge
    const trOn = t >= T0(13);
    traffic.forEach(c => {
      c.c.visible = trOn; if (!trOn) return;
      const span = 2 * HALF + PORTAL_U + 10;
      const s = -HALF - 10 + (((c.s0 + c.dir * c.v * (t - T0(13))) % span) + span) % span;
      let f = frame(clamp(s, -HALF + 0.5, HALF - 0.5), 1), lat = c.dir > 0 ? -2.3 : 2.3, x = f.x + f.nx * lat, z = f.z + f.nz * lat;
      if (s > HALF - 0.5) { const [rx, rz] = roadPoint(1, s - HALF); x = rx + f.nx * lat; z = rz + f.nz * lat; c.c.visible = s < HALF + PORTAL_U - 1; }
      if (s < -HALF + 0.5) { const [rx, rz] = roadPoint(-1, -HALF - s); x = rx + f.nx * lat; z = rz + f.nz * lat; }
      c.c.position.set(x, 0.05, z); c.c.rotation.y = f.rotY + (c.dir > 0 ? 0 : Math.PI);
      if (t >= T0(16) - 0.3 && Math.abs(s - 52) < 70) c.c.visible = false;
    });
    // village jam: crawls, then empties after the opening
    const empty = prog(t, T0(13) + 1.0, 4.0);
    jam.forEach((j, n) => {
      const crawl = Math.max(0, Math.sin(t * 1.6 + j.ph * 6)) * 0.9;
      const z = j.z0 - j.lane * (t * 0.8 + crawl);
      j.c.visible = t < T0(1) || (t >= T0(13) && j.ph > empty);
      j.c.position.set(STREET_X + j.lane * 1.9, floorY(STREET_X, z) + 0.05, z);
    });
    walkers.forEach((w, n) => { const z = 300 + ((((w.z0 - 300) + w.v * t) % 400) + 400) % 400; w.p.position.set(w.x, floorY(w.x, z) + Math.abs(Math.sin(t * 7 + n)) * 0.1, z); w.p.visible = t < T0(1) || t >= T0(13); });

    // Gus curling (S11-S12)
    const gOn = t >= T0(11) && t < T0(13);
    gus.visible = stone.visible = gOn;
    if (gOn) {
      const ssn = stoneS(t), fs = frame(ssn, 1);
      stone.position.set(fs.x + fs.nx * LAT, 0.06, fs.z + fs.nz * LAT); stone.rotation.y = fs.rotY + t * 1.5;
      const gs = gusS(t), fg = frame(gs, 1);
      const waiting = t >= T0(12) + 0.7;
      gus.position.set(fg.x + fg.nx * LAT, 0.06 + (waiting ? 0 : Math.abs(Math.sin(t * 14)) * 0.12), fg.z + fg.nz * LAT);
      // facing: along +s while sweeping (broom points ahead), turned back toward the stone while waiting
      gus.rotation.y = fg.rotY + (waiting ? Math.PI - 0.5 + 0.12 * Math.sin(t * 3) : 0) + (t < T0(11) + 1.0 ? 0 : 0);
      broom.visible = true;
      broom.rotation.y = waiting ? 0.2 : 0.55 * Math.sin(t * 16);
      broom.rotation.z = waiting ? 0.9 : 0;
      fold(gus);
      if (waiting) { const tap = Math.max(0, Math.sin(t * 12)); gus.rotation.z = 0.05 * tap; }
      else gus.rotation.z = 0;
    }
    { gus.updateMatrixWorld(true); const hp = gus.localToWorld(new THREE.Vector3(0.6, 1.4, 0)); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubHurry.position.set(hp.x - cr.x * 2.2, hp.y + 0.9, hp.z - cr.z * 2.2); }
    vis(bubHurry, t, T0(12) + 1.3, T0(13)); if (bubHurry.visible) pop(bubHurry, t, T0(12) + 1.3);

    // final Gus on the deck by a pylon leg (S16)
    gusF.visible = t >= T0(16) - 0.05;
    if (gusF.visible) {
      const kk = prog(t, T0(16) - 0.05, 0.7, ease.out);
      gusF.position.set(GF[0] + lerp(-3, 0, kk), GF[1] + lerp(3, 0, kk), GF[2] + lerp(2, 0, kk));
      const cp = camera.position, dx = cp.x - GF[0], dz = cp.z - GF[2];
      gusF.rotation.set(0, Math.atan2(-dz, dx) + 0.45 + Math.sin(t * 2.2) * 0.05, 0);
      gusF.userData.flap(t, kk < 0.97); if (kk >= 0.97) fold(gusF);
    }
    { gusF.updateMatrixWorld(true); const hp = gusF.localToWorld(new THREE.Vector3(0.0, 0.85, 0)); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.set(hp.x + cr.x * 1.9, hp.y - 0.2, hp.z + cr.z * 1.9); }
    vis(bubNext, t, T0(16) + 0.6, 1e9); if (bubNext.visible) pop(bubNext, t, T0(16) + 0.6);
  });
  const PORT_LOOK = (() => { const [x, z] = roadPoint(1, PORTAL_U); return [x, 4, z]; })();
  const fG = frame(52, 1), GF = [fG.x + fG.nx * 4.0, 0.06, fG.z + fG.nz * 4.0];

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const V = a => new THREE.Vector3(...a);
  const at3 = (s, lat, y, k = 1) => { const f = frame(s, k); return [f.x + f.nx * lat, y, f.z + f.nz * lat]; };
  // S0 hook: racing low down the jammed village street, then rising out toward the valley crossing
  dir.follow(0, (t, u) => {
    const q = ease.inOut(u) * 0.55 + 0.45 * u;
    const z = lerp(650, 330, q), y = RIVER + 5 + 26 * sm(0.55, 1, u);
    const lk = sm(0.45, 1, u);
    return { pos: [STREET_X - 3.5 + 6 * lk, y, z], look: [lerp(STREET_X - 1, 0, lk), lerp(RIVER + 3, -15, lk), lerp(z - 60, 0, lk)] };
  }, 58);
  dir
    // S1 naive: piers shoot up, straight deck drops in
    .add({ t0: T0(1), from: { pos: [115, -30, 75], look: [10, -18, 0] }, to: { pos: [85, -18, 62], look: [-20, -10, 0] }, push: 0.05, drift: 0.15 })
    // S2 joint at the west end: close, low over the deck end
    .follow(T0(2), (t, u) => { const a = lerp(-0.95, 0.95, u), r = lerp(12, 9, u); return { pos: [-HALF - 1 + Math.cos(a) * r, 6.2, Math.sin(a) * r], look: [-HALF - 1, -1, 0] }; }, 56)
    // S3 top view: bends into the curve
    .add({ t0: T0(3), orbit: { center: [0, -40, 40], radius: 170, radius2: 140, height: 430, height2: 400, a0: 0.2, a1: -0.25, lookY: 0 }, push: 0, drift: 0 })
    // S4 bows sideways, ends lock: along the deck from above the west end
    .add({ t0: T0(4), from: { pos: [-HALF - 25, 34, 120], look: [-80, -10, -15] }, to: { pos: [-HALF + 20, 26, 105], look: [-40, -8, -10] }, push: 0.05, drift: 0.12 })
    // S5 under the long span, deck sags
    .add({ t0: T0(5), from: { pos: [-100, -34, 32], look: [-60, -6, 0] }, to: { pos: [60, -27, 30], look: [95, -6, 0] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S6 tall towers loom, then shrink and fork
    .add({ t0: T0(6), from: { pos: [p3.x + 80, -2, p3.z + 85], look: [p3.x, 28, p3.z] }, to: { pos: [p3.x + 30, 10, p3.z + 38], look: [p3.x, 4, p3.z] }, ease: ease.linear, push: 0, drift: 0.8 })
    // S7 cables grow, deck slims: close at pier 2 pylon
    .follow(T0(7), (t, u) => { const f = frame(-76, 1), a = lerp(-1.0, 0.5, u), r = lerp(26, 19, u); return { pos: [f.x + (f.nx * Math.cos(a) + f.dx * Math.sin(a)) * r, lerp(10, 5, u), f.z + (f.nz * Math.cos(a) + f.dz * Math.sin(a)) * r], look: [f.x, 5, f.z] }; }, 56)
    // S8 tilt down from the deck to the river
    .add({ t0: T0(8), from: { pos: [40, 4, 70], look: [10, -4, 25] }, to: { pos: [44, -50, 72], look: [12, -58, 30] }, ease: ease.inOut, push: 0, drift: 0.2 })
    // S9 tunnel site at the east end
    .follow(T0(9), (t, u) => ({ pos: at3(HALF - lerp(80, 24, u), lerp(14, 8, u), lerp(10, 6, u)), look: PORT_LOOK }), 56)
    // S10 dump trucks over the curve
    .follow(T0(10), (t, u) => { const s = truckS(0, t); return { pos: at3(s - 13, 3.2, 6.5), look: at3(s + 12, -2.3, 1.2) }; }, 56)
    // S11 Gus curling, camera alongside
    .follow(T0(11), (t, u) => { const s = (stoneS(t) + gusS(t)) / 2, f = frame(s, 1), a = lerp(-1.45, 0.65, u), r = 4.8; return { pos: [f.x + f.nx * LAT + (f.nx * Math.cos(a) - f.dx * Math.sin(a) * -1) * r, 1.45, f.z + f.nz * LAT + (f.nz * Math.cos(a) + f.dz * Math.sin(a)) * r], look: [f.x + f.nx * LAT, 1.5, f.z + f.nz * LAT] }; }, 54)
    // S12 Gus overtakes and waits
    .follow(T0(12), (t, u) => { const f = frame(-7, 1), a = lerp(-1.35, -0.5, u), r = lerp(8.5, 7.5, u); return { pos: [f.x + f.nx * LAT + (f.nx * Math.cos(a) + f.dx * Math.sin(a)) * r, 1.4, f.z + f.nz * LAT + (f.nz * Math.cos(a) + f.dz * Math.sin(a)) * r], look: [f.x + f.nx * LAT, 1.4, f.z + f.nz * LAT] }; }, 52)
    // S13 finale: follow a car toward the tunnel
    .follow(T0(13), (t, u) => { const s = lerp(60, 225, u); return { pos: at3(s - 14, 0, 6), look: at3(s + 20, -1, 1) }; }, 56)
    // S14 wide golden aerial
    .add({ t0: T0(14), from: { pos: [-160, 32, 210], look: [0, -12, 0] }, to: { pos: [-40, 16, 150], look: [40, -10, 0] }, ease: ease.linear, push: 0, drift: 0.4 })
    // S15 hero from below, the forks against the sky
    .add({ t0: T0(15), from: { pos: [170, -6, 160], look: [10, -4, 0] }, to: { pos: [95, 4, 100], look: [0, 0, 0] }, ease: ease.linear, push: 0, drift: 0.4 })
    // S16 Gus on the deck, camera eases toward him
    .follow(T0(16), (t, u) => {
      const a = lerp(-1.35, -0.15, u), r = lerp(9.2, 8.1, u), c = V(GF);
      const pos = [c.x - fG.nx * Math.cos(a) * r + fG.dx * Math.sin(a) * r, 2.0, c.z - fG.nz * Math.cos(a) * r + fG.dz * Math.sin(a) * r];
      return { pos, look: [c.x, 3.6, c.z] };
    }, 50);
  dir.punch([at(/^five$/i, T0(3)), T0(4) + 1.4, at(/^one$/i, T0(5)), at(/^fifteen/i, T0(6)), at(/^sixty/i, T0(8)), at(/^nineteen/i, T0(9)), at(/^seven/i, T0(10)), T0(12) + 0.7, at(/^two$/i, T0(13)), at(/^five$/i, T0(14)), T0(15) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 0.6, at(/^five$/i, T0(3)) ?? T0(3) + 2.5, T0(4) + 1.4, at(/^fifteen/i, T0(6)) ?? T0(6) + 3, at(/^sixty/i, T0(8)) ?? T0(8) + 2, T0(10) + 0.5, T0(12) + 1.3, T0(15) + 0.4, T0(16) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.6, type: 'thud' }, { t: T0(4) + 0.6, type: 'thud' }, { t: T0(13) + 0.6, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- self-check: camera never inside terrain or bridge parts ----------------
  {
    const upd = t => updaters.forEach(f => f(t));
    const solids = []; [bridge, portal, ...piers.map(p => p.fork), ...piers.map(p => p.col), ...abuts.map(a => a.g)].forEach(o => o.traverse(x => x.isMesh && solids.push(x)));
    const bad = [], box = new THREE.Box3();
    for (let t = 0; t < END; t += 0.1) {
      upd(t); dir.apply(t); scene.updateMatrixWorld(true);
      const c = camera.position, gy = height(c.x, c.z);
      if (c.y < gy + 2.0) bad.push(`t=${t.toFixed(1)} terrain ${(c.y - gy).toFixed(1)}`);
      for (const m of solids) {
        let v = true; for (let o = m; o; o = o.parent) if (!o.visible) { v = false; break; }
        if (!v) continue;
        box.setFromObject(m).expandByScalar(0.6);
        if (box.containsPoint(c)) { bad.push(`t=${t.toFixed(1)} inside mesh at ${m.getWorldPosition(new THREE.Vector3()).toArray().map(v => v.toFixed(0))}`); break; }
      }
    }
    console.error('sunniberg self-check: ' + (bad.length ? bad.slice(0, 40).join(' | ') : 'camera clear'));
    upd(0);
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
