// Taipei Performing Arts Center — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { instBoxes, withFollow, makePinner, alongPath, pathLen, segBox, stall, scooter } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : 1e9);

  // ---------------- ground, roads, plot ----------------
  kit.plane(scene, [4000, 4000], P.ground, [0, -0.05, 0]);
  const PX = 75, PZ = 62;                                   // plot half sizes
  kit.plane(scene, [2 * PX, 2 * PZ], 0xdad3c4, [0, 0.02, 0]);
  const joints = [];
  for (let x = -PX + 6; x < PX; x += 6) joints.push({ p: [x, 0.04, 0], s: [0.15, 0.03, 2 * PZ] });
  for (let z = -PZ + 6; z < PZ; z += 6) joints.push({ p: [0, 0.04, z], s: [2 * PX, 0.03, 0.15] });
  instBoxes(scene, kit.mat(0xc7bfae, { unique: true }), joints, false);
  // plot outline (red tape), shown in the hook
  const outline = new THREE.Group(); scene.add(outline);
  const tapeMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 });
  for (const [w, d, x, z] of [[2 * PX, 0.5, 0, -PZ], [2 * PX, 0.5, 0, PZ], [0.5, 2 * PZ, -PX, 0], [0.5, 2 * PZ, PX, 0]]) kit.box(outline, [w, 0.9, d], 0, [x, 0.6, z], { material: tapeMat });
  for (const [x, z] of [[-PX, -PZ], [PX, -PZ], [-PX, PZ], [PX, PZ], [-25, PZ], [25, PZ]]) kit.box(outline, [0.6, 1.6, 0.6], 0xffffff, [x, 0, z]);
  // roads
  const asphalt = 0x7d8186;
  kit.plane(scene, [1400, 20], asphalt, [0, 0.03, -76]);                 // Jiantan Rd (north)
  kit.plane(scene, [16, 1400], asphalt, [100, 0.03, 0]);                  // east road
  const dash = []; for (let x = -680; x < 680; x += 8) dash.push({ p: [x, 0.06, -76], s: [3.5, 0.02, 0.3] });
  for (let z = -680; z < 680; z += 8) dash.push({ p: [100, 0.06, z], s: [0.3, 0.02, 3.5] });
  instBoxes(scene, kit.mat(0xf4f1ea, { unique: true }), dash, false);
  // trees around the plaza
  for (let x = -PX + 4; x <= PX - 4; x += 10) { kit.tree(scene, [x, 0, -PZ + 3], 1.6); }
  for (let z = -PZ + 14; z <= PZ - 14; z += 12) { kit.tree(scene, [-PX + 3, 0, z], 1.6); kit.tree(scene, [PX - 3, 0, z], 1.6); }

  // ---------------- city, mountains, MRT ----------------
  kit.city(scene, [-520, -470, 520, -96], { seed: 21, minH: 10, maxH: 70, cell: 30, fill: 0.78 });
  kit.city(scene, [-520, 178, 520, 470], { seed: 22, minH: 8, maxH: 55, cell: 30, fill: 0.78 });
  kit.city(scene, [-520, -86, -134, 170], { seed: 23, minH: 8, maxH: 50, cell: 30, fill: 0.75 });
  kit.city(scene, [118, -86, 520, 170], { seed: 24, minH: 8, maxH: 50, cell: 30, fill: 0.75 });
  const rM = rng(31);
  for (let n = 0; n < 9; n++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(160 + rM() * 120, 110 + rM() * 110, 7), kit.mat(n % 2 ? 0x86b06c : 0x7aa462));
    m.position.set(-700 + n * 175 + rM() * 40, 40, -640 - rM() * 120); m.receiveShadow = true; scene.add(m);
  }
  // elevated MRT (Tamsui line, Jiantan station) along x = MX
  const MX = -118;
  kit.box(scene, [11, 1.6, 1400], 0xd9d4cb, [MX, 9, 0]);
  for (let z = -680; z < 680; z += 30) kit.box(scene, [3, 9, 3], 0xcfc9be, [MX, 0, z]);
  kit.box(scene, [26, 1, 90], 0xe2ddd2, [MX, 17.5, -10]);                 // station canopy
  for (const z of [-50, -10, 30]) for (const dx of [-10, 10]) kit.box(scene, [1, 7, 1], 0x9aa1a8, [MX + dx, 10.6, z]);
  const trains = [];
  for (let n = 0; n < 2; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let c = 0; c < 3; c++) {
      kit.box(g, [3.4, 3.6, 19], 0xf4f4f2, [0, 0, c * 20]);
      kit.box(g, [3.5, 0.5, 19.1], 0xe8402f, [0, 1.0, c * 20]);
      kit.box(g, [3.5, 1.1, 17], 0x34495c, [0, 2.0, c * 20], { roughness: 0.3 });
    }
    trains.push({ g, dx: n ? -2.6 : 2.6, v: n ? -16 : 16, z0: n * 500 });
  }
  on(t => trains.forEach(tr => tr.g.position.set(MX + tr.dx, 9.8, -700 + (((tr.z0 + tr.v * t) % 1400) + 1400) % 1400)));

  // traffic: scooters (lots) + cars + trucks on Jiantan Rd and the east road
  const scoots = [], rS = rng(41);
  for (let n = 0; n < 56; n++) {
    const lane = n % 4, ew = n < 40;
    const g = scooter(scene, kit, P.cars[n % P.cars.length]);
    const v = (lane < 2 ? 1 : -1) * (10 + rS() * 5);
    scoots.push({ g, ew, off: ew ? -76 + [-7.5, -3, 3, 7.5][lane] : 100 + [-5, -2, 2, 5][lane], v, p0: rS() * 1400 });
  }
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 3) % P.cars.length]), off: -76 + (n % 2 ? -5 : 5), v: (n % 2 ? 1 : -1) * 12, p0: n * 100 });
  on(t => {
    scoots.forEach(s => {
      const p = -700 + (((s.p0 + s.v * t) % 1400) + 1400) % 1400;
      if (s.ew) { s.g.position.set(p, 0, s.off); s.g.rotation.y = s.v > 0 ? 0 : Math.PI; }
      else { s.g.position.set(s.off, 0, p); s.g.rotation.y = s.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
    });
    cars.forEach(c => { c.g.position.set(-700 + (((c.p0 + c.v * t) % 1400) + 1400) % 1400, 0, c.off); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
  });

  // ---------------- Shilin night market (south of the plot) ----------------
  const LANES_EW = [100, 140], LANE_NS = 0, MZ0 = 72, MZ1 = 165;
  const stalls = [];
  let sn = 0;
  for (const lz of LANES_EW) for (let x = -92; x <= 92; x += 6.5) {
    if (Math.abs(x) < 8) continue;
    stalls.push(stall(scene, kit, [x, lz - 4.4], 0, sn++)); stalls.push(stall(scene, kit, [x, lz + 4.4], Math.PI, sn++));
  }
  for (let z = MZ0 + 4; z <= MZ1; z += 6.5) {
    if (LANES_EW.some(l => Math.abs(z - l) < 8)) continue;
    stalls.push(stall(scene, kit, [LANE_NS - 4.4, z], Math.PI / 2, sn++)); stalls.push(stall(scene, kit, [LANE_NS + 4.4, z], -Math.PI / 2, sn++));
  }
  // lantern strings over the lanes
  const lan = [];
  for (const lz of LANES_EW) for (let x = -92; x <= 92; x += 2.2) lan.push({ p: [x, 6.2 - 0.5 * Math.pow(Math.sin(x * 0.35), 2), lz], s: [0.5, 0.6, 0.5] });
  for (let z = MZ0; z <= MZ1; z += 2.2) lan.push({ p: [LANE_NS, 6.2 - 0.5 * Math.pow(Math.sin(z * 0.35), 2), z], s: [0.5, 0.6, 0.5] });
  const lanMat = kit.mat(0xff4a33, { unique: true, emissive: 0xff4a33, emissiveIntensity: 0.5 });
  instBoxes(scene, lanMat, lan, false, new THREE.SphereGeometry(0.42, 8, 6));
  // shoppers walking the lanes
  const shoppers = [], rP = rng(55);
  for (let n = 0; n < 170; n++) {
    const ns = n % 4 === 0, lane = ns ? LANE_NS : LANES_EW[n % 2];
    const p = kit.person(scene, [0, 0, 0], 0.95 + rP() * 0.1);
    shoppers.push({ p, ns, lane, off: (rP() - 0.5) * 5, v: (rP() < 0.5 ? -1 : 1) * (1.1 + rP() * 0.8), d0: rP() * 400, ph: rP() * 6 });
  }
  on(t => {
    shoppers.forEach(s => {
      if (s.ns) { const z = MZ0 + (((s.d0 + s.v * t) % (MZ1 - MZ0)) + (MZ1 - MZ0)) % (MZ1 - MZ0); s.p.position.set(s.lane + s.off * 0.7, Math.abs(Math.sin(t * 7 + s.ph)) * 0.08, z); }
      else { const x = -95 + (((s.d0 + s.v * t) % 190) + 190) % 190; s.p.position.set(x, Math.abs(Math.sin(t * 7 + s.ph)) * 0.08, s.lane + s.off); }
    });
    stalls.forEach((st, n) => {
      const u = ((t * 0.5 + n * 0.37) % 1);
      st.steam.position.y = 1.4 + u * 2.4; st.steam.scale.setScalar(0.6 + u * 1.6); st.steam.material.opacity = 0.55 * (1 - u);
      st.lantern.position.x = 1.2 + Math.sin(t * 2.4 + n) * 0.12;
    });
  });

  // ---------------- TPAC: building group (local y = 0 is the cube bottom) ----------------
  const bld = new THREE.Group(); scene.add(bld);
  const CH = 21, CHT = 42, LIFT = 14;
  const cubeMat = kit.mat(0xe4eaee, { unique: true, transparent: true, roughness: 0.6 });
  const grandMat = kit.mat(0x59626e, { unique: true, transparent: true, roughness: 0.55, metalness: 0.2 });
  const blueMat = kit.mat(0x7193b8, { unique: true, transparent: true, roughness: 0.55 });
  const thirdMat = kit.mat(0xb9a58a, { unique: true, transparent: true });
  const sphereMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.35, metalness: 0.35, flatShading: true, transparent: true });
  const trimMat = kit.mat(0xc9a23a, { unique: true, metalness: 0.5, roughness: 0.4 });

  const cube = new THREE.Group(); bld.add(cube); cube.position.set(0, CHT / 2, 0);
  const cubeBox = kit.box(cube, [2 * CH, CHT, 2 * CH], 0, [0, 0, 0], { material: cubeMat, center: true });
  const roof = kit.box(cube, [2 * CH + 0.6, 0.8, 2 * CH + 0.6], 0, [0, CHT / 2, 0], { material: kit.mat(0xb9c1c8), center: true });

  const pl = [];
  for (let f = 0; f < 4; f++) {
    const ang = f * Math.PI / 2, nx = Math.sin(ang), nz = Math.cos(ang), tx = Math.cos(ang), tz = -Math.sin(ang);
    for (let q = -CH + 3.5; q < CH; q += 3.5) pl.push({ p: [nx * (CH + 0.1) + tx * q, 0, nz * (CH + 0.1) + tz * q], s: [0.3, CHT, 0.3], r: ang });
    for (let y = -CHT / 2 + 3.5; y < CHT / 2; y += 3.5) pl.push({ p: [nx * (CH + 0.1), y, nz * (CH + 0.1)], s: [2 * CH, 0.3, 0.3], r: ang });
    for (let q = -CH + 7; q < CH; q += 7) for (let y = -CHT / 2 + 5; y < CHT / 2; y += 7) pl.push({ p: [nx * (CH + 0.15) + tx * q, y, nz * (CH + 0.15) + tz * q], s: [3.6, 1.6, 0.3], r: ang });
  }
  const cubeLines = instBoxes(cube, kit.mat(0x8f9aa4, { unique: true }), pl, false);
  // three theaters: final docked positions (local) and naive positions
  const TH = [
    { name: 'grand', size: [30, 26, 34], fin: V3(CH + 15, 21, 0), naive: V3(-46, 13, 26), mat: grandMat },
    { name: 'third', size: [26, 22, 26], fin: V3(0, 20, CH + 13), naive: V3(0, 11, 26), mat: thirdMat },
    { name: 'blue', size: [26, 24, 30], fin: V3(-CH - 13, 19, 0), naive: V3(46, 12, 26), mat: blueMat },
  ];
  TH.forEach((th, k) => {
    const g = new THREE.Group(); bld.add(g); th.g = g;
    const [w, h, d] = th.size;
    kit.box(g, [w, h, d], 0, [0, 0, 0], { material: th.mat, center: true });
    for (let y = -h / 2 + 4; y < h / 2; y += 5) kit.box(g, [w + 0.3, 0.4, d + 0.3], 0, [0, y, 0], { material: trimMat, center: true });
    kit.box(g, [w + 1, 0.9, d + 1], 0xeeeeee, [0, h / 2, 0], { center: true });
  });
  const [grand, third, blue] = TH;

  // naive extras: fly tower, backstage, loading dock per theater
  const naive = TH.map((th, k) => {
    const g = new THREE.Group(); bld.add(g);
    const x = th.naive.x;
    const tower = kit.box(g, [18, 40, 18], 0xcfd3d6, [0, 0, 0]);
    const back = kit.box(g, [28, 14, 20], 0xe0cfae, [0, 0, -21]);
    const dock = kit.box(g, [14, 5, 6], 0x6f7780, [0, 0, -34]);
    const door = kit.box(g, [8, 4, 0.3], 0x3f4347, [0, 0, -37.1]);
    g.position.set(x, 0, 2); g.userData.base = V3(x, 0, 2);
    return { g, tower, back, dock, door };
  });
  // trucks for the loading docks
  const trucks = naive.map((nv, k) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3, 3.2, 2.6], 0x4f8fd6, [4.5, 0, 0]);
    kit.box(g, [3.1, 1.2, 2.5], 0x2d3a46, [4.6, 1.6, 0]);
    kit.box(g, [9, 3.8, 2.7], 0xf4f1ea, [-1.8, 0.4, 0]);
    for (const dx of [-4.5, -1, 4.5]) for (const dz of [-1.3, 1.3]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.55, dz); g.add(w); }
    g.visible = false; return g;
  });

  // the Globe: sphere replacing the third box
  const SPH = { c: V3(0, 22, CH + 9), r: 15 };
  const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(SPH.r, 2), sphereMat); sphere.castShadow = sphere.receiveShadow = true;
  sphere.position.copy(SPH.c); bld.add(sphere); sphere.visible = false;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(SPH.r * 0.92, 0.6, 6, 40), trimMat); ring.position.set(SPH.c.x, SPH.c.y, CH + 0.4); bld.add(ring); ring.visible = false;

  // corrugated glass skin (fins + transoms) on the cube
  const skin = new THREE.Group(); bld.add(skin);
  const skinMat = kit.mat(0xd5e6ef, { unique: true, roughness: 0.18, metalness: 0.3, emissive: 0xffc777, emissiveIntensity: 0 });
  const fins = [], trans = [];
  for (let f = 0; f < 4; f++) {
    const ang = f * Math.PI / 2, nx = Math.sin(ang), nz = Math.cos(ang), tx = Math.cos(ang), tz = -Math.sin(ang);
    for (let s = -CH + 0.7, i = 0; s <= CH - 0.7; s += 1.4, i++) {
      const dep = i % 2 ? 0.9 : 0.35, o = CH + dep / 2;
      fins.push({ p: [nx * o + tx * s, CHT / 2, nz * o + tz * s], s: [0.7, CHT, dep], r: ang });
    }
    for (let y = 3.5; y < CHT; y += 3.5) trans.push({ p: [nx * (CH + 0.5), y, nz * (CH + 0.5)], s: [2 * CH + 1, 0.3, 1.0], r: ang });
  }
  instBoxes(skin, skinMat, fins, false);
  instBoxes(skin, kit.mat(0xaab4bc, { unique: true, metalness: 0.4 }), trans, false);
  skin.visible = false;

  // bracing (x-ray beat): X braces on each cube face + ribs inside the sphere
  const braceMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 });
  const braces = [];
  for (let f = 0; f < 4; f++) {
    const ang = f * Math.PI / 2, nx = Math.sin(ang), nz = Math.cos(ang), tx = Math.cos(ang), tz = -Math.sin(ang);
    const P_ = (s, y) => [nx * (CH + 0.3) + tx * s, y, nz * (CH + 0.3) + tz * s];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const s0 = -CH + i * 14, s1 = s0 + 14, y0 = j * 14, y1 = y0 + 14;
      braces.push(kit.rod(bld, P_(s0, y0), P_(s1, y1), 0.45, 0, { material: braceMat }));
      braces.push(kit.rod(bld, P_(s1, y0), P_(s0, y1), 0.45, 0, { material: braceMat }));
    }
  }
  braces.forEach(b => (b.visible = false));
  const ribs = [];
  for (let n = 0; n < 6; n++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(SPH.r * 0.85, 0.35, 6, 36), braceMat);
    r.position.copy(SPH.c); r.rotation.set(Math.PI / 2, n * Math.PI / 6, 0); r.rotation.order = 'YXZ'; r.rotation.y = n * Math.PI / 6; r.rotation.x = 0;
    bld.add(r); ribs.push(r); r.visible = false;
  }
  for (let n = 1; n < 4; n++) { const y = -SPH.r + n * SPH.r / 2; const rr = Math.sqrt(SPH.r * SPH.r - y * y) * 0.85; const r = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.3, 6, 32), braceMat); r.rotation.x = Math.PI / 2; r.position.set(SPH.c.x, SPH.c.y + y, SPH.c.z); bld.add(r); ribs.push(r); r.visible = false; }

  // inside the cube: stage machinery, the public loop, portal windows, visitors
  const inner = new THREE.Group(); bld.add(inner); inner.visible = false;
  kit.box(inner, [30, 1, 30], 0x6b4a33, [0, 8, 0]);
  for (let x = -12; x <= 12; x += 3) kit.box(inner, [0.35, 0.35, 30], 0x555b61, [x, 36, 0], { center: true });
  for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) kit.box(inner, [1.2, CHT - 2, 1.2], 0x8e959c, [x, 0, z]);
  const loopPts = [], IN = 16.5;
  const corners = [[IN, IN], [-IN, IN], [-IN, -IN], [IN, -IN]];
  for (let s = 0; s <= 12; s++) { const [x, z] = corners[s % 4]; loopPts.push(V3(x, 3 + s * 3, z)); }
  const loopMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.25 });
  const loopSegs = [];
  for (let s = 0; s < loopPts.length - 1; s++) loopSegs.push(segBox(inner, loopPts[s], loopPts[s + 1], 3.2, 0.4, loopMat));
  const portMat = kit.mat(0xffd27a, { unique: true, emissive: 0xffc04a, emissiveIntensity: 0.9 });
  const portals = [];
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1]]) for (const y of [15, 30]) {
    const g = new THREE.Group(); g.position.set(nx * (CH - 0.6), y, nz * (CH - 0.6)); g.rotation.y = nx ? Math.PI / 2 * nx : 0; inner.add(g);
    const tor = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.45, 8, 24), kit.mat(0x3f4347)); g.add(tor);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.7, 24), portMat); disc.position.z = -0.1; disc.rotation.y = Math.PI; g.add(disc);
    const disc2 = new THREE.Mesh(new THREE.CircleGeometry(2.7, 24), portMat); disc2.position.z = 0.1; g.add(disc2);
    portals.push(g);
  }
  const visitors = [];
  const LOOPL = pathLen(loopPts);
  for (let n = 0; n < 34; n++) visitors.push({ p: kit.person(inner, [0, 0, 0]), d0: n * LOOPL / 34, v: n % 5 ? 1.6 : -1.3, off: (n % 3 - 1) * 0.8 });

  // super theater: seats in both theaters, a long stage, divider walls
  const superG = new THREE.Group(); bld.add(superG); superG.visible = false;
  const seatsL = [], audL = [];
  for (let r = 0; r < 10; r++) for (let z = -14; z <= 14; z += 1.2) {
    const yG = 10 + r * 1.1, xG = CH + 8 + r * 2;
    seatsL.push({ p: [xG, yG + 0.4, z], s: [1.2, 0.8, 0.9] });
    const xB = -CH - 7 - r * 1.8;
    if (r < 9) seatsL.push({ p: [xB, yG + 0.4, z * 0.88], s: [1.2, 0.8, 0.9] });
    if ((r * 7 + Math.round(z * 3)) % 3) { audL.push({ p: [xG, yG + 1.3, z], s: [0.5, 1.1, 0.5] }); if (r < 9) audL.push({ p: [xB, yG + 1.3, z * 0.88], s: [0.5, 1.1, 0.5] }); }
  }
  instBoxes(superG, kit.mat(0xb8302a, { unique: true }), seatsL, false);
  instBoxes(superG, kit.mat(0x161616, { unique: true }), audL, false, new THREE.CylinderGeometry(0.5, 0.6, 1, 6));
  const superStage = kit.box(superG, [64, 1, 20], 0, [0, 9, 0], { material: kit.mat(0xffd27a, { unique: true, emissive: 0xffb84a, emissiveIntensity: 0.7 }) });
  const dividers = [CH, -CH].map(x => kit.box(bld, [0.8, 24, 32], 0x9aa1a8, [x + Math.sign(x) * 0.6, 9, 0]));
  dividers.forEach(d => (d.visible = false));
  const performers = []; for (let n = 0; n < 8; n++) performers.push(kit.person(superG, [0, 10, 0], 1.1));

  // columns under the lifted building (world space, grow with the lift)
  const cols = new THREE.Group(); scene.add(cols);
  const colList = [];
  for (const [x, z] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) colList.push({ m: kit.box(cols, [4.5, 1, 4.5], 0xd8d4cc, [x, 0, z]), top: 0 });
  for (const [x, z] of [[32, -13], [44, -13], [32, 13], [44, 13]]) colList.push({ m: kit.box(cols, [2.2, 1, 2.2], 0xd8d4cc, [x, 0, z]), top: 8 });
  for (const [x, z] of [[-30, -11], [-40, -11], [-30, 11], [-40, 11]]) colList.push({ m: kit.box(cols, [2.2, 1, 2.2], 0xd8d4cc, [x, 0, z]), top: 7 });
  const sphPillars = [-5, 5].map(x => ({ m: kit.box(cols, [1.0, 1, 1.0], 0xd8d4cc, [x, 0, SPH.c.z + 3]), top: SPH.c.y - SPH.r + 0.8 }));

  // plaza crowd + plaza stalls (flood in at S7, move under the cube at S9)
  const rC = rng(77);
  const plaza = [];
  for (let n = 0; n < 130; n++) {
    let tx, tz;
    do { tx = -10 + rC() * 62; tz = 4 + rC() * 52; } while (Math.abs(tx) < CH + 2 && Math.abs(tz) < CH + 2);
    const ux = (rC() - 0.5) * 2 * (CH + 10), uz = (rC() - 0.5) * 2 * (CH + 6);
    plaza.push({ p: kit.person(scene, [0, 0, 0]), s: V3((rC() - 0.5) * 120, 0, PZ + 8 + rC() * 20), a: V3(tx, 0, tz), b: V3(ux, 0, uz), d: rC() * 0.8, ph: rC() * 6 });
  }
  const pStalls = [];
  for (let n = 0; n < 12; n++) {
    const st = stall(scene, kit, [0, 0], 0, n + 3);
    const gx = ((n % 4) - 1.5) * 9, gz = (Math.floor(n / 4) - 1) * 10;
    pStalls.push({ st, a: V3(-60 + n * 11, 0, PZ + 3), b: V3(gx, 0, gz) });
  }

  // ground ripples (earthquake)
  const ripples = [];
  for (let n = 0; n < 3; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.015, 4, 64), kit.mat(0xe8402f, { unique: true, transparent: true, opacity: 0.8, emissive: 0xe8402f, emissiveIntensity: 0.4 })); m.rotation.x = Math.PI / 2; m.position.set(0, 0.3, 20); scene.add(m); ripples.push(m); m.visible = false; }

  // ---------------- S16 set: inside the Grand Theater (far away, own lighting focus) ----------------
  const SET = V3(1500, 0, 0);
  const set = new THREE.Group(); set.position.copy(SET); scene.add(set);
  kit.box(set, [56, 0.4, 76], 0x4a3a30, [0, -0.2, 0]);
  for (const x of [-27, 27]) kit.box(set, [1, 26, 76], 0x3b3f4a, [x, 0, 0]);
  kit.box(set, [56, 30, 1], 0x30343d, [0, 0, -31]);
  for (let y = 4; y < 28; y += 4) for (const x of [-26.3, 26.3]) kit.box(set, [0.4, 0.3, 74], 0xc9a23a, [x, y, 0]);
  const winRing = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.55, 8, 28), kit.mat(0x8e959c, { metalness: 0.5 })); winRing.position.set(0, 15, -30.3); set.add(winRing);
  const winDisc = new THREE.Mesh(new THREE.CircleGeometry(3.3, 28), kit.mat(0xcfe8ff, { unique: true, emissive: 0xbfe0ff, emissiveIntensity: 0.6 })); winDisc.position.set(0, 15, -30.4); set.add(winDisc);
  kit.box(set, [40, 1.6, 16], 0x6b4a33, [0, 0, -22]);
  kit.box(set, [40, 0.3, 0.4], 0xc9a23a, [0, 1.5, -14]);
  for (const x of [-17, 17]) kit.box(set, [6, 24, 1.5], 0xa8262a, [x, 0, -14.5]);
  kit.box(set, [40, 4, 1.5], 0xa8262a, [0, 20, -14.5]);
  const spotCone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 22, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  spotCone.position.set(0, 12.6, -20); set.add(spotCone);
  const spotDisc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), kit.mat(0xfff1b8, { unique: true, emissive: 0xffe9a0, emissiveIntensity: 0.8 })); spotDisc.rotation.x = -Math.PI / 2; spotDisc.position.set(0, 1.63, -20); set.add(spotDisc);
  const seatsS = [], aud = [];
  for (let r = 0; r < 9; r++) for (let x = -22; x <= 22; x += 1.6) {
    if (Math.abs(x) < 1.6) continue;
    const z = -6 + r * 3.2, y = r * 0.9;
    seatsS.push({ p: [x, y + 0.45, z], s: [1.3, 0.9, 1.1] });
    kit.box(set, [1.6, 0.2, 3.2], 0x5a4638, [x, y - 0.2, z]);
    if ((r * 5 + Math.round(x * 2)) % 4) aud.push({ p: kit.person(set, [x, y + 0.3, z - 0.2], 0.95), y0: y + 0.3, ph: r + x });
  }
  instBoxes(set, kit.mat(0xb8302a, { unique: true }), seatsS, false);
  const dancer = kit.person(set, [-5, 1.6, -20], 1.1);
  const dancer2 = kit.person(set, [5, 1.6, -21], 1.1);

  // ---------------- Gus + overlays ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const L = (txt, h = 4, o) => { const s = kit.label(scene, txt, [0, 0, 0], h, o); s.visible = false; return s; };
  const B = (txt, h = 3) => { const s = kit.bubble(scene, txt, [0, 0, 0], h); s.visible = false; return s; };
  const lblFull = L('PLOT FULL!', 4, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl1500 = L('1,500 SEATS'), lbl800a = L('800 SEATS'), lbl800b = L('800 SEATS');
  const bOur = B('Our market!'), bFirst = B('We were here first!');
  const lblPlaza = L('SHADED PLAZA');
  const warn = L('!', 6, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblBrace = L('WALLS = BRACING');
  const lblLoop = L('PUBLIC LOOP'), lblFree = L('NO TICKET', 4, { color: '#ffe27a' });
  const bBravo = B('Bravo!'), bEncore = B('Encore!');
  const lblSuper = L('SUPER THEATER');
  const title1 = L('TAIPEI PERFORMING', 5), title2 = L('ARTS CENTER', 5), sub = L('Taipei · OMA · 2022', 3.4);
  const bNext = B('Next?');

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * gk, sun.position.y, z + 140); };
  let gk = 0, skyTex = scene.background, fogSaved = scene.fog.color.clone(), fogOver = false;
  const nightBg = new THREE.Color(), dayHor = new THREE.Color(P.skyHorizon), nightC = new THREE.Color(0x1a2440);
  const baseSunI = sun.intensity;
  on(t => {
    // light: golden reveal, night for the lantern beat
    scene.background = skyTex; if (fogOver) { scene.fog.color.copy(fogSaved); fogOver = false; }
    gk = prog(t, T0(18) - 0.3, 1.6); setGolden(gk);
    skyTex = scene.background; fogSaved.copy(scene.fog.color);
    const night = inS(t, 14) ? prog(t, T0(14) + 0.3, 1.0) : 0;
    if (night > 0.001) { nightBg.copy(dayHor).lerp(nightC, night); scene.background = nightBg; scene.fog.color.copy(fogSaved).lerp(nightC, night); fogOver = true; }
    renderer.toneMappingExposure = 1.05 - 0.35 * night;
    hemi.intensity = 1.5 - 0.5 * gk - 1.05 * night; sun.intensity = baseSunI * (1 - 0.75 * night);
    const atSet = inS(t, 16);
    if (atSet) focusSun(SET.x, SET.z); else focusSun(0, 10);
    lanMat.emissiveIntensity = 0.5 + 1.2 * night + 0.6 * gk;

    // S0 plot outline flashes; gone once the theaters land
    outline.visible = t < T0(4);
    tapeMat.emissiveIntensity = 0.3 + (inS(t, 3) ? 0.9 * (0.5 + 0.5 * Math.sin(t * 14)) : 0.3 * Math.sin(t * 6));

    // ---- building lift + shake ----
    const liftK = prog(t, T0(9) + 0.3, 2.2, ease.inOut);
    const shakeEnv = inS(t, 12) ? Math.sin(clamp((t - T0(12) - 0.2) / 2.6) * Math.PI) : 0;
    const sx = Math.sin(t * 38) * 0.9 * shakeEnv, sz = Math.cos(t * 29) * 0.5 * shakeEnv;
    bld.position.set(sx, LIFT * liftK, sz); cols.position.set(sx, 0, sz);
    colList.forEach(c => { const h = LIFT * liftK + c.top; c.m.scale.y = Math.max(0.001, h); c.m.position.y = 0; c.m.visible = liftK > 0.01; });
    sphPillars.forEach(c => { const h = LIFT * liftK + c.top; c.m.scale.y = Math.max(0.001, h); c.m.visible = t >= T0(11) + 0.8; });
    sphere.rotation.z = Math.sin(t * 17) * 0.05 * shakeEnv;
    ripples.forEach((m, n) => { const u = ((t - T0(12)) * 0.7 + n / 3) % 1; m.visible = shakeEnv > 0.05; m.scale.set(4 + u * 70, 4 + u * 70, 1); m.material.opacity = 0.8 * (1 - u); });

    // ---- naive theaters (S1-S3), merge (S4-S5) ----
    const mergeK = prog(t, T0(5) + 0.3, 2.4, ease.inOut);
    const cubeK = t < T0(5) + 0.9 ? 0 : prog(t, T0(5) + 0.9, 1.1, ease.back);
    const hover = inS(t, 4) ? Math.sin(prog(t, T0(4), D(4) + 0.12, ease.linear) * Math.PI) * 3 : 0;
    TH.forEach((th, k) => {
      const tLand = T0(1) + 0.3 + k * 0.75;
      th.g.visible = t >= tLand - 0.6 && !(th === third && t >= T0(11) + 0.6);
      const drop = 45 * (1 - prog(t, tLand - 0.6, 0.6, ease.in));
      const arc = Math.sin(mergeK * Math.PI) * 14;
      const p = th.naive.clone().lerp(th.fin, mergeK); p.y += drop + arc + hover * (1 - mergeK);
      th.g.position.copy(p);
      th.g.rotation.y = 0;
      if (th === third) { const sh = 1 - prog(t, T0(11) + 0.2, 0.5, ease.in); th.g.scale.setScalar(Math.max(0.001, sh)); }
      const nv = naive[k];
      nv.g.visible = t >= tLand - 0.6 && mergeK < 0.999;
      const shrink = 1 - prog(t, T0(5) + 0.2, 1.4, ease.inOut);
      const towerGrow = 1 + 0.25 * prog(t, T0(3) + 0.2, 1.2, ease.back);
      nv.g.position.copy(nv.g.userData.base.clone().lerp(V3(0, 18, 0), 1 - shrink)); nv.g.position.y += drop + hover;
      nv.g.scale.setScalar(Math.max(0.001, shrink));
      nv.tower.scale.y = towerGrow;
      const dockK = prog(t, T0(3) + 1.5 + k * 0.4, 0.5, ease.back);
      nv.dock.visible = nv.door.visible = t >= T0(3) + 1.5 + k * 0.4; nv.dock.scale.setScalar(Math.max(0.001, dockK));
      // trucks drive in along Jiantan Rd and stop at the docks
      const tr = trucks[k]; tr.visible = t >= T0(3) + 1.2 && t < T0(5) + 0.6;
      const tk = prog(t, T0(3) + 1.2 + k * 0.6, 2.4, ease.out);
      tr.position.set(lerp(-180, nv.g.userData.base.x, tk), 0, -72 + 4 * prog(t, T0(3) + 3.4 + k * 0.6, 0.8)); tr.rotation.y = 0;
    });
    cube.visible = cubeK > 0.001; cube.scale.setScalar(Math.max(0.001, cubeK));

    // ---- sphere (S11) ----
    const sk = prog(t, T0(11) + 0.5, 0.8, ease.back);
    sphere.visible = ring.visible = t >= T0(11) + 0.5; sphere.scale.setScalar(Math.max(0.001, sk)); ring.scale.setScalar(Math.max(0.001, sk));

    // ---- x-ray (S13), cutaways (S15, S17) ----
    const xr = inS(t, 13) ? prog(t, T0(13), 0.5) : 0;
    const cut15 = inS(t, 15) ? 1 : 0, cut17 = inS(t, 17) ? prog(t, T0(17), 0.6) : 0;
    const cutAny = Math.max(cut15, cut17);
    cubeMat.opacity = 1 - 0.75 * xr - 0.85 * cutAny; cubeMat.depthWrite = cubeMat.opacity > 0.6;
    grandMat.opacity = blueMat.opacity = 1 - 0.75 * cut17 - 0.4 * xr; grandMat.depthWrite = blueMat.depthWrite = grandMat.opacity > 0.6;
    sphereMat.opacity = 1 - 0.7 * xr; sphereMat.emissive.setHex(0xffd9a0); sphereMat.emissiveIntensity = 0.35 * night; sphereMat.depthWrite = sphereMat.opacity > 0.6;
    const bk = prog(t, T0(13) + 0.4, D(13) * 0.55, ease.out);
    braces.forEach((b, n) => kit.growRod(b, xr > 0 ? clamp(bk * 1.5 - (n % 18) * 0.03) : 0));
    ribs.forEach((r, n) => { r.visible = xr > 0 && bk > n / ribs.length * 0.8; });
    braceMat.emissiveIntensity = 0.4 + 1.4 * Math.max(0, Math.sin(clamp((t - T0(13) - D(13) * 0.7) / 0.7) * Math.PI));

    // ---- skin (S14+) ----
    const skinK = prog(t, T0(14) + 0.2, 1.6, ease.out);
    skin.visible = t >= T0(14) && !cutAny; skin.scale.y = Math.max(0.001, skinK); skin.position.y = 0;
    skinMat.emissiveIntensity = 0.05 + 1.5 * night * skinK + 0.35 * gk;

    // ---- inside: loop + visitors + portals (S15); super theater (S17) ----
    inner.visible = cut15 > 0 || cut17 > 0; roof.visible = !inner.visible; cubeLines.visible = cubeMat.opacity > 0.9;
    const lk = prog(t, T0(15) + 0.2, 2.2, ease.out);
    loopSegs.forEach((m, n) => { m.visible = cut15 > 0 && lk * loopSegs.length > n; });
    visitors.forEach((v, n) => { const d = v.d0 + v.v * (t - T0(15)) * 2.2; const pp = alongPath(loopPts, ((d % LOOPL) + LOOPL) % LOOPL); v.p.position.set(pp.x + v.off * 0.3, pp.y + 0.2 + Math.abs(Math.sin(t * 7 + n)) * 0.08, pp.z + v.off * 0.3); v.p.visible = cut15 > 0 && t > T0(15) + 0.6 + n * 0.03; });
    portMat.emissiveIntensity = 0.6 + 0.8 * Math.max(0, Math.sin((t - T0(15)) * 3));
    portals.forEach((g, n) => { const k = prog(t, T0(15) + 2.0 + n * 0.2, 0.4, ease.back); g.scale.setScalar(cut15 ? Math.max(0.001, k) : 1); });
    superG.visible = cut17 > 0;
    superStage.scale.x = Math.max(0.001, prog(t, T0(17) + 1.6, 1.4, ease.out));
    const dvk = prog(t, T0(17) + 0.6, 1.0, ease.inOut);
    dividers.forEach(d => { d.visible = cut17 > 0 && dvk < 0.999; d.position.y = 9 + 30 * dvk; });
    performers.forEach((p, n) => { p.position.set(-28 + (((n * 8 + (t - T0(17)) * (n % 2 ? 4 : -4)) % 56) + 56) % 56, 9.5, (n % 3 - 1) * 5); p.visible = superStage.scale.x > 0.6; });

    // ---- plaza crowd: market (S0-S6) -> around the cube (S7) -> under it (S9+) ----
    plaza.forEach((c, n) => {
      const k1 = prog(t, T0(7) + 0.1 + c.d, 1.8, ease.out), k2 = prog(t, T0(9) + 1.2 + c.d, 2.2, ease.inOut);
      const p = c.s.clone().lerp(c.a, k1).lerp(c.b, k2);
      if (k2 > 0.99) { p.x += Math.sin(t * 0.5 + c.ph) * 3; p.z += Math.cos(t * 0.4 + c.ph) * 2; }
      const angry = inS(t, 7) && k1 > 0.9 ? Math.max(0, Math.sin(t * 10 + c.ph)) * 0.4 : 0;
      c.p.position.set(p.x, Math.abs(Math.sin(t * 8 + c.ph)) * 0.1 + angry, p.z);
      c.p.visible = t >= T0(7) - 0.2 && !atSet;
    });
    pStalls.forEach((s, n) => {
      const k2 = prog(t, T0(9) + 0.9 + n * 0.08, 2.0, ease.inOut);
      const p = s.a.clone().lerp(s.b, k2); p.y = Math.sin(k2 * Math.PI) * 1.2;
      s.st.g.position.copy(p); s.st.g.rotation.y = lerp(0, (n % 2) * Math.PI, k2);
      s.st.steam.position.y = 1.4 + ((t * 0.5 + n * 0.3) % 1) * 2.4;
    });

    // ---- the S16 set ----
    aud.forEach((a, n) => {
      const st = prog(t, T0(16) + 2.4 + (n % 7) * 0.05, 0.35, ease.out);
      a.p.position.y = a.y0 + st * (0.7 + Math.abs(Math.sin(t * 9 + a.ph)) * 0.45);
    });
    dancer.rotation.y = t * 3; dancer.position.x = -5 + Math.sin(t * 2) * 1.5; dancer2.position.y = 1.6 + Math.abs(Math.sin(t * 5)) * 0.6;
    spotCone.material.opacity = 0.14 + 0.08 * Math.sin(t * 5);

    // ---- Gus ----
    let gOn = false;
    if (t >= T0(2) - 0.3 && t < T0(3)) {                      // lands on the middle fly tower
      gOn = true; const k = prog(t, T0(2) - 0.3, 0.9, ease.out), tp = naive[1].g.position;
      gus.position.set(tp.x + lerp(26, 0, k), 40 + lerp(14, 0, k) + tp.y, tp.z + lerp(22, 0, k)); gus.rotation.set(0, Math.PI * 0.7, 0); gus.userData.flap(t, k < 0.98);
    } else if (atSet) {                                        // through the portal window onto the stage
      gOn = true;
      const a = V3(0, 15, -31).add(SET), b = V3(0, 1.62, -19.5).add(SET);
      const k = prog(t, T0(16) + 0.7, 1.5, ease.inOut);
      const p = a.clone().lerp(b, k); p.y += Math.sin(k * Math.PI) * 3; p.z += Math.sin(k * Math.PI) * 2;
      gus.position.copy(p); gus.rotation.set(0, -Math.PI / 2 + (k > 0.99 ? Math.sin(t * 3) * 0.4 : 0), 0); gus.userData.flap(t, k < 0.99);
      if (k > 0.99 && t > T0(16) + 3.0) gus.rotation.z = -0.35 * Math.max(0, Math.sin((t - T0(16) - 3.0) * 3)); else gus.rotation.z = 0;   // takes a bow
    } else if (t >= T0(18) + 2.2) {                            // perches on the Globe
      gOn = true; const k = prog(t, T0(18) + 2.2, 1.6, ease.out);
      const top = V3(SPH.c.x, LIFT + SPH.c.y + SPH.r - 0.4, SPH.c.z);
      gus.position.set(top.x + lerp(-30, 0, k), top.y + lerp(20, 0, k), top.z + lerp(30, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;

    // ---- overlays ----
    vis(lblFull, t, T0(3) + 3.6, T0(4)); if (lblFull.visible) pop(lblFull, t, T0(3) + 3.6);
    vis(lbl1500, t, T0(6) + 0.1, T0(7)); if (lbl1500.visible) pop(lbl1500, t, T0(6) + 0.1);
    vis(lbl800a, t, T0(6) + 2.2, T0(7)); if (lbl800a.visible) pop(lbl800a, t, T0(6) + 2.2);
    vis(lbl800b, t, T0(6) + 2.5, T0(7)); if (lbl800b.visible) pop(lbl800b, t, T0(6) + 2.5);
    vis(bOur, t, T0(7) + 1.4, T0(8)); if (bOur.visible) pop(bOur, t, T0(7) + 1.4);
    vis(bFirst, t, T0(7) + 2.1, T0(8)); if (bFirst.visible) pop(bFirst, t, T0(7) + 2.1);
    vis(lblPlaza, t, T0(9) + 2.9, T0(10)); if (lblPlaza.visible) pop(lblPlaza, t, T0(9) + 2.9);
    vis(warn, t, T0(12) + 0.4, T0(13)); if (warn.visible) pop(warn, t, T0(12) + 0.4);
    vis(lblBrace, t, T0(13) + 1.2, T0(14)); if (lblBrace.visible) pop(lblBrace, t, T0(13) + 1.2);
    vis(lblLoop, t, T0(15) + 0.8, T0(16)); if (lblLoop.visible) pop(lblLoop, t, T0(15) + 0.8);
    vis(lblFree, t, T0(15) + 4.8, T0(16)); if (lblFree.visible) pop(lblFree, t, T0(15) + 4.8);
    vis(bBravo, t, T0(16) + 2.7, T0(17)); if (bBravo.visible) pop(bBravo, t, T0(16) + 2.7);
    vis(bEncore, t, T0(16) + 3.4, T0(17)); if (bEncore.visible) pop(bEncore, t, T0(16) + 3.4);
    vis(lblSuper, t, T0(17) + 2.4, T0(18)); if (lblSuper.visible) pop(lblSuper, t, T0(17) + 2.4);
    vis(title1, t, T0(18) + 0.6, 1e9); if (title1.visible) pop(title1, t, T0(18) + 0.6);
    vis(title2, t, T0(18) + 0.9, 1e9); if (title2.visible) pop(title2, t, T0(18) + 0.9);
    vis(sub, t, T0(18) + 1.4, T0(19)); if (sub.visible) pop(sub, t, T0(18) + 1.4);
    vis(bNext, t, T0(19) + 0.4, 1e9); if (bNext.visible) pop(bNext, t, T0(19) + 0.4);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const LY = LIFT;
  dir.add({ t0: 0, from: { pos: [1.5, 3.4, 168], look: [0, 3.6, 120] }, to: { pos: [0, 6, 66], look: [0, 9, 0] }, ease: ease.linear, push: 0, drift: 0 })                         // S0 hook: down the market lane to the empty plot
    .add({ t0: T0(1), from: { pos: [96, 46, 118], look: [0, 12, 10] }, to: { pos: [64, 26, 96], look: [0, 14, 10] }, push: 0.05, drift: 0.25 })                                      // S1 three theaters slam down
    .add({ t0: T0(2) - 0.3, orbit: { center: [0, 40, 2], radius: 16, radius2: 7, height: 9, height2: 3, a0: 1.6, a1: 0.1, lookY: 1.2 }, push: 0 })                                     // S2 Gus on the fly tower
    .add({ t0: T0(3), orbit: { center: [0, 0, -8], radius: 92, radius2: 66, height: 46, height2: 30, a0: Math.PI + 1.0, a1: Math.PI - 0.55, lookY: 10 }, push: 0 })                                 // S3 docks + trucks
    .add({ t0: T0(4), orbit: { center: [0, 0, 5], radius: 105, radius2: 78, height: 44, height2: 50, a0: 0.95, a1: -0.95, lookY: 20 }, push: 0 })                                  // S4-S5 merge into the cube
    .add({ t0: T0(6), orbit: { center: [0, 0, 5], radius: 92, radius2: 72, height: 30, height2: 24, a0: -0.35, a1: 0.55, lookY: 22 }, push: 0 })                                        // S6 seats
    .add({ t0: T0(7), from: { pos: [44, 4, 74], look: [0, 5, 22] }, to: { pos: [16, 3.2, 52], look: [-14, 6, 18] }, push: 0, drift: 0.2 })                                         // S7 crowd floods in
    .add({ t0: T0(8), from: { pos: [92, 7, 88], look: [0, 14, 0] }, to: { pos: [62, 3.5, 58], look: [0, 16, 0] }, push: 0.03, drift: 0.25 })                                          // S8-S9 lift
    .add({ t0: T0(10), from: { pos: [10, 2.6, 46], look: [0, 12, 0] }, to: { pos: [40, 50, 84], look: [0, LY + 24, 30] }, push: 0, drift: 0.25 })                                      // S10-S11 fly up, the ball
    .add({ t0: T0(12), from: { pos: [-70, 10, 90], look: [0, 26, 22] }, to: { pos: [-46, 20, 74], look: [0, 30, 22] }, push: 0.04, drift: 0.2 })                                      // S12 shake
    .add({ t0: T0(13), orbit: { center: [0, 0, 8], radius: 98, radius2: 76, height: 40, height2: 58, a0: -0.75, a1: 0.25, lookY: 34 }, push: 0 })                                   // S13 x-ray bracing
    .add({ t0: T0(14), from: { pos: [-40, 6, -60], look: [-8, 40, -12] }, to: { pos: [-20, 30, -62], look: [0, 44, -10] }, push: 0, drift: 0.25 });                                     // S14 glass + night
  dir.add({ t0: T0(15), orbit: { center: [0, LY, 0], radius: 64, radius2: 46, height: 40, height2: 24, a0: 2.75, a1: 3.85, lookY: 20 }, push: 0 });                       // S15 cutaway: the loop
  dir.add({ t0: T0(16), from: { pos: [SET.x + 3, 12.5, 25], look: [SET.x, 7, -22] }, to: { pos: [SET.x + 6, 5.5, -2], look: [SET.x, 3, -20] }, push: 0, drift: 0.45 })              // S16 Gus on stage
    .add({ t0: T0(17), orbit: { center: [0, 0, -4], radius: 84, radius2: 62, height: 70, height2: 52, a0: 2.55, a1: 3.45, lookY: 20 }, push: 0 })                                  // S17 super theater
    .add({ t0: T0(18), from: { pos: [30, 5, 104], look: [0, 34, 10] }, to: { pos: [9, LY + SPH.c.y + SPH.r + 4.5, SPH.c.z + 10], look: [0, LY + SPH.c.y + SPH.r + 0.6, SPH.c.z] }, push: 0, drift: 0.35 }); // S18-S19 golden reveal -> Gus

  // ---------------- screen-pinned overlays ----------------
  const pins = [
    [lblFull, 0, 0.72, 0.1],
    [lbl1500, 0.4, 0.74, 0.09], [lbl800a, -0.5, 0.34, 0.09], [lbl800b, 0.05, -0.06, 0.09],
    [bOur, -0.75, 0.4, 0.085], [bFirst, -0.55, 0.0, 0.085],
    [lblPlaza, 0, -0.7, 0.09], [warn, 0.3, 0.55, 0.13], [lblBrace, 0, 0.74, 0.085],
    [lblLoop, 0, 0.74, 0.09], [lblFree, 0, -0.7, 0.09],
    [bBravo, -0.8, 0.42, 0.085], [bEncore, -0.1, 0.0, 0.085],
    [lblSuper, 0, 0.74, 0.09],
    [title1, 0, 0.78, 0.075], [title2, 0, 0.48, 0.075], [sub, 0, 0.18, 0.05],
    [bNext, 0.2, 0.1, 0.07],
  ];
  on(makePinner(THREE, camera, dir, pins));

  // punches on punchlines and numbers
  const W_ = words || [];
  const at = re => (W_.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4), T0(8), T0(10), at(/500/) ?? T0(6) + 0.7, at(/^800/), T0(12) + 0.4, T0(16) + 2.4, T0(17) + 2.4, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0, 1, 2].forEach(k => sfx.push({ t: T0(1) + 0.3 + k * 0.75, type: 'thud' }));
  [T0(3) + 3.6, T0(6) + 0.1, T0(6) + 2.2, T0(7) + 1.4, T0(7) + 2.1, T0(9) + 2.9, T0(11) + 0.5, T0(12) + 0.4, T0(13) + 1.2, T0(15) + 0.8, T0(15) + 4.8, T0(16) + 2.7, T0(16) + 3.4, T0(17) + 2.4, T0(18) + 0.6, T0(19) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4), type: 'ding' }, { t: T0(8), type: 'ding' }, { t: T0(5) + 2.0, type: 'thud' }, { t: T0(9) + 2.5, type: 'thud' }, { t: T0(13) + D(13) * 0.7, type: 'ding' }, { t: T0(16) + 2.2, type: 'thud' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // visibility checks for close shots (final lifted state)
  bld.position.y = LIFT; scene.updateMatrixWorld(true);
  const occ = []; [bld, cols].forEach(g => g.traverse(o => o.isMesh && occ.push(o)));
  sphere.visible = true;
  [[[7, LY + SPH.c.y + SPH.r + 4, SPH.c.z + 8], [0, LY + SPH.c.y + SPH.r, SPH.c.z], 'S19 Gus'], [[62, 3.5, 58], [8, 5, 16], 'S9 plaza'], [[-40, 6, -60], [-8, 40, -22], 'S14 glass']]
    .forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b, 2)) console.error('blocked shot', n); });
  sphere.visible = false; bld.position.y = 0;
  console.error(`tpac: ${stalls.length} stalls, ${shoppers.length} shoppers, ${fins.length} fins, ${braces.length} braces`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
