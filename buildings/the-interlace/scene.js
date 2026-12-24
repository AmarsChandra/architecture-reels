// The Interlace — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, mergeBoxes, palms, arrow, layout, E, BL, BW, FL, H } from './lib.js';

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
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const Y = V3(0, 1, 0), Z = V3(0, 0, 1);
  const qYaw = a => new THREE.Quaternion().setFromAxisAngle(Y, a);
  const qZ = a => new THREE.Quaternion().setFromAxisAngle(Z, a);

  // ---------------- world: tropical Singapore site ----------------
  kit.plane(scene, [3000, 3000], P.grass, [0, -0.05, 0]);
  kit.plane(scene, [1600, 16], 0x5d6166, [0, 0.02, 222]);                  // Alexandra Road
  kit.plane(scene, [16, 1600], 0x5d6166, [-242, 0.03, 0]);                 // Depot Road
  for (let x = -790; x < 800; x += 12) kit.box(scene, [5, 0.04, 0.4], 0xf4f2ec, [x, 0.04, 222]);
  kit.plane(scene, [420, 5], 0xe8dcc0, [0, 0.04, 168]);                    // garden path
  // surrounding city: tall Singapore towers outside the site
  const rc = rng(808), A = [], B = [];
  for (let x = -760; x < 760; x += 30) for (let z = -760; z < 760; z += 30) {
    const d = Math.hypot(x, z); if (d < 300 || d > 760 || Math.abs(z - 222) < 26 || Math.abs(x + 242) < 26 || rc() > 0.7) continue;
    const w = 30 * (0.45 + rc() * 0.3), dd = 30 * (0.45 + rc() * 0.3), h = 14 + Math.pow(rc(), 1.6) * 120;
    (rc() > 0.5 ? A : B).push({ p: [x, h / 2, z], s: [w, h, dd] });
  }
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const inst = (list, color) => {
    const m = new THREE.InstancedMesh(unit, kit.mat(color), list.length), o = new THREE.Object3D();
    list.forEach((b, i) => { o.position.set(...b.p); o.scale.set(...b.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = m.receiveShadow = true; scene.add(m);
  };
  inst(A, 0xc3c9d0); inst(B, 0xdcd3c2);
  // palms along the road and around the site
  const rp = rng(21), palmList = [];
  for (let x = -200; x <= 200; x += 13) palmList.push([x + rp() * 4, 180 + rp() * 6, 9 + rp() * 5, rp() * 6]);
  for (let z = -200; z <= 160; z += 14) palmList.push([-222 + rp() * 4, z, 9 + rp() * 5, rp() * 6]);
  for (let i = 0; i < 40; i++) { const a = rp() * Math.PI * 2, r = 200 + rp() * 70; palmList.push([Math.cos(a) * r, Math.min(160, Math.sin(a) * r), 8 + rp() * 6, rp() * 6]); }
  palms(scene, kit, palmList);
  for (let i = 0; i < 30; i++) kit.tree(scene, [-210 + rp() * 420, 0, 192 + rp() * 16], 1.6 + rp());

  // traffic
  const cars = [];
  for (let n = 0; n < 16; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), lane: n % 2 ? 218.5 : 225.5, v: n % 2 ? 13 : -12, x0: n * 61 });
  for (let n = 0; n < 8; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 3) % P.cars.length]), road: 'z', lane: n % 2 ? -245.5 : -238.5, v: n % 2 ? 12 : -11, x0: n * 97 });
  on(t => cars.forEach(o => {
    const s = -500 + (((o.x0 + o.v * t) % 1000) + 1000) % 1000;
    if (o.road === 'z') { o.c.position.set(o.lane, 0, s); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { o.c.position.set(s, 0, o.lane); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }
  }));
  // walkers on the garden path (hook)
  const walkers = [];
  for (let n = 0; n < 26; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1.3), x0: n * 17, v: (n % 2 ? 1 : -1) * (1.6 + (n % 3) * 0.4), z: 166 + (n % 3) * 1.6 });
  on(t => walkers.forEach(w => { w.p.position.set(-200 + (((w.x0 + w.v * t) % 400) + 400) % 400, Math.abs(Math.sin(t * 8 + w.x0)) * 0.12, w.z); }));

  // ---------------- the 31 blocks ----------------
  const LAY = layout();
  const blocks = LAY.blocks;
  const bodyMat = kit.mat(0xefe9dd), glassMat = kit.mat(0x9fb6c4, { roughness: 0.35 }), trimMat = kit.mat(0xfbf9f4);
  const bodyGeo = new THREE.BoxGeometry(BL - 0.6, H - 0.2, BW - 0.6); bodyGeo.translate(0, H / 2, 0);
  const glassBoxes = [], trimBoxes = [];
  for (let f = 0; f < 6; f++) {
    glassBoxes.push({ s: [BL - 0.2, 1.7, BW - 0.2], p: [0, f * FL + 1.75, 0] });
    trimBoxes.push({ s: [BL, 0.35, BW], p: [0, f * FL + 0.2, 0] });
    if (f === 0) continue;
    for (const s of [1, -1]) for (let x = -31 + (f % 2) * 3; x <= 31; x += 6.5) {
      trimBoxes.push({ s: [3.8, 0.3, 1.7], p: [x, f * FL + 0.15, s * (BW / 2 + 0.85)] });
      trimBoxes.push({ s: [3.8, 1.0, 0.12], p: [x, f * FL + 0.8, s * (BW / 2 + 1.65)] });
    }
  }
  trimBoxes.push({ s: [BL, 1.0, 0.4], p: [0, H + 0.5, BW / 2 - 0.2] }, { s: [BL, 1.0, 0.4], p: [0, H + 0.5, -BW / 2 + 0.2] });
  const glassGeo = mergeBoxes(glassBoxes), trimGeo = mergeBoxes(trimBoxes);
  const gardenMat = kit.mat(P.garden);
  const blockRoot = new THREE.Group(); scene.add(blockRoot);
  const rg = rng(31);
  blocks.forEach((b, k) => {
    const g = new THREE.Group();
    const mk = (geo, m) => { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; g.add(x); return x; };
    b.body = mk(bodyGeo, bodyMat); b.glass = mk(glassGeo, glassMat); b.trim = mk(trimGeo, trimMat);
    const gd = new THREE.Group(); gd.position.y = H; g.add(gd);
    kit.box(gd, [30, 0.6, 12.5], 0, [0, 0, 0], { material: gardenMat });
    for (const [x, z] of [[-10, -3], [-3, 3], [4, -3.5], [11, 3]]) kit.tree(gd, [x + (rg() - 0.5) * 2, 0.5, z], 1.1 + rg() * 0.5);
    gd.visible = false; b.garden = gd;
    b.g = g; g.visible = false; blockRoot.add(g);
    b.finalP = V3(b.mx, b.L * H, b.mz); b.finalQ = qYaw(b.yaw);
  });
  const setPose = (b, p, q) => { b.g.position.copy(p); b.g.quaternion.copy(q); };

  // tower grid ("the usual"): 3 rows, towers stand on their ends and later tip over towards +z
  const ROWS = [{ hz: -110, n: 11 }, { hz: -20, n: 10 }, { hz: 70, n: 10 }], towers = [];
  ROWS.forEach((r, ri) => { for (let i = 0; i < r.n; i++) towers.push({ x: (i - (r.n - 1) / 2) * 26, hz: r.hz, ri, i }); });
  const lift = blocks.map((b, k) => k).sort((p, q) => blocks[p].L - blocks[q].L || blocks[p].mx - blocks[q].mx);
  // keep the S6 hero block (row 3, right end) and Gus' tower (row 3, i = 5) on predictable slots
  lift.forEach((k, n) => { blocks[k].tw = towers[(n * 7) % 31]; blocks[k].order = n; });
  const towerPose = (b, a, dy = 0) => {
    const q = qYaw(-Math.PI / 2).multiply(qZ(a));
    const p = V3(b.tw.x, dy, b.tw.hz).add(V3(BL / 2, 0, 0).applyQuaternion(q));
    return { p, q };
  };
  const heroB = blocks.find(b => b.tw.ri === 2 && b.tw.i === 9);
  const gusTw = towers.find(t => t.ri === 2 && t.i === 5);

  // cores at every vertex
  const coreMat = kit.mat(0xd3cdc2);
  const cores = LAY.verts.map(v => { const m = kit.box(scene, [8, (v.top + 1) * H + 1, 8], 0, [v.x, 0, v.z], { material: coreMat }); m.visible = false; return m; });
  // cranes
  const cranes = [[-215, -60], [215, 70], [40, -205]].map(([x, z]) => kit.crane(scene, [x, z], 120, 150));
  cranes.forEach(c => (c.group.visible = false));

  // courtyards: trees, palms, people, pools
  const yard = new THREE.Group(); scene.add(yard); yard.visible = false;
  const ry = rng(8), yardPeople = [], pools = [];
  const poolMat = kit.mat(0x5fc4e0, { roughness: 0.25, metalness: 0.1, emissive: 0x2a8fb0, emissiveIntensity: 0.25 });
  LAY.cells.forEach(([cx, cz], ci) => {
    kit.box(yard, [0.1, 0.1, 0.1], 0xffffff, [cx, 0, cz]);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(21, 21, 0.25, 6), kit.mat(0xe9e0cc)); deck.position.set(cx, 0.1, cz); deck.receiveShadow = true; yard.add(deck);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.5, 6), poolMat); pool.position.set(cx, 0.2, cz); pool.receiveShadow = true; scene.add(pool); pool.visible = false; pools.push(pool);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + ry(), r = 25 + ry() * 6; if (ci === 0 && Math.cos(a) < -0.2 && Math.sin(a) > -0.3) continue; kit.tree(yard, [cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r], 1.3 + ry() * 0.6); }
    for (let i = 0; i < 6; i++) yardPeople.push({ p: kit.person(yard, [0, 0, 0], 1.2), cx, cz, r: 17 + ry() * 3, a0: ry() * 6.3, v: (ry() > 0.5 ? 1 : -1) * (0.08 + ry() * 0.06) });
  });
  const yardPalms = [];
  LAY.cells.forEach(([cx, cz], ci) => { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.4; if (ci === 0 && Math.cos(a) < -0.2 && Math.sin(a) > -0.3) continue; yardPalms.push([cx + Math.cos(a) * 22, cz + Math.sin(a) * 22, 8 + (i % 3) * 2, i]); } });
  palms(yard, kit, yardPalms);
  on(t => yardPeople.forEach((o, n) => { const a = o.a0 + o.v * t; o.p.position.set(o.cx + Math.cos(a) * o.r, Math.abs(Math.sin(t * 8 + n)) * 0.12, o.cz + Math.sin(a) * o.r); }));

  // ---------------- props for single beats ----------------
  // S0: little houses raining onto the lawn
  const houses = [], rh = rng(40);
  for (let n = 0; n < 44; n++) {
    const g = new THREE.Group();
    kit.box(g, [3.6, 2.8, 3.6], [0xf4efe6, 0xf2d9b8, 0xdfe9ef][n % 3], [0, 0, 0]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 2, 4), kit.mat([0xe86a5c, 0xd9774a, 0x4f8fd6][n % 3])); roof.rotation.y = Math.PI / 4; roof.position.y = 3.8; roof.castShadow = true; g.add(roof);
    g.position.set(-150 + rh() * 300, 0, 120 + rh() * 38); g.rotation.y = rh() * 6; scene.add(g); g.visible = false;
    houses.push({ g, x: g.position.x, t: 0.25 + rh() * 3.6 });
  }
  // S3 + S13 + S17 wind arrows
  const windA = []; for (let n = 0; n < 26; n++) windA.push(arrow(kit, scene, 0x7fd0ff, 1.6));
  const yardA = []; for (let n = 0; n < 22; n++) yardA.push(arrow(kit, scene, 0xff8a3d, 0.9));
  const gustA = []; for (let n = 0; n < 9; n++) gustA.push(arrow(kit, scene, 0xbff0ff, 0.6));
  [...windA, ...yardA, ...gustA].forEach(a => (a.visible = false));
  // parked cars between the towers (the gloomy car park)
  const parked = [];
  for (let n = 0; n < 40; n++) parked.push(kit.car(scene, [-120 + (n % 20) * 12.5, 0, n < 20 ? 88 : 98], P.cars[n % P.cars.length], Math.PI / 2));
  // S9 x-ray: furniture inside the spanning block
  const span = blocks.filter(b => b.outer && b.L === 3).sort((p, q) => q.mz - p.mz)[0];
  const spanCores = cores.filter((c, n) => [span.A, span.B].some(v => Math.hypot(v.x - LAY.verts[n].x, v.z - LAY.verts[n].z) < 1));
  const xray = { body: kit.mat(0xffb8a8, { unique: true, transparent: true, opacity: 0.28 }) };
  const furn = new THREE.Group(); span.g.add(furn); furn.visible = false;
  for (let f = 0; f < 6; f++) for (let x = -30; x <= 30; x += 7.5) {
    const c = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][(f + x / 7.5 + 8) % 4 | 0];
    kit.box(furn, [2.4, 0.9, 1.2], c, [x, f * FL + 0.1, -2]);                 // sofa
    kit.box(furn, [1.6, 0.8, 1.6], 0x8a6a4a, [x + 2.6, f * FL + 0.1, 2.5]);   // table
    if ((f + x) % 3 === 0) kit.person(furn, [x - 1.5, f * FL, 3], 1.0);
  }
  const sagA = []; for (let n = 0; n < 3; n++) { const a = arrow(kit, scene, 0xe8402f, 1.4); a.rotation.z = -Math.PI / 2; a.visible = false; sagA.push(a); }
  // S10 transfer girders under the spanning block
  const girMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.3 });
  const girders = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 3.4, BW + 3), girMat); m.castShadow = true; m.visible = false; span.g.add(m); m.userData.s = s; return m; });
  // S11 the sun
  const sunG = new THREE.Group(); scene.add(sunG); sunG.visible = false;
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(26, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd34d, fog: false })); sunG.add(sunBall);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(36, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.35, fog: false })); sunG.add(glow);
  const rays = new THREE.Group(); sunG.add(rays);
  for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(5, 26, 1), new THREE.MeshBasicMaterial({ color: 0xffc23d, fog: false })); const a = i / 12 * Math.PI * 2; r.position.set(Math.cos(a) * 52, Math.sin(a) * 52, 0); r.rotation.z = a - Math.PI / 2; rays.add(r); }
  // S17 Gus' sunbed + splash
  const [c0x, c0z] = LAY.cells[0];
  const bed = new THREE.Group(); scene.add(bed); bed.position.set(c0x - 19.5, 0, c0z + 2);
  kit.box(bed, [5, 0.5, 2], 0xffffff, [0, 0.5, 0]); const back = kit.box(bed, [2, 0.3, 2], 0xffffff, [-2.6, 1.3, 0]); back.rotation.z = 0.7;
  kit.box(bed, [5.2, 0.12, 2.1], 0x4f8fd6, [0, 1.0, 0]);
  const umb = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.4, 8), kit.mat(0xe86a5c)); umb.position.set(0.5, 4.2, -2.2); umb.castShadow = true; bed.add(umb);
  kit.box(bed, [0.15, 4, 0.15], 0xffffff, [0.5, 0, -2.2]);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.18, 8, 28), kit.mat(0xffffff, { unique: true, transparent: true })); ring.rotation.x = Math.PI / 2; scene.add(ring); ring.visible = false;
  const drops = []; for (let n = 0; n < 14; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), kit.mat(0xe8f7ff)); scene.add(d); d.visible = false; drops.push(d); }
  // confetti for the award
  const conf = []; const rcf = rng(77);
  for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.8), new THREE.MeshBasicMaterial({ color: P.cars[n % 6], side: THREE.DoubleSide, fog: false })); scene.add(m); m.visible = false; conf.push({ m, x: (rcf() - 0.5) * 1.4, y: rcf(), z: 8 + rcf() * 24, v: 0.12 + rcf() * 0.12, sp: rcf() * 6 }); }

  // Gus
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const topB = blocks.filter(b => b.L === 3 && !b.outer).sort((p, q) => (q.mx + q.mz) - (p.mx + p.mz))[0];

  // ---------------- labels: world-space and camera-locked (HUD, always in frame) ----------------
  const hudL = (text, h = 3.2, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color, depthTest: false }); s.visible = false; s.userData.hud = true; return s; };
  const L = {
    homes: hudL('1,040 HOMES', 3.6), park: hudL('…IN A PARK', 3.0, '#bff59a'),
    towers: hudL('THE USUAL', 3.0), breeze: hudL('NO BREEZE', 3.2, '#ffd0c4'), gloom: hudL('ALL SHADOW', 3.0, '#ffd0c4'),
    six: hudL('6 STOREYS', 3.2), seventy: hudL('70 m LONG', 3.2),
    n31: hudL('31 BLOCKS', 3.4), n24: hudL('24 STOREYS', 3.0), n8: hudL('8 COURTYARDS', 3.0),
    bridge: hudL('= A BRIDGE', 3.4, '#ffd0c4'), girder: hudL('BRIDGE GIRDERS', 3.0, '#ffd2c8'),
    hot: hudL('HOT + STICKY', 3.4, '#ffe08a'), cool: hudL('WIND + WATER = COOL', 2.8, '#c8f4ff'), shade: hudL('ALL-DAY SHADE', 3.2),
    green: hudL('112% GREEN', 3.8, '#c9f7a6'), wb1: hudL('WORLD BUILDING', 3.0, '#ffe08a'), wb2: hudL('OF THE YEAR 2015', 3.0, '#ffe08a'),
    title: hudL('THE INTERLACE', 4.2), sub: hudL('Singapore · 2013', 2.4),
  };
  const hudSpec = new Map();   // sprite -> [dx, dy, t0, t1]
  const hud = (s, t0, t1, dx, dy) => hudSpec.set(s, [dx, dy, t0, t1]);
  const bubHey = kit.bubble(scene, 'Woo-hoo!', [0, 0, 0], 1.6); bubHey.visible = false;
  const bubSplash = kit.bubble(scene, 'SPLASH!', [0, 0, 0], 2.0); bubSplash.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); bubNext.visible = false;
  const bubCoo = kit.bubble(scene, 'Nice view!', [0, 0, 0], 1.6); bubCoo.visible = false;

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const sp = span.finalP, spDir = V3(Math.cos(span.yaw), 0, -Math.sin(span.yaw));
  const spN = V3(0, 0, 1);    // span block is on the north (+z) outer edge
  const [c2x, c2z] = LAY.cells[2];
  const tp = topB.finalP;
  const fac = (() => {        // S11: block on the c0 courtyard rim we rise past
    const b = blocks.filter(b => b.cells.includes(0) && b.L === 2).sort((p, q) => q.mx - p.mx)[0];
    const n = V3(c0x - b.mx, 0, c0z - b.mz).normalize();
    return { b, n, f: V3(b.mx, 0, b.mz).addScaledVector(n, BW / 2) };
  })();
  const ft = fac.f;
  const sunPos = V3(ft.x, 0, ft.z).addScaledVector(fac.n, -380).setY(300);
  sunG.position.copy(sunPos);

  dir.follow(0, (t, u) => ({ pos: [lerp(-150, 30, u), lerp(5, 9, u), lerp(196, 188, u)], look: [lerp(-95, 70, u), 3, lerp(140, 136, u)] }))
    .add({ t0: T0(1), from: { pos: [-150, 6, 128], look: [-40, 30, 50] }, to: { pos: [-55, 62, 118], look: [10, 40, 40] }, push: 0.05 })
    .add({ t0: T0(2), from: { pos: [gusTw.x + 34, 88, gusTw.hz + 30], look: [gusTw.x, 71, gusTw.hz - 9.6] }, to: { pos: [gusTw.x + 13, 76, gusTw.hz + 6], look: [gusTw.x, 71.5, gusTw.hz - 9.6] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [95, 50, 185], look: [20, 28, 70] }, to: { pos: [-45, 18, 140], look: [-40, 24, 60] }, drift: 0.3 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 250, radius2: 215, height: 115, height2: 70, a0: 0.9, a1: 0.05, lookY: 26 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [152, 15, 60], look: [125, 9, 85] }, to: { pos: [144, 9, 150], look: [125, 8, 160] }, ease: ease.linear, push: 0, drift: 0.05 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 330, radius2: 250, height: 150, height2: 95, a0: -0.5, a1: 0.45, lookY: 35 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 215, radius2: 175, height: 120, height2: 80, a0: 0.75, a1: 1.65, lookY: 32 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [sp.x + 58, sp.y + 28, sp.z + 80], look: [sp.x + 4, sp.y + 9, sp.z] }, to: { pos: [sp.x + 4, sp.y + 11, sp.z + 36], look: [sp.x - 8, sp.y + 8, sp.z] }, push: 0, drift: 0.3 })
    .add({ t0: T0(10), from: { pos: [sp.x - 60, sp.y - 16, sp.z + 52], look: [sp.x - 10, sp.y - 2, sp.z] }, to: { pos: [sp.x + 22, sp.y - 10, sp.z + 36], look: [sp.x, sp.y - 1, sp.z] }, push: 0, drift: 0.1 })
    .follow(T0(11), (t, u) => {
      const k = ease.cruise(u), p = V3(ft.x, 0, ft.z).addScaledVector(fac.n, lerp(30, 40, k));
      const side = V3(-fac.n.z, 0, fac.n.x);
      p.addScaledVector(side, lerp(-14, 6, k)).setY(lerp(16, 52, k));
      const lk = V3(ft.x, lerp(45, 120, k), ft.z).lerp(sunPos, lerp(0.15, 0.8, k));
      return { pos: p.toArray(), look: lk.toArray() };
    })
    .follow(T0(12), (t, u) => {
      const k = clamp((t - T0(12)) / (T1(13) - T0(12)));
      const e = ease.cruise(k);
      const x = lerp(c0x - 30, c0x + 2, e), y = k < 0.12 ? lerp(34, 6, ease.out(k / 0.12)) : lerp(6, 4.2, (k - 0.12) / 0.88);
      return { pos: [x, y, c0z + 16 - 4 * e], look: [x + 22, 2.5, c0z - 2] };
    })
    .follow(T0(14), (t, u) => { const a = lerp(2.3, 3.2, ease.cruise(u)); return { pos: [c2x + Math.sin(a) * 30, lerp(24, 18, u), c2z + Math.cos(a) * 30], look: [c2x - Math.sin(a) * 18, 6, c2z - Math.cos(a) * 18] }; })
    .follow(T0(15), (t, u) => {
      const k = clamp((t - T0(15)) / (T1(16) - T0(15)));
      const x = lerp(-165, 45, ease.cruise(k)), y = k < 0.15 ? lerp(30, 92, ease.out(k / 0.15)) : lerp(92, 125, (k - 0.15) / 0.85);
      return { pos: [x, y, lerp(-40, 10, k)], look: [x + 62, lerp(66, 30, k), lerp(-10, 14, k)] };
    })
    .add({ t0: T0(17), from: { pos: [c0x - 30, 5.5, c0z + 17], look: [c0x - 18, 1.8, c0z + 1] }, to: { pos: [c0x - 21, 4.2, c0z + 13], look: [c0x - 9, 1.6, c0z] }, push: 0, drift: 0.2 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 235, radius2: 190, height: 140, height2: 95, a0: -0.6, a1: 0.35, lookY: 34 }, push: 0 })
    .follow(T0(19), (t, u) => {
      const k = clamp((t - T0(19)) / (timing.duration - T0(19)));
      const e = ease.inOut(Math.min(1, k * 1.35)), a = 0.8 - 0.9 * e - 0.25 * k;
      const r = lerp(230, 15, e), h = lerp(110, 7, e);
      return { pos: [tp.x + Math.sin(a) * r, tp.y + H + h, tp.z + Math.cos(a) * r], look: [tp.x, tp.y + H + lerp(-30, 1.8, e), tp.z] };
    });

  // punch-zooms on punchlines + numbers
  dir.punch([T0(2), T0(4), T0(5) + 0.7, T0(12), T0(15), at(/040|^1$/), at(/^70/), at(/^31/), at(/^24/), at(/^eight/i, T0(8)), at(/^bridge/i, T0(9)), at(/^112/), at(/2015/), T0(19) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD placements [dx, dy] as fractions of the half-frame
  hud(L.homes, at(/040|^1$/, 0, 1.2), T0(1), 0, 0.42);
  hud(L.park, at(/^park/i, 0, 3.8), T0(1), 0, 0.22);
  hud(L.towers, T0(1) + 0.8, T0(2), 0, 0.5);
  hud(L.breeze, at(/^breeze/i, T0(3), T0(3) + 1), T0(4), 0, 0.5);
  hud(L.gloom, at(/^gloomy/i, T0(3), T0(3) + 3), T0(4), 0, 0.3);
  hud(L.six, at(/^six/i, T0(6), T0(6) + 1.5), T0(7), 0, 0.5);
  hud(L.seventy, at(/^70/, T0(6), T0(6) + 2.8), T0(7), 0, 0.3);
  hud(L.n31, T0(8) + 0.05, T0(9), 0, 0.55);
  hud(L.n24, at(/^24/, T0(8), T0(8) + 1.6), T0(9), 0, 0.37);
  hud(L.n8, at(/^eight/i, T0(8), T0(8) + 3.2), T0(9), 0, 0.2);
  hud(L.bridge, at(/^bridge/i, T0(9), T0(9) + 2.8), T0(10), 0, 0.5);
  hud(L.girder, T0(10) + 0.8, T0(11), 0, 0.5);
  hud(L.hot, T0(11) + 0.25, T0(12), 0, -0.45);
  hud(L.cool, at(/^cooled/i, T0(13), T0(13) + 4.5), T0(14), 0, 0.5);
  hud(L.shade, T0(14) + 0.4, T0(15), 0, 0.5);
  hud(L.green, at(/^112/, T0(16), T0(16) + 3.5), T0(17), 0, 0.42);
  hud(L.wb1, T0(18) + 1.2, T0(19), 0, 0.5);
  hud(L.wb2, at(/2015/, T0(18), T0(18) + 1.4), T0(19), 0, 0.33);
  hud(L.title, T0(19) + 0.6, T0(20) + 0.2, 0, 0.5);
  hud(L.sub, T0(19) + 1.1, T0(20) + 0.2, 0, 0.33);

  const _f = V3(0, 0, 0), _r = V3(0, 0, 0), _u = V3(0, 0, 0);
  const HD = 40;
  function placeHud(t) {
    _f.set(0, 0, -1).applyQuaternion(camera.quaternion); _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const half = HD * Math.tan(25 * Math.PI / 180);
    for (const [s, [dx, dy, t0, t1]] of hudSpec) {
      s.visible = t >= t0 && t < t1; if (!s.visible) continue;
      s.position.copy(camera.position).addScaledVector(_f, HD).addScaledVector(_r, dx * half).addScaledVector(_u, dy * half);
      pop(s, t, t0);
    }
    // confetti falls through the frame during the award
    conf.forEach((c, n) => {
      c.m.visible = t >= T0(18) + 0.3 && t < T0(19);
      if (!c.m.visible) return;
      const yy = 1.3 - (((c.y + (t - T0(18)) * c.v * 3) % 1.6)) * 1.6;
      const d = c.z, hh = d * Math.tan(25 * Math.PI / 180);
      c.m.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, c.x * hh + Math.sin(t * 2 + n) * 0.6).addScaledVector(_u, yy * hh);
      c.m.rotation.set(t * 3 + c.sp, t * 2.3 + n, 0);
    });
  }

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    // sun: sweep during the shade beat, else default
    if (gk <= 0) {
      if (t >= T0(14) && t < T0(15)) {
        const k = prog(t, T0(14), D(14) + 0.2, ease.linear), a = lerp(-1.3, 1.3, k);
        sun.target.position.set(c2x, 0, c2z); sun.position.set(c2x + Math.sin(a) * 200, 150, c2z + Math.cos(a) * 90 - 60);
      } else { sun.target.position.set(0, 0, 0); sun.position.set(120, 200, 140); }
    }

    // S0 houses rain down
    houses.forEach(h => { h.g.visible = t < T0(1) + 0.6 && t >= h.t; if (!h.g.visible) return; const k = prog(t, h.t, 0.5, ease.in); h.g.position.y = 40 * (1 - k) - (t > T0(1) ? (t - T0(1)) * 30 : 0); });

    // blocks
    const towersOn = t >= T0(1);
    blocks.forEach((b, k) => {
      b.g.visible = towersOn;
      if (!towersOn) return;
      const n = b.order, tw = b.tw;
      const liftT = T0(7) + 0.1 + n * ((D(7) + 0.4 - 1.3) / 30);
      if (t < liftT) {
        const riseT = T0(1) + 0.15 + (tw.ri === 2 ? 0 : 0.5 + tw.ri * 0.4) + Math.abs(tw.x) / 130 * 0.9;
        const rise = prog(t, riseT, 0.9, ease.out);
        const tipT = T0(5) - 0.15 + (2 - tw.ri) * 0.16 + (tw.i % 4) * 0.06;
        let a = Math.PI / 2;
        if (t >= T0(4) && t < tipT) a += Math.sin((t - T0(4)) * 16 + tw.i) * 0.035 * prog(t, T0(4), 0.3);
        const fall = prog(t, tipT, 0.75, ease.in);
        a = lerp(a, 0, fall);
        if (fall >= 1) a = Math.abs(Math.sin((t - tipT - 0.75) * 14)) * 0.05 * Math.max(0, 1 - (t - tipT - 0.75) * 2.5);
        const { p, q } = towerPose(b, a, -BL * (1 - rise));
        setPose(b, p, q);
      } else {
        const tp0 = towerPose(b, 0), k2 = prog(t, liftT, 1.3, ease.inOut);
        const p = tp0.p.clone().lerp(b.finalP, k2); p.y += Math.sin(k2 * Math.PI) * 45;
        setPose(b, p, tp0.q.clone().slerp(b.finalQ, ease.inOut(clamp(k2 * 1.25))));
      }
      // gardens on rooftops (S16)
      const gT = T0(16) + 0.1 + clamp((b.mx + 170) / 320) * 3.6;
      b.garden.visible = t >= gT; if (b.garden.visible) { const s = Math.max(0.01, prog(t, gT, 0.5, ease.back)); b.garden.scale.set(s, s, s); }
    });
    parked.forEach((c, n) => (c.visible = t < T0(5) - 0.1 + (n < 20 ? 0.3 : 0.3)));
    // S9 x-ray + sag, S10 girders
    const xr = t >= T0(9) && t < T0(10);
    span.body.material = xr ? xray.body : bodyMat; span.glass.visible = !xr; span.trim.visible = !xr; furn.visible = xr;
    if (xr) span.g.position.y = span.finalP.y - Math.abs(Math.sin((t - T0(9)) * 5)) * 1.2 * prog(t, T0(9) + 0.8, 0.5);
    else if (t >= T0(9)) span.g.position.y = span.finalP.y;
    sagA.forEach((a, n) => { vis(a, t, T0(9) + 1.0, T0(10)); if (!a.visible) return; const x = (n - 1) * 18; a.position.copy(span.finalP).addScaledVector(spDir, x).add(V3(0, H + 9 - ((t * 6 + n) % 3), BW / 2 + 2)); });
    const gk2 = prog(t, T0(10) + 0.6, D(10) * 0.75, ease.inOut);
    girders.forEach(g => { g.visible = t >= T0(10) + 0.5 && t < T0(11); const len = Math.max(0.01, gk2 * E / 2); g.scale.x = len; g.position.set(g.userData.s * (E / 2 - len / 2), -1.8, 0); });
    girMat.emissiveIntensity = 0.3 + 1.5 * Math.max(0, Math.sin(clamp((t - (T0(10) + 0.6 + D(10) * 0.75)) / 0.6) * Math.PI));

    // cores + cranes + courtyard
    cores.forEach((c, n) => { c.visible = t >= T0(7) && !(xr && spanCores.includes(c)); c.scale.y = Math.max(0.01, prog(t, T0(7) + n * 0.02, 0.8, ease.out)); });
    cranes.forEach((c, ci) => {
      c.group.visible = t >= T0(6) + 1 && t < T0(9);
      if (!c.group.visible) return;
      let tgt = null;
      for (const b of blocks) if (b.order % 3 === ci) { const lt = T0(7) + 0.1 + b.order * ((D(7) + 0.4 - 1.3) / 30); if (t >= lt - 0.2) tgt = b; }
      const p = tgt ? tgt.g.position : V3(0, 30, 0);
      c.aim(p.x, p.y + H + 0.5, p.z);
    });
    yard.visible = t >= T0(8);
    pools.forEach((p, n) => { p.visible = t >= T0(13) + 1.4 + n * 0.08; if (p.visible) { const s = Math.max(0.01, prog(t, T0(13) + 1.4 + n * 0.08, 0.5, ease.back)); p.scale.set(s, 1, s); } });

    // wind arrows: S3 blocked by the towers
    windA.forEach((a, n) => {
      a.visible = t >= T0(3) && t < T0(4); if (!a.visible) return;
      const lane = (n * 37) % 26, x = -110 + lane * 8.5, y = 6 + ((n * 13) % 7) * 7;
      const z = 190 - (((t - T0(3)) * 45 + n * 23) % 125);
      const squash = clamp((80 - z) / 8);
      a.position.set(x, y, Math.max(z, 72)); a.rotation.y = Math.PI / 2; a.scale.set(1.6 * (1 - 0.8 * squash), 1.6, 1.6);
      a.userData.mat.opacity = 1 - squash; a.visible = z > 72;
    });
    // S12-S13 wind through the courtyard, cooled over the pool
    const hot = new THREE.Color(0xff8a3d), cold = new THREE.Color(0x5fd3ff);
    yardA.forEach((a, n) => {
      a.visible = t >= T0(12) && t < T0(14); if (!a.visible) return;
      const x = c0x - 40 + (((t - T0(12)) * 14 + n * 7.3) % 72), z = c0z - 12 + ((n * 7) % 11) * 2.2, y = 1.6 + ((n * 5) % 4) * 1.6;
      a.position.set(x, y + Math.sin(t * 3 + n) * 0.3, z); a.rotation.y = 0;
      const cool = t > T0(13) + 1.6 ? clamp((x - (c0x - 10)) / 10) : 0;
      a.userData.mat.color.copy(hot).lerp(cold, cool); a.userData.mat.emissive.copy(a.userData.mat.color);
      a.userData.mat.opacity = clamp((x - (c0x - 40)) / 6) * clamp((c0x + 32 - x) / 6);
    });
    // S11 sun
    sunG.visible = t >= T0(11) && t < T0(12);
    if (sunG.visible) { rays.rotation.z = t * 0.8; sunG.lookAt(camera.position); const s = 1 + 0.08 * Math.sin(t * 9); sunBall.scale.setScalar(s); glow.scale.setScalar(1 + 0.15 * Math.sin(t * 6)); }

    // ---------------- Gus ----------------
    let gOn = false;
    const tr = [gusTw.x, 70.2, gusTw.hz - 9.6];
    if (t >= T0(2) - 0.2 && t < T0(3)) {
      gOn = true; const k = prog(t, T0(2) - 0.2, 0.9, ease.out);
      gus.position.set(tr[0] + lerp(-26, 0, k), tr[1] + lerp(14, 0, k), tr[2] + lerp(16, 0, k)); gus.rotation.y = -0.4 + (k >= 1 ? Math.sin(t * 7) * 0.25 : 0); gus.userData.flap(t, k < 0.98);
      gus.scale.setScalar(2.2);
    } else if (t >= T0(17) && t < T0(18)) {
      gOn = true; gus.scale.setScalar(1.6);
      const b0 = bed.position, sit = V3(b0.x + 0.6, 1.05, b0.z), wet = V3(c0x - 9, 0.45, c0z + 1);
      const gustT = at(/^blows/i, T0(17), T0(17) + 2.6) - 0.25;
      if (t < gustT) {
        const k = prog(t, T0(17), 0.8, ease.out);
        gus.position.copy(sit).add(V3(lerp(-10, 0, k), lerp(8, 0, k), lerp(6, 0, k))); gus.rotation.set(0, -0.3, k >= 1 ? -0.5 : 0); gus.userData.flap(t, k < 0.98);
      } else {
        const k = prog(t, gustT, 0.9, ease.linear);
        gus.position.copy(sit).lerp(wet, k); gus.position.y += Math.sin(k * Math.PI) * 3.5 - (k >= 1 ? 0.5 + Math.sin(t * 5) * 0.1 : 0);
        gus.rotation.set(0, -0.3, k < 1 ? -k * 9 : 0.4); gus.userData.flap(t, k < 1);
      }
      const splT = gustT + 0.9;
      ring.visible = t >= splT; if (ring.visible) { const k = prog(t, splT, 1.2, ease.out); ring.position.set(wet.x, 0.55, wet.z); ring.scale.setScalar(0.5 + k * 5); ring.material.opacity = 1 - k; }
      drops.forEach((d, n) => {
        const dt = t - splT; d.visible = dt >= 0 && dt < 1.0; if (!d.visible) return;
        const a = n / drops.length * Math.PI * 2; d.position.set(wet.x + Math.cos(a) * dt * 4, 0.6 + dt * 7 - dt * dt * 9, wet.z + Math.sin(a) * dt * 4);
      });
      gustA.forEach((a, n) => {
        const k = (t - gustT + 0.6 + n * 0.07) / 1.0; a.visible = k > 0 && k < 1; if (!a.visible) return;
        a.position.set(b0.x - 10 + k * 18, 1.2 + (n % 3) * 0.9, b0.z - 1.8 + (n % 4) * 1.1); a.rotation.y = 0; a.userData.mat.opacity = Math.sin(k * Math.PI);
      });
      bubHey.position.set(sit.x - 0.4, sit.y + 3.0, sit.z); vis(bubHey, t, T0(17) + 0.9, gustT); if (bubHey.visible) pop(bubHey, t, T0(17) + 0.9);
      bubSplash.position.set(wet.x - 3.5, 3.0, wet.z); vis(bubSplash, t, splT + 0.1, T0(18)); if (bubSplash.visible) pop(bubSplash, t, splT + 0.1);
    } else if (t >= T0(20) - 0.4) {
      gOn = true; gus.scale.setScalar(1.5); gus.rotation.set(0, 0, 0);
      const k = prog(t, T0(20) - 0.4, 1.1, ease.out), q = tp.clone().setY(tp.y + H + 0.6);
      gus.position.set(q.x + lerp(-20, 0, k), q.y + lerp(12, 0, k), q.z + lerp(14, 0, k)); gus.rotation.y = 0.9 + (k >= 1 ? Math.sin(t * 3) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
      bubNext.position.set(q.x + 0.2, q.y + 2.8, q.z); vis(bubNext, t, T0(20) + 0.7, 1e9); if (bubNext.visible) pop(bubNext, t, T0(20) + 0.7);
    }
    if (t < T0(17) || t >= T0(18)) { ring.visible = false; drops.forEach(d => (d.visible = false)); gustA.forEach(a => (a.visible = false)); bubHey.visible = bubSplash.visible = false; }
    if (t < T0(20)) bubNext.visible = false;
    gus.visible = gOn;
    bed.visible = t >= T0(13);

    // camera-locked labels last (camera must be at this frame's pose)
    dir.apply(t); camera.updateMatrixWorld();
    placeHud(t);
  });

  // ---------------- framing checks (raycast against the finished stack) ----------------
  blocks.forEach(b => { setPose(b, b.finalP, b.finalQ); b.g.visible = true; });
  cores.forEach(c => (c.visible = true));
  scene.updateMatrixWorld(true);
  const occ = []; blockRoot.traverse(o => o.isMesh && occ.push(o)); cores.forEach(c => occ.push(c));
  const checks = [
    ['S9 span', [sp.x + 14, sp.y + 12, sp.z + 40], [sp.x, sp.y + 9, sp.z + 8]],
    ['S10 girder', [sp.x - 60, sp.y - 16, sp.z + 52], [sp.x - 10, sp.y - 2, sp.z + 8]],
    ['S10 girder end', [sp.x + 22, sp.y - 10, sp.z + 36], [sp.x, sp.y - 1, sp.z + 8]],
    ['S14 yard', [c2x + Math.sin(2.2) * 30, 40, c2z + Math.cos(2.2) * 30], [c2x, 0, c2z]],
    ['S14 yard end', [c2x + Math.sin(3.3) * 24, 30, c2z + Math.cos(3.3) * 24], [c2x, 0, c2z]],
    ['S17 gus', [c0x - 30, 5.5, c0z + 17], [c0x - 17, 1.6, c0z + 1]],
    ['S20 top', [tp.x + Math.sin(-0.35) * 15, tp.y + H + 7, tp.z + Math.cos(-0.35) * 15], [tp.x, tp.y + H + 1.8, tp.z]],
  ];
  checks.forEach(([n, a, b]) => { if (!kit.isClear(occ, a, b, 2)) console.error('BLOCKED', n); });
  blocks.forEach(b => (b.g.visible = false));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const [s, [, , t0]] of hudSpec) sfx.push({ t: t0, type: 'pop' });
  sfx.push({ t: T0(5) + 0.6, type: 'thud' }, { t: T0(5) + 0.9, type: 'thud' }, { t: T0(10) + 0.6 + D(10) * 0.75, type: 'ding' }, { t: T0(13) + 1.4, type: 'pop' },
    { t: (at(/^blows/i, T0(17), T0(17) + 2.6) - 0.25) + 0.9, type: 'thud' }, { t: T0(20) + 0.7, type: 'pop' }, { t: T0(18) + 1.2, type: 'ding' });

  console.error(`interlace: ${blocks.length} blocks, levels ${[0, 1, 2, 3].map(l => blocks.filter(b => b.L === l).length)}, span L${span.L} at ${sp.x.toFixed(0)},${sp.z.toFixed(0)}, top ${tp.x.toFixed(0)},${tp.z.toFixed(0)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
