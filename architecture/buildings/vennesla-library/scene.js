// Vennesla Library and Culture House (Norway) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Story: one repeated element (a curved glulam rib) does every job: roof, wall, shelves, nooks, lights, air.
import { instBoxes, instGeo, withFollow, liveLabel, placeHud, local, headPivot,
  NR, SP, HL, HW, HH, ribX, ribParams, ribGeo, ribInner, HOUSE, house, pine } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wAt = (re, i) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xd8362f, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const WOOD = 0xd9a86c, WOOD2 = 0xc8915a, WOODL = 0xe8c38f;
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);

  // ---------------- ground, square, street ----------------
  const groundMat = kit.mat(0x9fc47e, { unique: true, transparent: true });
  const ground = kit.box(scene, [2400, 0.1, 2400], 0, [0, -0.1, 0], { material: groundMat });
  const paving = kit.box(scene, [60, 0.06, 56], 0xcfc8bb, [HL + 26, 0, 4]);   // town square paving
  for (let x = HL + 2; x < HL + 56; x += 4) kit.box(scene, [0.12, 0.07, 56], 0xbab3a6, [x, 0, 4]);
  const plot = kit.box(scene, [2*HL + 6, 0.05, 2*HW + 6], 0xd6d0c4, [0, 0, 0]);  // plot
  kit.box(scene, [1400, 0.06, 9], 0x5f6368, [0, 0.01, 36]);                    // main street
  for (const sz of [-1, 1]) kit.box(scene, [1400, 0.12, 3], 0xc9c3b6, [0, 0.01, 36 + sz * 6]);
  { const d = []; for (let x = -600; x < 600; x += 6) d.push({ p: [x, 0.08, 36], s: [3, 0.02, 0.25] }); instBoxes(scene, kit.mat(0xf2efe6), d, false); }
  // lamp posts and fence along the street (close detail for the hook)
  { const posts = [], heads = [], fence = [];
    for (let x = -300; x < 320; x += 11) { posts.push({ p: [x, 2.5, 29.6], s: [0.18, 5, 0.18] }); heads.push({ p: [x, 5, 30.2], s: [0.4, 0.25, 1.2] }); }
    for (let x = -300; x < 320; x += 1.6) if (x > HL + 56 || x < -HL - 40) fence.push({ p: [x, 0.5, 27.6], s: [0.12, 1.0, 0.12] });
    instBoxes(scene, kit.mat(0x40454b), posts); instBoxes(scene, kit.mat(0xfff1c4), heads, false); instBoxes(scene, kit.mat(0xf3efe6), fence); }

  // houses: rows along the street, scattered town beyond
  const rh = rng(4706);
  for (let x = -420; x < 440; x += 13 + rh() * 4) {
    house(kit, scene, x, 49 + rh() * 3, Math.PI, HOUSE[Math.floor(rh() * HOUSE.length)], 0.95 + rh() * 0.25);
    if (x > HL + 62 || x < -HL - 46) house(kit, scene, x + 4, 21 - rh() * 3, 0, HOUSE[Math.floor(rh() * HOUSE.length)], 0.95 + rh() * 0.25);
  }
  for (let n = 0; n < 90; n++) {
    const x = -380 + rh() * 760, z = rh() < 0.5 ? -60 - rh() * 160 : 70 + rh() * 140;
    house(kit, scene, x, z, rh() * Math.PI, HOUSE[Math.floor(rh() * HOUSE.length)], 1 + rh() * 0.3);
  }
  // forested hills all round (instanced cones on mounds)
  { const cones = [], trunks = [], mounds = [];
    for (let n = 0; n < 26; n++) { const a = n / 26 * Math.PI * 2, r = 330 + rh() * 90; mounds.push({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], s: [150 + rh() * 80, 30 + rh() * 40, 150 + rh() * 80] }); }
    const hillGeo = new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    instGeo(scene, hillGeo, kit.mat(0x4f7d4f), mounds, false);
    for (let n = 0; n < 700; n++) {
      const a = rh() * Math.PI * 2, r = 120 + rh() * 200; const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(z - 36) < 14 || (Math.abs(x) < 90 && Math.abs(z) < 60)) continue;
      const s = 0.8 + rh() * 0.9; cones.push({ p: [x, 2.6 * s, z], s: [s, s, s] }); trunks.push({ p: [x, 0.6 * s, z], s: [0.5 * s, 1.2 * s, 0.5 * s] });
    }
    instGeo(scene, new THREE.ConeGeometry(2.2, 5.5, 7), kit.mat(0x3f6f4a), cones); instBoxes(scene, kit.mat(0x6b4f36), trunks); }
  for (const [x, z] of [[HL + 10, -20], [HL + 48, -18], [HL + 50, 26], [-HL - 8, 18], [-HL - 6, -18], [HL + 8, 24]]) pine(kit, scene, x, z, 1.1);

  // parked and moving cars
  const parked = [];
  for (let x = -280; x < 300; x += 9 + rh() * 9) if (rh() < 0.6) parked.push(kit.car(scene, [x, 0, 31.8], kit.mat ? style.PALETTE.cars[Math.floor(rh() * 7)] : 0xffffff, 0));
  const movers = [];
  for (let n = 0; n < 10; n++) movers.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], 0), x0: n * 70, v: n % 2 ? 11 : -9, z: n % 2 ? 34 : 38 });
  on(t => movers.forEach(m => { const x = -350 + (((m.x0 + m.v * t) % 700) + 700) % 700; m.c.position.set(x, 0, m.z); m.c.rotation.y = m.v > 0 ? 0 : Math.PI; }));
  // pedestrians on the pavement and in the square
  const walkers = [];
  for (let n = 0; n < 60; n++) {
    const p = local(kit, scene, [0, 0, 0], CLOTH[n % CLOTH.length]);
    walkers.push({ p, x0: -260 + n * 9, v: (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.2), z: n % 2 ? 29.3 : 42.4 });
  }
  on(t => walkers.forEach(w => { const x = -270 + (((w.x0 + 270) + w.v * t) % 540 + 540) % 540; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.06, w.z); }));
  const squareFolk = [];
  for (let n = 0; n < 22; n++) squareFolk.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(n + 3) % CLOTH.length]), a0: n * 1.9, r: 6 + (n % 6) * 2.6, v: (n % 2 ? 1 : -1) * 0.12 });
  on(t => squareFolk.forEach(f => { const a = f.a0 + f.v * t; f.p.position.set(HL + 30 + Math.cos(a) * f.r, 0, 4 + Math.sin(a) * f.r * 0.8); }));

  // existing culture house the library links to (behind the -x end)
  kit.box(scene, [26, 9, 26], 0xe9e4da, [-HL - 18, 0, -4]);
  for (let x = -HL - 29; x < -HL - 6; x += 3.2) kit.box(scene, [1.8, 1.6, 0.1], 0x3a4a5a, [x, 5.4, 9.05]);
  kit.box(scene, [8, 3.4, 8], 0xbfd4e2, [-HL - 3, 0, -4], { roughness: 0.2 });

  // ---------------- the naive box (S1-S3) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const greyMat = kit.mat(0xb7bcc2, { unique: true });
  kit.box(naive, [2 * HL, 7.6, 0.4], 0, [0, 0, -HW], { material: greyMat });
  for (const sx of [-1, 1]) kit.box(naive, [0.4, 7.6, 2 * HW], 0, [sx * HL, 0, 0], { material: greyMat });
  const naiveRoof = kit.box(naive, [2 * HL + 0.4, 0.5, 2 * HW + 0.4], 0x8f959c, [0, 7.6, 0]);
  const naiveFront = kit.box(naive, [2 * HL, 7.6, 0.4], 0, [0, 0, HW], { material: greyMat });
  for (let x = -HL + 6; x < HL; x += 8) kit.box(naiveFront, [3.5, 1.5, 0.1], 0x55687a, [x, 1.2, 0.25]);
  // clutter layers: beams, ceiling, ducts, lamps, shelves
  const layers = { beams: new THREE.Group(), ceiling: new THREE.Group(), ducts: new THREE.Group(), lamps: new THREE.Group(), shelves: new THREE.Group() };
  Object.values(layers).forEach(g => { naive.add(g); g.visible = false; });
  for (let x = -HL + 2; x < HL; x += 3) kit.box(layers.beams, [0.4, 0.7, 2 * HW], 0x8a6a4a, [x, 6.9, 0]);
  kit.box(layers.ceiling, [2 * HL - 0.6, 0.15, 2 * HW - 0.6], 0xeeeeea, [0, 5.9, 0]);
  for (let x = -HL + 2; x < HL; x += 1.2) kit.box(layers.ceiling, [0.04, 0.17, 2 * HW - 0.6], 0xcfcfca, [x, 5.9, 0]);
  for (const z of [-5, 2, 7]) { const d = kit.rod(layers.ducts, [-HL + 1, 5.3, z], [HL - 1, 5.3, z], 0.45, 0xc0c6cc); }
  for (let x = -HL + 4; x < HL; x += 5) for (const z of [-6, 0, 6]) { kit.rod(layers.lamps, [x, 5.9, z], [x, 4.7, z], 0.03, 0x333333); kit.box(layers.lamps, [1.2, 0.25, 0.4], 0xfff3c4, [x, 4.45, z], { emissive: 0xffe9a0, emissiveIntensity: 0.6 }); }
  { const sh = [], bk = [];
    for (let x = -HL + 3; x < HL - 2; x += 2.6) for (let z = -7; z <= 5; z += 3) {
      sh.push({ p: [x, 1.1, z], s: [2.0, 2.2, 0.7] });
      for (let r = 0; r < 3; r++) bk.push({ p: [x, 0.45 + r * 0.7, z + 0.36], s: [1.8, 0.45, 0.05], c: CLOTH[(r + Math.round(x)) & 7] });
    }
    instBoxes(layers.shelves, kit.mat(0x8e959c), sh); const b = instBoxes(layers.shelves, kit.mat(0xffffff), bk.map(o => ({ p: o.p, s: o.s })), false);
    const col = new THREE.Color(); bk.forEach((o, i) => b.setColorAt(i, col.set(o.c))); b.instanceColor.needsUpdate = true;
    const chairs = []; for (let n = 0; n < 40; n++) chairs.push({ p: [-HL + 2 + (n * 5.3) % (2 * HL - 4), 0.3, -8.6 + (n % 3) * 0.7 + (n % 2) * 15.8], s: [0.6, 0.6, 0.6] });
    instBoxes(layers.shelves, kit.mat(0xd8362f), chairs); }
  const squeezed = []; for (let n = 0; n < 16; n++) { const p = local(kit, naive, [-HL + 4 + n * 2.7, 0, 8.4 + (n % 2) * 0.5], CLOTH[n % 8]); squeezed.push(p); p.visible = false; }

  // ---------------- the ribs ----------------
  const ribMat = kit.mat(WOOD, { unique: true, transparent: true });
  const glowMat = kit.mat(WOODL, { unique: true, transparent: true, emissive: 0xffb24a, emissiveIntensity: 0.0 });
  const ribs = [];
  for (let i = 0; i < NR; i++) {
    const pr = ribParams(i, 1), p0 = ribParams(i, 0);
    const gW = ribGeo(pr), gR = ribGeo(p0);
    const m = new THREE.Mesh(gR, ribMat); m.castShadow = m.receiveShadow = true;
    m.position.x = ribX(i); m.visible = false; scene.add(m);
    ribs.push({ m, gW, gR, pr, p0, x: ribX(i) });
  }
  const setWonky = w => ribs.forEach(r => { r.m.geometry = w ? r.gW : r.gR; });
  // hero rib for S4-S6
  const heroP = ribParams(13, 0);
  const hero = new THREE.Mesh(ribGeo(heroP, 0.6), glowMat); hero.castShadow = true; hero.visible = false; scene.add(hero);
  // bending laminated strip (3 layers) for S5: N segments that go from straight to the rib's mid-curve
  const NSEG = 34, layersStrip = [];
  const segGeo = new THREE.BoxGeometry(1, 1, 1);
  const midCurve = (s, k) => {           // s 0..1 along the strip; k 0 straight -> 1 bent
    const th = s * Math.PI;
    const bent = (() => { const [zi, yi] = ribInner(heroP, th); const zo = -HW * Math.cos(th) * 1.0, yo = Math.min(HH, HH * Math.pow(Math.sin(th), 0.25));
      return [lerp(zi, zo, 0.45), lerp(yi, yo, 0.45)]; })();
    const len = Math.PI * 7.6, straight = [lerp(len / 2, -len / 2, s) * 0.9, 1.2];
    return [lerp(straight[0], bent[0], k), lerp(straight[1], bent[1], k)];
  };
  for (let L = 0; L < 3; L++) {
    const mm = new THREE.InstancedMesh(segGeo, kit.mat([WOOD, WOODL, WOOD2][L], { unique: true }), NSEG);
    mm.castShadow = true; mm.visible = false; scene.add(mm); layersStrip.push(mm);
  }
  const _o = new THREE.Object3D();
  const poseStrip = k => {
    for (let L = 0; L < 3; L++) {
      for (let n = 0; n < NSEG; n++) {
        const s0 = n / NSEG, s1 = (n + 1) / NSEG;
        const a = midCurve(s0, k), b = midCurve(s1, k);
        const dz = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dz, dy);
        const nz = -dy / len, ny = dz / len, off = (L - 1) * 0.36;
        _o.position.set(0, (a[1] + b[1]) / 2 + ny * off, (a[0] + b[0]) / 2 + nz * off);
        _o.rotation.set(Math.atan2(dy, dz) * -1, 0, 0);
        _o.rotation.x = -Math.atan2(dy, dz);
        _o.scale.set(0.6, 0.34, len + 0.04);
        _o.updateMatrix(); layersStrip[L].setMatrixAt(n, _o.matrix);
      }
      layersStrip[L].instanceMatrix.needsUpdate = true;
    }
  };
  // duct running inside the hero rib (S6)
  const ductPts = []; for (let n = 0; n <= 40; n++) { const [z, y] = midCurve(n / 40, 1); ductPts.push(V3(0, y, z)); }
  const ductGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ductPts), 80, 0.4, 8, false);
  const ductMat = kit.mat(0x9fd8ff, { unique: true, emissive: 0x3aa8ff, emissiveIntensity: 0.8 });
  const duct = new THREE.Mesh(ductGeo, ductMat); duct.visible = false; scene.add(duct);
  const airDots = []; for (let n = 0; n < 10; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), kit.mat(0xffffff, { emissive: 0xbfe6ff, emissiveIntensity: 0.9 })); d.visible = false; scene.add(d); airDots.push(d); }
  const ductCurve = new THREE.CatmullRomCurve3(ductPts);

  // plank decking on the plot (texture for the plot shots)
  { const pl = []; for (let z = -HW - 2.5; z <= HW + 2.5; z += 0.55) pl.push({ p: [0, 0.062, z], s: [2 * HL + 5, 0.02, 0.3] });
    const m = instBoxes(scene, kit.mat(0xffffff), pl, false); const c = new THREE.Color(); pl.forEach((o, i) => m.setColorAt(i, c.set([0xcdb58e, 0xb89a70, 0xd9c29c][i % 3]))); m.instanceColor.needsUpdate = true;
    const cones = []; for (let n = 0; n < 30; n++) cones.push({ p: [-HL - 2 + (n * 7.3) % (2 * HL + 4), 0.35, (n % 2 ? 1 : -1) * (HW + 2.2)], s: [0.4, 0.7, 0.4] });
    instBoxes(scene, kit.mat(0xe8762e), cones); }
  const stream = [];
  for (let n = 0; n < 30; n++) { const p = local(kit, scene, [0, 0, 0], CLOTH[(n + 1) % 8]); p.visible = false; stream.push({ p, ph: n / 30, z: n % 2 ? -4 - (n % 5) * 1.8 : 9 + (n % 4) * 1.6 }); }
  on(t => stream.forEach(w => { w.p.visible = t >= T0(18); if (!w.p.visible) return; const u = ((t - T0(18)) * 0.07 + w.ph) % 1; w.p.position.set(HL + 42 - 41 * u, Math.abs(Math.sin(t * 8 + w.ph * 30)) * 0.06, w.z * (1 - 0.3 * u)); }));

  // construction crew and timber stacks around the plot (S4-S9)
  const crew = new THREE.Group(); scene.add(crew); crew.visible = false;
  const crewP = [];
  for (let n = 0; n < 14; n++) { const p = local(kit, crew, [0, 0, 0], [0xf2b632, 0xe8762e][n % 2]); kit.box(p, [0.46, 0.18, 0.46], 0xf2d24a, [0, 1.62, 0]); crewP.push({ p, x0: -HL + n * 3.6, z: n % 2 ? 13.5 : -13.5, v: n % 3 ? 1.3 : -1.1 }); }
  for (const [x, z] of [[-14, 15.5], [6, 15.5], [-4, -15.5], [16, -15.5], [HL + 4, 12]]) for (let k = 0; k < 6; k++) kit.box(crew, [7, 0.32, 1.2], [WOOD, WOODL, WOOD2][k % 3], [x, k * 0.33, z + (k % 2) * 0.1]);
  on(t => crewP.forEach(c => { c.p.position.set(-HL + ((((c.x0 + HL) + c.v * t) % (2 * HL)) + 2 * HL) % (2 * HL), Math.abs(Math.sin(t * 8 + c.x0)) * 0.06, c.z); c.p.rotation.y = c.v > 0 ? 0 : Math.PI; }));

  // ---------------- envelope: walls, roof, glass ends ----------------
  const env = new THREE.Group(); scene.add(env); env.visible = false;
  const clad = kit.mat(0x6e5a48);
  for (const sz of [-1, 1]) {
    const w = kit.box(env, [2 * HL, HH + 0.5, 0.4], 0, [0, 0, sz * (HW + 0.2)], { material: clad }); w.castShadow = false;
    for (let x = -HL + 0.6; x < HL; x += 1.2) kit.box(env, [0.08, HH + 0.5, 0.1], 0x5a4838, [x, 0, sz * (HW + 0.42)]);
  }
  const roof = kit.box(env, [2 * HL + 0.6, 0.5, 2 * HW + 1.2], 0x3d3a38, [0, HH, 0]); roof.castShadow = false;
  kit.box(env, [2 * HL - 0.2, 0.04, 2 * HW - 0.2], 0xf4efe6, [0, HH - 0.05, 0]);
  const glassMat = kit.mat(0xa9d2ea, { unique: true, transparent: true, roughness: 0.1 });
  glassMat.opacity = 0.28;
  const glassEnds = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); g.position.x = sx * HL; env.add(g); glassEnds.push(g);
    const pane = kit.box(g, [0.1, HH, 2 * HW], 0, [0, 0, 0], { material: glassMat }); pane.castShadow = false;
    for (let z = -HW; z <= HW + 0.01; z += 2.5) kit.box(g, [0.18, HH, 0.12], 0x2f3337, [0, 0, z]);
    kit.box(g, [0.18, 0.12, 2 * HW], 0x2f3337, [0, HH * 0.5, 0]);
  }
  const floor = kit.box(scene, [2 * HL, 0.1, 2 * HW], 0xe2c9a0, [0, 0.0, 0]); floor.visible = false;

  // ---------------- rib furniture: shelves, nooks, lights, air ----------------
  const furn = new THREE.Group(); scene.add(furn);
  const shelfG = new THREE.Group(); furn.add(shelfG);
  const bookList = [], shelfList = [];
  const NOOKS = [[4, 1], [9, -1], [10, 1], [15, -1], [19, 1], [22, -1]];   // [rib gap index, side]
  const isNook = (i, sz) => NOOKS.some(([n, s]) => n === i && s === sz);
  for (let i = 0; i < NR - 1; i++) for (const sz of [-1, 1]) {
    if (isNook(i, sz)) continue;
    const a = Math.min(ribs[i].pr.a, ribs[i + 1].pr.a), x = (ribs[i].x + ribs[i + 1].x) / 2, z = sz * (a - 0.15);
    shelfList.push({ i, x, z, sz });
  }
  const shelfMesh = instBoxes(shelfG, kit.mat(WOOD2), shelfList.map(o => ({ p: [o.x, 1.1, o.z], s: [SP - 0.4, 2.2, 0.9] })));
  shelfList.forEach(o => { for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) bookList.push({ o, p: [o.x - 0.55 + k * 0.22, 0.42 + r * 0.66, o.z - o.sz * 0.46], s: [0.17, 0.46, 0.2], c: CLOTH[(k * 3 + r + o.i) % 8] }); });
  const bookMesh = instBoxes(shelfG, kit.mat(0xffffff), bookList.map(b => ({ p: b.p, s: b.s })), false);
  { const col = new THREE.Color(); bookList.forEach((b, i) => bookMesh.setColorAt(i, col.set(b.c))); bookMesh.instanceColor.needsUpdate = true; }
  const nooks = NOOKS.map(([i, sz]) => {
    const g = new THREE.Group(); const a = Math.min(ribs[i].pr.a, ribs[i + 1].pr.a);
    g.position.set((ribs[i].x + ribs[i + 1].x) / 2, 0, sz * (a - 0.1)); furn.add(g);
    kit.box(g, [SP - 0.4, 2.3, 1.3], WOOD2, [0, 0, sz * 0.1]);
    kit.box(g, [SP - 0.75, 1.25, 1.0], 0x6b4a2e, [0, 0.55, -sz * 0.2]);           // the hollow (dark)
    kit.box(g, [SP - 0.8, 0.18, 0.95], [0xd8362f, 0x2f6fb3, 0xf2c14e, 0x3a9a6a, 0xe8762e, 0x8a4fb0][i % 6], [0, 0.55, -sz * 0.22]);   // cushion
    const kid = local(kit, g, [0, 0.62, -sz * 0.1], CLOTH[(i + 2) % 8], 0.55); kid.visible = false;
    return { g, i, sz, kid, a };
  });
  // lamps under the ribs (curved glass covers) and floor air vents
  const lampMat = kit.mat(0xfff6d8, { unique: true, emissive: 0xffd98a, emissiveIntensity: 0 });
  const lampList = [];
  ribs.forEach((r, i) => { for (const th of [0.62, 1.2, 1.94, 2.52]) { const [z, y] = ribInner(r.pr, th); lampList.push({ p: [r.x, y - 0.08, z * 0.98], s: [0.5, 0.12, 0.9] }); } });
  const lampMesh = instBoxes(furn, lampMat, lampList, false);
  const ventList = shelfList.map(o => ({ p: [o.x, 0.05, o.z - o.sz * 0.6], s: [SP - 0.6, 0.1, 0.25] }));
  instBoxes(furn, kit.mat(0x4a3a2c), ventList, false);
  const puffs = [];
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), kit.mat(0xffffff, { unique: true, transparent: true, emissive: 0xcfeaff, emissiveIntensity: 0.5 })); m.visible = false; scene.add(m); puffs.push({ m, v: ventList[(n * 7) % ventList.length] }); }
  // readers in the hall
  const readers = [];
  for (let n = 0; n < 18; n++) { const p = local(kit, furn, [-HL + 3 + (n * 4.9) % (2 * HL - 6), 0, -3 + (n % 4) * 2], CLOTH[(n + 5) % 8]); readers.push({ p, x0: p.position.x, v: n % 3 ? 0.6 : -0.5 }); }
  on(t => readers.forEach(r => { r.p.position.x = r.x0 + Math.sin(t * 0.4 * r.v + r.x0) * 2.5; }));
  // low tables (kept to one, near the middle: the ribs carry everything else)
  furn.visible = false;

  // ---------------- whale ghost (S15) ----------------
  const whale = new THREE.Group(); scene.add(whale); whale.visible = false;
  const whaleMat = new THREE.MeshStandardMaterial({ color: 0x2d6aa8, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, roughness: 0.6 });
  { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), whaleMat); b.scale.set(HL * 1.35, HH * 1.0, HW * 1.25); b.position.y = HH * 0.5; whale.add(b);
    const tail = new THREE.Group(); tail.position.set(-HL * 1.35, HH * 0.55, 0); whale.add(tail);
    const st = new THREE.Mesh(new THREE.ConeGeometry(4, 14, 10), whaleMat); st.rotation.z = Math.PI / 2; st.position.x = -6; tail.add(st);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 16), whaleMat); fl.position.x = -13; tail.add(fl);
    whale.userData.tail = tail;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1c2733, transparent: true, opacity: 0.6 })); eye.position.set(HL * 1.1, HH * 0.75, HW * 0.85); whale.add(eye); }

  // ---------------- daylight beams (S16) ----------------
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const beams = [];
  for (let n = 0; n < 7; n++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2 * HL * 0.9, 0.05, 1.6), beamMat); b.position.set(0, 1.5 + n * 0.6, -HW + 2.4 + n * 2.6); b.rotation.z = -0.08; scene.add(b); beams.push(b); b.visible = false; }

  // ---------------- ground heat (S17) ----------------
  const soilMat = kit.mat(0x6b4f3a, { unique: true, transparent: true }); soilMat.opacity = 0.55; soilMat.depthWrite = false;
  const soil = kit.box(scene, [520, 60, 520], 0, [0, -60.3, 0], { material: soilMat }); soil.visible = false; soil.castShadow = false;
  const pipeMat = kit.mat(0xff9a3a, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 0.9 });
  const pipes = [];
  for (const x of [-12, -4, 4, 12]) for (const z of [-4, 4]) { const p = kit.rod(scene, [x, -0.2, z], [x, -38, z], 0.35, 0, { material: pipeMat }); p.visible = false; pipes.push(p); }
  const pump = kit.box(scene, [2.4, 1.8, 1.6], 0xf2f2f2, [0, 0.05, -HW + 2.6]); pump.visible = false;
  const warm = [];
  for (let n = 0; n < 36; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), kit.mat(0xffb057, { unique: true, emissive: 0xff8a2a, emissiveIntensity: 0.9 })); m.visible = false; scene.add(m); warm.push(m); }

  // ---------------- factory (S9) ----------------
  const FZ = -520, fac = new THREE.Group(); fac.position.set(0, 0, FZ); scene.add(fac);
  kit.box(fac, [90, 0.3, 50], 0xa3a8ad, [0, 0, 0]);
  kit.box(fac, [90, 16, 0.6], 0xc2c7cc, [0, 0, -25]);
  for (let x = -44; x <= 44; x += 11) kit.box(fac, [0.8, 16, 0.8], 0x7d848b, [x, 0, -24]);
  kit.box(fac, [16, 0.9, 8], 0x5c636a, [0, 0, 0]);                                   // cutting table
  const sheet = kit.box(fac, [14.4, 0.12, 6.8], 0xe8c99a, [0, 0.9, 0]);
  const gantry = new THREE.Group(); fac.add(gantry);
  for (const sz of [-1, 1]) kit.box(gantry, [0.5, 2.6, 0.5], 0xf2b632, [0, 0.9, sz * 4.2]);
  kit.box(gantry, [0.7, 0.6, 9], 0xf2b632, [0, 3.4, 0]);
  const headM = kit.box(gantry, [0.8, 1.2, 0.8], 0x3a3f47, [0, 2.4, 0]);
  const spark = kit.box(gantry, [0.3, 0.3, 0.3], 0xffffff, [0, 2.2, 0], { emissive: 0x8fe3ff, emissiveIntensity: 2 });
  const cutPath = []; for (let n = 0; n < 60; n++) { const u = n / 59; cutPath.push({ x: lerp(-6.5, 6.5, u), z: 2.4 * Math.sin(u * Math.PI) - 1.0 }); }
  const cutMarks = cutPath.map(p => { const m = kit.box(fac, [0.3, 0.04, 0.12], 0x3a2a1a, [p.x, 0.97, p.z]); m.visible = false; return m; });
  const pieces = []; for (let n = 0; n < 8; n++) { const m = kit.box(fac, [6, 0.25, 1.1], WOOD, [0, 0, 0]); m.visible = false; pieces.push(m); }
  const truck = new THREE.Group(); fac.add(truck);
  kit.box(truck, [12, 0.6, 3], 0x3a3f47, [0, 0.8, 0]); kit.box(truck, [3, 3.2, 3], 0x2f6fb3, [7, 0.8, 0]);
  for (let n = 0; n < 5; n++) kit.box(truck, [10, 0.25, 2.4], [WOOD, WOODL, WOOD2][n % 3], [-0.5, 1.4 + n * 0.3, 0]);
  const workers = []; for (let n = 0; n < 7; n++) workers.push(local(kit, fac, [-12 + n * 4, 0.15, 6 + (n % 2) * 2], [0xf2b632, 0xe8762e][n % 2]));

  // ---------------- Gus ----------------
  const GS = 0.62;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wingPivots = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wingPivots.forEach(w => (w.rotation.x = w.userData.side * 1.45));
  const gn = nooks.find(n => n.i === 10 && n.sz === 1);
  const GN = gn.g.position.clone().add(V3(0, 0.64, -0.42));                         // Gus's seat in the nook
  const book = new THREE.Group(); scene.add(book); book.visible = false;
  kit.box(book, [0.34, 0.03, 0.24], 0x2f6fb3, [-0.17, 0, 0]).rotation.z = 0.25;
  kit.box(book, [0.34, 0.03, 0.24], 0x2f6fb3, [0.17, 0, 0]).rotation.z = -0.25;
  kit.box(book, [0.3, 0.035, 0.2], 0xfafafa, [-0.15, 0.02, 0]).rotation.z = 0.25;
  kit.box(book, [0.3, 0.035, 0.2], 0xfafafa, [0.15, 0.02, 0]).rotation.z = -0.25;
  const whaleIcon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), kit.mat(0x4f86c6)); whaleIcon.scale.set(1.8, 0.8, 1); whaleIcon.position.set(0.15, 0.05, 0); book.add(whaleIcon);
  // final perch: a stone bollard on the square, glass end behind
  const GUSF = V3(HL + 15, 0, 3.0), GSF = 3.4;
  const bollard = new THREE.Group(); scene.add(bollard); bollard.visible = false;
  kit.box(bollard, [3.2, 1.0, 3.2], 0x9c9488, [GUSF.x, 0, GUSF.z]); kit.box(bollard, [3.5, 0.16, 3.5], 0xbab2a5, [GUSF.x, 1.0, GUSF.z]);
  GUSF.y = 1.16;

  // ---------------- overlays (HUD) ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.02, Y2 = 0.72;
  const YEL = { color: '#ffd34a' }, RED = { color: '#ff7a5c' }, BLU = { color: '#8fd6ff' };
  const wn = {
    two: wAt(/^(2|two)/i, 0), beams: wAt(/^beams/i, 2), ceil: wAt(/^ceiling/i, 2), ducts: wAt(/^ducts/i, 2), lamps: wAt(/^lamps/i, 2), shelves: wAt(/^shelves/i, 2),
    roof: wAt(/^roof/i, 5), wall: wAt(/^wall/i, 5), n27: wAt(/^(27|twenty)/i, 7), cutter: wAt(/^cutter/i, 9), nook: wAt(/^nooks?/i, 11),
    fresh: wAt(/^fresh/i, 12), furn: wAt(/^furniture/i, 13), whale: wAt(/^whale/i, 15), glaze: wAt(/^glaze/i, 16), grade: wAt(/^grade/i, 17), y2011: wAt(/^(2011|two)/i, 18),
  };
  H(lbl('VENNESLA, NORWAY'), 0.3, T0(1), 0, Y1, 0.075);
  H(lbl('< 2,000 m²', YEL), wn.two ?? 1.0, T0(1), 0, Y2, 0.085);
  H(lbl('PLAIN BOX'), T0(1) + 0.4, T0(2), 0, Y1, 0.09);
  H(lbl('FLAT CEILING'), T0(1) + 1.6, T0(2), 0, Y2, 0.075);
  const L2 = [['BEAMS', wn.beams], ['CEILING', wn.ceil], ['DUCTS', wn.ducts], ['LAMPS', wn.lamps], ['SHELVES', wn.shelves]];
  H(lbl('1 JOB = 1 THING', RED), T0(2) + 0.3, (wn.beams ?? T0(2) + 2) - 0.05, 0, Y1, 0.08);
  L2.forEach(([txt, tw], n) => H(lbl(txt, YEL), tw ?? T0(2) + 1.8 + n * 0.6, (L2[n + 1] ? (L2[n + 1][1] ?? T0(2) + 2.4 + n * 0.6) : T0(3)), 0, Y1, 0.09));
  H(lbl('WAREHOUSE', RED), T0(3) + 1.6, T0(4), 0, Y1, 0.1);
  H(lbl('ONE PIECE', YEL), T0(4) + 1.2, T0(5), 0, Y1, 0.1);
  H(lbl('EVERY JOB'), T0(4) + 1.9, T0(5), 0, Y2, 0.085);
  H(lbl('GLUED TIMBER'), T0(5) + 0.4, T0(6), 0, Y1, 0.085);
  H(lbl('ROOF + WALL', YEL), wn.wall ?? T0(5) + 3.0, T0(6), 0, Y2, 0.085);
  H(lbl('HOLLOW BOX'), T0(6) + 0.5, T0(7), 0, Y1, 0.09);
  H(lbl('DUCTS INSIDE', BLU), T0(6) + 1.9, T0(7), 0, Y2, 0.08);
  const ribCount = H(liveLabel(scene, 1, { color: '#ffd34a', maxChars: 7 }), T0(7) + 0.3, T0(8), 0, Y1, 0.1);
  H(lbl('WONKY ROOM', RED), T0(8) + 0.5, T0(9), 0, Y1, 0.09);
  H(lbl('ALL DIFFERENT', YEL), T0(8) + 1.8, T0(9), 0, Y2, 0.08);
  H(lbl('CUT BY COMPUTER'), wn.cutter ?? T0(9) + 1.2, T0(10), 0, Y1, 0.075);
  H(lbl('SHELVES', YEL), T0(10) + 1.4, T0(11), 0, Y1, 0.1);
  H(lbl('READING NOOKS', YEL), wn.nook ?? T0(11) + 1.2, T0(12), 0, Y1, 0.08);
  H(lbl('LAMPS', YEL), T0(12) + 0.4, T0(13), 0, Y1, 0.1);
  H(lbl('FRESH AIR', BLU), wn.fresh ?? T0(12) + 1.4, T0(13), 0, Y2, 0.09);
  H(lbl('NO CEILING'), T0(13) + 0.3, T0(14), 0, Y1, 0.09);
  H(lbl('RIBS = FURNITURE', YEL), wn.furn ?? T0(13) + 2.4, T0(14), 0, Y2, 0.07);
  H(lbl('WHALE BOOK', BLU), T0(14) + 0.5, T0(14) + 2.0, 0, Y1, 0.085);
  H(lbl('WHALE SKELETON', BLU), wn.whale ?? T0(15) + 2.4, T0(16), 0, Y1, 0.075);
  H(lbl('GLASS ENDS'), wn.glaze ?? T0(16) + 1.6, T0(17), 0, Y1, 0.09);
  H(lbl('DAYLIGHT', YEL), T0(16) + 2.6, T0(17), 0, Y2, 0.09);
  H(lbl('GROUND HEAT', { color: '#ffb057' }), T0(17) + 1.6, T0(18), 0, Y1, 0.09);
  H(lbl('ENERGY CLASS A', YEL), wn.grade ?? T0(17) + 3.6, T0(18), 0, Y2, 0.08);
  H(lbl('OPENED 2011', YEL), wn.y2011 ?? T0(18) + 0.8, T0(19), 0, Y1, 0.09);
  H(lbl('WOOD BUILDING', { color: '#ffffff' }), T0(18) + 2.2, T0(19), 0, Y2, 0.07);
  H(lbl('OF THE YEAR', { color: '#ffffff' }), T0(18) + 2.4, T0(19), 0, Y2 - 0.22, 0.07);
  H(lbl('VENNESLA'), T0(19) + 0.3, END + 1, 0, 1.24, 0.12);
  H(lbl('LIBRARY'), T0(19) + 0.5, END + 1, 0, 0.98, 0.1);
  H(lbl('Norway · 2011', { color: '#ffe9c2' }), T0(19) + 1.0, T0(20), 0, 0.72, 0.065);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(20) + 0.5, END + 1, 0.42, -0.58, 0.12);
  // world overlays for the gag
  const bang = kit.label(scene, '!', [0, 0, 0], 0.7, { color: '#ffd34a' }); bang.visible = false;
  const uhoh = kit.bubble(scene, 'Uh-oh.', [0, 0, 0], 0.55); uhoh.visible = false;
  H(kit.bubble(scene, 'Cramped!', [0, 0, 0], 1), T0(3) + 0.6, T0(4), -0.4, 0.36, 0.13);

  // ---------------- timeline ----------------
  const ribIn = i => T0(7) + 0.25 + (i / (NR - 1)) * (D(7) * 0.7);     // S7: ribs pop in one after another
  const wonkyAt = T0(8) + 0.9;
  on(t => {
    setGolden(prog(t, T0(18) - 0.2, 1.4));
    sun.target.position.set(t >= T0(9) && t < T0(10) ? 0 : 0, 0, t >= T0(9) && t < T0(10) ? FZ : 0);
    sun.position.set(sun.position.x, sun.position.y, (t >= T0(9) && t < T0(10) ? FZ : 0) + 140);

    crew.visible = t >= T0(4) && t < T0(9);
    // naive box S1-S3
    const nOn = t >= T0(1) && t < T0(4) + 0.6;
    naive.visible = nOn;
    if (nOn) {
      const drop = prog(t, T0(1), 0.7, ease.in);
      naive.position.y = 30 * (1 - drop) - (t >= T0(4) ? 9 * prog(t, T0(4), 0.6, ease.in) : 0);
      naive.scale.set(1, t < T0(4) ? 1 : Math.max(0.01, 1 - prog(t, T0(4), 0.6)), 1);
      naiveFront.visible = t < T0(1) + 1.8;
      naiveRoof.visible = !(t >= T0(1) + 1.8 && t < T0(4));
      const order = ['beams', 'ceiling', 'ducts', 'lamps', 'shelves'], tw = [wn.beams, wn.ceil, wn.ducts, wn.lamps, wn.shelves];
      order.forEach((k, n) => {
        const tw0 = tw[n] ?? T0(2) + 1.8 + n * 0.6, ta = (k === 'ceiling' ? T0(1) + 1.6 : k === 'shelves' ? T0(1) + 2.0 : tw0);
        const g = layers[k]; g.visible = t >= ta; if (g.visible) { const s = prog(t, ta, 0.4, ease.back), b = k === 'shelves' && t >= tw0 ? 1 + 0.25 * Math.sin(prog(t, tw0, 0.5) * Math.PI) : 1; g.scale.set(1, Math.max(0.01, s) * b, 1); g.position.y = (1 - Math.min(1, s)) * 4; }
      });
      squeezed.forEach((p, n) => { p.visible = t >= T0(3); p.position.x = -HL + 4 + n * 2.7 + Math.sin(t * 6 + n) * 0.25; });
    }

    // hero rib S4 (spins up), bending strip S5, hollow x-ray S6
    hero.visible = (t >= T0(4) + 0.6 && t < T0(5)) || (t >= T0(5) + 3.0 && t < T0(7) + 0.1);
    if (hero.visible) {
      const k = t < T0(5) ? prog(t, T0(4) + 0.6, 0.9, ease.back) : 1;
      hero.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k));
      hero.rotation.y = t < T0(5) ? (1 - prog(t, T0(4) + 0.6, 1.6, ease.out)) * 5 : 0;
      glowMat.emissiveIntensity = t < T0(5) ? 0.35 + 0.3 * Math.sin(t * 6) : 0.12;
      hero.position.x = 0;
      glowMat.opacity = t >= T0(6) ? 1 - 0.4 * prog(t, T0(6) + 0.2, 0.5) : 1; glowMat.depthWrite = t < T0(6) + 0.3;
    }
    const sOn = t >= T0(5) && t < T0(5) + 3.0;
    layersStrip.forEach(m => (m.visible = sOn));
    if (sOn) poseStrip(prog(t, T0(5) + 0.5, 2.3, ease.inOut));
    duct.visible = t >= T0(6) + 0.6 && t < T0(7);
    if (duct.visible) { const k = prog(t, T0(6) + 0.6, 1.6, ease.out); ductGeo.setDrawRange(0, Math.floor(ductGeo.index.count * k / 6) * 6); }
    airDots.forEach((d, n) => { d.visible = t >= T0(6) + 2.0 && t < T0(7); if (d.visible) { const u = ((t - T0(6)) * 0.35 + n / 10) % 1; d.position.copy(ductCurve.getPointAt(u)); } });

    // rib row S7 onwards
    const wonky = t >= wonkyAt;
    setWonky(wonky);
    ribs.forEach((r, i) => {
      const ta = ribIn(i);
      r.m.visible = t >= ta;
      if (!r.m.visible) return;
      let s = t < T0(8) ? prog(t, ta, 0.35, ease.back) : 1;
      let sy = s, sz = s;
      if (t >= T0(8) && t < wonkyAt + 0.8) { const w = Math.sin((t - T0(8)) * 14 + i) * 0.06 * (1 - prog(t, wonkyAt + 0.2, 0.6)); sy = 1 + w; sz = 1 - w; }
      r.m.scale.set(Math.max(0.01, s), Math.max(0.01, sy), Math.max(0.01, sz));
    });
    ribMat.transparent = false; ribMat.opacity = 1;
    if (t >= T0(15) && t < T0(16)) { ribMat.transparent = false; }
    ribCount.userData.set(`${Math.min(NR, ribs.filter((r, i) => t >= ribIn(i)).length)} RIBS`);

    // envelope + floor: on from S10 (interior beats), off for x-rays
    const inside = t >= T0(10) && t < T0(15) || (t >= T0(16) && t < T0(17)) || t >= T0(18);  // S15: envelope off -> ribcage against the sky
    env.visible = inside || (t >= T0(17) && t < T0(18));
    floor.visible = t >= T0(7);
    roof.visible = !(t >= T0(17) && t < T0(18));
    glassEnds.forEach(g => { g.visible = t < T0(16) || t >= T0(16) + 0.2; const k = t >= T0(16) && t < T0(17) ? prog(t, (wn.glaze ?? T0(16) + 1.6) - 0.3, 0.6, ease.back) : 1; g.scale.set(1, Math.max(0.01, k), Math.max(0.01, k)); });

    // furniture S10+
    furn.visible = t >= T0(10);
    if (furn.visible) {
      const k = prog(t, T0(10) + 1.0, 1.0, ease.back);
      shelfG.scale.set(1, Math.max(0.01, t < T0(11) ? k : 1), 1);
      nooks.forEach((n, j) => { const ta = (wn.nook ?? T0(11) + 1.0) - 0.4 + j * 0.15; const s = t < T0(11) ? 0.01 : prog(t, ta, 0.4, ease.back); n.g.scale.set(1, Math.max(0.01, s), Math.max(0.01, s));
        n.kid.visible = t >= ta + 0.6 && n !== gn; if (n.kid.visible) { const c = prog(t, ta + 0.6, 0.8, ease.out); n.kid.position.set(0, 0.62 * c, -n.sz * lerp(1.6, 0.1, c)); } });
      gn.kid.visible = false;
      const lk = t >= T0(12) ? clamp((t - T0(12) - 0.3) / 1.2) : 0;
      lampMat.emissiveIntensity = t >= T0(12) ? 0.4 + 1.2 * lk : 0.0;
      readers.forEach(r => (r.p.visible = (t >= T0(13) && t < T0(14)) || t >= T0(16)));
    }
    puffs.forEach((p, n) => {
      p.m.visible = t >= (wn.fresh ?? T0(12) + 1.2) - 0.3 && t < T0(13) + 1.0;
      if (!p.m.visible) return;
      const u = ((t - T0(12)) * 0.45 + n / 40) % 1;
      p.m.position.set(p.v.p[0] + Math.sin(n * 3.1) * 0.4, 0.15 + u * 2.4, p.v.p[2] - Math.sign(p.v.p[2]) * u * 1.8);
      p.m.material.opacity = 0.7 * (1 - u); p.m.scale.setScalar(0.6 + u * 1.4);
    });

    // whale S15
    whale.visible = t >= T0(15) && t < T0(16);
    if (whale.visible) { whaleMat.opacity = 0.5 * prog(t, T0(15) + 0.2, 0.8); whale.userData.tail.rotation.y = Math.sin(t * 2.2) * 0.25; whale.position.y = Math.sin(t * 1.4) * 0.3; }

    // daylight S16
    const dl = t >= T0(16) && t < T0(17) ? prog(t, T0(16) + 2.0, 1.0) : 0;
    beams.forEach((b, n) => { b.visible = dl > 0; b.position.x = Math.sin(t * 0.7 + n) * 1.5; });
    beamMat.opacity = 0.28 * dl;

    // ground heat S17
    const gh = t >= T0(17) && t < T0(18);
    soil.visible = gh; plot.visible = !gh; paving.visible = !gh; if (gh) floor.visible = false; pump.visible = gh || (t >= T0(16) && t < T0(17) && false);
    groundMat.opacity = gh ? 1 - 0.75 * prog(t, T0(17) + 0.3, 0.6) : 1; groundMat.depthWrite = !gh;
    pipes.forEach((p, n) => kit.growRod(p, gh ? prog(t, T0(17) + 0.7 + n * 0.08, 1.0, ease.out) : 0));
    pipeMat.emissiveIntensity = 0.6 + 0.6 * Math.max(0, Math.sin((t - T0(17)) * 5));
    warm.forEach((m, n) => { m.visible = gh && t > T0(17) + 1.8; if (!m.visible) return; const u = ((t - T0(17)) * 0.5 + n / 36) % 1; const x = -12 + (n % 4) * 8, z = n % 2 ? -4 : 4;
      m.position.set(x + Math.sin(n + t) * 0.6, lerp(-30, HH - 1, u), z); m.scale.setScalar(u < 0.8 ? 1 : (1 - u) * 5); });

    // factory S9
    const fOn = t >= T0(9) && t < T0(10);
    fac.visible = fOn;
    if (fOn) {
      const u = clamp((t - T0(9) - 0.3) / (D(9) - 0.6));
      const cp = cutPath[Math.min(59, Math.floor(u * 59))];
      gantry.position.x = cp.x; headM.position.z = cp.z; spark.position.z = cp.z; spark.visible = Math.sin(t * 40) > -0.3;
      cutMarks.forEach((m, n) => (m.visible = n <= u * 59));
      pieces.forEach((p, n) => { const ta = T0(9) + 0.8 + n * 0.35; p.visible = t > ta; const k = prog(t, ta, 0.5, ease.out); p.position.set(lerp(0, 10, k), lerp(1.1, 1.2 + n * 0.28, k), lerp(0, -6, k)); p.rotation.y = 0.3 * n; });
      truck.position.set(lerp(-14, 40, prog(t, T0(9) + 1.2, D(9) - 1.2, ease.in)), 0.15, -10);
      workers.forEach((w, n) => { w.position.x = -12 + n * 4 + Math.sin(t * 2 + n) * 1.2; });
    }

    // Gus: gag S14, final S20
    let gOn = false;
    head.rotation.set(0, 0, 0);
    book.visible = false; bang.visible = false; uhoh.visible = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(GS);
      const lt = t - T0(14);
      const up = prog(t, T0(14) + 1.7, 0.5, ease.out);
      const out = prog(t, T0(14) + 2.8, 1.6, ease.inOut);
      gus.position.copy(GN);
      gus.rotation.y = Math.PI / 2 + 0.35;                 // facing out of the nook, three-quarter to camera
      if (lt < 1.7) head.rotation.z = -0.35 + Math.sin(lt * 5) * 0.08;   // reading
      else head.rotation.z = lerp(-0.35, 0.7, up);
      if (out > 0) {                                       // turns to face the ribs and backs away from them
        const turn = prog(t, T0(14) + 2.6, 0.4, ease.out);
        gus.rotation.y = lerp(Math.PI / 2 + 0.35, -Math.PI / 2 + 0.5, turn);
        gus.position.set(GN.x + 0.3 * out, lerp(GN.y, 0.02, prog(t, T0(14) + 2.6, 0.35, ease.in)), GN.z - 0.25 - 2.4 * out);
        gus.position.y += Math.abs(Math.sin(lt * 9)) * 0.05 * (out > 0 && out < 1);
        head.rotation.z = 0.55;
      }
      gus.userData.flap(t, false); fold();
      book.visible = true;
      book.position.set(GN.x, GN.y + 0.02, GN.z - 0.55);
      if (out > 0) book.position.set(GN.x, GN.y - 0.06, GN.z - 0.25);
      bang.visible = t >= T0(14) + 2.0; if (bang.visible) { bang.position.set(gus.position.x, gus.position.y + 1.25, gus.position.z); kit.popScale(bang, prog(t, T0(14) + 2.0, 0.3, ease.back)); }
      uhoh.visible = t >= T0(14) + 3.0; if (uhoh.visible) { uhoh.position.set(gus.position.x - 0.6, gus.position.y + 1.0, gus.position.z); kit.popScale(uhoh, prog(t, T0(14) + 3.0, 0.3, ease.back)); bang.visible = false; }
    } else if (t >= T0(20) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(20), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(0, 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      const ac = lerp(1.0, 1.9, clamp((t - T0(20)) / 6)), faceAng = Math.atan2(-Math.cos(ac), Math.sin(ac));
      gus.rotation.y = faceAng + 0.55;
      head.rotation.y = -0.35 + 0.25 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.05 * (land >= 0.98);
    }
    gus.visible = gOn; bollard.visible = t >= T0(20) - 0.01;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const onn = t >= h.a && t < h.b;
    if (!onn) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const nk = gn.g.position;
  dir
    // S0 hook: fast low run down the main street, then swing up over the square to the empty plot
    .follow(0, (t, u) => {
      const k = clamp(u / 0.72), r = clamp((u - 0.72) / 0.28);
      const x0 = lerp(300, 140, k), x = lerp(x0, HL + 46, ease.inOut(r)), y = 2.3 + 0.25 * Math.sin(u * 23) + 15 * ease.inOut(r), z = lerp(34.2, 30, ease.inOut(r));
      return { pos: [x, y, z], look: [lerp(x0 - 7, 0, ease.inOut(r)), lerp(2.4, 1, ease.inOut(r)), lerp(21, 0, ease.inOut(r))] };
    })
    // S1 box slams down, then the front comes off
    .add({ t0: T0(1), from: { pos: [40, 12, 52], look: [0, 4, 0] }, to: { pos: [14, 6, 34], look: [-4, 3.5, 0] }, push: 0, drift: 0.25 })
    // S2-S3 cutaway: clutter stacks in, then a close crawl past the squeezed readers
    .follow(T0(2), (t, u) => {
      const x = lerp(-22, 20, u), z = lerp(13, 8.5, u);
      return { pos: [x, lerp(4.8, 2.4, u), z], look: [x + 3, 1.6, -2] };
    })
    // S4 one rib spins up alone on the plot
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 17, radius2: 12, height: 3.5, height2: 3.0, a0: 0.1, a1: 1.45, lookY: 3.2 }, push: 0, drift: 0 })
    // S5-S6 the strip bends into the rib, then x-ray: duct inside
    .follow(T0(5), (t, u) => {
      const a = lerp(0.15, 1.75, u), r = lerp(20, 14, ease.inOut(u));
      return { pos: [Math.sin(a) * r, lerp(7.5, 5.0, u), Math.cos(a) * r], look: [0, lerp(2.6, 4.0, u), 0] };
    })
    // S7 ribs pop in down the row: fly along beside them
    .follow(T0(7), (t, u) => {
      const x = lerp(-HL - 6, HL + 2, ease.inOut(u));
      return { pos: [x - 2, 4.5 + 2 * u, 19 - 3 * u], look: [x + 6, 3, 0] };
    })
    // S8 wonky: high orbit, every rib flexes into its own curve
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 30, radius2: 22, height: 8, height2: 5, a0: -0.9, a1: 0.8, lookY: 2.5 }, push: 0, drift: 0 })
    // S9 factory: the cutter at work
    .follow(T0(9), (t, u) => {
      const a = lerp(0.6, -0.6, u), r = lerp(13, 9, u);
      return { pos: [Math.sin(a) * r, lerp(7, 5, u), FZ + Math.cos(a) * r], look: [lerp(-2, 3, u), 1.2, FZ] };
    })
    // S10-S11 inside: low crawl along the wall as shelves grow, then nooks open
    .follow(T0(10), (t, u) => {
      const x = lerp(-HL + 2, 8, u);
      return { pos: [x, lerp(2.4, 1.6, u), -1.5 - 1.5 * u], look: [x + 5, 1.2, 7.5] };
    })
    // S12 lamps and fresh air: look up along the arches, then down to the vents
    .follow(T0(12), (t, u) => {
      const x = lerp(14, -6, u);
      return { pos: [x, lerp(1.4, 2.2, u), -1], look: [x - 6, lerp(4.8, 1.0, ease.inOut(u)), -5.5] };
    })
    // S13 fly the length of the hall: no ceiling, just ribs
    .follow(T0(13), (t, u) => {
      const x = lerp(-HL + 1, HL - 6, ease.inOut(u));
      return { pos: [x, 3.2 + 0.6 * Math.sin(u * 3), 0.8 * Math.sin(u * 4)], look: [x + 8, 3.6, 0] };
    })
    // S14 Gus in his nook
    .follow(T0(14), (t, u) => {
      const a = lerp(-0.55, -0.15, u) - 1.0 * prog(t, T0(14) + 2.5, 1.2), d = lerp(3.3, 3.8, u);
      const c = V3(nk.x + 0.2, 0.7, nk.z - 1.6 * u);
      const lookUp = prog(t, T0(14) + 1.7, 0.6) * (1 - prog(t, T0(14) + 2.6, 0.5));
      return { pos: [c.x + Math.sin(a) * d, 1.3 + 0.2 * u, c.z - Math.cos(a) * d], look: [c.x, c.y + 2.6 * lookUp, c.z] };
    }, { fov: 52 })
    // S15 whale ghost: outside, x-ray, orbit close
    .follow(T0(15), (t, u) => {
      const x = lerp(-HL + 3, HL - 4, ease.inOut(u));
      return { pos: [x, 1.6, -5.5], look: [x + 6, 6.5, 3.5] };
    })
    // S16 glass ends + daylight: inside looking to the glass end
    .follow(T0(16), (t, u) => {
      const x = lerp(-HL + 3, 8, u);
      return { pos: [x, 2.0 + 0.6 * u, -6.2], look: [HL + 4, 2.6, 2] };
    })
    // S17 ground heat: x-ray down into the soil
    .add({ t0: T0(17), orbit: { center: [0, -8, 0], radius: 42, radius2: 32, height: 24, height2: 15, a0: 2.2, a1: 3.4, lookY: -3 }, push: 0, drift: 0 })
    // S18-S19 golden hour: people stream in across the square, rise to the glass end
    .follow(T0(18), (t, u) => {
      const a = lerp(0.55, 1.75, u), r = lerp(27, 22, u);
      return { pos: [HL + Math.sin(a) * r, lerp(2.0, 8.5, ease.inOut(u)), 2 + Math.cos(a) * r], look: [HL - 6, lerp(3.5, 4.5, u), 0] };
    })
    // S20 Gus on his bollard, camera gliding alongside
    .follow(T0(20), (t, u) => {
      const d = 30, a = lerp(1.0, 1.9, u), cy = GUSF.y + 0.75 * GSF;
      return { pos: [GUSF.x + Math.sin(a) * d, cy + 0.163 * d, GUSF.z + Math.cos(a) * d], look: [GUSF.x, cy + 0.163 * d, GUSF.z] };
    }, { fov: 34 });
  dir.shots.forEach(s => { if (s.fn && s.fov == null) s.fov = 50; });

  dir.punch([wn.two, T0(3) + 1.6, T0(4) + 1.2, wn.wall, wn.n27, T0(8) + 0.5, wn.cutter, wn.nook, wn.furn, T0(14) + 2.0, wn.whale, wn.grade, wn.y2011, T0(19) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.7, type: 'thud' }, { t: T0(14) + 2.0, type: 'ding' }, { t: wonkyAt, type: 'ding' });
  for (let i = 0; i < NR; i += 3) sfx.push({ t: ribIn(i), type: 'thud' });

  // framing checks for close shots
  scene.updateMatrixWorld(true);
  const occ = []; ribs.forEach(r => occ.push(r.m)); nooks.forEach(n => n.g.traverse(o => o.isMesh && n !== gn && occ.push(o)));
  setWonky(true);
  const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 0.5)) console.error(`vennesla: blocked view in ${name}`); };
  chk('gus', [nk.x + 0.2 + Math.sin(-0.4) * 3.5, 1.4, nk.z - 0.8 - Math.cos(-0.4) * 3.5], [GN.x, GN.y + 0.4, GN.z]);
  setWonky(false);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
