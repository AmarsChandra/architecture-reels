// Sphinx Observatory (Jungfraujoch) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Around the summit 1 unit = 1 m (saddle snow at y = 0, summit rock top at y = 108). The neighbouring peaks, the railway
// tunnel and the valley are compressed so they fit in one diorama.
import { withFollow, placeHud, avoidBand, checkLabels, terrain, inst, makePath } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const W = words || [];
  const wordIn = (i, re) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s <= T1(i)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  scene.fog.near = 520; scene.fog.far = 2300;
  camera.far = 4000; camera.updateProjectionMatrix();

  // ======================= terrain =======================
  // saddle (y ~ 0) around the Sphinx; glacier falls away gently to the south (z < 0); a steep north face drops to a
  // green valley (z > 320); Monch to the east, Jungfrau to the west, a third peak to the north-east.
  const gauss = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
  function H(x, z) {
    let h = 0;
    if (z > 60) h -= 272 * sm((z - 60) / 260);
    if (z < -60) h -= 0.22 * (-60 - z);
    h += 440 * gauss(x, z, 400, -20, 170, 200) + 480 * gauss(x, z, -440, -60, 175, 200) + 380 * gauss(x, z, 640, 250, 150, 150);
    const ax = Math.abs(x);
    if (z < -60) h += 150 * sm((ax - 150) / 230) * sm((-60 - z) / 200);
    if (z > 330) h += 230 * sm((z - 760) / 200);                                   // far side of the valley
    h += 3 * Math.sin(x * 0.05 + z * 0.04) + 2 * Math.sin(x * 0.11 - z * 0.09);
    return h;
  }
  const ter = terrain(scene, [-950, -950, 950, 1000], 12, H, (c, y, st, x, z) => {
    if (z > 300 && y < -235) c.set(0x8fbf68);
    else if (z > 200 && y < -150 && st < 1.2) c.set(0x5f8a49);
    else if (st > 1.15) c.set(0x7a746e);
    else if (st > 0.8) c.set(0xb4bac2);
    else if (z < -60 && Math.abs(x) < 150) c.set(0xe4eef6);
    else c.set(0xf1f5f9);
  });
  const terMat = ter.material;
  const solid = [];   // hidden in the x-ray (blueprint) view

  // horizon ring of far peaks so wide shots never show the edge of the world
  const rR = rng(12);
  for (let n = 0; n < 34; n++) {
    const a = n / 34 * Math.PI * 2 + rR() * 0.1, r = 1250 + rR() * 300, h = 260 + rR() * 380;
    const m = new THREE.Mesh(new THREE.ConeGeometry(220 + rR() * 160, h * 2, 6 + Math.floor(rR() * 3)), kit.mat(rR() > 0.5 ? 0xeef2f6 : 0xdfe5ea, { roughness: 1 }));
    m.position.set(Math.sin(a) * r, -300 + h * 0.5, Math.cos(a) * r); m.rotation.y = rR() * 3; scene.add(m); solid.push(m);
  }

  // ======================= the Sphinx rock fin =======================
  function crag(rFn, y0, y1, seg, hs, seed, snowy = 0.55) {
    const h = y1 - y0, g0 = new THREE.CylinderGeometry(1, 1, h, seg, hs), p = g0.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = clamp((y + h / 2) / h);
      if (Math.hypot(x, z) < 1e-4) continue;
      const a = Math.atan2(z, x);
      const n = 1 + 0.14 * Math.sin(a * 3 + v * 9 + seed) + 0.09 * Math.sin(a * 7 - v * 17 + seed * 2.3) + 0.05 * Math.sin(a * 13 + v * 31);
      const R = rFn(v) * n;
      p.setXYZ(i, Math.cos(a) * R, y + (v > 0.98 ? 0 : 1.6 * Math.sin(a * 5 + seed + v * 11)), Math.sin(a) * R);
    }
    const g = g0.toNonIndexed(), q = g.attributes.position, col = [], c = new THREE.Color();
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
    for (let i = 0; i < q.count; i += 3) {
      A.fromBufferAttribute(q, i); B.fromBufferAttribute(q, i + 1); C.fromBufferAttribute(q, i + 2);
      N.subVectors(C, B).cross(A.clone().sub(B)).normalize();
      const hsh = Math.abs(Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1;
      if (N.y > snowy && A.y < h / 2 - 0.5) c.set(0xeef2f6); else c.set(hsh > 0.7 ? 0x4f4944 : 0x857e76);
      c.multiplyScalar(0.7 + hsh * 0.45);
      for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
    m.castShadow = m.receiveShadow = true; m.position.y = (y0 + y1) / 2; return m;
  }
  const TOP = 108, FX = 1.7, FZ = 0.7;
  const finR = y => 14 + 40 * Math.pow(clamp((TOP - y) / 148), 1.4);
  const fin = crag(v => 14 + 40 * Math.pow(1 - v, 1.4), -40, TOP, 14, 22, 2.1, 0.3);
  fin.scale.set(FX, 1, FZ); scene.add(fin);
  const finMat = fin.material;
  // a few smaller rock teeth along the ridge
  const teeth = [];
  [[-70, -6, 34, 10], [72, 4, 26, 9], [-120, 10, 22, 12], [130, -8, 30, 11]].forEach(([x, z, top, r], n) => {
    const m = crag(v => 3 + r * Math.pow(1 - v, 1.3), -15, top, 8, 6, 3 + n * 1.7); m.position.x = x; m.position.z = z; scene.add(m); teeth.push(m);
  });
  // loose blocks on the bare summit (gone once the lab is built)
  const lumps = new THREE.Group(); scene.add(lumps);
  [[-12, 3, 5], [-4, -3, 4], [6, 2, 6], [14, -2, 4], [0, 4, 3]].forEach(([x, z, r], n) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), kit.mat(n % 2 ? 0x6f6964 : 0x857e76, { roughness: 0.95 })); m.position.set(x, TOP + r * 0.3, z); m.rotation.set(n, n * 2, 0); m.castShadow = true; lumps.add(m); });

  // x-ray (blueprint) wireframes of the terrain, the fin and the rock teeth
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, wireframe: true, transparent: true, opacity: 0.32, depthWrite: false });
  const wireFin = new THREE.MeshBasicMaterial({ color: 0xbfefff, wireframe: true, transparent: true, opacity: 0.5, depthWrite: false });
  const wires = [];
  const wireOf = (m, mt) => { const w = new THREE.Mesh(m.geometry, mt); w.position.copy(m.position); w.scale.copy(m.scale); w.rotation.copy(m.rotation); w.visible = false; scene.add(w); wires.push(w); return w; };
  wireOf(ter, wireMat); const finWire = wireOf(fin, wireFin); teeth.forEach(m => wireOf(m, wireFin));
  const NAVY = new THREE.Color(0x0d1b2e);
  let bpOn = false, dayBg = null; const dayFog = new THREE.Color();
  function blueprint(on) {
    if (on === bpOn) return; bpOn = on;
    if (on) { dayBg = scene.background; dayFog.copy(scene.fog.color); scene.background = NAVY; scene.fog.color.copy(NAVY); scene.fog.near = 300; scene.fog.far = 1500; }
    else { scene.background = dayBg; scene.fog.color.copy(dayFog); scene.fog.near = 520; scene.fog.far = 2300; }
    ter.visible = fin.visible = !on; teeth.forEach(m => (m.visible = !on)); wires.forEach(w => (w.visible = on)); solid.forEach(m => (m.visible = !on));
  }

  // rocks scattered on the snow, crevasse texture on the glacier
  const rocks = [], rRk = rng(41);
  for (let n = 0; n < 1400 && rocks.length < 420; n++) {
    const x = -700 + rRk() * 1400, z = -700 + rRk() * 1100, y = H(x, z);
    if (Math.hypot(x / FX, z / FZ) < 70 || (z < -60 && Math.abs(x) < 70)) continue;
    const s = 2 + rRk() * 7; rocks.push({ p: [x, y + s * 0.2, z], s: [s, s * (0.5 + rRk() * 0.6), s], r: rRk() * 6, c: rRk() > 0.5 ? 0x6f6964 : 0x857e76 });
  }
  const rockMesh = inst(scene, kit.mat(0xffffff, { roughness: 0.95 }), rocks, new THREE.DodecahedronGeometry(0.6, 0));
  const crevBg = [];
  for (let n = 0; n < 90; n++) {
    const x = -140 + rRk() * 280, z = -120 - rRk() * 520;
    if (Math.abs(x) < 60 && z > -420) continue;
    crevBg.push({ p: [x, H(x, z) - 0.25, z], s: [10 + rRk() * 22, 1.2, 1 + rRk()], r: (rRk() - 0.5) * 0.4, c: 0x5d86a8 });
  }
  solid.push(inst(scene, kit.mat(0xffffff, { roughness: 0.6 }), crevBg));

  // ======================= valley town + haze (north) =======================
  const roofGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 0.5); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; })();
  const rT = rng(74), bodies = [], roofs = [], trees = [];
  for (let x = -260; x <= 260; x += 15) for (let z = 420; z <= 700; z += 15) {
    if (Math.abs(z - 520) < 9 || rT() > 0.55) continue;
    const w = 7 + rT() * 4, d = 7 + rT() * 3, h = 5 + rT() * 5, px = x + (rT() - 0.5) * 4, pz = z + (rT() - 0.5) * 4, r = rT() < 0.5 ? 0 : Math.PI / 2, y0 = H(px, pz) - 0.5;
    bodies.push({ p: [px, y0 + h / 2, pz], s: [w, h, d], r, c: [0xf2e6cf, 0xe8d5b0, 0xd9b98c, 0xf5efe4, 0xc99a6b][Math.floor(rT() * 5)] });
    roofs.push({ p: [px, y0 + h, pz], s: [w + 1.6, w * 0.7, d + 1.6], r, c: [0x5a4a42, 0x6b5a50, 0x7a4a3a][Math.floor(rT() * 3)] });
  }
  for (let n = 0; n < 900; n++) {
    const x = -600 + rT() * 1200, z = 230 + rT() * 560, y = H(x, z);
    if (y > -140 || (Math.abs(x) < 280 && z > 410 && z < 710)) continue;
    const s = 0.8 + rT() * 0.6; trees.push({ p: [x, y - 0.5, z], s: [3.6 * s, 10 * s, 3.6 * s], c: [0x3f6b3a, 0x4a7a40, 0x355e33][n % 3] });
  }
  solid.push(inst(scene, kit.mat(0xffffff), bodies), inst(scene, kit.mat(0xffffff), roofs, roofGeo));
  const treeGeo = new THREE.ConeGeometry(0.5, 1, 6); treeGeo.translate(0, 0.5, 0);
  solid.push(inst(scene, kit.mat(0xffffff), trees, treeGeo));
  kit.box(scene, [700, 0.3, 7], 0x55595e, [0, H(0, 520) - 0.4, 520]);
  const vCars = [];
  for (let n = 0; n < 14; n++) vCars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]), x0: n * 50, v: n % 2 ? 11 : -9, z: 520 + (n % 2 ? 1.6 : -1.6) });
  on(t => vCars.forEach(o => { const x = -340 + ((((o.x0 + o.v * t) % 680) + 680) % 680); o.c.position.set(x, H(x, o.z) - 0.4, o.z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; o.c.visible = t < T0(2) + 0.5; }));
  const hazeMat = new THREE.MeshBasicMaterial({ color: 0xd9cdb8, transparent: true, opacity: 0.55, depthWrite: false });
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(1500, 700), hazeMat); haze.rotation.x = -Math.PI / 2; haze.position.set(0, -205, 600); scene.add(haze);
  const puffs = [], rP = rng(3);
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + rP() * 16, 0), hazeMat); m.position.set(-500 + rP() * 1000, -212 + rP() * 10, 330 + rP() * 500); scene.add(m); puffs.push({ m, x0: m.position.x, v: 2 + rP() * 3 }); }
  on(t => { const vis = t < T0(2) + 0.5; haze.visible = vis; puffs.forEach(p => { p.m.visible = vis; p.m.position.x = p.x0 + p.v * t; }); });

  // clouds drifting below the peaks
  const clouds = [], rC = rng(5);
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(12 + rC() * 10, 0), kit.mat(0xffffff, { roughness: 1 })); m.position.set(k * 14 - 35, rC() * 8, rC() * 12); g.add(m); }
    solid.push(g); clouds.push({ g, x0: -800 + rC() * 1600, y: 140 + rC() * 120, z: -300 - rC() * 400 + (n % 2) * 650, v: 4 + rC() * 4 });
  }
  on(t => clouds.forEach(c => { const x = -800 + (((c.x0 + 800) + c.v * t) % 1600); c.g.position.set(x, c.y, c.z); c.g.visible = Math.abs(x) > 160 && !bpOn; }));

  // ======================= naive version: road and trucks on the glacier =======================
  const roadPts = [[-45, -400], [45, -350], [-45, -300], [45, -250], [-45, -200], [45, -150], [0, -95]].map(([x, z]) => [x, H(x, z) + 0.25, z]);
  const road = makePath(roadPts);
  for (let i = 1; i < road.P.length; i++) {
    const A = road.P[i - 1], B = road.P[i], m = kit.box(scene, [A.distanceTo(B) + 6, 0.3, 6], 0x5b5f66, [0, 0, 0], { center: true });
    m.position.copy(A).lerp(B, 0.5); m.lookAt(B); m.rotateY(Math.PI / 2); solid.push(m);
  }
  const trucks = [];
  for (let n = 0; n < 3; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.6, 2.6, 2.5], [0xe86a5c, 0xf2b632, 0x4f8fd6][n], [2.6, 0.5, 0]);
    kit.box(g, [6.5, 0.7, 2.5], 0x3a3f47, [-1.6, 0.5, 0]);
    for (let b = 0; b < 3; b++) kit.box(g, [6.2, 0.35, 0.35], 0xd9b98c, [-1.6, 1.25 + b * 0.36, (b - 1) * 0.6]);
    for (const [dx, dz] of [[2.6, 1.2], [2.6, -1.2], [-3.4, 1.2], [-3.4, -1.2], [-1.2, 1.2], [-1.2, -1.2]]) kit.box(g, [1, 1, 0.4], 0x222222, [dx, 0, dz]);
    trucks.push(g);
  }
  // crevasse that opens across the road in S3
  const CRZ = -228, crev = [];
  for (let k = 0; k < 3; k++) { const m = kit.box(scene, [90, 3, 3.2], 0x28507a, [0, 0, 0], { center: true }); m.position.set(0, H(0, CRZ + k * 7) - 1.2, CRZ + k * 7); m.rotation.y = 0.04 * (k - 1); crev.push(m); }
  const crevIdx = 3, crevS = road.cum[crevIdx] + (road.cum[crevIdx + 1] - road.cum[crevIdx]) * 0.52;

  // ======================= inside the mountain: tunnel, station hall, shaft =======================
  const HALLY = -16, HALLZ = 16;
  // tunnel path from a portal low on the north face to the station hall under the saddle
  let pz = 60; while (H(470, pz) > -175 && pz < 600) pz += 2;
  const tunPts = [[470, -178, pz - 8], [440, -150, 280], [360, -112, 190], [240, -76, 115], [110, -40, 50], [40, HALLY + 2, HALLZ + 1], [-40, HALLY + 2, HALLZ]]
    .map(([x, y, z], i) => [x, i === 0 ? y : Math.min(y, H(x, z) - 16), z]);
  const tunCurve = new THREE.CatmullRomCurve3(tunPts.map(p => V3(...p)));
  const tun = makePath(tunCurve.getPoints(160).map(v => v.toArray()));
  const tunMat = new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff7a1a, emissiveIntensity: 0.9, roughness: 0.6 });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(tunCurve, 220, 5, 8, false), tunMat); scene.add(tube);
  const tubeIdx = tube.geometry.index.count;
  // train
  const train = [];
  for (let n = 0; n < 3; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3, 3.4, 10], 0xc8463a, [0, -1.6, 0], { unique: true });
    kit.box(g, [3.05, 1.0, 9.2], 0xfff2c0, [0, 0, 0], { emissive: 0xffd780, emissiveIntensity: 0.8 });
    train.push(g);
  }
  const trainAt = s => train.forEach((g, n) => { const a = tun.at(s - n * 11), b = tun.at(s - n * 11 + 2); g.position.copy(a); g.lookAt(b); });
  // window stations: march out from the tunnel to the north face and cut a lit opening
  const wins = [0.3, 0.4].map(f => {
    const p = tun.at(tun.L * f); let z = p.z; while (H(p.x, z) > p.y + 3 && z < p.z + 300) z += 0.5;
    const g = new THREE.Group(); g.position.set(p.x, p.y, z - 1.5); scene.add(g);
    const glow = kit.box(g, [22, 6, 3], 0xffe08a, [0, -1.2, 0], { unique: true, emissive: 0xffc040, emissiveIntensity: 0.2 });
    kit.box(g, [3, 6.2, 3.2], 0x5a544e, [-5.5, -1.3, 0.2]); kit.box(g, [3, 6.2, 3.2], 0x5a544e, [5.5, -1.3, 0.2]);
    const gal = kit.box(scene, [4, 4, Math.max(2, z - p.z)], 0xffb060, [p.x, p.y - 2, (z + p.z) / 2], { emissive: 0xff8a20, emissiveIntensity: 0.6 });
    return { g, glow, gal, p, z };
  });
  const blasts = [], rB = rng(9);
  for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.9 })); scene.add(m); blasts.push({ m, w: n % 2, ph: rB() }); }
  const dustPuffs = [];
  for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xcfc7bb, { roughness: 1, transparent: true, opacity: 0.8 })); scene.add(m); dustPuffs.push({ m, w: n % 2, ph: n / 18 }); }
  // station hall
  const hall = new THREE.Group(); hall.position.set(0, HALLY, HALLZ); scene.add(hall);
  const hallMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, side: THREE.DoubleSide, roughness: 0.8 });
  kit.box(hall, [90, 0.6, 14], 0, [0, -3.5, 0], { material: hallMat });
  kit.box(hall, [90, 1, 4], 0xd9d4cb, [0, -3.4, -4.5]);
  for (let x = -40; x <= 40; x += 10) kit.box(hall, [4, 0.3, 1.2], 0xfff3c4, [x, 4.2, -2], { emissive: 0xffe39a, emissiveIntensity: 1 });
  kit.box(hall, [90, 0.4, 14], 0, [0, 4.6, 0], { material: hallMat });
  const hallPeople = kit.crowd(hall, 18, [-36, -6.5, 36, -3], -2.4, 21);
  kit.box(scene, [6, 7, 12], 0xb8c0c6, [0, HALLY - 3.5, 6]);               // gallery from hall to the shaft
  // lift shaft
  const SH0 = HALLY - 2, SH1 = TOP + 4;
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0x9fe6ff, emissive: 0x4fc8ff, emissiveIntensity: 0.7, transparent: true, opacity: 0.75 });
  const shaftGeo = new THREE.CylinderGeometry(3.2, 3.2, 1, 12); shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, shaftMat); shaft.position.y = SH0; scene.add(shaft);
  const drill = new THREE.Group(); scene.add(drill);
  const bit = new THREE.Mesh(new THREE.ConeGeometry(3.6, 6, 8), kit.mat(0x8e959c, { metalness: 0.5, roughness: 0.4 })); bit.position.y = 3; drill.add(bit);
  kit.box(drill, [5, 3, 5], 0xf2b632, [0, -3, 0]);
  const chips = [], rCh = rng(17);
  for (let n = 0; n < 30; n++) { const m = kit.box(scene, [0.9, 0.9, 0.9], 0x7d766f, [0, 0, 0], { center: true }); chips.push({ m, a: rCh() * 6.3, v: 4 + rCh() * 6, ph: rCh() }); }
  const cabin = kit.box(scene, [3.6, 4, 3.6], 0xffd23a, [0, 0, 0], { center: true, emissive: 0xffb000, emissiveIntensity: 0.6 });
  const dimLine = kit.rod(scene, [9, HALLY + 2, 0], [9, TOP, 0], 0.5, 0xff4a2e, { emissive: 0xff2a10, emissiveIntensity: 0.6 });

  // ice veins inside the fin, heat glow, cooling coils
  const veinList = [], rV = rng(31);
  for (let n = 0; n < 600 && veinList.length < 150; n++) {
    const y = -20 + rV() * 120, a = rV() * Math.PI * 2, rr = Math.sqrt(rV()) * 0.75 * finR(y);
    const x = Math.cos(a) * rr * FX, z = Math.sin(a) * rr * FZ;
    if (Math.hypot(x, z) < 5) continue;
    veinList.push({ p: [x, y, z], s: [6 + rV() * 12, 0.9, 0.9 + rV() * 0.8], r: rV() * 6.3, rz: (rV() - 0.5) * 0.9 });
  }
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x3fc8ff, emissiveIntensity: 1.0, roughness: 0.4 });
  const veins = inst(scene, veinMat, veinList, null, false);
  const heatMat = new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, opacity: 0, depthWrite: false });
  const heatGeo = new THREE.CylinderGeometry(1, 1, SH1 - SH0, 16, 1, true); heatGeo.translate(0, (SH1 - SH0) / 2, 0);
  const heat = new THREE.Mesh(heatGeo, heatMat); heat.position.y = SH0; scene.add(heat);
  class Helix extends THREE.Curve { getPoint(u, o = new THREE.Vector3()) { const a = u * Math.PI * 2 * 16; return o.set(Math.cos(a) * 6.5, SH0 + 4 + u * (SH1 - SH0 - 8), Math.sin(a) * 5); } }
  const coil = new THREE.Mesh(new THREE.TubeGeometry(new Helix(), 900, 0.9, 6, false), new THREE.MeshStandardMaterial({ color: 0xeaffff, emissive: 0x9feaff, emissiveIntensity: 1.2 })); scene.add(coil);
  const coilIdx = coil.geometry.index.count;
  const falling = [], rF = rng(23);
  for (let n = 0; n < 14; n++) { const y = 30 + rF() * 60, a = -0.3 + rF() * 2.2; const m = kit.box(scene, [2 + rF() * 2, 1.5 + rF() * 2, 2 + rF() * 2], 0x6f6964, [0, 0, 0], { center: true }); falling.push({ m, p0: V3(Math.cos(a) * finR(y) * FX * 0.98, y, Math.sin(a) * finR(y) * FZ * 0.98 + 1), ph: rF() * 0.8, r: rF() }); }
  const sparkles = [], rSp = rng(77);
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshBasicMaterial({ color: 0xffffff })); const y = rSp() * 105, a = rSp() * 6.3; m.position.set(Math.cos(a) * finR(y) * FX * 1.02, y, Math.sin(a) * finR(y) * FZ * 1.02); scene.add(m); sparkles.push({ m, ph: rSp() }); }

  // ======================= the observatory on the summit =======================
  const obs = new THREE.Group(); obs.position.set(0, TOP, 0); scene.add(obs);
  const parts = [];
  const part = (o, k) => { parts.push({ o, k }); return o; };
  const plinth = new THREE.Group(); obs.add(plinth);
  kit.box(plinth, [40, 4, 15], 0xb9b4aa, [0, -3, 0]);
  kit.box(plinth, [40.4, 0.35, 15.4], 0x9a9590, [0, 0.65, 0]);              // deck
  const rails = new THREE.Group(); obs.add(rails);
  for (let x = -20; x <= 20; x += 1.6) for (const z of [-7.6, 7.6]) kit.box(rails, [0.12, 1.1, 0.12], 0x3a3f47, [x, 1, z]);
  for (let z = -7.6; z <= 7.6; z += 1.6) for (const x of [-20, 20]) kit.box(rails, [0.12, 1.1, 0.12], 0x3a3f47, [x, 1, z]);
  for (const z of [-7.6, 7.6]) kit.box(rails, [40.2, 0.12, 0.12], 0x3a3f47, [0, 2.05, z]);
  for (const x of [-20, 20]) kit.box(rails, [0.12, 0.12, 15.3], 0x3a3f47, [x, 2.05, 0]);
  const floor1 = new THREE.Group(); obs.add(floor1);
  kit.box(floor1, [26, 3.4, 9.5], 0xdfe3e6, [2, 1, 0]);
  kit.box(floor1, [26.1, 1.1, 9.6], 0x3e5d78, [2, 2.1, 0], { roughness: 0.3 });
  const floor2 = new THREE.Group(); obs.add(floor2);
  kit.box(floor2, [21, 3.2, 8.5], 0xd3d8dc, [3, 4.4, 0]);
  const win2 = kit.box(floor2, [21.1, 1.0, 8.6], 0x3e5d78, [3, 5.5, 0], { roughness: 0.3, unique: true, emissive: 0xffd27a, emissiveIntensity: 0 });
  kit.box(floor2, [21.6, 0.4, 9], 0x8e959c, [3, 7.6, 0]);
  const liftHead = kit.box(obs, [4.5, 3, 4.5], 0xc9ced2, [-8, 1, 2.5]);
  part(plinth, 0); part(rails, 0.5); part(floor1, 1.0); part(floor2, 1.6); part(liftHead, 2.1);
  // dome (S17)
  const domeG = new THREE.Group(); domeG.position.set(9, 8, 0); obs.add(domeG);
  kit.box(domeG, [8, 1.6, 8], 0xc9ced2, [0, 0, 0]);
  const domeMesh = new THREE.Mesh(new THREE.SphereGeometry(3.9, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xe4e8ec, { metalness: 0.55, roughness: 0.3 }));
  domeMesh.position.y = 1.6; domeMesh.castShadow = true; domeG.add(domeMesh);
  const slitL = kit.box(domeMesh, [1.0, 0.1, 4.0], 0x1d2a38, [0, 3.82, 0], { center: true }); slitL.rotation.z = 0;
  const slitPiv = new THREE.Group(); domeMesh.add(slitPiv);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI / 2; const m = kit.box(slitPiv, [1.0, 0.2, 1.3], 0x1d2a38, [0, 0, 0], { center: true }); m.position.set(Math.cos(a) * 3.85, Math.sin(a) * 3.85, 0); m.rotation.z = a - Math.PI / 2; }
  slitL.visible = false;
  // intakes on the roof (S18)
  const intakes = new THREE.Group(); intakes.position.set(-4, 8, 0); obs.add(intakes);
  const intakeTops = [];
  for (let k = 0; k < 3; k++) { const x = k * 3 - 3; kit.box(intakes, [0.5, 3.5, 0.5], 0x8e959c, [x, 0, (k % 2 ? 1.5 : -1.5)]); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.4, 0.8, 10), kit.mat(0xf2f4f6)); cup.position.set(x, 3.8, k % 2 ? 1.5 : -1.5); intakes.add(cup); intakeTops.push(cup); }
  kit.box(intakes, [0.25, 7, 0.25], 0x3a3f47, [-6, 0, 2.5]);
  const streaks = [], rSt = rng(51);
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [0.18, 0.18, 2.4], 0xffffff, [0, 0, 0], { center: true, emissive: 0xffffff, emissiveIntensity: 0.5 }); streaks.push({ m, k: n % 3, a: rSt() * 6.3, h: (rSt() - 0.3) * 10, ph: rSt() }); }
  // workers during assembly
  const workers = [];
  for (let n = 0; n < 7; n++) workers.push(kit.person(obs, [0, 1, 0], 1));

  // ======================= Gus, kettle, end =======================
  const DECK = TOP + 0.85;
  const gus = kit.pigeon(scene, 1.15); gus.visible = false;
  const kettle = new THREE.Group(); scene.add(kettle);
  kit.box(kettle, [0.9, 0.35, 0.9], 0x3a3f47, [0, 0, 0]);                                   // camping stove
  const flame = kit.box(kettle, [0.5, 0.18, 0.5], 0xff8a2b, [0, 0.35, 0], { emissive: 0xff6a00, emissiveIntensity: 1.2 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.7, 12), kit.mat(0xd9dde1, { metalness: 0.6, roughness: 0.3 })); pot.position.y = 0.9; kettle.add(pot);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.6, 6), kit.mat(0xd9dde1, { metalness: 0.6 })); spout.position.set(0.5, 1.0, 0); spout.rotation.z = -0.9; kettle.add(spout);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.36, 10), kit.mat(0xe86a5c)); scene.add(cup);
  const steam = [];
  for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: 0xb9cad8, transparent: true, opacity: 0.9 })); scene.add(m); steam.push({ m, ph: n / 12 }); }
  const GUSP = V3(-16.4, DECK, 0.2), KETP = V3(-14.4, DECK, 0.0), CUPP = V3(-15.3, DECK, 1.1);
  kettle.position.copy(KETP); cup.position.copy(CUPP).add(V3(0, 0.18, 0));
  const lukewarm = kit.bubble(scene, 'Lukewarm?', [0, 0, 0], 1.0); lukewarm.name = 'lukewarm';
  const GEND = V3(-15.5, TOP + 2.11, 7.6);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1); next.name = 'next';
  const endPeople = [kit.person(scene, [-6, DECK, 6.2]), kit.person(scene, [-3.5, DECK, 5.8]), kit.person(scene, [12, DECK, 6.4])];

  // ======================= blowing snow around the camera =======================
  const SN = 1100, rS = rng(99), sb = [];
  for (let i = 0; i < SN; i++) sb.push([rS() * 60, rS() * 60, rS() * 60, 0.6 + rS() * 0.8]);
  const snow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.2, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false }), SN);
  snow.frustumCulled = false; snow.castShadow = false; scene.add(snow);
  const wrap = (v, c, C) => c - C / 2 + ((((v - c + C / 2) % C) + C) % C);
  const _o = new THREE.Object3D();
  let snowLevel = 0, snowWind = V3(22, -5, 6);
  function snowUpdate(t, cam) {
    const n = Math.floor(SN * snowLevel); snow.count = n; if (!n) return;
    const wv = snowWind, C = 60;
    for (let i = 0; i < n; i++) {
      const b = sb[i];
      _o.position.set(wrap(b[0] + wv.x * t * b[3], cam.position.x, C), wrap(b[1] + wv.y * t * b[3], cam.position.y, C), wrap(b[2] + wv.z * t * b[3], cam.position.z, C));
      const near = clamp((_o.position.distanceTo(cam.position) - 2) / 3);
      _o.lookAt(_o.position.clone().add(wv)); _o.scale.set(near + 1e-3, near + 1e-3, 2 * b[3] * near + 1e-3); _o.updateMatrix(); snow.setMatrixAt(i, _o.matrix);
    }
    snow.instanceMatrix.needsUpdate = true;
  }

  // ======================= labels (HUD: fixed screen spots in the upper third) =======================
  const hud = [];
  const HUDL = (text, sx, sy, frac, a, b, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; s.name = text; hud.push({ s, sx, sy, frac, a, b }); return s; };
  const RED = { color: '#ff4a2e', stroke: '#ffffff' };
  HUDL('3,571 m', 0, 1.0, 0.14, (wordIn(0, /^three/i) ?? 2.2) + 0.2, T1(0) + 0.1);
  HUDL('NO ROAD', 0, 1.0, 0.13, T0(3) + 1.2, T1(3) + 0.1, RED);
  HUDL('7 KM', 0, 1.0, 0.13, (wordIn(6, /^seven/i) ?? T0(6) + 1.2) - 0.05, T1(6) + 0.1);
  HUDL('16 YEARS', 0, 1.0, 0.13, (wordIn(7, /^sixteen/i) ?? T0(7) + 1.0) - 0.05, T1(7) + 0.1);
  HUDL('3,454 m', 0, 1.0, 0.13, (wordIn(8, /^three/i) ?? T0(8) + 1.2) - 0.05, T0(9));
  HUDL('108 m', 0, 1.0, 0.13, (wordIn(11, /hundred/i) ?? T0(11) + 0.6) - 0.1, T1(11) + 0.1);
  HUDL('25 s', 0, 0.5, 0.12, (wordIn(11, /^twenty/i) ?? T0(11) + 2.2) - 0.05, T1(11) + 0.1);
  HUDL('1937', 0, 1.0, 0.13, (wordIn(12, /^nineteen/i) ?? T0(12) + 3.5) - 0.05, T1(12) + 0.1);
  HUDL('ICE = GLUE', 0, 1.0, 0.1, T0(13) + 1.0, T0(14));
  HUDL('THAW!', 0, 1.0, 0.13, (wordIn(14, /^thaw/i) ?? T0(14) + 2.2) - 0.1, T0(15), RED);
  HUDL('-1 °C', 0, 1.0, 0.13, (wordIn(15, /^minus/i) ?? T0(15) + 1.5) - 0.05, T1(15) + 0.1);
  HUDL('1950', 0, 1.0, 0.13, (wordIn(17, /^nineteen/i) ?? T0(17) + 2.4) - 0.05, T0(18));
  HUDL('DUST + GASES', 0, 1.0, 0.1, T0(18) + 1.2, T1(18) + 0.1);
  HUDL('SPHINX OBSERVATORY', 0, 1.05, 0.085, T0(19) + 0.5, T0(20));
  HUDL('Jungfraujoch · 3,571 m', 0, 0.68, 0.062, T0(19) + 1.0, T0(20));

  // ======================= timeline =======================
  const xrayTer = t => ((inS(t, 5, 6) && t >= T0(5) + 0.45) || inS(t, 8, 11) || inS(t, 13, 15) ? 1 : 0);
  const xrayFin = xrayTer;
  const setGhost = (m, x) => { const tr = x > 0; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - 0.78 * x; m.depthWrite = x < 0.5; };
  on(t => {
    const xt = xrayTer(t), xf = xrayFin(t);
    if (xt < 0.5) { blueprint(false); setGolden(prog(t, T0(19) - 0.2, 1.5)); }
    blueprint(xt > 0.5); rockMesh.visible = xt < 0.05; finWire.position.x = fin.position.x; lumps.visible = t < T0(12) + 0.3 && xf < 0.05;
    const inside = xf > 0.05;
    // tunnel, train, hall
    tube.visible = xt > 0.05 && t < T0(8);
    tube.geometry.setDrawRange(0, t < T0(6) ? Math.floor(tubeIdx * prog(t, T0(5) + 0.5, D(5) - 0.6, ease.inOut) / 3) * 3 : tubeIdx);
    tunMat.emissiveIntensity = 0.9;
    let ts = -100;
    if (inS(t, 6)) ts = lerp(0, tun.L * 0.78, prog(t, T0(6), D(6), ease.linear));
    else if (inS(t, 8, 9)) ts = lerp(tun.L * 0.8, tun.L - 6, prog(t, T0(8), D(8) * 0.85, ease.out));
    train.forEach(g => (g.visible = ts > -50 && xt > 0.05));
    if (ts > -50) trainAt(ts);
    hall.visible = inside && t >= T0(6) && t < T0(13);
    haze.visible = haze.visible && !inside;
    hallPeople.forEach((p, n) => { p.position.x = -36 + ((n * 4.3 + t * (0.8 + (n % 3) * 0.4)) % 72); });
    // windows + blasting (S7)
    const s7 = inS(t, 7);
    wins.forEach((w, i) => { w.glow.material.emissiveIntensity = s7 ? 0.3 + 1.4 * prog(t, T0(7) + 0.4 + i * 0.7, 0.4) : 0.4; w.gal.visible = inside; });
    blasts.forEach((b, n) => {
      const w = wins[b.w], ph = ((t - T0(7)) * 1.3 + b.ph) % 1;
      b.m.visible = s7 && t > T0(7) + 0.3; if (!b.m.visible) return;
      b.m.position.set(w.g.position.x + (n - 5) * 1.2, w.g.position.y - 1, w.g.position.z + 1 + ph * 6);
      b.m.scale.setScalar(0.5 + ph * 3.5); b.m.material.opacity = 0.9 * (1 - ph);
    });
    dustPuffs.forEach((d, n) => {
      const w = wins[d.w], ph = ((t - T0(7)) * 0.7 + d.ph) % 1;
      d.m.visible = s7 && t > T0(7) + 0.3; if (!d.m.visible) return;
      d.m.position.set(w.g.position.x + Math.sin(n * 3.1) * 5, w.g.position.y - 1 - ph * 22, w.g.position.z + 2 + ph * 14);
      d.m.scale.setScalar(1 + ph * 4); d.m.material.opacity = 0.8 * (1 - ph);
    });
    // dimension line (S9)
    dimLine.visible = inS(t, 9); if (dimLine.visible) kit.growRod(dimLine, prog(t, T0(9) + 0.3, 1.6, ease.out));
    // shaft + drill (S10), cabin (S11)
    const bore = prog(t, T0(10) + 0.25, D(10) - 0.3, ease.inOut);
    const shaftLen = t < T0(10) ? 0 : (SH1 - SH0) * (t < T0(11) ? bore : 1);
    shaft.visible = inside && shaftLen > 0.5 && t < T0(16); shaft.scale.y = Math.max(0.01, shaftLen);
    drill.visible = inS(t, 10); drill.position.set(0, SH0 + shaftLen, 0); bit.rotation.y = t * 14;
    chips.forEach((c, n) => {
      c.m.visible = drill.visible; if (!c.m.visible) return;
      const ph = (t * 1.6 + c.ph) % 1;
      c.m.position.set(Math.cos(c.a) * (3 + ph * c.v), drill.position.y + 5 - ph * 9, Math.sin(c.a) * (3 + ph * c.v)); c.m.rotation.set(t * 5 + n, t * 3, 0);
    });
    cabin.visible = inS(t, 11) && inside;
    cabin.position.set(0, lerp(SH0 + 2, SH1 - 3, prog(t, T0(11) + 0.2, D(11) - 0.3, ease.inOut)), 0);
    // building assembly (S12) — exists from S12 on
    const b0 = T0(12) + 0.3;
    parts.forEach(p => { if (t < T0(12)) { p.o.visible = false; return; } const k = prog(t, b0 + p.k * 0.75, 0.55, ease.back); kit.popScale(p.o, k); });
    workers.forEach((w, n) => { w.visible = inS(t, 12); const x = -16 + ((n * 5.5 + t * 2.2) % 32); w.position.set(x, 1, n % 2 ? 6 : -6); });
    // ice veins, heat, coils (S13-S15)
    veins.visible = inS(t, 13, 15);
    const heatK = inS(t, 14) ? prog(t, T0(14) + 0.3, 1.6) : 0;
    const frost = inS(t, 15) ? prog(t, T0(15) + 0.3, D(15) - 0.6) : 0;
    veinMat.emissive.setRGB(lerp(lerp(0.25, 0.9, heatK), 0.6, frost), lerp(lerp(0.78, 0.2, heatK), 0.95, frost), lerp(lerp(1, 0.1, heatK), 1, frost));
    veinMat.color.copy(veinMat.emissive);
    veinMat.emissiveIntensity = inS(t, 13) ? 0.5 + 0.7 * prog(t, T0(13) + 0.2, 1.0) * (1 + 0.25 * Math.sin(t * 8)) : inS(t, 14) ? 1.1 - 0.6 * heatK : 0.6 + 1.0 * frost;
    heat.visible = inS(t, 14, 15); heatMat.opacity = inS(t, 14) ? 0.55 * heatK * (0.85 + 0.15 * Math.sin(t * 10)) : 0.55 * (1 - frost);
    heat.scale.set(lerp(4, 22, heatK) * (inS(t, 15) ? 1 - frost * 0.8 : 1), 1, lerp(4, 22, heatK) * 0.55 * (inS(t, 15) ? 1 - frost * 0.8 : 1));
    coil.visible = inS(t, 15); coil.geometry.setDrawRange(0, Math.floor(coilIdx * prog(t, T0(15) + 0.1, D(15) * 0.75, ease.out) / 3) * 3);
    falling.forEach((f, n) => {
      const tt = t - (T0(14) + 0.8 + f.ph); f.m.visible = inS(t, 14) && tt > -0.8;
      if (!f.m.visible) return;
      const jit = tt < 0 ? Math.sin(t * 40 + n) * 0.3 : 0;
      f.m.position.copy(f.p0).add(V3(jit, tt > 0 ? -9 * tt * tt : 0, tt > 0 ? 3 * tt : 0)); f.m.rotation.set(tt > 0 ? tt * 3 : 0, f.r, tt > 0 ? tt * 2 : 0);
    });
    sparkles.forEach(s => { s.m.visible = inS(t, 15) && frost > s.ph * 0.8; if (s.m.visible) { const k = (t * 2 + s.ph * 5) % 1; s.m.scale.setScalar(0.3 + Math.sin(k * Math.PI) * 1.2); s.m.rotation.y = t * 3; } });
    fin.position.x = inS(t, 14) ? Math.sin(t * 37) * 0.25 * heatK : 0;
    // Gus + kettle (S16)
    const s16 = inS(t, 16), tt16 = t - T0(16);
    kettle.visible = s16; cup.visible = s16;
    const boilAt = T0(16) + 1.0;
    steam.forEach((s, n) => {
      s.m.visible = s16 && t > boilAt; if (!s.m.visible) return;
      const ph = ((t - boilAt) * 1.4 + s.ph) % 1;
      s.m.position.set(KETP.x + 0.75 + ph * 0.9 + Math.sin(n + t * 3) * 0.15, KETP.y + 1.1 + ph * 2.4, KETP.z + Math.cos(n * 2.1) * 0.25);
      s.m.scale.setScalar(0.5 + ph * 1.8); s.m.material.opacity = 0.85 * (1 - ph);
    });
    pot.position.y = 0.9 + (s16 && t > boilAt ? Math.abs(Math.sin(t * 30)) * 0.05 : 0);
    flame.scale.y = 1 + Math.sin(t * 25) * 0.3;
    // end
    let gusOn = false;
    if (s16) {
      gusOn = true;
      const hop = prog(t, T0(16) + 2.0, 0.5);            // hop to the cup
      gus.position.copy(GUSP).lerp(CUPP.clone().add(V3(-0.9, 0, -0.1)), hop); gus.position.y = DECK + Math.sin(hop * Math.PI) * 0.5;
      const sip = prog(t, T0(16) + 2.6, 0.3) * (1 - prog(t, T0(16) + 3.1, 0.3));
      gus.rotation.set(0, lerp(-0.9, -0.6, hop), -0.3 * sip);
      const shiver = t > T0(16) + 3.2 ? Math.sin(t * 60) * 0.06 : 0;
      gus.position.x += shiver;
      gus.userData.flap(t, (tt16 > 3.3 && tt16 < 3.8) || (tt16 > 0 && tt16 < 0.2));
    } else if (t >= T0(20) - 0.05) {
      gusOn = true;
      gus.position.copy(GEND); gus.rotation.set(0, -0.55 + Math.sin(t * 1.5) * 0.08, 0);
      const bob = (t * 1.7) % 1; gus.position.y = GEND.y + (bob < 0.15 ? Math.sin(bob / 0.15 * Math.PI) * 0.12 : 0);
      gus.userData.flap(t, false);
    }
    gus.visible = gusOn;
    endPeople.forEach((p, n) => (p.visible = t >= T0(16)));
    // dome (S17) — drops in, slit opens; intakes and air streams (S18)
    domeG.visible = t >= T0(17) + 0.2;
    const drop = prog(t, T0(17) + 0.2, 1.0, ease.out);
    domeG.position.y = 8 + (1 - drop) * 30;
    slitPiv.rotation.y = prog(t, T0(17) + 1.6, 1.0) * 0.0;
    slitPiv.visible = t >= T0(17) + 1.5;
    domeMesh.rotation.y = t >= T0(17) + 1.6 ? (t - T0(17) - 1.6) * 0.5 : 0;
    intakes.visible = t >= T0(18) || t >= T0(19);
    if (t >= T0(18) && t < T0(19)) intakes.scale.y = Math.max(0.01, prog(t, T0(18) + 0.1, 0.5, ease.back)); else intakes.scale.y = 1;
    streaks.forEach((s, n) => {
      s.m.visible = inS(t, 18) && t > T0(18) + 0.5; if (!s.m.visible) return;
      const ph = ((t - T0(18)) * 0.9 + s.ph) % 1, tp = intakeTops[s.k].getWorldPosition(V3(0, 0, 0));
      const r = (1 - ph) * 22 + 0.5, a = s.a + ph * 1.5;
      s.m.position.set(tp.x + Math.cos(a) * r, tp.y + s.h * (1 - ph) + 0.3, tp.z + Math.sin(a) * r);
      s.m.lookAt(tp); s.m.scale.setScalar(0.4 + 0.8 * (1 - ph));
    });
    win2.material.emissiveIntensity = t >= T0(18) + 1.5 ? 0.9 : 0;
    // truck convoy (S2-S3)
    const tOn = inS(t, 2, 3);
    trucks.forEach((g, n) => {
      g.visible = tOn; if (!tOn) return;
      let s = (t - T0(2)) * 7 + crevS - 34 - n * 16;
      const lead = n === 0;
      if (lead) s = Math.min(s, crevS + 2);
      else s = Math.min(s, crevS - 10 - (n - 1) * 12);
      const p = road.at(s), q = road.at(s + 2);
      g.position.copy(p); g.lookAt(q); g.rotateY(-Math.PI / 2); g.position.y += 0.2;
      if (lead && inS(t, 3)) {
        const f = prog(t, T0(3) + 0.6, 1.2, ease.in), back = prog(t, T0(3) + 1.6, 1.4, ease.inOut);
        g.rotateZ(-0.45 * f); g.position.y -= 1.6 * f; g.position.addScaledVector(q.clone().sub(p).normalize(), -5 * back);
      }
    });
    crev.forEach((m, k) => { m.visible = inS(t, 3); m.scale.z = Math.max(0.01, prog(t, T0(3) + 0.3 + k * 0.15, 0.6, ease.out)); });
    // snow
    snowLevel = inside ? 0 : t < T0(1) ? 1 : inS(t, 1) ? 0 : inS(t, 16) ? 0.3 : t >= T0(20) ? 0.75 : t >= T0(19) ? 0.35 : 0.55;
    snowWind = t < T0(1) ? V3(26, -14, 8) : V3(18, -4, 6);
  });

  // ======================= camera =======================
  const dir = withFollow(new Director(camera));
  // S0 hook: rise fast up the south face of the fin through blowing snow to the bare summit
  dir.follow(0, (t, u) => {
    const k = 0.55 * u + 0.45 * sm(u), y = lerp(4, 150, k), a = lerp(1.05, 1.5, k);
    const rr = finR(Math.min(y, TOP)) * FZ * 1.45 + 6 + 70 * sm((u - 0.45) / 0.55);
    const pos = V3(Math.cos(a) * rr * 1.6, y, Math.sin(a) * rr);
    const look = V3(0, lerp(y + 14, TOP + 2, sm((u - 0.3) / 0.5)), 0);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S1 valley: up from the town through the haze into clean air
  dir.add({ t0: T0(1), from: { pos: [40, -258, 640], look: [0, -150, 380] }, to: { pos: [10, -150, 470], look: [0, 60, 0] }, ease: ease.linear, push: 0, drift: 0.25 });
  // S2 trucks climb the glacier road
  const lt = road.at(crevS - 40);
  dir.follow(T0(2), (t, u) => {
    const p = trucks[0].position, q = trucks[2].position;
    const a = lerp(-0.9, 0.5, u), d = lerp(30, 17, u), c = p.clone().lerp(q, 0.35);
    return { pos: [c.x + Math.sin(a) * d, c.y + lerp(12, 6, u), c.z - Math.cos(a) * d], look: [c.x, c.y + 1.5, c.z] };
  });
  // S3 crevasse opens, truck slides back
  const cp = road.at(crevS);
  dir.add({ t0: T0(3), from: { pos: [cp.x - 26, cp.y + 10, cp.z + 26], look: [cp.x, cp.y + 1, cp.z - 3] }, to: { pos: [cp.x - 15, cp.y + 6, cp.z + 15], look: [cp.x, cp.y, cp.z - 4] }, push: 0.04, drift: 0.35 });
  // S4 orbit the bare fin
  dir.add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 72, radius2: 52, height: 112, height2: 92, a0: 0.2, a1: 1.6, lookY: 82 }, push: 0, drift: 0 });
  // S5 the mountain turns see-through, the tunnel line draws itself
  dir.add({ t0: T0(5), from: { pos: [720, 170, 640], look: [230, -70, 160] }, to: { pos: [600, 110, 520], look: [200, -60, 130] }, push: 0.05, drift: 0.2 });
  // S6 follow the train inside the ghost mountain
  dir.follow(T0(6), (t, u) => {
    const s = lerp(0, tun.L * 0.78, prog(t, T0(6), D(6), ease.linear)), p = tun.at(s), q = tun.at(s + 30);
    const side = q.clone().sub(p).normalize().cross(V3(0, 1, 0)).normalize();
    const pos = p.clone().addScaledVector(side, -lerp(34, 26, u)).add(V3(0, lerp(16, 10, u), 0)).addScaledVector(q.clone().sub(p).normalize(), -18);
    return { pos: pos.toArray(), look: q.toArray() };
  });
  // S7 the window stations on the north face
  const w0 = wins[0].g.position, w1 = wins[1].g.position, wm = w0.clone().lerp(w1, 0.5);
  dir.add({ t0: T0(7), from: { pos: [wm.x + 40, wm.y + 10, wm.z + 95], look: [wm.x, wm.y - 2, wm.z] }, to: { pos: [wm.x + 8, wm.y + 2, wm.z + 62], look: [wm.x - 4, wm.y - 3, wm.z] }, push: 0.06, drift: 0.25 });
  // S8-S9 train pulls into the station hall, then the camera climbs to look up at the out-of-reach summit
  dir.follow(T0(8), (t) => {
    const k1 = clamp((t - T0(8)) / D(8)), k2 = sm((t - T0(9)) / (T0(10) - T0(9)));
    const A = V3(lerp(70, -5, k1), HALLY + lerp(9, 3, k1), HALLZ + lerp(26, 14, k1)), LA = V3(lerp(20, -30, k1), HALLY + 0.5, HALLZ);
    const B = V3(-62, 70, 70), LB = V3(0, 86, 0);
    const kk = t < T0(9) ? 0 : 0.25 * clamp((t - T0(9)) / (T0(10) - T0(9))) + 0.75 * k2;
    return { pos: A.lerp(B, kk).toArray(), look: LA.lerp(LB, kk).toArray() };
  });
  // S10-S11 drill bores up; then the cabin rushes up toward the camera
  dir.follow(T0(10), (t) => {
    const k = clamp((t - T0(10)) / D(10)), yb = SH0 + (SH1 - SH0) * prog(t, T0(10) + 0.25, D(10) - 0.3, ease.inOut);
    if (t < T0(11)) return { pos: [lerp(30, 17, k), yb + 6, lerp(-34, -21, k)], look: [0, yb + 2, 0] };
    const u = clamp((t - T0(11)) / (T0(12) - T0(11))), cy = cabin.position.y, a = lerp(-0.9, 0.6, u);
    return { pos: [Math.sin(a) * 20, cy + 4 - 3 * u, -Math.cos(a) * 20], look: [0, cy + 2, 0] };
  });
  // S12 the lab assembles on the summit
  dir.add({ t0: T0(12), orbit: { center: [0, TOP, 0], radius: 46, radius2: 34, height: 18, height2: 9, a0: 1.0, a1: 0.1, lookY: 3 }, push: 0, drift: 0 });
  // S13-S14 x-ray fin: ice veins, then heat
  dir.add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 88, radius2: 66, height: 70, height2: 48, a0: -0.2, a1: 1.3, lookY: 48 }, push: 0, drift: 0 });
  // S15 cooling coils climb the shaft
  dir.follow(T0(15), (t, u) => {
    const y = lerp(10, 92, ease.cruise(u)), a = lerp(1.15, 1.55, u);
    return { pos: [Math.cos(a) * 75, y + 10, Math.sin(a) * 62], look: [0, y + 4, 0] };
  });
  // S16 Gus and the kettle
  dir.follow(T0(16), (t, u) => {
    const a = lerp(0.35, -0.05, u), d = lerp(6.0, 4.4, u), c = V3(-15.4, DECK + 0.9, 0.4);
    return { pos: [c.x + Math.sin(a) * d, c.y + lerp(1.4, 0.9, u), c.z + Math.cos(a) * d], look: [c.x, c.y + 0.3, c.z] };
  });
  // S17-S18 dome lands, intakes start sampling
  dir.add({ t0: T0(17), orbit: { center: [2, TOP + 8, 0], radius: 34, radius2: 24, height: 14, height2: 7, a0: 0.9, a1: -0.2, lookY: 1 }, push: 0, drift: 0 });
  // S19 golden reveal
  dir.add({ t0: T0(19), orbit: { center: [0, TOP - 20, 0], radius: 150, radius2: 78, height: 55, height2: 36, a0: 1.25, a1: 0.55, lookY: 30 }, push: 0, drift: 0 });
  // S20 push toward Gus on the terrace
  const gOut = V3(0.25, 0, 1).normalize();
  dir.follow(T0(20), (t, u) => {
    const d = lerp(13.8, 11.6, u), a = 0.7 * (u - 0.5);
    const out = gOut.clone().applyAxisAngle(V3(0, 1, 0), a);
    const gc = GEND.clone().add(V3(0, 0.75, 0));
    const pos = gc.clone().addScaledVector(out, d).add(V3(0, 0.6, 0));
    const look = gc.clone().add(V3(0, 0.3 * d, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([wordIn(0, /^three/i), T0(3) + 1.2, T0(5) + 0.3, wordIn(6, /^seven/i), wordIn(7, /^sixteen/i), wordIn(8, /^three/i), T0(10) + 0.2, wordIn(11, /hundred/i), wordIn(12, /^nineteen/i), wordIn(14, /^thaw/i), wordIn(15, /^minus/i), T0(16) + 3.1, wordIn(17, /^nineteen/i), T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // post: snow, sun follows the camera, HUD overlays, bubbles
  const fwd = new THREE.Vector3(), _h = new THREE.Vector3();
  dir.post.push((t, cam) => {
    snowUpdate(t, cam);
    cam.getWorldDirection(fwd);
    const tg = cam.position.clone().addScaledVector(fwd, Math.min(160, 60 + cam.position.distanceTo(V3(0, TOP, 0)) * 0.4)), g = prog(t, T0(19) - 0.2, 1.5);
    sun.target.position.copy(tg); sun.position.copy(tg).add(V3(150 + 80 * g, 260 - 150 * g, 170));
    hud.forEach(h => placeHud(h.s, cam, h.sx, h.sy, h.frac, t >= h.a && t < h.b ? prog(t, h.a, 0.4, ease.back) : 0));
    if (inS(t, 16) && t > T0(16) + 3.0) {
      _h.set(0.7 * 1.15, 1.3 * 1.15, 0).applyEuler(gus.rotation).add(gus.position).project(cam);
      placeHud(lukewarm, cam, _h.x * 0.5625 + 0.06, Math.max(_h.y + 0.05, 0.25), 0.3, prog(t, T0(16) + 3.0, 0.4, ease.back));
    } else lukewarm.visible = false;
    if (t >= T0(20) + 0.35) {
      _h.set(0.75 * 1.15, 1.2 * 1.15, 0).applyEuler(gus.rotation).add(gus.position).project(cam);
      placeHud(next, cam, _h.x * 0.5625 + 0.07, Math.min(_h.y - 0.03, -0.27), 0.12, prog(t, T0(20) + 0.35, 0.4, ease.back));
    } else next.visible = false;
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------- self checks (logged to stderr) ----------
  const update = t => updaters.forEach(f => f(t));
  console.error(`sphinx: tunnel ${tun.L.toFixed(0)} u, portal z ${pz}, windows at z ${wins.map(w => w.z.toFixed(0)).join('/')}`);
  if (DEBUG) {
    const ASPECT = 9 / 16, realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / ASPECT));
    const bad = [];
    for (let t = 0; t < END; t += 0.1) {
      update(t); dir.apply(t); const p = camera.position;
      if (xrayTer(t) < 0.5 && p.y < H(p.x, p.z) + 2) bad.push(`terrain@${t.toFixed(1)}`);
      if (xrayFin(t) < 0.5 && p.y < TOP && Math.hypot(p.x / FX, p.z / FZ) < finR(p.y) * 1.2) bad.push(`fin@${t.toFixed(1)}`);
      if (t > T0(20)) {
        const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        gus.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(gus); const c = [];
        for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) c.push(V3(x, y, z).project(camera));
        const w = (Math.max(...c.map(v => v.x)) - Math.min(...c.map(v => v.x))) / 2, yt = (1 - Math.max(...c.map(v => v.y))) / 2, yb = (1 - Math.min(...c.map(v => v.y))) / 2;
        if (Math.abs(t - T0(20) - 0.1) < 0.05 || t + 0.1 >= END) console.error(`GUS t=${t.toFixed(1)} width ${(w * 100).toFixed(1)}% y ${(yt * 100).toFixed(0)}-${(yb * 100).toFixed(0)}% centre ${((yt + yb) * 50).toFixed(0)}%`);
        camera.fov = lf; camera.updateProjectionMatrix();
      }
    }
    console.error(bad.length ? `CLIPCHECK ${bad.length}: ${bad.slice(0, 40).join(' ')}` : 'CLIPCHECK ok');
    checkLabels(scene, camera, update, dir, 0, END, 0.2);
    const occ = []; scene.traverse(o => o.isMesh && o !== snow && !o.isInstancedMesh && occ.push(o));
    update(T0(16) + 2); dir.apply(T0(16) + 2); scene.updateMatrixWorld(true);
    console.error('GUS clear S16', kit.isClear(occ.filter(o => !gus.getObjectById(o.id)), camera.position.toArray(), gus.position.clone().add(V3(0, 0.6, 0)).toArray(), 1));
  }

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.6, type: 'thud' }, { t: T0(10) + 0.3, type: 'thud' }, { t: T1(12) - 0.6, type: 'thud' }, { t: T0(16) + 1.0, type: 'ding' }, { t: T0(17) + 1.2, type: 'thud' }, { t: T0(19) + 0.5, type: 'ding' }, { t: T0(20) + 0.35, type: 'pop' });
  return { director: dir, update, sfx };
}
