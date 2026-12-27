// Chankillo — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout (metres): x = east, north = -z. Tower row on a ridge crest along x = 0; western observing point O
// at x = -155.5 looking east (north = left); eastern observing point E at x = +155.5. Sun is drawn at infinity.
import { withPost, pin, screenX, inst, rockGeo, terrain, liveLabel, glowTex } from './lib.js';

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
  const at = (re, after = 0, fb) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb ?? after + 1;
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const V3 = (a) => new THREE.Vector3(...a);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });

  // ---------------- layout constants ----------------
  const OX = -155.5, EX = 155.5, EYE = 1.6;
  const NT = 13, TW = 5.9, GAP = 5.0, PITCH = TW + GAP, TD = 9;          // towers: width N-S, gap, depth E-W
  const tz = i => (i - 6) * PITCH;
  const FX = -430, FZ = -300;                                              // fortified hilltop
  const FAx = -60, FAz = -360;                                             // farmer's dune (natural horizon beat)
  const HILLS = [[170, -330, 42, 45, 55], [330, -385, 60, 70, 90], [470, -250, 66, 90, 80], [430, -520, 62, 80, 90], [620, -90, 66, 110, 120],
    [560, 130, 62, 100, 100], [640, 330, 75, 100, 120], [250, -620, 50, 90, 70], [-250, -700, 70, 140, 90]];

  // ---------------- terrain ----------------
  function H(x, z) {
    const ridgeK = Math.exp(-x * x / (2 * 16 * 16)) * (1 - sm(110, 200, Math.abs(z)));
    let n = 0.9 * Math.sin(x * 0.045 + 1.3) * Math.sin(z * 0.038 + 0.4) + 0.55 * Math.sin(x * 0.11 + z * 0.07 + 2) + 0.35 * Math.sin(x * 0.23 - z * 0.19);
    n *= sm(22, 55, Math.hypot(x - (OX - 22), z + 14)) * sm(10, 35, Math.hypot(x - EX, z)) * (1 - 0.75 * ridgeK);
    let hills = 0; for (const [hx, hz, hh, sx, sz] of HILLS) hills = Math.max(hills, hh * Math.exp(-((x - hx) ** 2 / (2 * sx * sx) + (z - hz) ** 2 / (2 * sz * sz))));
    const fort = 34 * Math.exp(-Math.pow(Math.hypot(x - FX, z - FZ) / 95, 4));
    const dune = 4 * Math.exp(-((x - FAx) ** 2 + (z - FAz) ** 2) / (2 * 16 * 16));
    const valley = -3 * Math.exp(-((z + 505) ** 2) / (2 * 22 * 22));
    return n + 26 * ridgeK + hills + fort + dune + valley;
  }
  const crest = z => H(0, z);
  const g = (x, z, dy) => [x, H(x, z) + dy, z];
  const terrCol = (x, z, y, slope, c) => {
    const n = Math.sin(x * 0.7 + z * 0.3) * 0.5 + Math.sin(x * 0.17 - z * 0.41) * 0.5;
    c.setHex(0xe0c79c).lerp(new THREE.Color(0xc9a776), clamp(slope * 3.2 + n * 0.18 + 0.15));
    if (y > 28) c.lerp(new THREE.Color(0xb89878), clamp((y - 28) / 40) * 0.6);
    const val = Math.exp(-((z + 470) ** 2) / (2 * 45 * 45));
    if (val > 0.05) c.lerp(new THREE.Color(0x9bb36a), val * 0.7);
  };
  // inner detailed patch + coarse outer ground (sunk under the patch so it never pokes through)
  const IN = { x0: -540, x1: 220, z0: -470, z1: 150 };
  const inside = (x, z, m = 0) => x > IN.x0 + m && x < IN.x1 - m && z > IN.z0 + m && z < IN.z1 - m;
  {
    const geo = new THREE.PlaneGeometry(IN.x1 - IN.x0, IN.z1 - IN.z0, 190, 155); geo.rotateX(-Math.PI / 2); geo.translate((IN.x0 + IN.x1) / 2, 0, (IN.z0 + IN.z1) / 2);
    const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
    const ng = geo.toNonIndexed(); ng.computeVertexNormals();
    const q = ng.attributes.position, nn = ng.attributes.normal, cols = new Float32Array(q.count * 3), c = new THREE.Color();
    for (let f = 0; f < q.count; f += 3) {
      const x = (q.getX(f) + q.getX(f + 1) + q.getX(f + 2)) / 3, z = (q.getZ(f) + q.getZ(f + 1) + q.getZ(f + 2)) / 3, y = (q.getY(f) + q.getY(f + 1) + q.getY(f + 2)) / 3;
      terrCol(x, z, y, 1 - nn.getY(f), c); for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (f + k) * 3);
    }
    ng.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); m.receiveShadow = true; scene.add(m);
  }
  terrain(scene, 2600, 110, (x, z) => H(x, z) - (inside(x, z, -30) ? 6 : 0), terrCol);
  kit.water(scene, [900, 22], [-100, -2.2, -505]);                         // Casma river

  // ---------------- valley fields + farmers ----------------
  const fieldMat = [M(0x86b25a), M(0x9cc26a), M(0x739e4c), M(0xb7c56e)];
  const rF = rng(41), fieldWorkers = [];
  for (let fx = -40; fx < 170; fx += 26) for (let fz = -470; fz > -560; fz -= 24) {
    if (rF() < 0.15) continue;
    const y = H(fx + 11, fz - 10);
    const pl = kit.box(scene, [22, 0.25, 20], 0, [fx + 11, y - 0.05, fz - 10], { material: fieldMat[Math.floor(rF() * 4)] });
    for (let r = 0; r < 5; r++) kit.box(scene, [20, 0.45, 0.9], 0, [fx + 11, y + 0.1, fz - 18 + r * 4], { material: fieldMat[2] });
    if (rF() < 0.5) fieldWorkers.push(kit.person(scene, [fx + 4 + rF() * 14, y + 0.2, fz - 4 - rF() * 12]));
  }
  on(t => fieldWorkers.forEach((p, n) => { p.rotation.x = 0.35 + Math.sin(t * 4 + n) * 0.25; }));
  const farmer = kit.person(scene, g(FAx, FAz, 0), 1.05);
  const hoe = kit.rod(farmer, [0.35, 0.1, 0.2], [0.55, 1.6, 0.25], 0.04, 0x7a5a3a);
  const farmerB = kit.person(scene, g(FAx + 7, FAz + 9, 0), 0.9);

  // ---------------- rocks (placed after the camera path is known; see bottom) ----------------
  const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true });
  const rR = rng(7), rockList = [], pebList = [];
  const rockCols = [0xa88f70, 0x947b5f, 0xb9a07c, 0x86705a, 0xc2ab88];
  const addRocks = (n, x0, z0, x1, z1, smin, smax, list) => { for (let i = 0; i < n; i++) { const x = x0 + rR() * (x1 - x0), z = z0 + rR() * (z1 - z0), s = smin + Math.pow(rR(), 2.2) * (smax - smin); list.push({ p: [x, H(x, z) - 0.15 * s, z], s: [s * (0.8 + rR() * 0.6), s, s * (0.8 + rR() * 0.6)], r: rR() * 6, c: rockCols[Math.floor(rR() * 5)] }); } };

  // ---------------- tower row ----------------
  const towerMat = M(0xc4a982), courseMat = M(0xa98e69), stairMat = M(0xd8c29c), capMat = M(0xa88d68);
  const HT = [4.6, 5.0, 5.4, 5.8, 5.6, 5.2, 5.6, 6.0, 5.6, 5.2, 4.8, 4.4, 4.0];
  const towers = [], topY = [];
  for (let i = 0; i < NT; i++) {
    const z = tz(i), base = Math.min(crest(z - TW / 2), crest(z + TW / 2), crest(z)) - 1.5, top = crest(z) + HT[i];
    topY.push(top);
    const grp = new THREE.Group(); grp.position.set(0, base, z); scene.add(grp);
    const h = top - base;
    kit.box(grp, [TD, h, TW], 0, [0, 0, 0], { material: towerMat });
    kit.box(grp, [TD + 0.3, 0.35, TW + 0.3], 0, [0, h - 0.2, 0], { material: capMat });
    const strips = [];
    for (let y = 1.5; y < h - 0.6; y += 1.3) {
      for (const sx of [-1, 1]) strips.push({ p: [sx * (TD / 2 + 0.02), y, 0], s: [0.06, 0.07, TW - 0.1] });
      for (const sz of [-1, 1]) strips.push({ p: [0, y, sz * (TW / 2 + 0.02)], s: [TD - 0.1, 0.07, 0.06] });
    }
    inst(grp, courseMat, strips, null, false);
    const steps = [];
    for (const sz of [-1, 1]) for (let j = 0; j < 8; j++) { const sh = 1.6 + (h - 1.6) * (j + 1) / 8; steps.push({ p: [-3.6 + j * 0.95, sh / 2, sz * (TW / 2 + 0.1)], s: [0.95, sh, 0.5] }); }
    inst(grp, stairMat, steps);
    grp.userData = { base, h };
    towers.push(grp);
  }
  const towerBoxes = towers.map((t, i) => new THREE.Box3(new THREE.Vector3(-TD / 2 - 0.5, t.userData.base, tz(i) - TW / 2 - 0.7), new THREE.Vector3(TD / 2 + 0.5, topY[i] + 0.4, tz(i) + TW / 2 + 0.7)));
  const towerMeshes = []; towers.forEach(t => t.traverse(o => o.isMesh && towerMeshes.push(o)));

  // gap glow panels + dimension line
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const gapGlows = [];
  for (let i = 0; i < NT - 1; i++) {
    const zc = (tz(i) + tz(i + 1)) / 2, y0 = crest(zc) - 0.2, y1 = Math.min(topY[i], topY[i + 1]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(GAP - 0.3, y1 - y0), glowMat); m.rotation.y = Math.PI / 2; m.position.set(-TD / 2 + 0.2, (y0 + y1) / 2, zc); m.visible = false; scene.add(m); gapGlows.push(m);
  }
  const DG = 10, DZ = tz(DG) + PITCH / 2, dimY = crest(DZ) + 1.4;
  const dimMat = M(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const dim = new THREE.Group(); scene.add(dim);
  kit.rod(dim, [-TD / 2 - 0.6, dimY, TW / 2 + 0.25], [-TD / 2 - 0.6, dimY, PITCH - TW / 2 - 0.25], 0.12, 0, { material: dimMat });
  for (const zz of [TW / 2 + 0.25, PITCH - TW / 2 - 0.25]) kit.box(dim, [0.25, 1.4, 0.25], 0, [-TD / 2 - 0.6, dimY - 0.7, zz], { material: dimMat });
  dim.position.z = tz(DG); dim.visible = false;

  // ---------------- observation building (west point) + corridor ----------------
  const adobe = M(0xd6be96), adobeTop = M(0xb79c74), floorMat = M(0xe9dcc0);
  const obs = new THREE.Group(); scene.add(obs);
  const wall = (x0, z0, x1, z1, h = 2.6, th = 0.6) => {
    const L = Math.hypot(x1 - x0, z1 - z0), m = kit.box(obs, [L + th, h, th], 0, [(x0 + x1) / 2, 0, (z0 + z1) / 2], { material: adobe });
    m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    const c = kit.box(obs, [L + th + 0.1, 0.18, th + 0.12], 0, [(x0 + x1) / 2, h, (z0 + z1) / 2], { material: adobeTop }); c.rotation.y = m.rotation.y;
  };
  const XW = -197, XE = -157;
  kit.box(obs, [XE - XW, 0.12, 34], 0, [(XW + XE) / 2, -0.06, -15], { material: floorMat });
  wall(XW, 1.8, XE, 1.8);                                    // corridor south wall (40 m)
  wall(XW + 1.6, -1.8, XE, -1.8);                            // corridor north wall = building south wall (restricted door at west end)
  wall(XE, 1.8, XE, 0.8); wall(XE, -0.8, XE, -1.8);          // east end: the doorless opening facing the towers
  wall(XW, -31.8, XE + 4, -31.8); wall(XW, -31.8, XW, -1.8); wall(XE + 4, -31.8, XE + 4, -1.8);
  wall(XW, -12, XW + 18, -12, 2.0); wall(XW + 24, -20, XW + 24, -8, 2.0); wall(XW + 10, -25, XW + 30, -25, 2.0);
  kit.box(obs, [10, 0.8, 8], 0, [XW + 26, 0, -27], { material: adobeTop });
  const obsPeople = [kit.person(obs, [XW + 8, 0, -6]), kit.person(obs, [XW + 14, 0, -20]), kit.person(obs, [XW + 27, 0.8, -27])];
  obs.position.y = 0; obs.visible = false;
  const walker = kit.person(scene, [0, 0, 0]); walker.visible = false;
  const watcher = kit.person(scene, [XE + 2.2, 0, 1.6]); watcher.visible = false;

  // ---------------- eastern platform ----------------
  const east = new THREE.Group(); east.position.set(EX, H(EX, 0), 0); scene.add(east);
  kit.box(east, [11, 1.2, 11], 0, [0, -0.2, 0], { material: adobe });
  kit.box(east, [11.3, 0.2, 11.3], 0, [0, 1.0, 0], { material: adobeTop });
  for (let j = 0; j < 4; j++) kit.box(east, [1.2, 0.3 * (j + 1), 3], 0, [5.5 + 1.2 * (4 - j) - 0.6, 0, 0], { material: adobe });
  const eastPeople = [kit.person(east, [-2.5, 1.1, 1.5]), kit.person(east, [-3, 1.1, -2.2]), kit.person(east, [1, 1.1, 3.5])];
  east.visible = false;

  // ---------------- fortified hilltop: three concentric walls ----------------
  const fort = new THREE.Group(); fort.position.set(FX, H(FX, FZ) - 0.5, FZ); scene.add(fort);
  const fortMat = M(0xc9ad84), fortTop = M(0xa38663);
  const rings = [];
  [[62, 44, 8.5, 3.6, 5], [48, 33, 7.5, 3.0, 4], [34, 22, 6.5, 2.4, 4]].forEach(([a, b, h, th, gates], k) => {
    const ring = new THREE.Group(); fort.add(ring); const N = 64, segs = [], caps = [];
    for (let s = 0; s < N; s++) {
      if ((s + k * 3) % Math.round(N / gates) === 0) continue;            // gateways
      const a0 = s / N * Math.PI * 2, a1 = (s + 1) / N * Math.PI * 2;
      const p0 = [a * Math.cos(a0), b * Math.sin(a0)], p1 = [a * Math.cos(a1), b * Math.sin(a1)];
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + 0.4, mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2, ry = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      const y0 = H(FX + mx, FZ + mz) - fort.position.y - 0.8;
      segs.push({ p: [mx, y0 + (h + 0.8) / 2, mz], s: [L, h + 0.8, th], r: ry });
      caps.push({ p: [mx, y0 + h + 0.9, mz], s: [L, 0.3, th + 0.3], r: ry });
      if (s % 4 === 0) segs.push({ p: [mx * 1.04, y0 + (h + 0.4) / 2, mz * 1.04], s: [1.4, h + 0.4, th + 1.6], r: ry });
    }
    inst(ring, fortMat, segs); inst(ring, fortTop, caps);
    ring.visible = false; rings.push(ring);
  });
  const keep = (x, z, r) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 6, 20, 1, true), fortMat); c.position.set(x, 3, z); c.castShadow = c.receiveShadow = true; c.material.side = THREE.DoubleSide; fort.add(c);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.6, 6, 24), fortTop); rim.rotation.x = Math.PI / 2; rim.position.set(x, 6, z); fort.add(rim); return c; };
  const inner2 = new THREE.Group(); fort.add(inner2);
  keep(-10, -2, 8); keep(11, 3, 7);
  kit.box(fort, [16, 3.5, 10], 0, [0, 0, 14], { material: fortMat });
  for (let k = 0; k < 5; k++) kit.box(fort, [1, 3.5, 1], 0, [-6 + k * 3, 0, 8.5], { material: fortTop });
  const fortPeople = []; for (let k = 0; k < 8; k++) fortPeople.push(kit.person(fort, [-20 + k * 6, H(FX - 20 + k * 6, FZ - 38) - fort.position.y, -38 + (k % 2) * 3]));
  fort.visible = false;

  // ---------------- modern context: dirt road, cars, visitors (finale) ----------------
  const roadMat = M(0xbfa682);
  for (let z = -190; z < 280; z += 8) { const x = -78 + Math.sin(z * 0.01) * 6; const b = kit.box(scene, [6, 0.3, 8.4], 0, [x, H(x, z) - 0.1, z], { material: roadMat }); b.castShadow = false; }
  const cars = [0, 1, 2].map(n => ({ g: kit.car(scene, [0, 0, 0], P.cars[[0, 1, 4][n]]), z0: -260 + n * 190, v: n % 2 ? -11 : 12 }));
  on(t => cars.forEach(c => { const z = -180 + (((c.z0 + c.v * t + 180) % 450) + 450) % 450; const x = -78 + Math.sin(z * 0.01) * 6 + (c.v > 0 ? 1.4 : -1.4); c.g.position.set(x, H(x, z) + 0.15, z); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; c.g.visible = t >= T0(18); }));
  const visitors = []; for (let k = 0; k < 12; k++) visitors.push({ p: kit.person(scene, [0, 0, 0]), z0: -80 + k * 14, v: k % 2 ? 1.3 : -1.1, x: -13 - (k % 3) * 2.5 });
  on(t => visitors.forEach(o => { const z = -90 + (((o.z0 + o.v * t + 90) % 180) + 180) % 180; o.p.position.set(o.x, H(o.x, z), z); o.p.visible = t >= T0(18); o.p.position.y += Math.abs(Math.sin(t * 7 + o.z0)) * 0.08; }));

  // ---------------- the sun (drawn at infinity: re-placed around the camera every frame) ----------------
  const R_SUN = 820, OE = new THREE.Vector3(OX, EYE, 0), EE = new THREE.Vector3(EX, H(EX, 0) + 1.2 + EYE, 0);
  const sunR = R_SUN * Math.tan(THREE.MathUtils.degToRad(0.85));
  const mkSun = (op = 1) => {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(sunR, 40), new THREE.MeshBasicMaterial({ color: 0xfff2c8, fog: false, toneMapped: false, transparent: op < 1, opacity: op }));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0.9 * op }));
    glow.scale.set(sunR * 7, sunR * 7, 1); glow.renderOrder = 5;
    scene.add(disc, glow); return { disc, glow, dir: new THREE.Vector3(1, 0.1, 0), on: false };
  };
  const sunA = mkSun(), sunB = mkSun(0.55);
  const azEl = (az, el) => new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az));
  const fromTo = (a, b) => b.clone().sub(a).normalize();
  // the year: day d after the June solstice -> where the sunrise sits on the row, seen from O
  const LAT = THREE.MathUtils.degToRad(9.5);
  const azOfDay = d => Math.asin(Math.sin(THREE.MathUtils.degToRad(23.44 * Math.cos(2 * Math.PI * d / 365.24))) / Math.cos(LAT));
  const zOfDay = d => -(-OX) * Math.tan(azOfDay(d));
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const dateOf = d => { const dt = new Date(Date.UTC(2025, 5, 21) + Math.floor(d) * 86400000); return [MON[dt.getUTCMonth()], dt.getUTCDate()]; };
  // fraction of the sun disc visible from O when it sits at (0, y, z) on the row
  const visFromO = (z, y) => {
    let k = clamp((y - crest(z) - 0.2) / 1.6);
    for (let i = 0; i < NT; i++) {
      const d = Math.abs(z - tz(i)) - TW / 2;
      if (d < 1.8 && y < topY[i] + 1.5) k = Math.min(k, clamp((d + 0.6) / 2.4) + clamp((y - topY[i]) / 1.5));
    }
    return clamp(k);
  };
  // light shaft from the gap to the observer
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const beamGeo = new THREE.CylinderGeometry(0.5, 1.6, 1, 10, 1, true); beamGeo.translate(0, 0.5, 0);
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.visible = false; scene.add(beam);
  const setBeam = (from, to, op) => { beam.position.copy(from); const d = to.clone().sub(from); beam.scale.set(1, d.length(), 1); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); beamMat.opacity = op; beam.visible = op > 0.01; };

  // day tally markers on the west slope (one per sunrise) for the "ten sunrises per gap" beat
  const dotMat = M(0xffc24a, { emissive: 0xffa400, emissiveIntensity: 0.2 });
  const dotOff = M(0x8e7556);
  const dots = [];
  for (let d = 240; d <= 305; d++) {
    const z = zOfDay(d); if (Math.abs(z) > 45) continue;
    const x = -TD / 2 - 2.2, m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), dotOff); m.position.set(x, H(x, z) + 0.35, z); m.visible = false; scene.add(m); dots.push({ m, d });
  }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.0); gus.visible = false;
  const GT = 7, gusPerch = new THREE.Vector3(-TD / 2 + 0.6, topY[GT] + 0.05, tz(GT));
  const gusEnd = new THREE.Vector3(-TD / 2 + 1.2, topY[0] + 0.05, tz(0) + 0.5);

  // ---------------- overlays (screen-pinned, kept out of the caption band |ny| < 0.16) ----------------
  const L = (txt, o) => { const s = kit.label(scene, txt, [0, 0, 0], 1, o); s.visible = false; return s; };
  const cnt13 = liveLabel(scene, 1, { maxChars: 3 }); cnt13.visible = false;
  const lbl5 = L('≈ 5 m GAPS'), lblMiss = L('WRONG DATE', { color: '#ff8a6e' }), lblHit = L('LINED UP', { color: '#9cf28a' });
  const lblObs = L('OBSERVING POINT'), lblJun = L('JUNE'), lblDec = L('DECEMBER');
  const monthL = liveLabel(scene, 1, { maxChars: 7 }); monthL.visible = false;
  const dateL = liveLabel(scene, 1, { maxChars: 7 }); dateL.visible = false;
  const lbl10 = L('≈ 10 SUNRISES PER GAP'), lblAcc = L('± 2–3 DAYS', { color: '#ffd76a' });
  const lblSet = L('SUNSET POINT'), lblPig = L('TODAY: PIGEON'), lbl3 = L('3 WALLS'), lbl2300 = L('2,300 YEARS');
  const lblQ = kit.bubble(scene, 'Which day?', [0, 0, 0], 1); lblQ.visible = false;
  const title = L('CHANKILLO'), sub = L('Casma Valley · Peru');
  const overlays = [cnt13, lbl5, lblMiss, lblHit, lblObs, lblJun, lblDec, monthL, dateL, lbl10, lblAcc, lblSet, lblPig, lbl3, lbl2300, lblQ, title, sub];

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const inS = (t, a, b) => t >= T0(a) && t < (b === undefined ? T0(a + 1) : (b >= S.length ? 1e9 : T0(b)));
  let lightFocus = new THREE.Vector3(), lightDir = azEl(0.35, 0.65);
  const setLight = (focus, dir) => { lightFocus.copy(focus); lightDir.copy(dir); if (lightDir.y < 0.3) { lightDir.y = 0.3; } lightDir.normalize(); sun.target.position.copy(lightFocus); sun.position.copy(lightFocus).addScaledVector(lightDir, 350); };
  const towerRise = i => T0(4) + 0.25 + i * 0.22;
  let tDim = at(/five|^5/i, T0(6)) - 0.2;

  // per-frame state shared with the post-camera hook
  const st = { sunOnA: false, sunOnB: false, hud: [] };

  // ---------------- timeline ----------------
  on(t => {
    st.hud = []; st.sunOnA = st.sunOnB = false;
    const warm = t >= T0(10) && t < T0(17) ? 0.2 : 0;
    setGolden(Math.max(warm, prog(t, T0(19) - 0.3, 1.6)));

    // towers rise in S4 (hidden before)
    towers.forEach((tw, i) => {
      const k = t < T0(4) ? 0 : prog(t, towerRise(i), 0.55, ease.out);
      tw.visible = k > 0.001; tw.scale.y = Math.max(0.001, k);
      tw.position.y = tw.userData.base + (k < 1 ? Math.sin(t * 40 + i) * 0.08 * (1 - k) : 0);
    });
    gapGlows.forEach((m, i) => { const k = inS(t, 6) ? prog(t, T0(6) + 0.2 + i * 0.08, 0.3) : 0; m.visible = k > 0.01; glowMat.opacity = 0.5 + 0.15 * Math.sin(t * 6); m.scale.set(1, Math.max(0.01, k), 1); });
    dim.visible = inS(t, 6) && t >= tDim;
    obs.visible = t >= T0(8);
    obs.scale.y = Math.max(0.01, prog(t, T0(8), 0.75, ease.out));
    obsPeople.forEach((p, n) => (p.position.y = (n === 2 ? 0.8 : 0) + Math.abs(Math.sin(t * 5 + n)) * 0.06));
    east.visible = t >= T0(15); east.scale.y = Math.max(0.01, prog(t, T0(15) + 0.1, 0.6, ease.out));
    eastPeople.forEach((p, n) => (p.rotation.y = Math.sin(t * 1.5 + n) * 0.5));
    fort.visible = t >= T0(17);
    rings.forEach((r, k) => { const kk = prog(t, T0(17) + 0.1 + k * 0.6, 0.5, ease.back); r.visible = kk > 0.01; r.scale.set(1, Math.max(0.01, kk), 1); });
    fortPeople.forEach((p, n) => (p.position.x = -20 + n * 6 + Math.sin(t * 1.3 + n) * 2));

    farmer.rotation.y = Math.sin(t * 0.8) * 0.3; hoe.rotation.z = Math.sin(t * 3) * 0.15;
    farmerB.rotation.x = 0.4 + Math.sin(t * 4) * 0.3;

    // walker down the corridor (S9) and the watcher at the opening (S10+)
    walker.visible = t >= T0(8) && t < T0(10);
    if (walker.visible) { const k = prog(t, T0(9) - 0.3, D(9) + 0.1, ease.linear); walker.position.set(lerp(XW + 3, XE - 2.2, k), Math.abs(Math.sin(t * 9)) * 0.1, 0); walker.rotation.y = 0; }
    watcher.visible = t >= T0(10) + 0.6 && t < T0(17);

    // ---------- sun + light, per beat ----------
    let lf = new THREE.Vector3(0, 20, 0), ld = azEl(0.4, 0.62);
    beam.visible = false;
    if (t < T0(4)) {
      // natural horizon: the sunrise keeps sliding along the hills
      const ph = t < T0(1) ? t / 1.32 : t < T0(2) ? (t - T0(1)) / 3.3 * 0.9 + 0.05 : (t - T0(2)) / 1.9;
      const fr = ph - Math.floor(ph), az = t < T0(1) ? lerp(0.32, -0.3, t / T0(1)) : t < T0(2) ? 0.06 : 0.28 * Math.sin((t - T0(2)) * 1.2);
      const el = lerp(-0.06, 0.26, Math.sin(Math.min(1, fr * 1.15) * Math.PI * 0.5) * (t >= T0(1) && t < T0(2) ? 1 : Math.sin(fr * Math.PI)));
      sunA.dir.copy(azEl(az, el)); st.sunOnA = true;
      lf.set(t < T0(1) ? -150 : FAx, 0, t < T0(1) ? -245 : FAz); ld = azEl(az, 0.32);
    } else if (t < T0(7)) {
      lf.set(0, 20, 0); ld = azEl(0.3, 0.55);
    } else if (t < T0(8)) {
      // parallax beat: the sun sits behind the gap at z = 5.45 as seen from O
      const G = new THREE.Vector3(0, crest(5.45) + 2.4, 5.45); sunA.dir.copy(fromTo(OE, G)); st.sunOnA = true;
      lf.set(-60, 5, 0); ld = sunA.dir.clone();
    } else if (t < T0(10)) {
      lf.set(-175, 0, -8); ld = azEl(0.5, 0.75);
    } else if (t < T0(12)) {
      // June sunrise at the left end, then December at the right
      const zJ = zOfDay(0), yJ = crest(zJ) - 2 + 11 * prog(t, T0(10) + 0.4, 3.2, ease.out);
      sunA.dir.copy(fromTo(OE, new THREE.Vector3(0, yJ, zJ))); st.sunOnA = true;
      if (t > T0(11) + 2.3) { const yD = crest(-zJ) - 2 + 9 * prog(t, T0(11) + 2.3, 2.2, ease.out); sunB.dir.copy(fromTo(OE, new THREE.Vector3(0, yD, -zJ))); st.sunOnB = true; }
      lf.set(-70, 10, 0); ld = sunA.dir.clone();
    } else if (t < T0(15)) {
      // the year as a timelapse
      let d;
      if (t < T0(13)) d = 182.6 * prog(t, T0(12) + 0.15, D(12) - 0.75, ease.inOut) + Math.max(0, t - (T1(12) - 0.6)) * 18;
      else if (t < T0(14)) d = lerp(162, 204, prog(t, T0(13) + 0.1, D(13) - 0.2, ease.linear));
      else d = lerp(253, 296, prog(t, T0(14) + 0.1, D(14) - 0.3, ease.linear));
      const z = zOfDay(d), y = crest(z) + 2.5;
      sunA.dir.copy(fromTo(OE, new THREE.Vector3(0, y, z))); st.sunOnA = true;
      if (t >= T0(13)) setBeam(new THREE.Vector3(0, y, z), OE, 0.32 * visFromO(z, y));
      lf.set(-30, 20, z * 0.6); ld = sunA.dir.clone();
      const [mo, dd] = dateOf(d);
      if (t < T0(13)) st.hud.push([monthL, 0, 0.82, 0.07, popK(t, T0(12) + 0.1), mo]);
      else if (t < T0(14)) st.hud.push([dateL, 0, -0.72, 0.085, popK(t, T0(13) + 0.1), `${mo} ${dd}`]);
      else {
        dots.forEach(o => { o.m.visible = true; o.m.material = d >= o.d ? dotMat : dotOff; });
        st.hud.push([lbl10, 0, 0.68, 0.075, popK(t, at(/^ten|^10/i, T0(14)) - 0.2)]);
        st.hud.push([lblAcc, 0, -0.62, 0.08, popK(t, at(/two/i, T0(14) + 2.5) - 0.1)]);
      }
    } else if (t < T0(16)) {
      // sunset from the eastern point
      const zS = -14, yS = crest(zS) + 9 - 9.5 * prog(t, T0(15) + 0.2, D(15) - 0.2, ease.inOut);
      sunA.dir.copy(fromTo(EE, new THREE.Vector3(0, yS, zS))); st.sunOnA = true;
      lf.set(60, 10, 0); ld = sunA.dir.clone();
    } else if (t < T0(17)) {
      // Gus gag: sunrise directly behind Gus, as seen from O
      const yG = lerp(topY[GT] - 9, gusPerch.y + 1.0, prog(t, T0(16) + 0.9, 2.6, ease.out));
      sunA.dir.copy(fromTo(OE, new THREE.Vector3(gusPerch.x, yG, gusPerch.z))); st.sunOnA = true;
      lf.set(-20, 20, 10); ld = sunA.dir.clone();
    } else if (t < T0(18)) {
      lf.set(FX, 30, FZ); ld = azEl(0.6, 0.6);
    } else {
      const z = 18, y = crest(z) + 2.5 + 6 * prog(t, T0(18), D(18) + D(19) + D(20), ease.linear);
      sunA.dir.copy(t < T0(19) ? fromTo(OE, new THREE.Vector3(0, y, z)) : azEl(-0.72, 0.1 + 0.05 * prog(t, T0(19), END - T0(19), ease.linear))); st.sunOnA = true;
      if (t < T0(19)) setBeam(new THREE.Vector3(0, y, z), OE, 0.28 * visFromO(z, y));
      lf.set(-20, 20, 0); ld = azEl(-0.15, 0.3);
    }
    if (!(t >= T0(14) && t < T0(15))) dots.forEach(o => (o.m.visible = false));
    setLight(lf, ld);

    // ---------- Gus ----------
    gus.visible = false;
    if (inS(t, 16)) {
      gus.visible = true; const k = prog(t, T0(16) - 0.1, 1.9, ease.out);
      const from = gusPerch.clone().add(new THREE.Vector3(-26, 12, -22));
      gus.position.copy(from.lerp(gusPerch, k)); gus.position.y += Math.sin(k * Math.PI) * 2;
      gus.rotation.y = k < 0.98 ? -0.7 : Math.PI + 0.15 * Math.sin(t * 2.2);   // lands, then turns to face west
      gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(20) - 1.4) {
      gus.visible = true; const k = prog(t, T0(20) - 1.4, 1.6, ease.out);
      const from = gusEnd.clone().add(new THREE.Vector3(-30, 16, 24));
      gus.position.copy(from.lerp(gusEnd, k)); gus.position.y += Math.sin(k * Math.PI) * 2;
      gus.rotation.y = k < 0.98 ? 0.6 : Math.PI * 0.9 + 0.2 * Math.sin(t * 2); gus.userData.flap(t, k < 0.98);
    }

    // ---------- overlays ----------
    if (inS(t, 4)) { const n = towers.filter((_, i) => t >= towerRise(i)).length; if (n) st.hud.push([cnt13, 0, 0.66, 0.12, popK(t, towerRise(0)) * (1 + 0.12 * Math.max(0, 1 - (t - towerRise(n - 1)) / 0.2)), String(n)]); }
    if (inS(t, 6) && dim.visible) st.hud.push([lbl5, 'dim', 0.62, 0.085, popK(t, tDim)]);
    if (inS(t, 7)) st.hud.push(['parallax']);
    if (inS(t, 9) && t > T1(9) - 1.6) st.hud.push([lblObs, 0, 0.66, 0.075, popK(t, T1(9) - 1.6)]);
    if (inS(t, 11)) {
      st.hud.push([lblJun, 'jun', 0.6, 0.08, popK(t, at(/june/i, T0(11)) - 0.1)]);
      if (t > T0(11) + 2.3) st.hud.push([lblDec, 'dec', 0.3, 0.08, popK(t, T0(11) + 2.4)]);
    }
    if (inS(t, 15)) st.hud.push([lblSet, 0, 0.66, 0.08, popK(t, T0(15) + 0.5)]);
    if (inS(t, 16)) st.hud.push([lblPig, 0, 0.8, 0.075, popK(t, at(/pigeon/i, T0(16) + 2) - 0.5)]);
    if (inS(t, 17)) st.hud.push([lbl3, 0, 0.66, 0.1, popK(t, at(/three/i, T0(17)) - 0.1)]);
    if (inS(t, 18)) st.hud.push([lbl2300, 0, 0.66, 0.1, popK(t, T0(18) + 0.2)]);
    if (inS(t, 3)) st.hud.push([lblQ, 'farmer', 0.3, 0.1, popK(t, T0(3) + 1.0)]);
    if (t >= T0(19)) { st.hud.push([title, 0, 0.74, 0.12, popK(t, T0(19) + 0.6)]); st.hud.push([sub, 0, 0.45, 0.065, popK(t, T0(19) + 1.1)]); }
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const gp = gusPerch;
  const sunLine = fromTo(OE, gp.clone().add(new THREE.Vector3(0, 1.0, 0)));
  const gusTgt = gp.clone().add(new THREE.Vector3(0, 1.0, 0));
  const gusShot = (t, u) => { const k = ease.cruise(Math.min(1, u / 0.78)), a = lerp(2.6, 0, k), r = lerp(13, 18, k) + 40 * Math.max(0, u - 0.78), back = sunLine.clone().negate().multiplyScalar(r).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
    const c = gusTgt.clone().add(back); c.y = gusTgt.y + back.y + 7 * (1 - k); const dd = c.distanceTo(gusTgt); return { pos: c.toArray(), look: [gusTgt.x, gusTgt.y - 0.33 * dd * Math.tan(THREE.MathUtils.degToRad(20)), gusTgt.z] }; };
  const followYear = (t, u) => { const d = 182.6 * prog(t, T0(12) + 0.15, D(12) - 0.75, ease.inOut) + Math.max(0, t - (T1(12) - 0.6)) * 18; const z = zOfDay(d), G = new THREE.Vector3(0, crest(z) + 2.5, z), L = fromTo(OE, G);
    const c = OE.clone().addScaledVector(L, 22 + 45 * u), dd = G.distanceTo(c); return { pos: [c.x, c.y + 0.5, c.z], look: [G.x, G.y - 0.30 * dd * Math.tan(THREE.MathUtils.degToRad(8.5)), G.z] }; };
  const DUM = { orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 };
  const hook = t => { const x = -320 + 52 * t, z = -250 + 7 * Math.sin(t * 1.1), y = H(x, z) + 1.7 + 0.4 * Math.sin(t * 2.3); return { pos: [x, y, z], look: [x + 120, H(x + 120, z) + 3 + 2 * Math.sin(t * 0.9), z - 8 + 18 * Math.sin(t * 0.8 + 0.6)] }; };
  dir.add({ t0: 0, fn: hook, ...DUM })
    .add({ t0: T0(1), orbit: { center: g(FAx, FAz, 1.2), radius: 8, radius2: 5, height: 1.2, height2: 0.6, a0: -2.6, a1: -0.85, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(2), from: { pos: g(-78, -332, 1.7), look: [300, 10, -350] }, to: { pos: g(-72, -392, 1.6), look: [300, 10, -372] }, push: 0.03, drift: 0, ease: ease.linear })
    .add({ t0: T0(4), from: { pos: [-36, 40, -102], look: [0, 30, -60] }, to: { pos: [-30, 37, 92], look: [0, 30, 64] }, push: 0.04, drift: 0.08 })
    .add({ t0: T0(5), from: { pos: [-13, 31, -58], look: [5, 27, -38] }, to: { pos: [-12, 30.5, 44], look: [5, 27, 64] }, push: 0, drift: 0, ease: ease.linear })
    .add({ t0: T0(7), from: { pos: g(-151, -36, 1.9), look: [0, 0, -36] }, to: { pos: g(-149, 36, 1.9), look: [0, 0, 36] }, push: 0, drift: 0, ease: ease.linear })
    .add({ t0: T0(8), from: { pos: [-218, 15, 10], look: [-192, 1, -3] }, to: { pos: [-163, 3.6, 0], look: [-128, 3, 0] }, push: 0, drift: 0 })
    .add({ t0: T0(10), from: { pos: [-163.5, 1.75, 0], look: [0, 6, 0] }, to: { pos: [-148, 2.6, 0], look: [0, 6, 0] }, push: 0, drift: 0, ease: ease.linear })
    .add({ t0: T0(11), from: { pos: g(-151, -7, 2.2), look: [0, 8, -70] }, to: { pos: g(-146, 7, 2.6), look: [0, 8, 74] }, push: 0, drift: 0, fov: 42 })
    .add({ t0: T0(12), fn: followYear, fov: 17, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(13), from: { pos: [-10.5, 36.5, -30], look: [25, 29.5, -14] }, to: { pos: [-10, 36, 76], look: [25, 29.5, 92] }, push: 0, drift: 0, ease: ease.linear })
    .add({ t0: T0(14), from: { pos: [-24, 41, 36], look: [0, 27, 14] }, to: { pos: [-20, 37, -32], look: [0, 27, -14] }, push: 0.03, drift: 0 })
    .add({ t0: T0(15), from: { pos: g(174, 14, 4.6), look: [0, -2, 0] }, to: { pos: g(144, -14, 3.0), look: [0, -2, 0] }, push: 0, drift: 0 })
    .add({ t0: T0(16), fn: gusShot, fov: 40, ...DUM })
    .add({ t0: T0(17), from: { pos: [FX + 82, H(FX, FZ) + 16, FZ + 38], look: [FX + 10, H(FX, FZ) + 2, FZ + 4] }, to: { pos: [FX + 22, H(FX, FZ) + 13, FZ + 10], look: [FX - 30, H(FX, FZ) - 2, FZ - 14] }, push: 0, drift: 0.1, ease: ease.linear })
    .add({ t0: T0(18), from: { pos: [-14, 37, -98], look: [0, 29, -62] }, to: { pos: [-14, 36, 64], look: [0, 29, 100] }, push: 0, drift: 0, ease: ease.linear })
    .add({ t0: T0(19), fn: finale, ...DUM });

  function finale(t, u) { const k = u, a = lerp(-0.6, -2.9, k), r = lerp(34, 12, ease.out(k)), T = gusEnd.clone().add(new THREE.Vector3(0, 1, 0));
    const c = new THREE.Vector3(T.x + Math.sin(a) * r, T.y + lerp(10, 3.5, k), T.z + Math.cos(a) * r); // aim so Gus (or his landing spot) sits at NDC y = -0.54 (about 77% down the frame), below the caption band
    const P = gusEnd.clone().add(new THREE.Vector3(0, 1.2, 0));
    const d = P.clone().sub(c), hz = Math.hypot(d.x, d.z), pv = Math.atan2(d.y, hz) + Math.atan(0.54 * Math.tan(THREE.MathUtils.degToRad(25)));
    return { pos: c.toArray(), look: [c.x + d.x / hz * Math.cos(pv) * 10, c.y + Math.sin(pv) * 10, c.z + d.z / hz * Math.cos(pv) * 10] }; }
  let sampling = false;
  const post = [
    (t, cam, i) => { const s = dir.shots[i]; if (s.fn) { const u = clamp((t - s.t0) / ((dir.shots[i + 1] ? dir.shots[i + 1].t0 : END) - s.t0)); const r = s.fn(t, u); cam.position.set(...r.pos); cam.lookAt(V3(r.look)); } },
    (t, cam) => { const h = H(cam.position.x, cam.position.z) + 0.9; if (cam.position.y < h) { cam.position.y = h; } cam.updateMatrixWorld(); },
    (t, cam) => {
      if (sampling) return;
      const big = t >= T0(16) && t < T0(17) ? 5.5 : 1; sunA.disc.scale.setScalar(big); sunA.glow.scale.set(sunR * 7 * Math.sqrt(big), sunR * 7 * Math.sqrt(big), 1);
      for (const [s, on] of [[sunA, st.sunOnA], [sunB, st.sunOnB]]) {
        s.disc.visible = s.glow.visible = on; if (!on) continue;
        s.disc.position.copy(cam.position).addScaledVector(s.dir, R_SUN); s.disc.lookAt(cam.position); s.glow.position.copy(s.disc.position);
      }
      overlays.forEach(o => (o.visible = false));
      for (const h of st.hud) {
        if (h[0] === 'parallax') {
          // is the sun in a gap from here, and is it the right one?
          const dz = cam.position.z, k = visFromO(5.45 + dz, crest(5.45 + dz) + 2.4);
          if (k > 0.4) { const hit = Math.abs(dz) < 2.2; pin(hit ? lblHit : lblMiss, cam, 0, 0.66, 0.085, 1); }
          continue;
        }
        const [s, where, ny, hf, k, text] = h;
        if (text !== undefined && s.userData.set) s.userData.set(text);
        let nx = 0;
        const sz = pin(s, cam, 0, ny, hf, Math.max(0.001, k));
        if (where === 'dim') nx = screenX(cam, [-TD / 2 - 0.6, dimY, DZ], sz.wN);
        else if (where === 'jun') nx = screenX(cam, [0, topY[0], tz(0)], sz.wN);
        else if (where === 'dec') nx = screenX(cam, [0, topY[12], tz(12)], sz.wN);
        else if (where === 'farmer') nx = screenX(cam, [FAx, H(FAx, FAz) + 2, FAz], sz.wN) + sz.wN * 0.25;
        else if (typeof where === 'number') nx = where;
        if (nx) pin(s, cam, nx, ny, hf, Math.max(0.001, k));
      }
    },
  ];
  withPost(dir, post);

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), T0(5), T0(8), T0(10), at(/thirteen|^13/i), at(/five|^5/i, T0(6)), at(/^ten|^10/i, T0(14)), at(/pigeon/i, T0(16) + 2), at(/three/i, T0(17)), T0(18) + 0.1, T0(19) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- build-time checks: sample the camera path ----------------
  sampling = true;
  const camPts = [];
  const dimP = new THREE.Vector3(-TD / 2 - 0.6, dimY, DZ); let tOn = null;
  for (let t = 0; t < END; t += 0.04) { dir.apply(t); camPts.push(camera.position.clone());
    if (tOn === null && t >= tDim && t < T0(7)) { camera.updateMatrixWorld(); const q = dimP.clone().project(camera); if (q.z < 1 && Math.abs(q.x) < 0.75 && Math.abs(q.y) < 0.9) tOn = t; } }
  if (tOn !== null) tDim = tOn; console.error(`chankillo: dimension line on screen at ${tDim.toFixed(2)}`);
  sampling = false;
  towerBoxes.forEach((b, i) => { const bad = camPts.filter(p => b.distanceToPoint(p) < 0.6); if (bad.length) console.error(`chankillo: camera within 0.6 m of tower ${i} (${bad.length} samples)`); });
  const near = (x, z, r) => camPts.some(p => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && Math.hypot(p.x - x, p.z - z) < r);
  const keepRock = o => !near(o.p[0], o.p[2], 2.2 + o.s[0] * 1.2) && !(o.p[0] > XW - 3 && o.p[0] < XE + 6 && o.p[2] > -35 && o.p[2] < 5)
    && !(Math.abs(o.p[0]) < TD / 2 + 3 && Math.abs(o.p[2]) < 75) && Math.hypot(o.p[0] - FX, o.p[2] - FZ) > 70 && Math.hypot(o.p[0] - EX, o.p[2]) > 9
    && Math.hypot(o.p[0] - FAx, o.p[2] - FAz) > 2.5 && !(Math.abs(o.p[0] + 78) < 6 && o.p[2] > -195 && o.p[2] < 285) && !(o.p[2] < -395 && o.p[2] > -570 && o.p[0] > -45 && o.p[0] < 175)
    && !(o.p[0] > OX - 2 && o.p[0] < OX + 30 && Math.abs(o.p[2]) < 5 && o.p[1] + o.s[1] > 0.9);
  addRocks(2200, -330, -280, -20, -220, 0.3, 1.4, rockList);         // hook flight
  addRocks(900, -110, -400, -30, -320, 0.25, 1.0, rockList);         // farmer's dune
  addRocks(900, -160, -60, -12, 60, 0.3, 1.6, rockList);            // plain + west slope of the ridge
  addRocks(500, 8, -110, 190, 110, 0.3, 1.8, rockList);             // east side
  addRocks(700, -520, -460, 200, 140, 0.5, 1.8, rockList);          // everywhere
  addRocks(3500, -300, -420, 190, 120, 0.12, 0.35, pebList);
  addRocks(2500, -330, -280, -20, -220, 0.12, 0.3, pebList);
  const rg = rockGeo(rng(3));
  inst(scene, rockMat, rockList.filter(keepRock), rg, true);
  inst(scene, rockMat, pebList.filter(keepRock), rg, false);

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let i = 0; i < NT; i += 3) sfx.push({ t: towerRise(i), type: 'thud' });
  [T0(3) + 1.0, tDim, at(/june/i, T0(11)), T0(11) + 2.4, T0(15) + 0.5, at(/three/i, T0(17)), T0(18) + 0.2, T0(19) + 0.6].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(16) + 1.8, type: 'thud' }, { t: at(/pigeon/i, T0(16) + 2) || T0(16) + 4, type: 'ding' }, { t: T0(7) + D(7) / 2, type: 'ding' });

  console.error(`chankillo: ${rockList.length} rocks, ${dots.length} day dots, END ${END}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
