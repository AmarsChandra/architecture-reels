// Galaxy SOHO — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Frame: x = east, z = south, y = up. The plot is centred on the origin; the East Second Ring Road runs north-south at x = 150;
// Chaoyangmen street runs east-west at z = -135; old hutong courtyard houses fill the west.
import { withFollow, inst, NF, FH, HT, HB, prof, bandGeo, ellR } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const Wd = words || [];
  const at = (re, after = 0, fb = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const box1 = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

  // ---------------- world: Chaoyangmen, Beijing ----------------
  const PX = 110, PZ = 105, G = 0xe3dccb;                                              // plot half-sizes
  kit.plane(scene, [3000, 1500 - PZ], G, [0, -0.02, -(PZ + (1500 - PZ) / 2)]);
  kit.plane(scene, [3000, 1500 - PZ], G, [0, -0.02, PZ + (1500 - PZ) / 2]);
  kit.plane(scene, [1500 - PX, 2 * PZ], G, [-(PX + (1500 - PX) / 2), -0.02, 0]);
  kit.plane(scene, [1500 - PX, 2 * PZ], G, [PX + (1500 - PX) / 2, -0.02, 0]);
  const lidMat = mk(0xcbb894, { roughness: 0.95 });
  const lid = kit.box(scene, [2 * PX, 0.6, 2 * PZ], 0, [0, -0.6, 0], { material: lidMat });
  const dirt = new THREE.Color(0xcbb894), pave = new THREE.Color(0xd9d2c4);

  // parking pit under the plot (two basement levels, seen in the x-ray)
  const pit = new THREE.Group(); scene.add(pit);
  kit.box(pit, [2 * PX, 1, 2 * PZ], 0x8a6c4e, [0, -16, 0]);
  for (const [w, d, x, z] of [[2 * PX, 1, 0, -PZ], [2 * PX, 1, 0, PZ], [1, 2 * PZ, -PX, 0], [1, 2 * PZ, PX, 0]]) kit.box(pit, [w, 15.5, d], 0x9b7b5a, [x, -15.5, z]);
  for (const y of [-15, -7.5]) kit.box(pit, [2 * PX - 2, 0.5, 2 * PZ - 2], 0xb7b2a8, [0, y - 0.5, 0]);
  const cols = [];
  for (let x = -96; x <= 96; x += 16) for (let z = -90; z <= 90; z += 20) for (const y of [-15, -7.5]) cols.push({ p: [x, y, z], s: [1.2, 7, 1.2] });
  inst(pit, box1, kit.mat(0x9a958c), cols);
  for (let x = -100; x <= 100; x += 25) for (const y of [-15, -7.5]) kit.box(pit, [10, 0.06, 0.4], 0xf2d24a, [x, y, 0]);
  // instanced parking cars (body + cabin), popped in by row during the x-ray
  const carSpots = [];
  for (const y of [-15, -7.5]) for (let z = -84; z <= 84; z += 12) if (Math.abs(z) > 2) for (let x = -98; x <= 98; x += 3.2) carSpots.push({ x, y, z, c: P.cars[(carSpots.length * 3) % 7] });
  const carBody = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.9, 4.2).translate(0, 0.45, 0), mk(0xffffff), carSpots.length);
  const carCab = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.7, 2.2).translate(0, 1.25, 0.2), mk(0x2d3a46), carSpots.length);
  carSpots.forEach((c, i) => carBody.setColorAt(i, new THREE.Color(c.c)));
  pit.add(carBody, carCab);
  const _o = new THREE.Object3D();
  const setCars = k => carSpots.forEach((c, i) => {
    const kk = clamp(k * 1.6 - ((c.z + 84) / 168) * 0.6 - (c.y > -10 ? 0.0 : 0.3));
    const s = Math.max(1e-3, ease.back(kk));
    _o.position.set(c.x, c.y, c.z); _o.scale.set(s, s, s); _o.updateMatrix(); carBody.setMatrixAt(i, _o.matrix); carCab.setMatrixAt(i, _o.matrix);
  });
  setCars(0); carBody.instanceMatrix.needsUpdate = carCab.instanceMatrix.needsUpdate = true;
  pit.visible = false;

  // roads: East Second Ring Road (x = 150, 8 lanes) and Chaoyangmen street (z = -135)
  const RX = 150, RZ = -135;
  kit.plane(scene, [44, 3000], 0x8e8c88, [RX, 0.03, 0]);
  kit.plane(scene, [3000, 18], 0x8e8c88, [0, 0.035, RZ]);
  kit.box(scene, [1.2, 0.8, 3000], 0xd9d4cb, [RX, 0, 0]);                                    // median
  for (let z = -1200; z < 1200; z += 10) for (const dx of [-15, -10, -5, 5, 10, 15]) if (Math.abs(z - RZ) > 12) kit.box(scene, [0.25, 0.05, 4], 0xffffff, [RX + dx, 0.04, z]);
  for (let x = -1200; x < 1200; x += 10) if (Math.abs(x - RX) > 24) kit.box(scene, [4, 0.05, 0.25], 0xffffff, [x, 0.04, RZ]);
  for (const x of [RX - 25.5, RX + 25.5]) kit.plane(scene, [6, 3000], 0xd2cbbd, [x, 0.05, 0]);
  for (let x = RX - 20; x <= RX + 20; x += 2.2) kit.box(scene, [1.2, 0.05, 6], 0xffffff, [x, 0.045, RZ - 13]);    // zebra crossing
  const trees = [];
  for (let z = -700; z <= 700; z += 13) for (const x of [RX - 29, RX + 29]) if (Math.abs(z - RZ) > 16 && !(x < RX && z > 0 && z < 220)) trees.push(kit.tree(scene, [x, 0, z], 1.6 + ((z / 13) % 3) * 0.12));

  // hutong courtyard houses to the west (instanced walls + grey roofs)
  const hw = [], hr = [], rh = rng(31);
  for (let x = -460; x < -140; x += 13) for (let z = -460; z < 460; z += 13) {
    if (Math.abs(z - RZ) < 14 || rh() > 0.86) continue;
    const w = 8 + rh() * 3, d = 8 + rh() * 3, rot = rh() < 0.5 ? 0 : Math.PI / 2;
    hw.push({ p: [x, 0, z], s: [w, 3.6, d], r: rot }); hr.push({ p: [x, 3.6, z], s: [w + 1.2, 1.1, d * 0.55 + 1], r: rot });
  }
  inst(scene, box1, kit.mat(0xb3aca1), hw); inst(scene, box1, kit.mat(0x5a5f66), hr);
  // modern city to the east, north and south (instanced)
  const fa = [], fb = [], rf = rng(808);
  for (let x = -130; x < 760; x += 26) for (let z = -760; z < 760; z += 26) {
    const inPlot = Math.hypot(x, z) < 250;
    if (inPlot || Math.abs(x - RX) < 50 || Math.abs(z - RZ) < 28 || rf() > 0.75) continue;
    if (Math.hypot(x, z) > 780) continue;
    const w = 26 * (0.5 + rf() * 0.35), dd = 26 * (0.5 + rf() * 0.35), h = 14 + Math.pow(rf(), 2) * (x > RX ? 95 : 45);
    (rf() > 0.5 ? fa : fb).push({ p: [x, 0, z], s: [w, h, dd] });
  }
  inst(scene, box1, kit.mat(0xc3c9d0), fa); inst(scene, box1, kit.mat(0xb4bcc6), fb);
  // a few "every other office block" glass slabs across the ring road
  const twinMat = mk(0x86a9c4, { roughness: 0.35 });
  const twins = [];
  for (const [x, z, w, d, h] of [[230, -40, 90, 60, 60], [235, 80, 80, 70, 52], [215, -230, 70, 70, 66], [40, -250, 110, 60, 48], [-60, 300, 120, 60, 56]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [w, h, d], 0, [0, 0, 0], { material: twinMat });
    for (let y = 4; y < h; y += 4.5) kit.box(g, [w + 0.3, 1.3, d + 0.3], 0xeeeeea, [0, y, 0]);
    twins.push(g);
  }

  // construction hoarding (blue fence) around the empty plot
  const fence = new THREE.Group(); scene.add(fence);
  for (const [w, d, x, z] of [[2 * PX, 0.3, 0, -PZ + 1], [2 * PX, 0.3, 0, PZ - 1], [0.3, 2 * PZ, -PX + 1, 0], [0.3, 2 * PZ, PX - 1, 0]]) kit.box(fence, [w, 2.6, d], 0x3d72b4, [x, 0, z]);
  const plotCranes = [kit.crane(scene, [-80, 70], 90, 46), kit.crane(scene, [85, -75], 96, 50)];

  // traffic on the ring road and Chaoyangmen street, pedestrians on the pavements
  const cars = [];
  [[RX - 16.5, 1], [RX - 12, 1], [RX - 7.5, 1], [RX - 3, 1], [RX + 3, -1], [RX + 7.5, -1], [RX + 12, -1], [RX + 16.5, -1]].forEach(([x, d], li) => {
    for (let n = 0; n < 9; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 3 + li) % 7], d > 0 ? -Math.PI / 2 : Math.PI / 2), ax: 'z', l: x, d, x0: n * 111 + li * 37, v: 15 + (n % 3) * 3 + (li % 2) * 2 });
  });
  [[RZ - 5, 1], [RZ - 1.5, 1], [RZ + 1.5, -1], [RZ + 5, -1]].forEach(([z, d], li) => {
    for (let n = 0; n < 6; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 5 + li) % 7], d > 0 ? 0 : Math.PI), ax: 'x', l: z, d, x0: n * 160 + li * 50, v: 11 + (n % 3) * 2 });
  });
  on(t => cars.forEach(c => {
    const s = -600 + (((c.x0 + c.v * t * c.d) % 1200) + 1200) % 1200;
    if (c.ax === 'z') c.g.position.set(c.l, 0, s); else { c.g.position.set(s, 0, c.l); c.g.visible = Math.abs(s - RX) > 24; }
  }));
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x: n % 2 ? RX - 25.5 + (n % 3 - 1) * 1.2 : RX + 25.5 + (n % 3 - 1) * 1.2, z0: n * 31.7, v: (n % 2 ? 1 : -1) * (1.2 + (n % 4) * 0.25) });
  const crossers = [];
  for (let n = 0; n < 14; n++) crossers.push({ p: kit.person(scene, [0, 0, 0]), z: RZ - 13 + (n % 3 - 1) * 1.4, x0: n * 3.4, v: (n % 2 ? 1 : -1) * (1.3 + (n % 3) * 0.2) });
  on(t => {
    walkers.forEach((w, n) => { const z = -300 + (((w.z0 + w.v * t) % 600) + 600) % 600; w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + n)) * 0.1, z); });
    crossers.forEach((w, n) => { const x = RX - 23 + (((w.x0 + w.v * t) % 46) + 46) % 46; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.1, w.z); });
  });

  // ---------------- S1: floor area = seven plots ----------------
  const slabMat = mk(0xff9a4d, { transparent: true, opacity: 0.55, emissive: 0xff7a2d, emissiveIntensity: 0.25 });
  const slabs = [];
  for (let k = 0; k < 7; k++) { const s = kit.box(scene, [2 * PX - 10, 1.6, 2 * PZ - 10], 0, [0, k * 9.5, 0], { material: slabMat }); s.castShadow = false; s.visible = false; slabs.push(s); }
  const lbl7 = kit.label(scene, '7× THE PLOT', [0, 84, 0], 22); lbl7.visible = false;
  const lblArea = kit.label(scene, '330,000 m²', [-10, 34, -30], 20); lblArea.visible = false;

  // ---------------- the naive glass box ----------------
  const BH = 90;                                                                              // half-width of the big box
  const boxGlass = mk(0x7fa6c4, { roughness: 0.3, transparent: true });
  const boxAlu = mk(0xf1f0ec, { transparent: true });
  const bigBox = new THREE.Group(); scene.add(bigBox);
  for (let f = 0; f < NF; f++) {
    kit.box(bigBox, [2 * BH, 1.5, 2 * BH], 0, [0, f * FH, 0], { material: boxAlu });
    kit.box(bigBox, [2 * BH - 1.6, FH - 1.5, 2 * BH - 1.6], 0, [0, f * FH + 1.5, 0], { material: boxGlass });
  }
  kit.box(bigBox, [2 * BH, 0.8, 2 * BH], 0, [0, HT, 0], { material: boxAlu });
  bigBox.visible = false;
  const dust = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 64), mk(0xe8dcc4, { transparent: true, opacity: 0.8 }));
  dust.rotation.x = Math.PI / 2; dust.position.y = 1.5; scene.add(dust); dust.visible = false;

  // inside the box (x-ray): one deep office floor, dark in the middle
  const FY = 7 * FH;
  const inside = new THREE.Group(); scene.add(inside); inside.visible = false;
  kit.box(inside, [2 * BH - 2, 0.4, 2 * BH - 2], 0x9a9da2, [0, FY - 0.4, 0]);
  const gloom = new THREE.Mesh(new THREE.CircleGeometry(62, 48), mk(0x1a1d24, { transparent: true, opacity: 0.75 }));
  gloom.rotation.x = -Math.PI / 2; gloom.position.y = FY + 0.05; inside.add(gloom);
  const desks = [], sitters = [];
  for (let x = -80; x <= 80; x += 9) for (let z = -80; z <= 80; z += 9) { desks.push({ p: [x, FY, z], s: [4, 1.1, 2] }); }
  inst(inside, box1, kit.mat(0xe7e2d8), desks);
  for (let x = -76; x <= 76; x += 18) for (let z = -76; z <= 76; z += 18) sitters.push(kit.person(inside, [x, FY, z + 1.6], 1.5));
  const sad = kit.person(inside, [9, FY, 38], 1.5);
  const night = kit.bubble(scene, 'Is it night?', [9, FY + 3.4, 38], 3.2); night.visible = false;

  // ---------------- the four towers ----------------
  const TW = [{ c: [-50, -48], r: [40, 36] }, { c: [50, -48], r: [36, 34] }, { c: [-50, 48], r: [36, 38] }, { c: [50, 48], r: [42, 37] }];
  const aluMats = [], glassMats = [];
  for (let f = 0; f < NF; f++) { aluMats.push(mk(0xf4f3ef, { emissive: 0xfff2d0, emissiveIntensity: 0 })); glassMats.push(mk(0x6f93b3, { roughness: 0.25, emissive: 0x000000, emissiveIntensity: 1 })); }
  const capMat = mk(0xf4f3ef);
  const morphMeshes = [];
  TW.forEach((T, ti) => {
    const g = new THREE.Group(); g.position.set(T.c[0], 0, T.c[1]); scene.add(g); T.g = g; g.visible = false;
    for (let f = 0; f < NF; f++) {
      const s = prof(f);
      const a = new THREE.Mesh(bandGeo(1.5, HB, T.r[0] * s, T.r[1] * s), aluMats[f]); a.position.y = f * FH;
      const gl = new THREE.Mesh(bandGeo(FH - 1.5, HB - 0.9, T.r[0] * s - 1.3, T.r[1] * s - 1.3), glassMats[f]); gl.position.y = f * FH + 1.5;
      [a, gl].forEach(m => { m.castShadow = m.receiveShadow = true; g.add(m); morphMeshes.push(m); });
    }
    const top = new THREE.Mesh(bandGeo(0.8, HB, T.r[0] * prof(NF - 1), T.r[1] * prof(NF - 1)), capMat); top.position.y = HT; g.add(top); morphMeshes.push(top);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
    cap.scale.set(T.r[0] * prof(NF - 1) * 0.85, 3.2, T.r[1] * prof(NF - 1) * 0.85); cap.position.y = HT + 0.8; cap.castShadow = true; g.add(cap); T.cap = cap;
    // ring of people around each base (the "separate buildings" beat)
    T.ring = []; for (let n = 0; n < 14; n++) T.ring.push(kit.person(scene, [0, 0, 0], 1.1));
  });
  const setMorph = k => morphMeshes.forEach(m => (m.morphTargetInfluences[0] = k));
  // surface point of tower ti on floor f (round form) in direction (dx, dz)
  const surf = (ti, f, dx, dz) => { const T = TW[ti], r = ellR(T.r[0], T.r[1], dx, dz) * prof(f); return [T.c[0] + dx * r, f * FH, T.c[1] + dz * r]; };

  // sunlight pouring into the gaps after the split
  const rayMat = mk(0xffe6a0, { transparent: true, opacity: 0, emissive: 0xffd27a, emissiveIntensity: 0.8 });
  const rays = [];
  for (const [x, z, w, d] of [[0, -48, 14, 80], [0, 48, 14, 80], [-50, 0, 80, 14], [50, 0, 80, 14]]) {
    const r = kit.box(scene, [w, 80, d], 0, [x, 0, z], { material: rayMat }); r.castShadow = r.receiveShadow = false; r.visible = false; rays.push(r);
  }

  // ---------------- bridges ----------------
  const BR = [[0, 1, 4, 1], [0, 1, 10, -1], [1, 3, 7, 1], [3, 2, 5, -1], [3, 2, 11, 1], [2, 0, 8, -1], [0, 3, 2, 1]];
  const deckMat = mk(0xf4f3ef), railMat = mk(0x9cc3de, { roughness: 0.2 });
  const bridges = BR.map(([a, b, f, side], bi) => {
    const A = TW[a].c, B = TW[b].c, dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const y = f * FH, ra = Math.min(TW[a].r[0], TW[a].r[1]) * 0.55, rb = Math.min(TW[b].r[0], TW[b].r[1]) * 0.55;
    const p0 = new THREE.Vector3(A[0] + ux * ra, y, A[1] + uz * ra), p2 = new THREE.Vector3(B[0] - ux * rb, y, B[1] - uz * rb);
    const mid = p0.clone().add(p2).multiplyScalar(0.5).add(new THREE.Vector3(-uz * 9 * side, 0, ux * 9 * side));
    const curve = new THREE.CatmullRomCurve3([p0, mid, p2]);
    const N = 22, segs = [];
    for (let k = 0; k < N; k++) {
      const q0 = curve.getPoint(k / N), q1 = curve.getPoint((k + 1) / N), len = q0.distanceTo(q1) + 0.35;
      const g = new THREE.Group(); g.position.copy(q0).add(q1).multiplyScalar(0.5); g.rotation.y = Math.atan2(-(q1.z - q0.z), q1.x - q0.x); scene.add(g);
      kit.box(g, [len, 1.6, 6.4], 0, [0, 0, 0], { material: deckMat });
      for (const s of [-3, 3]) kit.box(g, [len, 1.2, 0.35], 0, [0, 1.6, s], { material: railMat });
      g.visible = false; segs.push(g);
    }
    const people = [];
    for (let n = 0; n < 5; n++) people.push({ p: kit.person(scene, [0, 0, 0], 1.15), u0: n / 5 + bi * 0.07, v: (n % 2 ? 1 : -1) * 0.07, off: n % 2 ? 1.3 : -1.3 });
    return { a, b, f, y, curve, segs, people, side };
  });
  const brS = bridges[3];                                                                    // the south bridge (towers 3 -> 2), used for close shots and the ending

  // courtyards: paving, green ovals, trees, strollers
  const yard = new THREE.Group(); scene.add(yard); yard.visible = false;
  const yardParts = [];
  for (const [x, z, rx, rz] of [[0, 0, 20, 16], [0, -52, 9, 22], [0, 52, 9, 22], [-52, 0, 22, 9], [52, 0, 22, 9]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); yard.add(g);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.4, 32), kit.mat(P.garden)); o.scale.set(rx, 1, rz); o.position.y = 0.2; o.receiveShadow = true; g.add(o);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.45, 32), kit.mat(P.water, { roughness: 0.3 })); pool.scale.set(rx * 0.45, 1, rz * 0.35); pool.position.y = 0.22; g.add(pool);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; kit.tree(g, [Math.cos(a) * rx * 0.75, 0.4, Math.sin(a) * rz * 0.75], 1.3); }
    yardParts.push(g);
  }
  const strollers = [];
  for (let n = 0; n < 36; n++) strollers.push({ p: kit.person(yard, [0, 0, 0], 1.1), r: 22 + (n % 5) * 3, a0: n * 0.61, v: (n % 2 ? 1 : -1) * 0.05 });

  // ---------------- S14: shoppers vs office workers at the tower 3 entrance ----------------
  const EX = 50, EZ = 48 + 37 * prof(0) + 4;                                                 // just outside the south face of tower 3
  const shoppers = [], suits = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0], 1.0);
    kit.box(g, [0.5, 0.55, 0.25], P.cars[n % 4], [0.1, 0.35, 0.38]);                           // shopping bag
    shoppers.push({ g, z: EZ + 1 + (n % 3) * 1.4, x0: n * 1.7, v: -(1.6 + (n % 3) * 0.2) });
  }
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0], 1.0);
    kit.box(g, [0.55, 0.4, 0.15], 0x3a2a1e, [0.1, 0.45, 0.36]);                                 // briefcase
    suits.push({ g, z: EZ + 1.6 + (n % 3) * 1.4, x0: n * 1.9, v: 1.7 + (n % 3) * 0.2 });
  }
  [...shoppers, ...suits].forEach(p => (p.g.visible = false));
  const bShop = kit.bubble(scene, 'Shoes!', [EX + 5, 3.2, EZ + 2], 2.4);
  const bWork = kit.bubble(scene, 'Meeting!', [EX - 6, 7.4, EZ + 2], 2.4);
  [bShop, bWork].forEach(b => (b.visible = false));

  // ---------------- S15: uses by floor ----------------
  const LX = 50 + 42 * 0.75 + 6, LZ = 48 + 37 * 0.75 + 6;                                   // in front of tower 3's south-east face
  const lblShops = kit.label(scene, '3 FLOORS · SHOPS', [LX, 6, LZ], 6, { color: '#ffd29a' });
  const lblOffice = kit.label(scene, '12 FLOORS · OFFICES', [LX, 34, LZ], 6, { color: '#cfe6ff' });
  const lblBars = kit.label(scene, 'TOP · BARS & VIEWS', [LX - 18, 78, LZ - 18], 6, { color: '#ffb3e0' });
  [lblShops, lblOffice, lblBars].forEach(l => (l.visible = false));
  const lblCars = kit.label(scene, '1,275 CARS', [0, 18, 45], 9); lblCars.visible = false;

  // ---------------- S19: height + opening ----------------
  const DX = 50 + 42 + 14, DZ = 48 + 10;
  const dimRod = kit.rod(scene, [DX, 0, DZ], [DX, HT, DZ], 0.5, 0, { material: mk(P.accent, { emissive: P.accent, emissiveIntensity: 0.4 }) });
  const dimTicks = [kit.box(scene, [6, 0.5, 0.5], P.accent, [DX, 0, DZ]), kit.box(scene, [6, 0.5, 0.5], P.accent, [DX, HT, DZ])];
  const lbl67 = kit.label(scene, '67 m', [DX + 2, HT + 8, DZ], 10);
  const lbl2012 = kit.label(scene, 'OPENED 2012', [DX + 4, 46, DZ + 8], 8);
  const lblLeed = kit.label(scene, 'LEED SILVER', [DX + 4, 26, DZ + 8], 8, { color: '#e3e8ee' });
  [dimRod, ...dimTicks, lbl67, lbl2012, lblLeed].forEach(o => (o.visible = false));

  // titles
  const title = kit.label(scene, 'GALAXY SOHO', [0, HT + 40, 0], 30);
  const sub = kit.label(scene, 'Beijing · Zaha Hadid · 2012', [0, HT + 18, 0], 11);
  [title, sub].forEach(o => (o.visible = false));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.6); gus.visible = false;
  const bCorner = kit.bubble(scene, 'No corners?!', [0, 0, 0], 3.2); bCorner.visible = false;
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); bNext.visible = false;
  // Gus slide on tower 3: from the roof cap down the terraces toward the south-east, then flaps back up
  const GD = [0.6, 0.8];                                                                     // direction (dx, dz)
  const RD = ellR(TW[3].r[0], TW[3].r[1], GD[0], GD[1]);
  const gusSlide = u => {                                                                    // u: 0 roof edge .. 1 four floors down
    const f = lerp(NF - 1, NF - 5, u), r = RD * prof(f) - 0.7, y = (f + 1) * FH + (f > 13.5 ? 0.8 : 0.05);
    return [TW[3].c[0] + GD[0] * r, y, TW[3].c[1] + GD[1] * r];
  };
  const gusFace = Math.atan2(-GD[1], GD[0]);
  const gusRail = (() => { const p = brS.curve.getPoint(0.5), q = brS.curve.getPoint(0.52); const ang = Math.atan2(-(q.z - p.z), q.x - p.x); let n = [Math.sin(ang), Math.cos(ang)]; if (n[1] < 0) n = [-n[0], -n[1]]; return { p, ang, n }; })();

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const tSplit = T0(7) + 0.35, dSplit = 2.6;
  const tMorph = T0(12) + 0.1, dMorph = 1.6;
  const brStart = bi => T0(9) + 0.3 + bi * 0.55;
  on(t => {
    focusSun(0, 0);
    setGolden(prog(t, T0(20) - 0.2, 1.6));

    // S0-S1: empty plot, fence, cranes, area label, slab stack
    const empty = t < T0(2) + 0.9;
    fence.visible = t < T0(9) + 1; plotCranes.forEach(c => (c.group.visible = t < T0(2) + 0.6 || (t >= T0(7) && t < T0(9))));
    plotCranes.forEach((c, n) => { const a = t * 0.25 + n * 2; c.aim(c.group.position.x + Math.cos(a) * 30, 30 + Math.sin(t + n) * 8, c.group.position.z + Math.sin(a) * 30); });
    showPop(lblArea, t, at(/330/, 0, 0.7), T0(1) + 0.3);
    slabs.forEach((s, k) => { const ta = T0(1) + 0.15 + k * 0.26; s.visible = t >= ta && t < T0(2) + 0.85; if (s.visible) { const kk = prog(t, ta, 0.35, ease.back); s.scale.set(1, Math.max(0.01, kk), 1); s.position.y = k * 9.5 + (1 - prog(t, ta, 0.35, ease.out)) * 20; } });
    showPop(lbl7, t, T0(1) + 0.15 + 6 * 0.26 + 0.2, T0(2) + 0.3);

    // S2-S6: the big box drops, Gus, x-ray
    const drop = prog(t, T0(2) + 0.35, 0.55, ease.in);
    bigBox.visible = t >= T0(2) + 0.35 && t < tSplit;
    bigBox.position.y = (1 - drop) * 160;
    const dk = clamp((t - (T0(2) + 0.9)) / 1.4);
    dust.visible = t > T0(2) + 0.9 && dk < 1; dust.scale.setScalar(95 + dk * 70); dust.material.opacity = 0.8 * (1 - dk);
    const xr = t >= T0(5) && t < T0(6) + 0.2 ? prog(t, T0(5), 0.5) * (1 - prog(t, T0(6), 0.2)) : 0;
    boxGlass.opacity = 1 - 0.85 * xr; boxGlass.depthWrite = xr < 0.5; boxAlu.opacity = 1 - 0.7 * xr; boxAlu.depthWrite = xr < 0.5;
    inside.visible = xr > 0.3;
    sitters.forEach((p, n) => { p.rotation.y = Math.sin(t * 2 + n) * 0.4; p.position.y = FY + Math.abs(Math.sin(t * 3 + n)) * 0.08; });
    showPop(night, t, T0(5) + 0.9, T0(6));

    // S7: split into four towers; S12: morph to domes
    const sp = prog(t, tSplit, dSplit, ease.inOut);
    const mo = prog(t, tMorph, dMorph, ease.inOut);
    setMorph(mo);
    TW.forEach((T, ti) => {
      T.g.visible = t >= tSplit;
      const qx = Math.sign(T.c[0]) * BH / 2, qz = Math.sign(T.c[1]) * BH / 2;
      T.g.position.set(lerp(qx, T.c[0], sp), 0, lerp(qz, T.c[1], sp));
      const sc = lerp(BH / 2 / HB, 1, sp); T.g.scale.set(sc, 1, sc);
      T.cap.visible = mo > 0.02; T.cap.scale.y = Math.max(0.01, 3.2 * mo);
      // S8: people circling each tower
      T.ring.forEach((p, n) => {
        p.visible = t >= T0(8) && t < T0(9) + 1;
        const a = n / 14 * Math.PI * 2 + t * 0.12 * (ti % 2 ? 1 : -1), rr = HB * 1.45 + (n % 3) * 1.5;
        p.position.set(T.c[0] + Math.cos(a) * rr, Math.abs(Math.sin(t * 8 + n)) * 0.1, T.c[1] + Math.sin(a) * rr);
      });
    });
    const ry = t >= tSplit + 0.6 && t < T0(8) + 0.5 ? Math.sin(Math.PI * clamp((t - tSplit - 0.6) / (T0(8) + 0.5 - tSplit - 0.6))) : 0;
    rays.forEach(r => { r.visible = ry > 0.01; }); rayMat.opacity = 0.35 * ry;
    glassMats.forEach(m => { m.emissive.setHex(0xffc66b); m.emissiveIntensity = 0.35 * ry; });

    // S9-S10: bridges grow, courtyards, walkers
    bridges.forEach((b, bi) => {
      const g = prog(t, brStart(bi), 1.0, ease.out);
      b.segs.forEach((s, k) => { s.visible = t >= brStart(bi) && g * b.segs.length > k; });
      b.people.forEach(w => {
        w.p.visible = t >= T0(10) - 0.3;
        const u = 0.06 + (((w.u0 + w.v * t) % 0.88) + 0.88) % 0.88, p = b.curve.getPoint(u), q = b.curve.getPoint(Math.min(1, u + 0.01));
        const ang = Math.atan2(-(q.z - p.z), q.x - p.x);
        w.p.position.set(p.x - Math.sin(ang) * w.off * 0 + Math.sin(ang) * w.off, b.y + 0.8 + Math.abs(Math.sin(t * 8 + u * 50)) * 0.08, p.z + Math.cos(ang) * w.off);
      });
    });
    yard.visible = t >= T0(9) + 3.0;
    yardParts.forEach((g, n) => { const k = prog(t, T0(9) + 3.0 + n * 0.25, 0.5, ease.back); kit.popScale(g, k); });
    strollers.forEach((s, n) => { const a = s.a0 + s.v * t * 3; const ci = n % 5, cx = [0, 0, 0, -52, 52][ci], cz = [0, -52, 52, 0, 0][ci], rx = ci === 0 ? 24 : ci < 3 ? 12 : 26, rz = ci === 0 ? 20 : ci < 3 ? 26 : 12;
      s.p.position.set(cx + Math.cos(a) * rx, Math.abs(Math.sin(t * 8 + n)) * 0.1, cz + Math.sin(a) * rz); });
    lidMat.color.copy(dirt).lerp(pave, prog(t, T0(9) + 2.6, 0.6));

    // S13: a highlight sweeps up the white bands
    aluMats.forEach((m, f) => { const ph = (t - T0(13)) * 3.2 - f * 0.45; m.emissiveIntensity = t >= T0(13) && t < T0(14) ? 0.55 * Math.max(0, Math.sin(clamp(ph / 2, 0, 1) * Math.PI)) + 0.15 * Math.max(0, Math.sin(ph)) : 0; });

    // S14: shoppers vs suits
    const e14 = t >= T0(14) && t < T0(15);
    shoppers.forEach((s, n) => { s.g.visible = e14; s.g.position.set(EX + 16 + ((s.x0 + s.v * (t - T0(14))) % 40), Math.abs(Math.sin(t * 9 + n)) * 0.1, s.z); s.g.rotation.y = Math.PI; });
    suits.forEach((s, n) => { s.g.visible = e14; s.g.position.set(EX - 16 + ((s.x0 + s.v * (t - T0(14))) % 40), Math.abs(Math.sin(t * 9 + n)) * 0.1, s.z); s.g.rotation.y = 0; });
    showPop(bShop, t, T0(14) + 0.5, T0(15)); showPop(bWork, t, T0(14) + 1.2, T0(15));

    // S15: floors light up by use
    if (t >= T0(15) && t < T0(16) + 0.4) {
      const k = [prog(t, at(/^three/i, T0(15), T0(15) + 0.8), 0.4), prog(t, at(/^12|^twelve/i, T0(15), T0(15) + 2.4), 0.4), prog(t, at(/^bars/i, T0(15), T0(15) + 4.5), 0.4)];
      glassMats.forEach((m, f) => {
        const grp = f < 3 ? 0 : f < NF - 1 ? 1 : 2;
        m.emissive.setHex([0xff9a3c, 0x5ab4ff, 0xff4fb0][grp]); m.emissiveIntensity = 0.7 * k[grp];
      });
    }
    showPop(lblShops, t, at(/^three/i, T0(15), T0(15) + 0.8), T0(16));
    showPop(lblOffice, t, at(/^12|^twelve/i, T0(15), T0(15) + 2.4), T0(16));
    showPop(lblBars, t, at(/^bars/i, T0(15), T0(15) + 4.5), T0(16));

    // S16-S17: parking x-ray
    const px = t >= T0(17) - 0.1 && t < T0(18) ? prog(t, T0(17) - 0.1, 0.5) : 0;
    pit.visible = px > 0.01;
    const xray = (m, o) => { if (m.transparent !== px > 0) { m.transparent = px > 0; m.needsUpdate = true; } m.opacity = 1 - o * px; m.depthWrite = px < 0.5; };
    xray(lidMat, 0.85); [...aluMats, ...glassMats, capMat, deckMat, railMat].forEach(m => xray(m, 0.8));
    yard.visible = yard.visible && px < 0.5;
    if (pit.visible) { setCars(prog(t, T0(17) + 0.4, D(17) * 0.7, ease.linear)); carBody.instanceMatrix.needsUpdate = carCab.instanceMatrix.needsUpdate = true; }
    showPop(lblCars, t, at(/^1$|^1,|275/, T0(17), T0(17) + 1.5), T0(18));

    // S19: dimension + labels
    const g19 = t >= T0(19) && t < T0(20);
    dimRod.visible = g19; if (g19) kit.growRod(dimRod, prog(t, T0(19) + 0.3, 2.2, ease.out)); dimTicks.forEach(o => (o.visible = g19));
    dimTicks[1].position.y = HT * prog(t, T0(19) + 0.3, 2.2, ease.out);
    showPop(lbl2012, t, at(/2012/, T0(19), T0(19) + 1.4), T0(20));
    showPop(lbl67, t, at(/^67/, T0(19), T0(19) + 2.6), T0(20));
    showPop(lblLeed, t, at(/silver/i, T0(19), T0(19) + 4.2), T0(20));

    // S20: titles
    showPop(title, t, T0(20) + 0.5, T0(20) + 2.4);
    showPop(sub, t, T0(20) + 1.0, T0(20) + 2.4);

    // Gus: S4 lands on the box roof, S18 slides down the dome, S21 perched on the south bridge
    let gusOn = false;
    if (t >= T0(4) - 0.2 && t < T0(5)) {
      gusOn = true; const k = prog(t, T0(4) - 0.2, 0.9, ease.out);
      gus.position.set(lerp(150, BH - 4, k), HT + 0.8 + lerp(40, 0, k), lerp(140, BH - 4, k)); gus.rotation.y = Math.PI * 0.75; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(18) && t < T0(19)) {
      gusOn = true; const tt = t - T0(18);
      if (tt < 1.2) {                                                                          // fly in, land on the roof cap
        const k = prog(tt, 0, 1.2, ease.out), e = gusSlide(0);
        gus.position.set(e[0] + lerp(40, 0, k), e[1] + lerp(25, 0, k), e[2] + lerp(-10, 0, k)); gus.userData.flap(t, k < 0.98); gus.rotation.set(0, gusFace, 0);
      } else if (tt < 3.1) {                                                                   // slide down the terraces
        const k = prog(tt, 1.2, 1.9, ease.in), e = gusSlide(k);
        gus.position.set(...e); gus.userData.flap(t, k > 0.7); gus.rotation.set(0, gusFace, -0.5 * Math.sin(Math.min(1, k * 3) * Math.PI / 2));
      } else {                                                                                 // flap back up
        const k = prog(tt, 3.1, 1.4, ease.inOut), a = gusSlide(1), b = gusSlide(0.02);
        gus.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1] + 1.5, k) + Math.sin(k * Math.PI) * 4, lerp(a[2], b[2], k)); gus.userData.flap(t, true); gus.rotation.set(0, gusFace + Math.PI, 0);
      }
    } else if (t >= T0(21) - 0.6) {
      gusOn = true; const k = prog(t, T0(21) - 0.6, 1.3, ease.out), r = gusRail;
      const px_ = r.p.x + r.n[0] * 3, pz_ = r.p.z + r.n[1] * 3;
      gus.position.set(px_ + lerp(30, 0, k), r.p.y + 2.8 + lerp(20, 0, k), pz_ + lerp(25, 0, k)); gus.rotation.set(0, Math.atan2(-r.n[1], r.n[0]) + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    vis(bCorner, t, T0(18) + 2.4, T0(19)); if (bCorner.visible) { bCorner.position.set(gus.position.x - 1, gus.position.y + 3.6, gus.position.z + 1); pop(bCorner, t, T0(18) + 2.4); }
    vis(bNext, t, T0(21) + 0.7, 1e9); if (bNext.visible) { bNext.position.set(gus.position.x, gus.position.y + 3.4, gus.position.z); pop(bNext, t, T0(21) + 0.7); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const T3 = TW[3].c;
  const gp = gusRail.p, gn = gusRail.n;
  dir.add({ t0: 0, from: { pos: [RX - 19.5, 3, 175], look: [RX - 10, 3, 100] }, to: { pos: [RX - 19.5, 8, 45], look: [RX - 70, 10, -60] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 300, radius2: 250, height: 110, height2: 120, a0: 1.1, a1: 0.25, lookY: 25 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [RX + 18, 20, 190], look: [20, 35, 20] }, to: { pos: [RX + 14, 36, -60], look: [70, 30, -200] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(4) - 0.2, from: { pos: [BH + 30, HT + 14, BH + 30], look: [BH - 4, HT + 1, BH - 4] }, to: { pos: [BH + 12, HT + 6, BH + 12], look: [BH - 5, HT + 1.5, BH - 5] }, push: 0.05, drift: 0.3 })
    .add({ t0: T0(5), from: { pos: [45, FY + 9, 120], look: [5, FY, 30] }, to: { pos: [16, FY + 4.5, 52], look: [8, FY + 2, 36] }, push: 0.05 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 250, radius2: 200, height: 100, height2: 140, a0: 0.85, a1: -0.65, lookY: 25 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 240, radius2: 215, height: 45, height2: 60, a0: -0.55, a1: -1.35, lookY: 20 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [0, 120, 205], look: [0, 25, 0] }, to: { pos: [8, 42, 108], look: [0, 30, 0] }, drift: 0.25 })
    .add({ t0: T0(10), from: { pos: [9, brS.y + 6, 80], look: [0, brS.y + 1, 52] }, to: { pos: [-8, brS.y + 4, 68], look: [-4, brS.y + 1, 40] }, push: 0, drift: 0.2 })
    .add({ t0: T0(11), from: { pos: [180, 40, 175], look: [T3[0], 55, T3[1]] }, to: { pos: [125, 82, 125], look: [T3[0], 60, T3[1]] }, push: 0.05 })
    .add({ t0: T0(13), orbit: { center: [T3[0], 0, T3[1]], radius: 64, radius2: 54, height: 20, height2: 46, a0: 0.1, a1: 1.9, lookY: 32 }, push: 0 })
    .add({ t0: T0(14), from: { pos: [EX + 26, 3.5, EZ + 24], look: [EX + 2, 2.5, EZ] }, to: { pos: [EX - 2, 3, EZ + 13], look: [EX - 2, 3, EZ] }, push: 0, drift: 0.4 })
    .add({ t0: T0(15), orbit: { center: [T3[0], 0, T3[1]], radius: 120, radius2: 100, height: 14, height2: 50, a0: 0.25, a1: 1.25, lookY: 38 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [40, 130, 230], look: [0, 10, 30] }, to: { pos: [26, 24, 150], look: [0, -10, 20] }, ease: ease.inOut, push: 0, drift: 0.45 })
    .follow(T0(18), (t, u) => {
      const g = gus.position, a = 0.65 + u * 0.5, r = lerp(22, 15, u);
      return { pos: [g.x + Math.sin(a) * r, g.y + lerp(7, 3.5, u), g.z + Math.cos(a) * r], look: [g.x, g.y + 1, g.z] };
    })
    .add({ t0: T0(19), from: { pos: [175, 6, 150], look: [T3[0] + 30, 14, T3[1]] }, to: { pos: [185, 62, 150], look: [T3[0] + 30, 46, T3[1]] }, push: 0.06 })
    .add({ t0: T0(20), from: { pos: [-150, 60, 215], look: [0, 50, 0] }, to: { pos: [gp.x + gn[0] * 12 + 4, gp.y + 6, gp.z + gn[1] * 12], look: [gp.x + gn[0] * 3, gp.y + 3, gp.z + gn[1] * 3] }, ease: ease.inOut, push: 0, drift: 0.3 });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(4), T0(6), T0(11), T0(16), at(/330/), at(/^seven/i, T0(1)), at(/^12/, T0(15)), at(/^1$|275/, T0(17)), at(/2012/, T0(19)), at(/^67/, T0(19)), T0(20) + 0.5]
    .filter(x => x != null && x > 0).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(2) + 0.9, type: 'thud' }, { t: T0(4) + 0.6, type: 'pop' }, { t: T0(5) + 0.9, type: 'pop' }, { t: tSplit + dSplit * 0.6, type: 'thud' });
  bridges.forEach((b, bi) => sfx.push({ t: brStart(bi) + 0.4, type: 'pop' }));
  sfx.push({ t: tMorph + dMorph * 0.8, type: 'ding' }, { t: T0(14) + 0.5, type: 'pop' }, { t: T0(14) + 1.2, type: 'pop' }, { t: T0(18) + 2.4, type: 'pop' }, { t: T0(20) + 0.5, type: 'ding' });
  [at(/330/), at(/^three/i, T0(15)), at(/^12/, T0(15)), at(/^bars/i, T0(15)), at(/275/, T0(17)), at(/2012/, T0(19)), at(/^67/, T0(19))].forEach(t => t && sfx.push({ t, type: 'pop' }));

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: close shots must not be blocked
  const update = t => updaters.forEach(f => f(t));
  const occ = []; scene.traverse(o => o.isMesh && !o.isInstancedMesh && occ.push(o));
  const check = (name, tt, target) => {
    update(tt); dir.apply(tt); scene.updateMatrixWorld(true);
    const ex = new Set(); gus.traverse(x => ex.add(x));
    const wv = o => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
    if (!kit.isClear(occ.filter(o => !ex.has(o) && wv(o) && !(o.material && o.material.transparent && o.material.opacity < 0.6)), camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`);
  };
  for (let u = 0.05; u < 1; u += 0.15) {
    check('gus-dome', T0(18) + u * D(18), gus.position.toArray());
    check('bridge-walk', T0(10) + u * D(10), brS.curve.getPoint(0.5).toArray().map((v, i) => v + (i === 1 ? 4 : 0)));
    check('entrance', T0(14) + u * D(14), [EX, 2, EZ]);
    check('gus-rail', T0(21) + u * (timing.duration - T0(21)), gus.position.toArray());
  }
  update(0);
  console.error(`galaxy-soho: ${morphMeshes.length} morph meshes, ${bridges.length} bridges, ${carSpots.length} parked cars`);
  return { director: dir, update, sfx };
}
