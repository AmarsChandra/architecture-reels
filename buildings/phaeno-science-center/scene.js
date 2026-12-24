// Phaeno Science Center (Wolfsburg) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, PLAN, inset, inside, slab, train, mixer } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  const LIFT = 7.5, BODY_H = 8.5;                  // slab underside height once raised; body thickness (top = 16 m)
  const YX = 230, YZ = -20;                         // construction yard (concrete beats)

  // ---------------- world: Wolfsburg station, tracks, canal, Autostadt, downtown ----------------
  kit.plane(scene, [2400, 1010], P.ground, [0, 0, 365]);                 // south of the canal (z > -140)
  kit.plane(scene, [2400, 800], P.grass, [0, 0, -565]);                  // north bank (Autostadt park)
  kit.water(scene, [2400, 26], [0, -0.6, -152]);
  kit.box(scene, [2400, 1.2, 1], 0x9a948a, [0, -1.0, -139.5]);
  kit.box(scene, [2400, 1.2, 1], 0x9a948a, [0, -1.0, -165]);
  kit.plane(scene, [230, 90], 0xd9d2c4, [0, 0.03, -2]);                  // plaza paving
  // plot stakes + tape (S0)
  const stakes = new THREE.Group(); scene.add(stakes);
  const plotC = [[-80, -32], [86, -32], [86, 30], [-80, 30]];
  plotC.forEach(([x, z], i) => {
    kit.box(stakes, [0.4, 1.4, 0.4], 0xf06a2a, [x, 0, z]);
    const [x2, z2] = plotC[(i + 1) % 4];
    kit.rod(stakes, [x, 1.1, z], [x2, 1.1, z2], 0.08, 0xff7b3d);
  });
  // gentle plaza hills (artificial landscape under the building)
  const hills = new THREE.Group(); scene.add(hills);
  [[-50, 0, 14], [-8, 2, 10], [40, -8, 12], [64, 14, 8], [-30, -24, 9]].forEach(([x, z, r]) => {
    const h = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 8), kit.mat(0xe3ddd1)); h.scale.y = 0.09; h.position.set(x, 0, z); h.receiveShadow = true; hills.add(h);
  });
  // road between plaza and downtown
  kit.plane(scene, [2400, 10], 0x5d6166, [0, 0.05, 52]);
  for (let x = -1190; x < 1200; x += 12) kit.box(scene, [5, 0.04, 0.4], 0xf4f2ec, [x, 0.06, 52]);
  for (let x = -6; x <= 6; x += 1.5) kit.box(scene, [0.8, 0.05, 8], 0xf4f2ec, [x, 0.07, 52]);   // zebra crossing
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0), x0: n * 61, v: n % 2 ? -12 : 13, z: n % 2 ? 49.5 : 54.5 });
  // downtown (low Wolfsburg blocks) with an avenue in line with the plaza
  kit.city(scene, [-460, 110, -14, 500], { seed: 21, minH: 8, maxH: 30, cell: 22, fill: 0.85 });
  kit.city(scene, [14, 110, 460, 500], { seed: 22, minH: 8, maxH: 30, cell: 22, fill: 0.85 });
  const rT = rng(9);
  for (let i = 0; i < 70; i++) { const x = -200 + rT() * 400, z = 40 + rT() * 8; const z2 = z + (rT() > 0.5 ? 0 : 20); if (Math.abs(x) > 110) kit.tree(scene, [x, 0, z2], 1.3 + rT()); }
  for (let i = 0; i < 90; i++) kit.tree(scene, [-400 + rT() * 800, 0, -185 - rT() * 160], 1.4 + rT() * 1.5);
  // station building + platforms + tracks
  kit.box(scene, [96, 11, 20], 0xd6cfc2, [-20, 0, -76]);
  kit.box(scene, [96.2, 3, 20.2], 0x6d8ea8, [-20, 4, -76], { roughness: 0.3 });
  kit.box(scene, [30, 16, 22], 0xc7bfb1, [-20, 0, -76]);
  for (const z of [-92, -108]) kit.box(scene, [1400, 1.1, 5], 0xbab3a6, [0, 0, z]);
  for (const z of [-97, -103]) { kit.box(scene, [1400, 0.3, 3.4], 0x6b625a, [0, 0, z]); for (const dz of [-0.75, 0.75]) kit.box(scene, [1400, 0.2, 0.15], 0x9ea4aa, [0, 0.3, z + dz]); }
  const trains = [{ g: train(kit, scene, 5, 0xd63a2f), z: -97, v: 16, x0: 0 }, { g: train(kit, scene, 4, 0x3a72c8), z: -103, v: -14, x0: 300 }];
  // canal boats
  const boats = [0, 1, 2].map(n => { const g = new THREE.Group(); scene.add(g); kit.box(g, [26, 2, 5], [0x3f4347, 0xe86a5c, 0x4f8fd6][n], [0, -0.8, 0]); kit.box(g, [4, 2.4, 4], 0xf4f1ea, [-9, 1, 0]); return { g, v: [4, -5, 3.5][n], x0: n * 260, z: n % 2 ? -147 : -157 }; });
  // Autostadt: glass car towers + pavilion across the canal
  const glassM = kit.mat(0x9cc4de, { roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.55 });
  for (const [x, z] of [[-90, -240], [-50, -250]]) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 48, 20), glassM); tw.position.set(x, 24, z); scene.add(tw);
    for (let y = 2; y < 48; y += 4) {
      kit.box(scene, [14, 0.3, 3], 0xe8e8e8, [x, y, z]);
      kit.car(scene, [x - 3.5, y + 0.3, z], P.cars[(y / 4 + x) % 7 | 0], 0); kit.car(scene, [x + 3.5, y + 0.3, z], P.cars[(y / 2) % 7 | 0], 0);
    }
  }
  kit.box(scene, [70, 14, 40], 0xeef0f2, [20, 0, -235]); kit.box(scene, [70.2, 4, 40.2], 0x8fb8d6, [20, 6, -235], { roughness: 0.3 });
  // footbridge from the plaza to the Autostadt
  kit.box(scene, [6, 1, 160], 0xbfc4c9, [-40, 8.5, -110]);
  for (const s of [-1, 1]) kit.box(scene, [0.2, 1.2, 160], 0x9aa1a8, [-40 + s * 2.9, 9.5, -110]);
  for (let z = -40; z >= -180; z -= 28) if (z < -112 || z > -88) kit.box(scene, [1.2, 8.5, 1.2], 0xa9aeb3, [-40, 0, z]);

  // ---------------- the building ----------------
  const body = new THREE.Group(); scene.add(body);            // local y = 0 is the slab underside
  const shellMat = kit.mat(0xd2cdc4, { unique: true, transparent: true });
  const roofMat = kit.mat(0xc9c4bb, { unique: true });
  const IN = inset(PLAN, 1.4);
  const floorSlab = slab(PLAN, 10, 0, 1.5, shellMat); body.add(floorSlab);
  const walls = slab(PLAN, 10, 1.5, BODY_H - 0.6, shellMat, IN); body.add(walls);
  const roofG = new THREE.Group(); body.add(roofG);
  const roof = slab(PLAN, 10, BODY_H - 0.6, BODY_H, roofMat); roofG.add(roof);
  // roof steel grid (thin ribs on top)
  const ribM = kit.mat(0xb9b4aa);
  for (let x = -80; x <= 84; x += 12) { let z0 = 99, z1 = -99; for (let z = -36; z <= 32; z += 1) if (inside(inset(PLAN, 6), x, z)) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); } if (z1 > z0) kit.box(roofG, [0.5, 0.4, z1 - z0], 0, [x, BODY_H, (z0 + z1) / 2], { material: ribM }); }
  // facade windows: slanted dark slits along each edge
  const winM = kit.mat(0x34495c, { roughness: 0.25, metalness: 0.2 });
  const wr = rng(5);
  PLAN.forEach(([ax, az], i) => {
    const [bx, bz] = PLAN[(i + 1) % PLAN.length], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    const nx = dz / L, nz = -dx / L, ry = Math.atan2(-dz, dx);       // outward normal
    for (let s = 14; s < L - 14; s += 9 + wr() * 5) {
      const w = kit.box(body, [4 + wr() * 3, 1.3, 0.3], 0, [ax + dx * s / L + nx * 0.1, 3.4 + wr() * 2.2, az + dz * s / L + nz * 0.1], { material: winM });
      w.rotation.set(0, ry, (wr() - 0.5) * 0.5);
    }
  });
  // waffle underside (instanced ribs)
  const ribGeo = new THREE.BoxGeometry(1, 1, 1), waffle = new THREE.InstancedMesh(ribGeo, kit.mat(0xc4bfb6), 900);
  const IN2 = inset(PLAN, 3); let wn = 0; const mtx = new THREE.Matrix4();
  for (let x = -84; x <= 88; x += 5) for (let z = -34; z <= 30; z += 5) {
    if (!inside(IN2, x, z) || wn > 896) continue;
    mtx.compose(new THREE.Vector3(x, -0.35, z), new THREE.Quaternion(), new THREE.Vector3(5, 0.7, 0.45)); waffle.setMatrixAt(wn++, mtx);
    mtx.compose(new THREE.Vector3(x - 2.5, -0.35, z + 2.5), new THREE.Quaternion(), new THREE.Vector3(0.45, 0.7, 5)); waffle.setMatrixAt(wn++, mtx);
  }
  waffle.count = wn; waffle.castShadow = true; body.add(waffle);

  // cones: lathe funnels that flare into the slab
  const CONES = [[10, 16], [32, 14], [54, 8], [74, -4], [-64, 4], [-44, -16], [-30, 12], [-14, -20], [24, -22], [52, -22]];
  const coneMat = kit.mat(0xd2cdc4, { unique: true, transparent: true });
  const prof = []; for (let k = 0; k <= 10; k++) { const y = k / 10 * LIFT; const r = 3.5 - 0.3 * Math.sin(Math.min(1, y / 3) * Math.PI / 2) + Math.pow(Math.max(0, (y - 3) / 4.5), 2) * 3.6; prof.push(new THREE.Vector2(r, y)); }
  const coneGeo = new THREE.LatheGeometry(prof, 28);
  const cones = CONES.map(([x, z], n) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const m = new THREE.Mesh(coneGeo, coneMat); m.castShadow = m.receiveShadow = true; g.add(m);
    const door = kit.box(g, [2.4, 2.6, 0.4], 0x2d3a46, [0, 0, 3.4]);
    const inner = new THREE.Group(); inner.visible = false; g.add(inner);
    return { g, m, door, inner, x, z };
  });
  // hollow-cone contents: entrance escalator, shop shelves, restaurant tables, theatre seats
  { const c = cones[0].inner; const esc = kit.box(c, [1.4, 0.4, 8], 0x8e959c, [0, 0, 0]); esc.rotation.x = 0.75; esc.position.set(0, 3.4, 0); for (let k = 0; k < 4; k++) kit.person(c, [0.2, 0.6 + k * 1.5, 2.2 - k * 1.6], 0.95); }
  { const c = cones[1].inner; for (const a of [0, 1.6, 3.2, 4.8]) { const b = kit.box(c, [2.2, 1.8, 0.6], [0xf2c14e, 0x4f8fd6, 0xe86a5c, 0x6cc3a0][Math.round(a / 1.6)], [Math.sin(a) * 2.2, 0, Math.cos(a) * 2.2]); b.rotation.y = a; } kit.person(c, [0.4, 0, 0.3], 1); }
  { const c = cones[2].inner; for (const [x, z] of [[-1.3, -1], [1.3, -1], [0, 1.4]]) { kit.box(c, [1.3, 0.9, 1.3], 0xe8a04a, [x, 0, z]); kit.person(c, [x + 0.9, 0, z], 0.9); kit.person(c, [x - 0.9, 0, z], 0.9); } }
  { const c = cones[3].inner; for (let r = 0; r < 4; r++) kit.box(c, [4.4 - r * 0.6, 0.6, 0.7], 0xc0392b, [0, r * 0.6, -1.4 + r * 0.9]); kit.box(c, [3, 1.6, 0.2], 0xffffff, [0, 1, -2.8], { emissive: 0xffffff, emissiveIntensity: 0.4 }); }
  const coneLbls = ['ENTRANCE', 'SHOP', 'RESTAURANT', 'THEATRE'].map((s, n) => { const l = kit.label(scene, s, [CONES[n][0], 5.6, CONES[n][1] + 5], 2.0); l.visible = false; return l; });

  // dimension line (S6)
  const dimM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const dim = kit.rod(scene, [-86, 24, 0], [89, 24, 0], 0.35, 0, { material: dimM }); dim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0));
  const dimEnds = [-86, 89].map(x => kit.box(scene, [0.5, 5, 0.5], 0, [x, 21.5, 0], { material: dimM }));
  const lbl170 = kit.label(scene, '170 m', [-20, 31, 0], 9); lbl170.visible = false;
  const warn = kit.label(scene, '!', [20, 34, 0], 6, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const lbl10 = kit.label(scene, '10 CONES', [0, 27, 0], 9); lbl10.visible = false;
  const lbl7 = kit.label(scene, 'UP TO 7 m WIDE', [0, 27, 0], 9); lbl7.visible = false;

  // detour path (S3): red rods around the east end
  const pathPts = [[4, 60], [4, 40], [100, 40], [100, -44], [4, -44], [4, -62]];
  const pathRods = pathPts.slice(1).map((p, i) => kit.rod(scene, [pathPts[i][0], 0.3, pathPts[i][1]], [p[0], 0.3, p[1]], 0.7, 0, { material: dimM }));
  const segLen = pathPts.slice(1).map((p, i) => Math.hypot(p[0] - pathPts[i][0], p[1] - pathPts[i][1])), pathLen = segLen.reduce((a, b) => a + b);
  const lblDetour = kit.label(scene, 'THE LONG WAY', [100, 14, 0], 9); lblDetour.visible = false;

  // commuters on the route downtown <-> station
  const walkers = [];
  const rW = rng(31);
  for (let n = 0; n < 80; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), lane: -5 + rW() * 10, ph: rW() * 160, v: 1.3 + rW() * 0.6, dir: n % 2 ? 1 : -1, k: n });
  // plaza strollers once the box is lifted
  const strollers = [];
  for (let n = 0; n < 46; n++) {
    let x, z; do { x = -75 + rW() * 155; z = -26 + rW() * 50; } while (Math.abs(x) < 8 || CONES.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 7));
    strollers.push({ p: kit.person(scene, [x, 0, z]), x, z, a: rW() * 6.28, r: 1.5 + rW() * 2.5, w: (rW() - 0.5) * 0.5 });
  }

  // ---------------- construction yard ----------------
  const yard = new THREE.Group(); yard.position.set(YX, 0, YZ); scene.add(yard);
  kit.box(yard, [80, 0.2, 60], 0xc9c2b4, [0, 0, 0]);
  const formM = kit.mat(0xb07a45, { side: THREE.DoubleSide });
  const form = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 9, 28, 1, true, Math.PI * 0.22, Math.PI * 1.56), formM); form.material.side = THREE.DoubleSide; form.position.y = 4.7; form.castShadow = true; yard.add(form);
  for (let k = 0; k < 6; k++) { const a = Math.PI * 0.3 + k * Math.PI * 0.28; kit.box(yard, [0.4, 9.4, 0.4], 0x8a5a30, [Math.sin(a) * 7.5, 0.2, Math.cos(a) * 7.5]); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; kit.rod(yard, [Math.sin(a) * 6.2, 0.2, Math.cos(a) * 6.2], [Math.sin(a) * 6.2, 10.5, Math.cos(a) * 6.2], 0.09, 0x7a4a2a); }
  for (let y = 2; y < 10.5; y += 2) { const r = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.08, 4, 32), kit.mat(0x7a4a2a)); r.rotation.x = Math.PI / 2; r.position.y = y; yard.add(r); }
  const fillM = kit.mat(0x9a9894, { unique: true, roughness: 0.3 });
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 1, 28), fillM); fill.position.y = 0.2; yard.add(fill);
  const ripples = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 28), kit.mat(0xbdbbb6)); r.rotation.x = Math.PI / 2; yard.add(r); return r; });
  const pump = new THREE.Group(); pump.position.set(-16, 0, -4); yard.add(pump);
  kit.box(pump, [10, 3, 2.6], 0xe8402f, [0, 0.4, 0]); kit.box(pump, [2.4, 2.6, 2.6], 0xf4f2ec, [5.4, 0.4, 0]);
  const boom1 = kit.rod(pump, [0, 3.6, 0], [8, 15, 2], 0.35, 0xf2b632), boom2 = kit.rod(pump, [8, 15, 2], [16, 12, 4], 0.3, 0xf2b632);
  const stream = kit.rod(yard, [0, 0, 0], [0, 1, 0], 0.45, 0, { material: fillM });
  const mixers = [0, 1].map(n => { const m = mixer(kit, yard); m.group.position.set(-34, 0, 14 + n * 6); return m; });
  const yardCrew = kit.crowd(yard, 12, [-12, 9, 12, 26], 0.1, 4);
  const lbl27 = kit.label(scene, '27,000 m³', [YX, 10, YZ], 3.6); lbl27.visible = false;
  const lblSCC = kit.label(scene, 'SELF-COMPACTING', [YX, 10, YZ], 2.6); lblSCC.visible = false;
  // permit + stamp (S13)
  const paper = kit.box(yard, [7, 0.12, 9], 0xfafaf6, [-6, 0.2, 18]);
  const stamp = new THREE.Group(); yard.add(stamp);
  kit.box(stamp, [5, 1.2, 3.4], 0x3a3f47, [0, 0, 0]); kit.box(stamp, [4.6, 0.3, 3.0], 0xc0392b, [0, -0.3, 0]);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 4, 12), kit.mat(0xc0392b)); handle.position.y = 3.2; stamp.add(handle);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(1.3, 14, 10), kit.mat(0xc0392b)); knob.position.y = 5.6; stamp.add(knob);
  const mark = kit.box(yard, [4.4, 0.05, 2.8], 0xc0392b, [-6, 0.33, 18]); mark.visible = false;
  const lblPermit = kit.label(scene, 'SPECIAL PERMIT', [YX - 6, 6, YZ + 18], 2.8); lblPermit.visible = false;
  // wet slab for Gus (S14)
  const GX = 18, GZ = 18;
  kit.box(yard, [20, 0.3, 9], 0x8f8c87, [GX, 0.1, GZ], { roughness: 0.25 });
  for (const s of [-1, 1]) kit.box(yard, [20.6, 0.6, 0.3], 0xb07a45, [GX, 0.1, GZ + s * 4.6]);
  const prints = []; for (let k = 0; k < 18; k++) { const p = kit.box(yard, [0.35, 0.04, 0.22], 0x4a4845, [GX - 8 + k * 0.9, 0.42, GZ + (k % 2 ? 0.25 : -0.25)]); p.visible = false; prints.push(p); }
  const foreman = kit.person(yard, [GX + 9.5, 0.1, GZ - 2.5], 1.1);
  const hat = kit.box(yard, [0.55, 0.2, 0.55], 0xf2b632, [GX + 9.5, 1.95, GZ - 2.5]);
  const myslab = kit.bubble(scene, 'My slab!', [YX + GX + 9.5, 3.2, YZ + GZ - 2.5], 2.2); myslab.visible = false;
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;

  // ---------------- interior: crater landscape + exhibits (S15-S16) ----------------
  const interior = new THREE.Group(); body.add(interior); interior.position.y = 1.5; interior.visible = false;
  const craters = [[-48, 0, 9], [-12, -8, 11], [24, 6, 9], [56, -10, 8], [-30, 14, 6]];
  craters.forEach(([x, z, r]) => {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 2.5, 1.6, 30, 1, true), kit.mat(0xe0dbd2, { side: THREE.DoubleSide })); rim.material.side = THREE.DoubleSide; rim.position.set(x, 0.8, z); rim.castShadow = true; interior.add(rim);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(r, 30), kit.mat(0x9fb3c2)); pit.rotation.x = -Math.PI / 2; pit.position.set(x, 0.05, z); interior.add(pit);
  });
  const exhibits = []; const rE = rng(300);
  for (let n = 0; n < 34; n++) {
    let x, z; do { x = -72 + rE() * 150; z = -24 + rE() * 46; } while (!inside(inset(PLAN, 5), x, z) || craters.some(([cx, cz, r]) => Math.hypot(cx - x, cz - z) < r + 3.5) || Math.hypot(x + 12, z + 8) < 14);
    const g = new THREE.Group(); g.position.set(x, 0, z); interior.add(g);
    const col = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1][n % 5];
    kit.box(g, [0.3, 2.2, 0.3], 0x55595e, [0, 0, 0]);
    const top = n % 3 === 0 ? new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), kit.mat(col)) : n % 3 === 1 ? new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.3, 8, 20), kit.mat(col)) : new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), kit.mat(col));
    top.position.y = 3.2; top.castShadow = true; g.add(top); exhibits.push({ g, top, n });
  }
  const visitors = []; for (let n = 0; n < 40; n++) { const c = craters[n % craters.length]; visitors.push({ p: kit.person(interior, [0, 0, 0]), c, a: rE() * 6.28, r: c[2] + 1.2 + rE() * 2.5, w: (rE() - 0.5) * 0.6 }); }
  // fire tornado in the big central crater
  const [FX, FZ] = [-12, -8];
  const tornado = new THREE.Group(); tornado.position.set(FX, 0, FZ); interior.add(tornado);
  const flameMs = [0xff5a1f, 0xff8a2b, 0xffd35a].map(c => kit.mat(c, { unique: true, emissive: c, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 }));
  const flames = [];
  for (let k = 0; k < 9; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.9 - k * 0.05, 7.5, 8, 1, true), flameMs[k % 3]); f.position.y = 3.75; f.userData = { off: k * 0.7, r: 0.25 + (k % 3) * 0.15 }; f.rotation.x = Math.PI; tornado.add(f); flames.push(f); }
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 6.5, 24, 1, true), kit.mat(0xbfe0f0, { transparent: true, opacity: 0.25, side: THREE.DoubleSide })); cage.material.side = THREE.DoubleSide; cage.position.y = 3.25; tornado.add(cage);
  const cageRing = new THREE.Mesh(new THREE.TorusGeometry(4, 0.2, 6, 28), kit.mat(0x55595e)); cageRing.rotation.x = Math.PI / 2; cageRing.position.y = 6.5; tornado.add(cageRing);
  const swirl = [0, 1, 2, 3].map(k => { const s = new THREE.Mesh(new THREE.TorusGeometry(1.4 + k * 0.5, 0.08, 6, 20, 4), flameMs[1]); s.rotation.x = Math.PI / 2; s.position.y = 1 + k * 1.4; tornado.add(s); return s; });
  const lbl300 = kit.label(scene, '≈ 300 EXHIBITS', [FX, LIFT + 15, FZ], 4); lbl300.visible = false;

  // titles
  const title = kit.label(scene, 'PHAENO', [0, 52, 0], 18); title.visible = false;
  const sub = kit.label(scene, 'Wolfsburg · 2005', [0, 30, 0], 8); sub.visible = false;
  const gusEnd = [0, LIFT + BODY_H, 26.6];
  const next = kit.bubble(scene, 'Next?', [gusEnd[0] + 0.6, gusEnd[1] + 2.6, gusEnd[2]], 1.6); next.visible = false;

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const tBoxLand = T0(1) + 1.0, tRise = T0(5) + 0.3;
  const coneT = n => n === 0 ? T0(7) + 0.15 : T0(8) + 0.3 + (n - 1) * 0.28;
  const pathAt = s => { s = ((s % pathLen) + pathLen) % pathLen; for (let i = 0; i < segLen.length; i++) { if (s <= segLen[i]) { const a = pathPts[i], b = pathPts[i + 1], k = s / segLen[i]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; } s -= segLen[i]; } return pathPts[0]; };

  // ---------------- timeline ----------------
  on(t => {
    const inYard = t >= T0(12) && t < T0(15);
    focusSun(inYard ? YX : 0, inYard ? YZ : 0);
    setGolden(prog(t, T0(17) - 0.3, 1.6));

    // ambient traffic
    trains.forEach(tr => { tr.g.position.set(-700 + (((tr.x0 + tr.v * t) % 1400) + 1400) % 1400, 0.6, tr.z); tr.g.rotation.y = tr.v > 0 ? 0 : Math.PI; });
    cars.forEach(c => { c.g.position.set(-600 + (((c.x0 + c.v * t) % 1200) + 1200) % 1200, 0, c.z); });
    boats.forEach(b => { b.g.position.set(-500 + (((b.x0 + b.v * t) % 1000) + 1000) % 1000, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    stakes.visible = t < tBoxLand;

    // S1 box drops, S4 shudders, S5 rises, S6 sags
    const drop = prog(t, T0(1) + 0.3, 0.7, ease.in);
    let by = lerp(70, 0, drop) + (t > tBoxLand ? Math.max(0, Math.sin((t - tBoxLand) * 14) * 0.8 * (1 - prog(t, tBoxLand, 0.5))) : 0);
    by += LIFT * prog(t, tRise, 1.5, ease.inOut);
    const sag = t >= T0(6) + 0.5 && t < coneT(0) + 0.3 ? Math.sin((t - T0(6) - 0.5) * 3) * 0.6 * prog(t, T0(6) + 0.5, 0.8) : 0;
    by -= Math.abs(sag) * 0.8;
    body.position.set(t >= T0(4) && t < tRise ? Math.sin(t * 60) * 0.25 : 0, by, 0);
    body.rotation.z = sag * 0.012;
    body.visible = t >= T0(1) + 0.25;

    // walkers
    walkers.forEach(w => {
      const s = w.ph + w.v * t * 1.6;
      let x = w.lane, z = w.dir > 0 ? 70 - (s % 140) : -66 + (s % 140), vis = true;
      const blocked = t >= tBoxLand && t < tRise + 0.6;
      if (blocked && t >= T0(3) && t < T0(4)) { [x, z] = pathAt(w.ph * 3 + w.v * t * 5 * (w.dir)); x += w.lane * 0.4; }
      else if (blocked) {
        if (w.dir > 0 && z < 33 + (w.k % 9) * 0.8 && z > -10) z = 33 + (w.k % 9) * 0.8 + (w.k % 3) * 0.2;
        else if (w.dir < 0 && z > -37 - (w.k % 9) * 0.8 && z < 10) z = -37 - (w.k % 9) * 0.8;
      } else if (t >= T0(1) + 0.3 && t < tBoxLand && z > -36 && z < 32) vis = false;
      w.p.position.set(x, Math.abs(Math.sin(t * 9 + w.k)) * 0.1, z); w.p.visible = vis && t < T0(12) || t >= T0(17);
    });
    strollers.forEach(s => { const a = s.a + s.w * t; s.p.position.set(s.x + Math.cos(a) * s.r, 0, s.z + Math.sin(a) * s.r); s.p.visible = t >= tRise + 0.8 && (t < T0(12) || t >= T0(17)); });

    // S3 detour path
    const grow = prog(t, T0(3) + 0.3, 2.0, ease.out);
    pathRods.forEach((r, i) => kit.growRod(r, t >= T0(3) && t < T0(4) ? clamp(grow * pathRods.length - i) : 0));
    showPop(lblDetour, t, T0(3) + 2.4, T0(4));

    // S6 dimension line + 170 label
    const dOn = t >= T0(6) && t < T0(7);
    dim.visible = dOn; dim.scale.y = Math.max(1e-3, 175 * prog(t, T0(6) + 0.2, 0.9, ease.out)); dimEnds.forEach(e => (e.visible = dOn));
    dim.position.x = -86;
    showPop(lbl170, t, at(/170/, T0(6), T0(6) + 1), T0(7));
    showPop(warn, t, T0(6) + 2.2, T0(7));

    // cones: grow (S7-S8), swell + red (S9), x-ray (S10)
    const swell = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.2, 0.9, ease.back) : 0;
    const xr = t >= T0(10) && t < T0(11) ? prog(t, T0(10), 0.5) : 0;
    coneMat.color.setHex(0xd2cdc4).lerp(new THREE.Color(0xe8796a), swell * 0.8);
    coneMat.opacity = 1 - 0.55 * xr; coneMat.depthWrite = xr < 0.5;
    cones.forEach((c, n) => {
      const k = t >= T0(7) ? prog(t, coneT(n), 0.55, ease.back) : 0;
      c.g.visible = k > 0.01 && t >= T0(7);
      const sw = n === 1 ? 1 + swell * 0.55 : 1; c.g.scale.set(sw, Math.max(0.01, k), sw);
      c.inner.visible = xr > 0.3 && n < 4; c.door.visible = xr < 0.3;
    });
    showPop(lbl10, t, at(/^10$/, T0(8), T0(8) + 0.4), at(/seven/i, T0(8), T0(8) + 2.2));
    showPop(lbl7, t, at(/seven/i, T0(8), T0(8) + 2.2), T0(9));
    const lblT = [at(/entrance/i, T0(10)), at(/shop/i, T0(10)), at(/restaurant/i, T0(10)), at(/theat/i, T0(10))];
    coneLbls.forEach((l, n) => showPop(l, t, (lblT[n] ?? T0(10) + 0.5 + n) - 0.1, n < 3 ? (lblT[n + 1] ?? T0(11)) - 0.1 : T0(11)));

    // S12 pour: mixers roll in, drums spin, fill rises, stream wobbles
    mixers.forEach((m, n) => { m.drum.rotation.x = t * 4; const k = prog(t, T0(12) - 0.5 + n * 1.2, 3.0, ease.out); m.group.position.x = lerp(-60, -30 + n * 2, k); m.group.position.z = 6 + n * 7; });
    const fk = prog(t, T0(12) + 0.4, D(12) - 0.4, ease.linear);
    const fh = 0.4 + 8.4 * (t < T0(12) ? 0 : fk) + (t >= T0(13) ? 8.4 : 0) * 0;
    fill.scale.y = Math.max(0.01, Math.min(8.8, t < T0(12) ? 0.3 : fh)); fill.position.y = 0.2 + fill.scale.y / 2;
    const fillTop = 0.2 + fill.scale.y;
    stream.visible = t >= T0(12) + 0.2 && t < T0(13); stream.scale.y = Math.max(0.01, 11.5 - fillTop); stream.position.set(Math.sin(t * 7) * 0.15, fillTop, 0);
    stream.scale.x = stream.scale.z = 1 + Math.sin(t * 13) * 0.2;
    ripples.forEach((r, n) => { const ph = ((t * 0.8 + n / 3) % 1); r.scale.setScalar(0.6 + ph * 5.8); r.position.y = fillTop + 0.02; r.visible = stream.visible; });
    boom1.rotation.z = 0; pump.rotation.y = Math.sin(t * 0.6) * 0.03;
    yardCrew.forEach((p, n) => { p.position.x = -14 + ((n * 4 + t * (1.2 + (n % 3) * 0.4) * (n % 2 ? 1 : -1)) % 28 + 28) % 28; });
    showPop(lbl27, t, at(/27/, T0(12), T0(12) + 2), at(/self/i, T0(12), T0(12) + 4) - 0.1);
    showPop(lblSCC, t, at(/self/i, T0(12), T0(12) + 4) - 0.1, T0(13));

    // S13 stamp
    const sd = prog(t, T0(13) + 0.5, 0.35, ease.in), su = prog(t, T0(13) + 1.2, 0.6, ease.out);
    stamp.position.set(-6, lerp(22, 1.0, sd) + su * 9, 18); stamp.visible = t >= T0(13) && t < T0(14);
    stamp.rotation.y = 0.3 + (1 - sd) * 0.6;
    mark.visible = t >= T0(13) + 0.85;
    showPop(lblPermit, t, T0(13) + 1.0, T0(14));

    // S14 Gus waddles across wet concrete, leaving prints
    let gusOn = false;
    if (t >= T0(14) && t < T0(15)) {
      gusOn = true; const k = prog(t, T0(14) + 0.3, D(14) - 1.0, ease.linear);
      gus.position.set(YX + GX - 8.5 + k * 16, 0.42 + Math.abs(Math.sin(t * 10)) * 0.08, YZ + GZ); gus.rotation.set(0, 0, Math.sin(t * 10) * 0.12); gus.userData.flap(t, false);
      prints.forEach((p, n) => (p.visible = YX + GX - 8 + n * 0.9 < gus.position.x - 0.4));
    } else prints.forEach(p => (p.visible = t >= T0(15)));
    showPop(myslab, t, T0(14) + 2.6, T0(15));
    foreman.rotation.y = t >= T0(14) + 2.4 ? -1.2 : 0;

    // S15-S16 interior: roof lifts off, crater landscape, exhibits, tornado
    const lid = t >= T0(15) && t < T0(17) ? prog(t, T0(15), 1.0, ease.inOut) : 0;
    roofG.position.y = lid * 40; roofG.visible = lid < 0.98;
    interior.visible = t >= T0(15) && t < T0(17);
    exhibits.forEach(e => { const tt = t < T0(16) ? T0(15) + 0.3 + (e.n % 6) * 0.1 : T0(16) + 0.5 + e.n * 0.1; const k = t < T0(16) ? (e.n < 12 ? 1 : 0) : prog(t, tt, 0.4, ease.back); if (t >= T0(16) && e.n < 12) e.g.scale.setScalar(1); else e.g.scale.setScalar(Math.max(0.001, k)); e.g.visible = k > 0.01 || e.n < 12; e.top.rotation.y = t * 1.5 + e.n; });
    visitors.forEach(v => { const a = v.a + v.w * t; v.p.position.set(v.c[0] + Math.cos(a) * v.r, 0, v.c[1] + Math.sin(a) * v.r); });
    flames.forEach((f, k) => { const a = t * 9 + f.userData.off; f.position.set(Math.cos(a) * f.userData.r, 3.75 + Math.sin(t * 6 + k) * 0.2, Math.sin(a) * f.userData.r); f.scale.set(1 + Math.sin(t * 17 + k) * 0.25, 1 + Math.sin(t * 11 + k * 2) * 0.08, 1 + Math.cos(t * 15 + k) * 0.25); });
    swirl.forEach((s, k) => (s.rotation.z = t * (6 + k)));
    tornado.visible = t >= T0(15);
    showPop(lbl300, t, at(/300/, T0(16), T0(16) + 2.5), T0(17));

    // S17-S18 titles, Gus on the roof
    showPop(title, t, T0(17) + 1.5, T0(18));
    showPop(sub, t, T0(17) + 1.9, T0(18));
    if (t >= T0(18) - 0.2) {
      gusOn = true; const k = prog(t, T0(18) - 0.2, 1.1, ease.out);
      gus.position.set(gusEnd[0] + lerp(-14, 0, k), gusEnd[1] + lerp(9, 0, k), gusEnd[2] + lerp(10, 0, k)); gus.rotation.set(0, -0.6 + (k > 0.98 ? Math.sin(t * 3) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.scale.setScalar(t >= T0(18) - 0.2 ? 1.3 : 1.0);
    gus.visible = gusOn;
    showPop(next, t, T0(18) + 0.9, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const C = i => CONES[i];
  dir.add({ t0: 0, from: { pos: [9, 1.5, 70], look: [0, 2.2, 44] }, to: { pos: [8, 6, 16], look: [-6, 4, -70] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(1), from: { pos: [135, 36, 100], look: [0, 4, 0] }, to: { pos: [95, 16, 82], look: [0, 5, 0] } })
    .add({ t0: T0(2), from: { pos: [16, 2.4, 50], look: [0, 3.5, 32] }, to: { pos: [7, 1.9, 42], look: [-3, 3.5, 32] }, push: 0.05 })
    .add({ t0: T0(3), from: { pos: [10, 95, 120], look: [40, 0, 0] }, to: { pos: [130, 55, 80], look: [55, 0, -5] }, drift: 0.2 })
    .add({ t0: T0(4), from: { pos: [24, 1.7, 62], look: [0, 5, 28] }, to: { pos: [7, 2.4, 20], look: [-14, 6.5, -20] }, push: 0, drift: 0.1 })
    .add({ t0: T0(6), from: { pos: [-105, 16, 78], look: [-30, 16, 0] }, to: { pos: [25, 12, 80], look: [10, 17, 0] }, push: 0, drift: 0.1 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 34, radius2: 78, height: 2.5, height2: 30, a0: 0.35, a1: -0.45, lookY: 6 }, push: 0, ease: ease.inOut })
    .add({ t0: T0(9), from: { pos: [58, 3.5, 40], look: [32, 4, 14] }, to: { pos: [36, 2.6, 34], look: [32, 4.4, 14] }, push: 0.05, drift: 0.5 })
        .add({ t0: T0(11), from: { pos: [-60, 12, 44], look: [-36, 12, 22] }, to: { pos: [10, 13, 44], look: [34, 12, 26] }, push: 0, drift: 0, ease: ease.linear })
    .add({ t0: T0(12), orbit: { center: [YX, 0, YZ], radius: 24, radius2: 15, height: 15, height2: 9, a0: 0.95, a1: -0.95, lookY: 5 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [YX - 28, 10, YZ + 38], look: [YX - 6, 2, YZ + 18] }, to: { pos: [YX - 10, 4, YZ + 28], look: [YX - 6, 2.5, YZ + 18] }, push: 0.04, drift: 0.5 });
  { const lt = [at(/entrance/i, T0(10)), at(/shop/i, T0(10)), at(/restaurant/i, T0(10)), at(/theat/i, T0(10))];
    const keys = [[T0(10), -0.5], ...lt.map((x, n) => [x ?? T0(10) + 0.6 + n, n]), [T0(11), 3.4]];
    const idx = t => { for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], clamp((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))); return 3.4; };
    const cp = f => { const i = clamp(Math.floor(f), 0, 2), k = f - i; return [lerp(CONES[i][0], CONES[i + 1][0], k), lerp(CONES[i][1], CONES[i + 1][1], k)]; };
    dir.follow(T0(10), (t, u) => { const [cx, cz] = cp(idx(t)); return { pos: [cx + 5, 3.6, cz + 19 - u * 3], look: [cx, 4.6, cz] }; }); }
  dir.follow(T0(14), (t, u) => { const gx = gus.position.x, gz = YZ + GZ; const a = lerp(-0.6, 0.9, u), r = 6.8; return { pos: [gx + Math.sin(a) * r, 2.2, gz + Math.cos(a) * r], look: [gx + 1.5, 0.9, gz - 0.5] }; });
  dir.add({ t0: T0(15), from: { pos: [-70, 52, 75], look: [-14, LIFT, 0] }, to: { pos: [28, 40, 52], look: [10, LIFT, -4] }, push: 0, drift: 0.1 })
    .add({ t0: T0(16), orbit: { center: [FX, LIFT + 1.5, FZ], radius: 20, radius2: 12, height: 9, height2: 4.5, a0: 0.2, a1: 3.2, lookY: 3.5 }, push: 0 })
    .add({ t0: T0(17), from: { pos: [34, 4, 44], look: [-4, 8, 0] }, to: { pos: [72, 26, 104], look: [0, 26, 0] }, push: 0, drift: 0.2 })
    .add({ t0: T0(18), orbit: { center: gusEnd, radius: 9, radius2: 6, height: 3.2, height2: 2, a0: -0.2, a1: 1.5, lookY: 1.2 }, push: 0 });

  const punchT = [T0(2), T0(4) + 0.1, T0(7), at(/170/), at(/^10$/), at(/seven/i, T0(8)), at(/27/), T0(13) + 0.85, at(/300/), T0(17) + 0.6];
  dir.punch(punchT.filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: tBoxLand - 0.05, type: 'thud' }, { t: T0(13) + 0.85, type: 'thud' }, { t: T0(5) + 1.6, type: 'ding' });
  [T0(3) + 2.4, at(/170/) ?? T0(6) + 1, at(/^10$/) ?? T0(8), at(/27/) ?? T0(12) + 2, T0(14) + 2.6, at(/300/) ?? T0(16) + 2.5, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  [0, 1, 2, 3].forEach(n => { const t = [at(/entrance/i, T0(10)), at(/shop/i, T0(10)), at(/restaurant/i, T0(10)), at(/theat/i, T0(10))][n]; if (t) sfx.push({ t, type: 'pop' }); });
  CONES.forEach((c, n) => n < 4 && sfx.push({ t: coneT(n), type: 'pop' }));

  // framing checks for close shots
  scene.updateMatrixWorld(true);
  console.error(`phaeno: ${wn} waffle ribs, ${exhibits.length} exhibits`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
