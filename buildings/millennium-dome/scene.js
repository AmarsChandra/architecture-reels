// Millennium Dome — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { R, MR0, MR1, MH, MAST_A, cap, roofY, polar, wedgeGeo, rodMesh, setRod, setInst, unitCyl, hud, truck } from './lib.js';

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

  // ---------------- world: Greenwich peninsula in a loop of the river ----------------
  kit.water(scene, [4000, 4000], [0, -0.6, 0]);
  kit.box(scene, [600, 3, 1500], P.ground, [0, -3, 470]);                       // peninsula (river to N, W, E)
  kit.box(scene, [3000, 3, 900], P.ground, [0, -3, -940]);                       // north bank
  kit.box(scene, [900, 3, 1800], P.ground, [-950, -3, 400]);                     // west bank
  kit.box(scene, [900, 3, 1800], P.ground, [950, -3, 400]);                      // east bank
  kit.plane(scene, [560, 380], P.grass, [0, 0.02, 560]);                         // park south of the site
  kit.city(scene, [-700, -720, -420, -500], { seed: 4, minH: 40, maxH: 210, cell: 34, fill: 0.85 }); // tower cluster across the water
  kit.city(scene, [-380, -760, 700, -500], { seed: 9, minH: 8, maxH: 45, cell: 26, fill: 0.75 });
  kit.city(scene, [-1100, -400, -520, 900], { seed: 12, minH: 8, maxH: 40, cell: 26, fill: 0.7 });
  kit.city(scene, [520, -400, 1100, 900], { seed: 13, minH: 8, maxH: 40, cell: 26, fill: 0.7 });
  // ring road + south avenue
  const ring = new THREE.Mesh(new THREE.RingGeometry(203, 219, 96), kit.mat(0x5d6268)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; ring.receiveShadow = true; scene.add(ring);
  kit.box(scene, [16, 0.1, 760], 0x5d6268, [0, 0, 600]);
  const rT = rng(5);
  for (let i = 0; i < 70; i++) { const a = rT() * Math.PI * 2, r = 228 + rT() * 40; const p = polar(r, a); if (p.z > 210 && Math.abs(p.x) < 175) continue; kit.tree(scene, [p.x, 0, p.z], 1.4 + rT()); }
  for (let i = 0; i < 40; i++) kit.tree(scene, [(rT() < 0.5 ? -1 : 1) * (14 + rT() * 6), 0, 330 + i * 12], 1.3 + rT() * 0.8);
  // cars circling the ring road and on the avenue
  const cars = [];
  for (let n = 0; n < 34; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), a0: n * 0.37 + (n % 3) * 0.05, lane: n % 2 ? 207 : 215, v: n % 2 ? 0.05 : -0.045 });
  const avCars = [];
  for (let n = 0; n < 14; n++) avCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 3) % P.cars.length], n % 2 ? 0 : Math.PI), x: n % 2 ? -3.5 : 3.5, z0: n * 53, v: n % 2 ? -11 : 12 });
  on(t => {
    cars.forEach(k => { const a = k.a0 + k.v * t, p = polar(k.lane, a); k.c.position.copy(p); k.c.rotation.y = -a + (k.v > 0 ? -Math.PI / 2 : Math.PI / 2); });
    avCars.forEach(k => { const z = 225 + (((k.z0 + k.v * t) % 740) + 740) % 740; k.c.position.set(k.x, 0, z); k.c.rotation.y = Math.PI / 2 + (k.v > 0 ? Math.PI : 0); });
  });
  // boats on the river
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [16, 2.4, 5], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.8, 0]);
    kit.box(g, [6, 2.4, 4], 0xf4f1ea, [-2, 1.4, 0]);
    boats.push({ g, n });
  }
  on(t => boats.forEach(({ g, n }) => {
    const u = ((n * 0.13 + t * (n % 2 ? 0.012 : -0.01)) % 1 + 1) % 1;   // along a U loop: west -> north -> east
    const L = [[-390, 700], [-390, -390], [390, -390], [390, 700]];
    const seg = Math.min(2, Math.floor(u * 3)), k = u * 3 - seg, [ax, az] = L[seg], [bx, bz] = L[seg + 1];
    g.position.set(lerp(ax, bx, k) + (n % 2 ? 25 : -25) * (seg === 1 ? 0 : 1), 0, lerp(az, bz, k) + (seg === 1 ? (n % 2 ? 25 : -25) : 0));
    g.rotation.y = -Math.atan2(bz - az, bx - ax) + (n % 2 ? 0 : Math.PI);
  }));

  // ---------------- S0: construction yard (south of the site) ----------------
  const yard = new THREE.Group(); scene.add(yard);
  const trucks = [];
  for (let n = 0; n < 6; n++) trucks.push({ g: truck(kit, yard, n % 2 ? 0xf2b632 : 0xe86a5c), x0: n * 70, v: n % 2 ? 9 : -8, z: n % 2 ? 240 : 246 });
  on(t => trucks.forEach(k => { const x = -200 + (((k.x0 + k.v * t) % 400) + 400) % 400; k.g.position.set(x, 0, k.z); k.g.rotation.y = k.v > 0 ? 0 : Math.PI; }));
  for (let n = 0; n < 18; n++) {                                          // mast segments waiting on the ground
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 16, 12), kit.mat(0xf2c230)); m.rotation.z = Math.PI / 2;
    m.position.set(-170 + n * 19, 1.2 + (n % 2) * 2.1, 233); m.castShadow = true; yard.add(m);
  }
  for (let n = 0; n < 21; n++) { kit.box(yard, [9, 3, 3.5], [0xe8e4dc, 0x4f8fd6, 0xe8e4dc][n % 3], [-175 + n * 16, 0, 262]); if (n % 2) kit.box(yard, [9, 3, 3.5], 0xe8e4dc, [-175 + n * 16, 3, 262]); for (const lv of (n % 2 ? [0, 3] : [0])) for (const dx of [-2.6, 0, 2.6]) kit.box(yard, [1.6, 1.1, 0.12], dx === 0 && lv === 0 ? 0x5d6268 : 0x6d8ea8, [-175 + n * 16 + dx, lv + (dx === 0 && lv === 0 ? 0 : 1.3), 260.2]); }
  for (let x = -170; x <= 170; x += 4) kit.box(yard, [3.6, 2.2, 0.15], 0x8fa0ad, [x, 0, 228]);    // site fence
  const workers = kit.crowd(yard, 70, [-170, 252.5, 160, 258], 0, 21);
  const hats = []; workers.forEach(p => { const h = kit.box(p, [0.5, 0.18, 0.5], 0xff8a00, [0, 1.62, 0]); hats.push(h); });
  const cranes = [kit.crane(scene, [-235, 110], 70, 55), kit.crane(scene, [240, -40], 64, 50)];
  on(t => { cranes[0].aim(-235 + 40 * Math.cos(t * 0.3), 8, 110 - 40 * Math.sin(t * 0.3)); cranes[1].aim(240 - 35 * Math.cos(t * 0.25 + 1), 8, -40 - 35 * Math.sin(t * 0.25 + 1)); });
  on(t => workers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -160 + (((x0 + 160) + t * (n % 2 ? 1.6 : -1.4)) % 320 + 320) % 320; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; }));

  // ---------------- S1-S4: the naive concrete dome ----------------
  const conMats = [kit.mat(0xb9b6b0, { unique: true, transparent: true }), kit.mat(0xa9a6a0, { unique: true, transparent: true })];
  conMats.forEach(m => (m.side = THREE.DoubleSide));
  const conDome = new THREE.Group(); scene.add(conDome);
  const conPanels = [];
  const conY = r => cap(r, 62);
  const bands = [0, 45, 90, 135, R];
  for (let j = 0; j < 36; j++) for (let b = 0; b < 4; b++) {
    const a0 = j * Math.PI * 2 / 36, a1 = (j + 1) * Math.PI * 2 / 36;
    const m = new THREE.Mesh(wedgeGeo(bands[b], bands[b + 1], a0, a1, conY, 4, 2), conMats[(j + b) % 2]);
    m.receiveShadow = true; m.castShadow = true;
    const c = polar((bands[b] + bands[b + 1]) / 2, (a0 + a1) / 2, conY((bands[b] + bands[b + 1]) / 2));
    m.geometry.translate(-c.x, -c.y, -c.z); m.position.copy(c);
    conDome.add(m); conPanels.push({ m, c, r: (bands[b] + bands[b + 1]) / 2, spin: (j * 7 + b * 3) % 5 - 2 });
  }
  // forest of columns inside (x-ray beat)
  const colList = [];
  for (let x = -170; x <= 170; x += 14) for (let z = -170; z <= 170; z += 14) { const r = Math.hypot(x, z); if (r < 172) colList.push([x, z, conY(r)]); }
  const cols = new THREE.InstancedMesh(unitCyl, kit.mat(0x9c9890), colList.length);
  colList.forEach(([x, z, h], i) => setInst(cols, i, V3(x, 0, z), V3(x, h, z), 1.1));
  cols.castShadow = true; cols.receiveShadow = true; scene.add(cols);
  const squeezed = kit.crowd(scene, 90, [-60, 30, 40, 75], 0, 31);
  const excuse = kit.bubble(scene, 'Excuse me!', [-6, 2.4, 62], 2.2);

  // tent
  const tent = new THREE.Group(); scene.add(tent);
  const tc = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.6, 4), kit.mat(0xff6b3d)); tc.rotation.y = Math.PI / 4; tent.scale.setScalar(2.4); tc.position.y = 1.3; tc.castShadow = true; tent.add(tc);
  kit.box(tent, [0.9, 1.4, 0.1], 0x3a3f47, [0, 0, 1.86]);
  const camper = kit.person(tent, [2.6, 0, 1.2], 1);
  const campers = kit.crowd(scene, 26, [-16, -16, 16, 16], 0, 51).filter(p => Math.hypot(p.position.x, p.position.z) > 8);
  campers.forEach((p, n) => { p.userData.r = Math.hypot(p.position.x, p.position.z); p.userData.a = Math.atan2(p.position.z, p.position.x); p.visible = false; });
  on(t => campers.forEach((p, n) => { p.visible = t >= T0(5) && t < T0(6); const a = p.userData.a + t * (n % 2 ? 0.25 : -0.2); p.position.set(p.userData.r * Math.cos(a), Math.abs(Math.sin(t * 8 + n)) * 0.12, p.userData.r * Math.sin(a)); }));
  tent.visible = false;

  // ---------------- the real thing: masts, cables, net, fabric ----------------
  const masts = [], mastMats = [];
  for (let i = 0; i < 12; i++) {
    const a = MAST_A(i), base = polar(MR0, a), top = polar(MR1, a, MH);
    const mm = kit.mat(0xf2c230, { unique: true, emissive: 0xffc400, emissiveIntensity: 0 }); mastMats.push(mm);
    const g = new THREE.Group(); g.position.copy(base); scene.add(g);
    g.quaternion.setFromUnitVectors(V3(0, 1, 0), top.clone().sub(base).normalize());
    const len = top.distanceTo(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.3, len - 20, 10), mm); shaft.position.y = 20 + (len - 20) / 2; shaft.castShadow = true; g.add(shaft);
    for (let y = 26; y < len - 2; y += 9) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.7, 10), kit.mat(0xd9a520)); b.position.y = y; g.add(b); }
    for (let k = 0; k < 3; k++) {                                   // tripod legs
      const la = k * Math.PI * 2 / 3, foot = V3(Math.cos(la) * 7, 0, Math.sin(la) * 7);
      const leg = rodMesh(g, mm, 0.6); setRod(leg, foot, V3(0, 21, 0)); leg.castShadow = true;
    }
    const capM = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.9, 1.6, 10), kit.mat(0x3a3f47)); capM.position.y = len; g.add(capM);
    g.userData = { top, base, len }; g.visible = false; masts.push(g);
  }

  const cableMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.2 });
  // net: 72 radials x rings
  const RR = [12, 30, 50, 70, 90, 110, 130, 150, 168, R];
  const segs = [];
  for (let j = 0; j < 72; j++) {
    const a = j * Math.PI * 2 / 72, a2 = (j + 1) * Math.PI * 2 / 72;
    for (let k = 0; k < RR.length - 1; k++) segs.push([RR[k], a, RR[k + 1], a]);
    for (let k = 0; k < RR.length; k++) segs.push([RR[k], a, RR[k], a2]);
  }
  const net = new THREE.InstancedMesh(unitCyl, cableMat, segs.length); net.frustumCulled = false; scene.add(net);
  const netY = (r, lift) => lerp(0.5, roofY(r) - 0.2, lift);
  let lastNet = '';
  const setNet = (lift, grow) => {
    const key = lift.toFixed(4) + ',' + grow.toFixed(4); if (key === lastNet) return; lastNet = key;
    const rl = grow * R;
    segs.forEach(([r0, a0, r1, a1], i) => {
      const lim = Math.max(r0, r1);
      if (lim > rl + 0.01) { setInst(net, i, V3(0, -50, 0), V3(0, -50, 0), 0); return; }
      setInst(net, i, polar(r0, a0, netY(r0, lift)), polar(r1, a1, netY(r1, lift)), 0.3);
    });
    net.instanceMatrix.needsUpdate = true;
  };
  // hangers (mast top -> net nodes) + backstays (mast top -> ground anchor outside the roof)
  const hangers = [];
  for (let i = 0; i < 12; i++) {
    const a = MAST_A(i), A = masts[i].userData.top;
    for (const [r, da] of [[40, 0], [70, 0], [140, 0], [168, 0], [110, 0.09], [110, -0.09]]) hangers.push({ m: rodMesh(scene, cableMat, 0.28), A, r, a: a + da, i });
  }
  const backs = [];
  for (let i = 0; i < 12; i++) {
    const a = MAST_A(i), A = masts[i].userData.top, B = polar(R + 12, a, 0);
    const m1 = rodMesh(scene, cableMat, 0.32), m2 = rodMesh(scene, cableMat, 0.32);
    kit.box(scene, [3, 1.2, 3], 0x8e959c, [B.x, 0, B.z]);
    backs.push({ m1, m2, A, B, i });
  }
  const anchorPt = (b, u) => b.A.clone().lerp(b.B, u);

  // fabric (two layers)
  const fabMats = [kit.mat(0xf6f2ea, { unique: true, roughness: 0.7, emissive: 0xf6f2ea, emissiveIntensity: 0.18 }), kit.mat(0xe9e3d6, { unique: true, roughness: 0.7, emissive: 0xe9e3d6, emissiveIntensity: 0.18 })];
  const innerMat = kit.mat(0xd7e1ea, { unique: true, roughness: 0.8, transparent: true, opacity: 0.92, emissive: 0xd7e1ea, emissiveIntensity: 0.35 });
  [...fabMats, innerMat].forEach(m => (m.side = THREE.DoubleSide));
  const fabric = [], inner = [];
  for (let j = 0; j < 72; j++) {
    const a0 = j * Math.PI * 2 / 72, a1 = (j + 1) * Math.PI * 2 / 72;
    const f = new THREE.Mesh(wedgeGeo(12, R, a0, a1, r => roofY(r) + 0.35, 12, 1), fabMats[j % 2]); f.receiveShadow = true; f.visible = false; scene.add(f); fabric.push(f);
    const n = new THREE.Mesh(wedgeGeo(12, R - 1, a0, a1, r => roofY(r) - 1.8, 12, 1), innerMat); n.visible = false; scene.add(n); inner.push(n);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 1.2, 36), kit.mat(0xcfd6dc)); hub.position.y = roofY(0) + 0.2; hub.visible = false; scene.add(hub);
  // perimeter skirt (glazing), with a gap for the south entrance (camera flies in there)
  const skirt = [];
  for (let j = 0; j < 72; j++) {
    const a = (j + 0.5) * Math.PI * 2 / 72; if (Math.abs(a - Math.PI / 2) < 0.12) continue;
    const p = polar(R - 0.5, a), m = kit.box(scene, [16, 10, 0.4], 0x8fb8d6, [p.x, 0, p.z], { unique: true, transparent: true, opacity: 0.55, roughness: 0.2 });
    m.rotation.y = -a + Math.PI / 2; m.castShadow = false; m.visible = false; skirt.push(m);
  }

  // interior: exhibition pavilions + crowds
  const interior = new THREE.Group(); scene.add(interior); interior.visible = false;
  const rP = rng(77);
  const pavCols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xff8a3d];
  for (let n = 0; n < 22; n++) {
    const r = n < 9 ? 45 + rP() * 30 : 120 + rP() * 40, a = rP() * Math.PI * 2;
    if (Math.abs(a - Math.PI / 2) < 0.35 && r < 175) continue;
    const p = polar(r, a); const w = 10 + rP() * 12, h = 5 + rP() * 9;
    const b = kit.box(interior, [w, h, w * (0.6 + rP() * 0.5)], pavCols[n % pavCols.length], [p.x, 0, p.z]); b.rotation.y = rP() * 3;
    kit.box(interior, [w * 0.6, 1.2, 0.3], 0xffffff, [p.x, h + 0.2, p.z]).rotation.y = b.rotation.y;
  }
  const stageRing = new THREE.Mesh(new THREE.CylinderGeometry(22, 24, 3, 40), kit.mat(0x3a3f47)); stageRing.position.y = 1.5; interior.add(stageRing);
  const iCrowd = [];
  const rC = rng(88);
  for (let n = 0; n < 260; n++) {
    const r = 28 + rC() * 145, a = rC() * Math.PI * 2;
    const p = kit.person(interior, [0, 0, 0], 1); iCrowd.push({ p, r, a, v: (rC() - 0.5) * 0.02 + (n % 2 ? 0.006 : -0.006) });
  }
  // stream of visitors along the entrance axis
  for (let n = 0; n < 60; n++) { const p = kit.person(interior, [0, 0, 0], 1); iCrowd.push({ p, line: true, x: -8 + (n % 6) * 3.2, z0: n * 2.4, v: 1.4 + (n % 3) * 0.3 }); }
  on(t => iCrowd.forEach(c => {
    if (c.line) { const z = 190 - ((c.z0 + c.v * t) % 150); c.p.position.set(c.x + Math.sin(t + c.z0) * 0.4, Math.abs(Math.sin(t * 8 + c.z0)) * 0.1, z); return; }
    const a = c.a + c.v * t; c.p.position.set(c.r * Math.cos(a), Math.abs(Math.sin(t * 8 + c.r)) * 0.1, c.r * Math.sin(a));
  }));
  // drips
  const nDrops = 160, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), kit.mat(0x4f8fd6, { emissive: 0x2a6fbf, emissiveIntensity: 0.4 }), nDrops);
  drops.frustumCulled = false; drops.visible = false; scene.add(drops);
  const rD = rng(3), dropSeed = [...Array(nDrops)].map(() => [rD(), rD(), rD()]);
  const DC = V3(40, 0, 95);   // drip zone centre (inside, near the south-east)
  const dripBubble = kit.bubble(scene, 'Drip?!', [DC.x - 2, 2.5, DC.z + 4], 1.6);
  const umb = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); scene.add(g);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.5, 8), kit.mat(pavCols[n])); c.position.y = 2.3; g.add(c);
    g.position.set(DC.x - 6 + n * 3.5, 0, DC.z + 2 + (n % 2) * 3); g.visible = false; umb.push(g);
  }

  // weighing scale: roof vs air (outside, south-east lawn)
  const SC = V3(95, 0, 300);
  const scale = new THREE.Group(); scale.position.copy(SC); scene.add(scale); scale.visible = false;
  kit.box(scale, [3, 14, 3], 0x3a3f47, [0, 0, 0]);
  kit.box(scale, [10, 1, 6], 0x5d6268, [0, 0, 0]);
  const beam = new THREE.Group(); beam.position.y = 14.5; scale.add(beam);
  kit.box(beam, [30, 1, 1.2], 0x8e959c, [0, -0.5, 0]);
  const pans = [];
  for (const s of [-1, 1]) {
    const pg = new THREE.Group(); scale.add(pg);
    kit.box(pg, [9, 0.6, 9], 0xd9d4cb, [0, 0, 0]);
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { const r = rodMesh(pg, kit.mat(0x3a3f47), 0.08); setRod(r, V3(dx, 0.5, dz), V3(0, 9, 0)); }
    pans.push({ g: pg, s });
  }
  const mini = new THREE.Mesh(wedgeGeo(0.2, 4, 0, Math.PI * 2, r => cap(r, 3.2, 5) + 0.6, 6, 36), fabMats[0]); mini.scale.setScalar(1); pans[0].g.add(mini);
  for (let i = 0; i < 12; i++) { const a = MAST_A(i), m = rodMesh(pans[0].g, mastMats[i], 0.16); setRod(m, polar(2.7, a, 0.6), polar(3.1, a, 6.2)); }
  const air = new THREE.Mesh(new THREE.SphereGeometry(4.2, 24, 16), kit.mat(0x8fc8ee, { unique: true, transparent: true, opacity: 0.55, emissive: 0x4aa0e0, emissiveIntensity: 0.25 }));
  air.position.y = 4.6; pans[1].g.add(air);
  const scaleCrowd = kit.crowd(scene, 30, [SC.x - 25, SC.z + 8, SC.x + 25, SC.z + 22], 0, 41);
  scaleCrowd.forEach(p => (p.visible = false));

  // Gus
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const gus2 = gus;

  // overlays
  const mk = (txt, h, o) => { const s = kit.label(scene, txt, [0, 0, 0], h, o); s.visible = false; return s; };
  const L3 = mk('3 YEARS', 3.2), L100 = mk('≈ 100 m TALL', 2.8), L70 = mk('70+ km OF CABLE', 2.6), L2 = mk('2 LAYERS', 3.0),
    LAIR = mk('ROOF  <  AIR', 3.0), LTW = mk('TWANG!', 3.4, { color: '#ffd23f' }), L12 = mk('12 MASTS = 12 MONTHS', 2.3),
    L365 = mk('365 m = 365 DAYS', 2.5), title = mk('MILLENNIUM DOME', 3.0), sub = mk('London · 1999', 1.8), LTENT = mk('A TENT!', 3.2, { color: '#ffd23f' });
  const nope = kit.bubble(scene, 'Nope!', [0, 0, 0], 2.2); nope.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.8); next.visible = false;
  excuse.visible = false; dripBubble.visible = false;

  // dangling worker (S8)
  const iW = 4, wa = MAST_A(iW);
  const worker = kit.person(scene, [0, 0, 0], 1); kit.box(worker, [0.5, 0.18, 0.5], 0xff8a00, [0, 1.62, 0]); worker.visible = false;
  const rope = rodMesh(scene, kit.mat(0x3a3f47), 0.06); rope.visible = false;

  // pick the Gus-twang backstay and the finale mast: clear sight lines from the camera
  scene.updateMatrixWorld(true);
  const occ = []; masts.forEach(g => { g.visible = true; g.traverse(o => o.isMesh && occ.push(o)); });
  fabric.forEach(f => occ.push(f)); fabric.forEach(f => (f.visible = true));
  scene.updateMatrixWorld(true);
  const twCam = (b, u, k) => { const p = anchorPt(b, u), a = MAST_A(b.i); const side = V3(-Math.sin(a), 0, Math.cos(a)); return p.clone().addScaledVector(side, lerp(16, 6, k)).add(polar(lerp(10, 4, k), a, lerp(5, 1.5, k))); };
  const UG = 0.86;
  const iT = [2, 3, 1, 4, 0, 5].find(i => [0, 0.5, 1].every(k => kit.isClear(occ, twCam(backs[i], UG, k).toArray(), anchorPt(backs[i], UG).toArray(), 0.5))) ?? 3;
  const finCam = (i, k) => { const top = masts[i].userData.top, a = MAST_A(i); return top.clone().add(polar(lerp(30, 13, k), a + 0.5, lerp(10, 3.5, k))); };
  const iF = [2, 3, 1, 4].find(i => [0, 1].every(k => kit.isClear(occ, finCam(i, k).toArray(), masts[i].userData.top.toArray(), 1))) ?? 2;
  masts.forEach(g => (g.visible = false)); fabric.forEach(f => (f.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showHud = (s, t, a, b, nx, ny, d = 30) => { s.visible = t >= a && t < b; if (s.visible) { hud(s, camera, nx, ny, d); pop(s, t, a); } };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + (sun.position.x - sun.target.position.x - 120), sun.position.y, z + 140); };
  const steel = new THREE.Color(0x4a4f55), red = new THREE.Color(P.cable);

  // ---------------- timeline ----------------
  on(t => {
    dir.apply(t);
    const fs = t >= T0(16) && t < T0(17) ? SC : V3(0, 0, 40);
    sun.target.position.copy(fs); sun.position.set(fs.x + 120, sun.position.y, fs.z + 140);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // yard: present at start, gone once the roof is up
    yard.visible = t < T0(11);
    cranes.forEach(c => (c.group.visible = t < T0(11)));

    // concrete dome: rises (S1), Gus (S2), x-ray (S3), crumbles (S4)
    const rise = prog(t, T0(1) + 0.15, 1.7, ease.out);
    const conOn = t >= T0(1) && t < T0(5) + 0.6;
    conDome.visible = conOn;
    const xr = t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.4) : 0;
    conMats.forEach(m => { m.opacity = 1 - 0.8 * xr; m.depthWrite = xr < 0.5; });
    conPanels.forEach(cp => { cp.m.castShadow = xr < 0.5; });
    cols.visible = t >= T0(3) && t < T0(4) + 0.2;
    squeezed.forEach((p, n) => { p.visible = cols.visible; const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 2 + n) * 0.6; });
    excuse.visible = t >= T0(3) + 0.9 && t < T0(4); if (excuse.visible) pop(excuse, t, T0(3) + 0.9);
    conPanels.forEach(cp => {
      const k = t < T0(1) + 0.15 ? 0 : rise;
      const fall = prog(t, T0(4) + 0.05 + (cp.r / R) * 0.5, 1.1, ease.in);
      cp.m.position.set(cp.c.x * (1 + 0.15 * fall), cp.c.y * k - fall * (cp.c.y + 8), cp.c.z * (1 + 0.15 * fall));
      cp.m.scale.set(1, Math.max(0.001, k), 1).multiplyScalar(Math.max(0.001, 1 - fall * 0.9));
      cp.m.rotation.set(fall * cp.spin * 0.6, 0, fall * cp.spin * 0.4);
      cp.m.visible = fall < 0.99;
    });
    tent.visible = t >= T0(5) + 0.2 && t < T0(7);
    if (tent.visible) { tent.userData.baseScale = tent.userData.baseScale || new THREE.Vector3(2.4, 2.4, 2.4); kit.popScale(tent, prog(t, T0(5) + 0.2, 0.5, ease.back)); camper.rotation.y = Math.sin(t * 3) * 0.6; }
    showHud(LTENT, t, at(/tent/i, T0(5)) ?? T0(5) + 1.5, T0(6), 0, 0.68);
    showHud(L3, t, 0.25, T0(1), 0, 0.68);

    // masts
    masts.forEach((g, i) => {
      g.visible = t >= T0(6) + 0.1 * i;
      const k = prog(t, T0(6) + 0.13 * i, 0.7, ease.out); g.scale.set(1, Math.max(0.001, k), 1);
    });
    showHud(L100, t, at(/hundred/i, T0(6)) ?? T0(6) + 1.6, T0(7), 0, 0.7);

    // net + cables
    let lift = 1, grow = 0;
    if (t >= T0(7) && t < T0(9)) grow = prog(t, T0(7) + 0.6, 2.4, ease.inOut);
    else if (t >= T0(9) && t < T0(10)) { grow = 1; lift = 0; }
    else if (t >= T0(10) && t < T0(11)) { grow = 1; lift = prog(t, T0(10) + 0.7, 2.6, ease.inOut); }
    else if (t >= T0(11)) grow = 1;
    net.visible = t >= T0(7);
    if (net.visible) setNet(lift, grow);
    const cg = t < T0(9) ? prog(t, T0(7), 1.1, ease.out) : 1;
    hangers.forEach((h, n) => {
      h.m.visible = t >= T0(7);
      if (!h.m.visible) return;
      const B = polar(h.r, h.a, netY(h.r, lift));
      setRod(h.m, h.A, h.A.clone().lerp(B, clamp(cg * 1.3 - (n % 6) * 0.05)));
    });
    backs.forEach(b => {
      const vis = t >= T0(7); b.m1.visible = b.m2.visible = vis; if (!vis) return;
      const B = b.A.clone().lerp(b.B, cg);
      let M = anchorPt(b, UG);
      if (b.i === iT && t >= T0(17)) {                                  // Gus twang
        const tw = at(/twang/i, T0(17)) ?? T0(17) + 2.2, land = T0(17) + 1.3;
        const dip = t > land ? 0.5 * prog(t, land, 0.3) * (t < tw ? 1 : 0) : 0;
        const vib = t >= tw - 0.15 ? Math.sin((t - tw) * 38) * 2.2 * Math.exp(-(t - tw) * 1.6) : 0;
        const a = MAST_A(b.i); M = M.clone().add(V3(0, -dip, 0)).addScaledVector(V3(-Math.sin(a), 0, Math.cos(a)), vib).add(V3(0, vib * 0.4, 0));
      }
      if (cg < UG) { setRod(b.m1, b.A, B); b.m2.visible = false; } else { setRod(b.m1, b.A, M); setRod(b.m2, M, B); }
    });
    const tight = at(/tight/i, T0(10)) ?? T0(10) + 3.6;
    cableMat.emissiveIntensity = 0.2 + 1.8 * Math.max(0, Math.sin(clamp((t - tight) / 0.7) * Math.PI));
    cableMat.color.copy(red).lerp(steel, prog(t, T0(11) + 0.5, 1.2));
    cableMat.emissive.copy(red).lerp(steel, prog(t, T0(11) + 0.5, 1.2));
    showHud(L70, t, at(/seventy/i, T0(7)) ?? T0(7) + 2.2, T0(8), 0, 0.7);

    // dangling worker
    const wOn = t >= T0(8) && t < T0(9);
    worker.visible = rope.visible = wOn;
    const hgA = masts[iW].userData.top, hgB = polar(140, wa, roofY(140) - 0.2), hook = hgA.clone().lerp(hgB, 0.42);
    const sw = Math.sin((t - T0(8)) * 2.4) * 0.35;
    const wp = hook.clone().add(V3(Math.sin(sw) * 7 * -Math.sin(wa), -7 * Math.cos(sw), Math.sin(sw) * 7 * Math.cos(wa)));
    if (wOn) { setRod(rope, hook, wp.clone().add(V3(0, 1.6, 0))); worker.position.copy(wp); worker.rotation.z = sw * 0.5; }
    nope.visible = t >= T0(8) + 1.4 && t < T0(9); nope.position.copy(wp).add(V3(0.6, 2.6, 0)); if (nope.visible) pop(nope, t, T0(8) + 1.4);

    // fabric + skirt + inner layer
    fabric.forEach((f, j) => {
      const ta = T0(11) + 0.35 + j * 0.05; f.visible = t >= ta;
      if (f.visible) { const k = prog(t, ta, 0.45, ease.out); f.position.y = 10 * (1 - k); }
    });
    hub.visible = t >= T0(11) + 0.3;
    skirt.forEach((m, j) => (m.visible = t >= T0(11) + 0.35 + j * 0.05));
    inner.forEach((m, j) => {
      const ta = T0(13) + 0.25 + j * 0.012; m.visible = t >= ta;
      if (m.visible) m.position.y = -6 * (1 - prog(t, ta, 0.4, ease.out));
    });
    showHud(L2, t, at(/two/i, T0(13)) ?? T0(13) + 0.6, T0(14), 0, 0.7);

    // interior + drips
    interior.visible = t >= T0(12) && t < T0(16);
    const dripOn = t >= T0(12) && t < T0(13) + 0.6;
    drops.visible = dripOn;
    if (dripOn) {
      const stop = prog(t, T0(13) + 0.2, 0.4);
      dropSeed.forEach(([a, b, c], i) => {
        const y = roofY(60) - 2 - (((t * 16 + c * 40) % 40));
        const sc = (1 - stop) * (y > 0.2 ? 1 : 0);
        _o.position.set(DC.x + (a - 0.5) * 36, Math.max(0, y), DC.z + (b - 0.5) * 30); _o.scale.set(0.09 * sc + 1e-3, 0.3 * sc + 1e-3, 0.09 * sc + 1e-3); _o.updateMatrix(); drops.setMatrixAt(i, _o.matrix);
      });
      drops.instanceMatrix.needsUpdate = true;
    }
    umb.forEach((u, n) => { u.visible = t >= T0(12) + 0.8 + n * 0.15 && t < T0(14); if (u.visible) kit.popScale(u, prog(t, T0(12) + 0.8 + n * 0.15, 0.3, ease.back)); });
    dripBubble.visible = t >= T0(12) + 0.5 && t < T0(13); if (dripBubble.visible) pop(dripBubble, t, T0(12) + 0.5);

    // scale: roof vs air
    const scOn = t >= T0(16) && t < T0(17);
    scale.visible = scOn; scaleCrowd.forEach(p => (p.visible = scOn));
    const tilt = -0.22 * prog(t, T0(16) + 1.2, 1.4, ease.back);
    beam.rotation.z = tilt + Math.sin(t * 3) * 0.01;
    pans.forEach(({ g, s }) => { g.position.set(s * 14 * Math.cos(tilt), 14.5 + s * 14 * Math.sin(tilt) - 9.3, 0); });
    showHud(LAIR, t, T0(16) + 1.6, T0(17), 0, 0.7);

    // Gus: lands on concrete dome (S2), twanged off a backstay (S17), perched on mast (S19-20)
    let gOn = false;
    const gTop = V3(0, cap(18, 62), 18);
    if (t >= T0(2) && t < T0(3)) {
      gOn = true; const k = prog(t, T0(2) - 0.4, 1.0, ease.out);
      gus.position.set(lerp(-26, 0, k), gTop.y + lerp(14, 0.15, k), lerp(34, 18, k)); gus.rotation.set(0, -0.5, 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(17) && t < T0(18)) {
      gOn = true; const b = backs[iT], p = anchorPt(b, UG), a = MAST_A(b.i);
      const tw = at(/twang/i, T0(17)) ?? T0(17) + 2.2;
      const k = prog(t, T0(17), 1.3, ease.out);
      const from = p.clone().add(polar(-25, a, 18)).addScaledVector(V3(-Math.sin(a), 0, Math.cos(a)), 15);
      gus.position.copy(from.lerp(p.clone().add(V3(0, 0.35, 0)), k));
      gus.rotation.set(0, -a + Math.PI / 2, 0); gus.userData.flap(t, k < 0.98);
      if (t > tw) {                                                     // flung up, tumbling
        const u = t - tw;
        gus.position.add(V3(0, 22 * u - 9 * u * u, 0)).addScaledVector(V3(-Math.sin(a), 0, Math.cos(a)), 6 * u);
        gus.rotation.z = u * 9; gus.userData.flap(t, true);
      } else if (t > T0(17) + 1.3) { gus.position.y -= 0.5 * prog(t, T0(17) + 1.3, 0.3); }
    } else if (t >= T0(19) + 0.8) {
      gOn = true; const top = masts[iF].userData.top, a = MAST_A(iF);
      const k = prog(t, T0(19) + 0.8, 1.8, ease.out);
      gus.position.copy(top.clone().add(polar(lerp(-40, 0, k), a + 0.9, lerp(30, 1.3, k))));
      gus.rotation.set(0, -a - 0.4 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    showHud(LTW, t, at(/twang/i, T0(17)) ?? T0(17) + 2.2, T0(18), 0, 0.72);
    next.visible = t >= T0(20) + 1.15; next.position.copy(gus.position).add(V3(0.6, 2.6, 0)); if (next.visible) pop(next, t, T0(20) + 1.15);

    // calendar: masts glow in turn, diameter line
    const t12 = at(/twelve/i, T0(18)) ?? T0(18) + 2.5, t365 = at(/three/i, t12) ?? T0(18) + 4.5;
    mastMats.forEach((m, i) => { m.emissiveIntensity = t >= T0(18) && t < T0(19) ? 0.9 * prog(t, t12 - 0.3 + i * 0.12, 0.25) : 0; });
    dia.visible = t >= t365 - 0.2 && t < T0(19);
    if (dia.visible) kit.growRod(dia, prog(t, t365 - 0.2, 1.0, ease.out));
    showHud(L12, t, t12, T0(19), 0, 0.72);
    showHud(L365, t, t365, T0(19), 0, -0.68);

    // finale titles
    showHud(title, t, T0(19) + 0.5, 1e9, 0, 0.76);
    showHud(sub, t, T0(19) + 1.0, 1e9, 0, 0.58);
  });
  const _o = new THREE.Object3D();
  const dia = kit.rod(scene, [-R, roofY(0) + 6, 0], [R, roofY(0) + 6, 0], 1.0, 0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.6 });
  dia.visible = false;

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const bT = backs[iT], gp = anchorPt(bT, UG), aT = MAST_A(bT.i), sideT = V3(-Math.sin(aT), 0, Math.cos(aT));
  const camT0 = gp.clone().addScaledVector(sideT, 16).add(polar(10, aT, 5)), camT1 = gp.clone().addScaledVector(sideT, 7).add(polar(5, aT, 1.6));
  const mW = masts[iW].userData.top, mF = masts[iF].userData.top, aF = MAST_A(iF);
  const hook = mW.clone().lerp(polar(140, wa, roofY(140) - 0.2), 0.42);
  const m3 = masts[3].userData.base, a3 = MAST_A(3);
  dir
    // S0 hook: skim low along the construction yard
    .add({ t0: 0, from: { pos: [-180, 6.5, 248], look: [-168, 1.2, 258] }, to: { pos: [-40, 5.5, 248], look: [-26, 1.2, 256] }, ease: ease.linear, push: 0, drift: 0 })
    // S1 concrete dome rises behind the traffic
    .add({ t0: T0(1), from: { pos: [-12, 4, 330], look: [0, 20, 0] }, to: { pos: [9, 12, 262], look: [0, 26, 0] }, push: 0, drift: 0 })
    // S2 Gus lands on the shell
    .add({ t0: T0(2), from: { pos: [-14, gTopY() + 9, 40], look: [0, gTopY() + 1, 18] }, to: { pos: [-5, gTopY() + 3, 24], look: [0, gTopY() + 1, 18] }, push: 0, drift: 1.1 })
    // S3 x-ray: tracking between the columns, crowds squeezed
    .add({ t0: T0(3), from: { pos: [-40, 6.5, 84], look: [-20, 6.5, 40] }, to: { pos: [14, 6.5, 84], look: [20, 6.5, 40] }, push: 0, drift: 0 })
    // S4-S5 crumble, then push down to the tiny tent
    .add({ t0: T0(4), from: { pos: [150, 70, 230], look: [0, 20, 0] }, to: { pos: [70, 30, 110], look: [0, 4, 0] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S5 orbit the tiny tent and its campers
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 26, radius2: 13, height: 7, height2: 3.5, a0: 0.6, a1: -1.3, lookY: 2.6 }, push: 0 })
    // S6 masts shoot up: low by a mast foot, looking up and round
    .add({ t0: T0(6), from: { pos: [m3.x + 40 * Math.cos(a3 + 0.5), 3, m3.z + 40 * Math.sin(a3 + 0.5)], look: [0, 22, 0] }, to: { pos: [m3.x + 26 * Math.cos(a3 - 0.6), 9, m3.z + 26 * Math.sin(a3 - 0.6)], look: [0, 40, 0] }, push: 0, drift: 0.1 })
    // S7 cables + net grow
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 150, radius2: 120, height: 125, height2: 85, a0: 2.0, a1: 1.1, lookY: 30 }, push: 0 })
    // S8 the dangling worker
    .add({ t0: T0(8), from: { pos: hook.clone().add(polar(17, wa + 1.1, -2)).toArray(), look: hook.clone().add(V3(0, -6, 0)).toArray() }, to: { pos: hook.clone().add(polar(10, wa + 0.6, -4)).toArray(), look: hook.clone().add(V3(0, -6, 0)).toArray() }, push: 0, drift: 0.2 })
    // S9-S10 net flat on the ground, then hoisted and tightened
    .add({ t0: T0(9), from: { pos: [-40, 6, 150], look: [-10, 1, 60] }, to: { pos: [-150, 70, 200], look: [0, 30, 0] }, ease: ease.inOut, push: 0, drift: 0.15 })
    // S11 fabric panels sweep round
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 255, radius2: 215, height: 95, height2: 55, a0: 0.9, a1: 2.2, lookY: 20 }, push: 0 })
    // S12-S13 inside: drips, then the inner layer slides in
    .add({ t0: T0(12), from: { pos: [DC.x + 20, 5.5, DC.z + 22], look: [DC.x - 4, 7, DC.z - 6] }, to: { pos: [DC.x + 6, 5, DC.z + 14], look: [DC.x - 14, 18, DC.z - 30] }, push: 0, drift: 0.2 })
    // S14-S15 fly in through the south entrance over the crowds
    .add({ t0: T0(14), from: { pos: [0, 7, 250], look: [0, 6, 120] }, to: { pos: [10, 10, 55], look: [-20, 12, -80] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S16 the scale
    .add({ t0: T0(16), from: { pos: [SC.x - 8, 13, SC.z + 58], look: [SC.x, 8, SC.z] }, to: { pos: [SC.x + 7, 10, SC.z + 44], look: [SC.x, 8, SC.z] }, push: 0.05, drift: 0.1 })
    // S17 Gus twang
    .add({ t0: T0(17), from: { pos: camT0.toArray(), look: gp.toArray() }, to: { pos: camT1.toArray(), look: gp.clone().add(V3(0, 3, 0)).toArray() }, push: 0, drift: 0.15 })
    // S18 calendar: high orbit
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 330, radius2: 260, height: 260, height2: 200, a0: 0.3, a1: 1.3, lookY: 0 }, push: 0 })
    // S19-S20 golden reveal over the river to Gus on a mast top
    .add({ t0: T0(19), from: { pos: [mF.x * 3.4 + 40, 18, mF.z * 3.4 + 40], look: [0, 40, 0] }, to: finCamPose(), ease: ease.out, push: 0, drift: 0.12 });
  function gTopY() { return cap(18, 62); }
  function finCamPose() { const p = finCam(iF, 1); return { pos: p.toArray(), look: mF.clone().add(V3(0, 7.5, 0)).toArray() }; }

  dir.punch([T0(2), T0(4), T0(9), T0(14), at(/three/i, 0), at(/hundred/i, T0(6)), at(/seventy/i, T0(7)), at(/two/i, T0(13)), at(/twang/i, T0(17)), at(/three/i, T0(18) + 2), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.25, T0(5) + 0.2, at(/hundred/i, T0(6)), at(/seventy/i, T0(7)), T0(8) + 1.4, at(/two/i, T0(13)), T0(16) + 1.6, T0(19) + 0.5, T0(20) + 1.15].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.6, type: 'thud' }, { t: at(/tight/i, T0(10)) ?? T0(10) + 3.6, type: 'ding' }, { t: at(/twang/i, T0(17)) ?? T0(17) + 2.2, type: 'ding' }, { t: T0(16) + 1.3, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`millennium-dome: twang backstay ${iT}, finale mast ${iF}, net segs ${segs.length}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
