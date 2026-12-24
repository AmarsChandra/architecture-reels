// Maeslantkering — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: the Nieuwe Waterweg runs along x (North Sea to the west, x < -600; Rotterdam port to the east).
// River 360 m wide (|z| < 180). Two sector gates swing on 237 m arms around ball joints on each bank.
import { withFollow, movRod, setRod, ship, tug, waveWater, rain, sector, turbine, quayCrane } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const sstep = k => { k = clamp(k); return k * k * (3 - 2 * k); };

  // ---------------- constants ----------------
  const R = 237, GW = 210 / R, JX = 170, JZ = 215, BANK = 180, LAND = 5;
  const PSI_C = 0.248, PSI_O = -0.84;                // closed / open (parked) swing angles
  const GB = { dock: -8, float: -6, sunk: -16, drain: -11 };  // gate bottom heights
  const DOCK_R0 = 226, DOCK_R1 = 248, DOCK_A0 = -0.88, DOCK_A1 = 0.17, DOCK_FLOOR = -9;
  const JY = 18;                                      // ball centre height
  const DAMX = 40;

  // ---------------- water ----------------
  const storm = { k: 0, surge: 0, drain: 0 };
  const xb = z => 77 - 137 * Math.abs(z) / 180;     // approx closed-gate line
  const waveH = (x, z, t) => {
    if (Math.abs(z) > BANK + 2 && x > -595) return DOCK_FLOOR - 1.5;
    const a = 1.1 + 0.8 * storm.k;
    let h = a * (Math.sin(x * 0.17 + t * 4.0 + z * 0.05) * 0.5 + Math.sin(z * 0.23 - t * 3.4 + x * 0.07) * 0.35 + Math.sin((x - z) * 0.31 + t * 5.0) * 0.25
      + Math.sin(x * 0.52 + z * 0.37 + t * 6.5) * 0.22 + Math.sin(z * 0.61 - x * 0.21 - t * 5.8) * 0.18);
    const sea = sstep((xb(z) - x) / 20);
    h += storm.surge * sea + storm.drain * (1 - sea);
    return h;
  };
  const river = waveWater(scene, P.water, [3200, 380], [640, 76], waveH);
  const seaOut = waveWater(scene, P.water, [1010, 3200], [60, 160], (x, z, t) => waveH(x - 1095, z, t)); seaOut.position.x = -1095;
  const sea = { material: { set opacity(v) { river.material.opacity = v; seaOut.material.opacity = v; } }, userData: { update: t => { river.userData.update(t); seaOut.userData.update(t + 0); } } };
  kit.plane(scene, [3200, 3200], 0x4c6f80, [0, -20, 0]);   // riverbed (seen in x-ray)

  // ---------------- land with dock notches ----------------
  const landMat = kit.mat(0xb9cf8f), quayMat = kit.mat(0xcfc8b8);
  const toS = (x, z) => new THREE.Vector2(x, -z);
  const docks = [];
  for (const sg of [-1, 1]) {
    const ti = Math.asin((JZ - BANK) / DOCK_R0), to = Math.asin((JZ - BANK) / DOCK_R1);
    const pts = [[1500, sg * BANK], [JX - DOCK_R0 * Math.cos(ti), sg * BANK]];
    for (let k = 0; k <= 24; k++) { const th = lerp(ti, DOCK_A0, k / 24); pts.push([JX - DOCK_R0 * Math.cos(th), sg * (JZ - DOCK_R0 * Math.sin(th))]); }
    for (let k = 0; k <= 24; k++) { const th = lerp(DOCK_A0, to, k / 24); pts.push([JX - DOCK_R1 * Math.cos(th), sg * (JZ - DOCK_R1 * Math.sin(th))]); }
    pts.push([JX - DOCK_R1 * Math.cos(to), sg * BANK], [-600, sg * BANK], [-600, sg * 1600], [1500, sg * 1600]);
    const shape = new THREE.Shape(pts.map(([x, z]) => toS(x, z)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: LAND + 21, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, -21, 0);
    const land = new THREE.Mesh(geo, [landMat, quayMat]); land.receiveShadow = land.castShadow = true; scene.add(land);
    // dock floor, dock water, cover (hides the dock before it is introduced), dock door
    const phi0 = sg > 0 ? Math.PI - DOCK_A1 : Math.PI + DOCK_A0, dphi = DOCK_A1 - DOCK_A0;
    const piv = new THREE.Group(); piv.position.set(JX, 0, sg * JZ); scene.add(piv);
    sector(piv, DOCK_R0 - 1, DOCK_R1 + 1, phi0, dphi, kit.mat(0x8d9399), DOCK_FLOOR);
    const dWater = sector(piv, DOCK_R0 - 1, DOCK_R1 + 1, phi0, dphi, kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true }), 0);
    const cover = sector(piv, DOCK_R0 - 1.5, DOCK_R1 + 1.5, phi0, dphi, landMat, LAND + 0.05);
    const x0 = JX - DOCK_R1 * Math.cos(to), x1 = JX - DOCK_R0 * Math.cos(ti);
    const door = kit.box(scene, [x1 - x0 + 2, 15, 3], 0x7d848b, [(x0 + x1) / 2, DOCK_FLOOR, sg * (BANK + 1.5)]);
    docks.push({ sg, dWater, cover, door, piv });
  }
  // sea-side beaches/dunes past the river mouth
  for (const sg of [-1, 1]) kit.box(scene, [60, 3, 3200 / 2 - BANK], 0xe8d9b0, [-630, -1, sg * (BANK + (1600 - BANK) / 2)]);

  // whitecaps drifting on the river
  const NCAP = 1400, rcap = rng(77), caps = [];
  const capMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.3, 1), kit.mat(0xf4fbff, { roughness: 0.6 }), NCAP); capMesh.frustumCulled = false; scene.add(capMesh);
  for (let k = 0; k < NCAP; k++) caps.push({ x0: rcap() * 1600, z: -176 + rcap() * 352, v: 2 + rcap() * 6, ph: rcap() * 6, sx: 1.5 + rcap() * 4.5, sz: 0.7 + rcap() * 1.8, r: rcap() * 3 });
  const capO = new THREE.Object3D();
  on(t => { caps.forEach((c, k) => {
    const x = -800 + ((c.x0 + c.v * t) % 1600), life = Math.sin(t * 2.6 + c.ph), sc = life > -0.3 || storm.k > 0 ? 0.4 + 0.6 * Math.abs(life) : 0.001;
    capO.position.set(x, waveH(x, c.z, t) + 0.2, c.z); capO.rotation.set(0, c.r, 0); capO.scale.set(c.sx * sc, 1, c.sz * sc); capO.updateMatrix(); capMesh.setMatrixAt(k, capO.matrix); });
    capMesh.instanceMatrix.needsUpdate = true; });
  // greenhouses (Westland) + field strips + dike trees, for texture on the flat land
  const rg = rng(31);
  const greenhouses = (x0, z0, nx, nz) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (rg() < 0.15) continue; const g = kit.box(scene, [34, 5, 18], 0xdfe9ee, [x0 + i * 40, LAND, z0 + j * 24], { roughness: 0.25, metalness: 0.2 }); kit.box(scene, [34.4, 0.6, 18.4], 0xa9bcc6, [x0 + i * 40, LAND + 5, z0 + j * 24]); } };
  greenhouses(-120, 430, 9, 9); greenhouses(800, 240, 7, 7);
  const strips = [0x9fc477, 0xc3d28c, 0x8fba6b, 0xd6c98f];
  for (let i = 0; i < 26; i++) kit.box(scene, [14, 0.2, 200], strips[i % 4], [-560 + i * 16, LAND, 520]);
  for (let i = 0; i < 18; i++) kit.box(scene, [200, 0.2, 14], strips[(i + 1) % 4], [620, LAND, 230 + i * 16 + 200]);
  for (let x = -580; x < 1400; x += 18) for (const sg of [-1, 1]) { if ((x > -110 && x < 60) || (x > 120 && x < 235) || (x > 285 && x < 355)) continue; if (rg() < 0.3) continue; kit.tree(scene, [x + rg() * 6, LAND, sg * (BANK + 14 + rg() * 8)], 2.2 + rg()); }
  // ---------------- context: town, port, turbines, roads, people ----------------
  kit.city(scene, [-560, -760, -140, -440], { seed: 4, minH: 6, maxH: 26, cell: 22, fill: 0.75 });   // Hoek van Holland
  kit.city(scene, [420, -900, 1300, -520], { seed: 8, minH: 10, maxH: 60, cell: 30, fill: 0.7 });     // towards Rotterdam
  const rT = rng(3);
  for (let i = 0; i < 70; i++) kit.tree(scene, [-560 + rT() * 380, LAND, -420 + rT() * 60], 2 + rT() * 1.5);
  for (let i = 0; i < 40; i++) kit.tree(scene, [260 + rT() * 300, LAND, -300 - rT() * 120], 2 + rT() * 1.5);
  // container terminal on the south bank
  const cCols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xd9823b, 0x9b7fd1];
  const rc = rng(21);
  for (let bx = 300; bx < 760; bx += 14) for (let bz = 230; bz < 420; bz += 8) {
    if (rc() < 0.25) continue; const h = 1 + Math.floor(rc() * 4);
    for (let l = 0; l < h; l++) kit.box(scene, [12, 2.6, 2.4], cCols[Math.floor(rc() * 6)], [bx, LAND + l * 2.6, bz]);
  }
  const trolleys = [];
  for (let x = 320; x < 760; x += 70) trolleys.push(quayCrane(kit, scene, [x, 200], -1));
  const rotors = [];
  for (let k = 0; k < 6; k++) rotors.push(turbine(kit, scene, [-520 + k * 70, 240 + (k % 2) * 30], 80));
  for (let k = 0; k < 5; k++) rotors.push(turbine(kit, scene, [-480 + k * 80, -470 - (k % 2) * 20], 70));
  // road along the north bank + cars
  kit.box(scene, [2000, 0.3, 14], 0x5c6166, [500, LAND, -420]);
  const cars = [];
  for (let n = 0; n < 26; n++) cars.push({ c: kit.car(scene, [0, LAND + 0.3, 0], P.cars[n % P.cars.length]), x0: n * 77, v: n % 2 ? 16 : -14, z: n % 2 ? -423 : -417 });
  on(t => cars.forEach(o => { const x = -480 + (((o.x0 + o.v * t) % 1900) + 1900) % 1900; o.c.position.set(x, LAND + 0.3, o.z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }));
  // visitors on the north bank near the joint
  const crowd = kit.crowd(scene, 60, [195, -265, 250, -235], LAND, 5);
  on(t => crowd.forEach((p, n) => { p.position.y = LAND + Math.abs(Math.sin(t * 6 + n)) * 0.15; }));
  on(t => { rotors.forEach((r, n) => (r.rotation.x = t * (1.1 + storm.k * 1.6) + n)); trolleys.forEach((tr, n) => (tr.position.z = -22 + 30 * Math.sin(t * 0.8 + n))); });

  // ---------------- the barrier: pivots, gates, arms, ball joints ----------------
  const gateMat = kit.mat(0xe3e6e8, { unique: true, transparent: true });
  const gateTopMat = kit.mat(0x5c6166, { unique: true, transparent: true });
  const fillMat = kit.mat(0x2f7fc1, { unique: true, emissive: 0x1a5fa0, emissiveIntensity: 0.4 });
  const armMat = kit.mat(0xf6f6f2, { unique: true });
  const ballMat = kit.mat(0xb8bec4, { unique: true, metalness: 0.5, roughness: 0.35, emissive: 0xffa040, emissiveIntensity: 0 });
  const sockMat = kit.mat(0xd9d4cb, { unique: true, transparent: true });
  const NSEG = 14;
  const sides = [-1, 1].map(sg => {
    const pivot = new THREE.Group(); pivot.position.set(JX, 0, sg * JZ); scene.add(pivot);
    const L = (th, y) => [-R * Math.cos(th), y, -sg * R * Math.sin(th)];
    const gate = new THREE.Group(); pivot.add(gate);
    const fills = [];
    for (let k = 0; k < NSEG; k++) {
      const th = (k + 0.5) / NSEG * GW, len = GW / NSEG * R + 0.6;
      const seg = new THREE.Group(); const [x, , z] = L(th, 0); seg.position.set(x, 0, z);
      seg.lookAt(0, 0, 0);                                   // +z toward the joint, x along the arc
      kit.box(seg, [len, 22, 14], 0, [0, 0, 0], { material: gateMat });
      kit.box(seg, [len + 0.2, 1.2, 14.4], 0, [0, 21.6, 0], { material: gateTopMat });
      const fill = kit.box(seg, [len - 1.2, 20, 12], 0, [0, 1, 0], { material: fillMat }); fill.visible = false;
      fills.push(fill); gate.add(seg);
    }
    // ribs on the gate face (detail)
    for (let k = 0; k <= NSEG; k += 1) { const th = k / NSEG * GW; const [x, , z] = L(th, 0); const rib = kit.box(gate, [1.4, 22.4, 1.4], 0x9aa1a8, [x, 0, z]); rib.castShadow = false; }
    // arm truss: rods in pivot space, recomputed each frame from the gate height
    const arm = new THREE.Group(); pivot.add(arm);
    const chords = Array.from({ length: 9 }, () => movRod(arm, armMat, 2.4));
    const lattice = Array.from({ length: 40 }, () => movRod(arm, armMat, 1.1));
    const setArm = (gb, grow) => {
      const J = [0, JY, 0], ends = [0, GW / 2, GW].map(th => [L(th, gb + 36), L(th, gb + 22)]);
      const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
      // chords: joint -> top & bottom of both gate ends, joint -> mid top, mid bottom
      [ends[0][0], ends[0][1], ends[2][0], ends[2][1], ends[1][0], ends[1][1]].forEach((e, i) => setRod(chords[i], J, e, grow));
      ends.forEach((e, i) => setRod(chords[6 + i], e[1], e[0], grow > 0.95 ? 1 : 0.001));   // end posts
      // lattice: zig-zag between top/bottom chords of each side, plus cross ties between sides
      let n = 0;
      for (const sideE of [ends[0], ends[2]]) for (let k = 1; k <= 8; k++) {
        const ka = (k - 0.5) / 8.5, kb = k / 8.5;
        const a = lerp3(J, sideE[k % 2 ? 0 : 1], ka), b = lerp3(J, sideE[k % 2 ? 1 : 0], kb);
        setRod(lattice[n++], a, b, clamp(grow * 1.3 - kb * 0.3) > kb ? 1 : 0.001);
      }
      for (let k = 1; k <= 8; k++) {
        const kk = k / 8.5, a = lerp3(J, ends[0][0], kk), b = lerp3(J, ends[2][0], kk), m = lerp3(J, ends[1][0], kk);
        setRod(lattice[n++], a, m, grow > kk ? 1 : 0.001); setRod(lattice[n++], m, b, grow > kk ? 1 : 0.001);
      }
      for (let k = 2; k <= 8; k += 2) { const kk = k / 8.5, a = lerp3(J, ends[1][0], kk), b = lerp3(J, ends[1][1], kk); setRod(lattice[n++], a, b, grow > kk ? 1 : 0.001); }
      while (n < lattice.length) lattice[n++].visible = false;
    };
    // ball joint on a pedestal (socket)
    const jg = new THREE.Group(); jg.position.set(JX, 0, sg * JZ); scene.add(jg);
    kit.box(jg, [30, LAND + 10, 30], 0xbdb6a8, [0, 0, 0]);
    const sock = kit.box(jg, [16, 8, 16], 0, [0, LAND + 10, 0], { material: sockMat });
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(5, 1), ballMat); ball.position.y = JY; ball.castShadow = true; jg.add(ball);
    const cap = kit.box(jg, [9, 3, 9], 0x8e959c, [0, JY + 3.5, 0]); cap.castShadow = true;
    return { sg, pivot, gate, fills, arm, setArm, ball, sock, cap, L, jg };
  });
  const gatePoint = (sd, th, y, psi) => new THREE.Vector3(JX - R * Math.cos(th + psi), y, sd.sg * (JZ - R * Math.sin(th + psi)));
  const setGate = (sd, psi, gb, armGrow, extra = {}) => {
    sd.pivot.rotation.y = sd.sg < 0 ? psi : -psi;
    sd.pivot.rotation.z = 0; sd.pivot.rotation.x = 0;
    sd.gate.position.y = gb;
    sd.arm.visible = armGrow > 0.001; if (armGrow > 0.001) sd.setArm(gb, armGrow);
    sd.gate.visible = extra.hidden ? false : true;
  };

  // ---------------- the naive dam ----------------
  const dam = kit.box(scene, [24, 28, 2 * BANK + 6], 0xbdb6a8, [DAMX, -20, 0]);
  const damTop = kit.box(scene, [26, 1.2, 2 * BANK + 6], 0x8e959c, [DAMX, 8, 0]);

  // ---------------- ships ----------------
  const ships = [];
  const addShip = (len, color, seed, z, fn) => { const g = ship(kit, scene, len, color, seed, rng); ships.push({ g, z, fn }); return g; };
  const vGo = 25, Tstop = T0(3) + 1.2, Tgo = T0(4) + 1.6;
  const hero = (stopX, vin) => t => (t < Tstop ? stopX - vin * (Tstop - t) * (1 - 0.5 * clamp((t - (Tstop - 1.5)) / 1.5) ** 2) : t < Tgo ? stopX : stopX + vGo * (t - Tgo) * clamp((t - Tgo) / 1.2 + 0.3));
  const H1 = addShip(120, 0xc0392b, 1, 62, hero(DAMX - 76, 12));
  const H2 = addShip(105, 0x2c5f8a, 2, -62, hero(DAMX - 70, 10));
  const H3 = addShip(110, 0x2e7d5b, 3, 62, hero(DAMX - 76 - 150, 13));
  const B1 = addShip(115, 0x34495e, 4, -55, t => -18 * (t - (T0(8) + 4.6)));          // passes the open barrier in S8
  const F1 = addShip(125, 0xc0392b, 5, -20, t => 90 - 14 * (t - T0(19)));             // golden-hour finale
  const bg = [[100, 0x7d3c98, 6, -95, 300, -9], [110, 0x2c5f8a, 7, 100, -520, 11], [95, 0xd35400, 8, -110, -160, 8]];
  bg.forEach(([l, c, s, z, x0, v]) => addShip(l, c, s, z, t => x0 + v * t));
  addShip(105, 0x2e7d5b, 9, -70, t => 420 - 12 * (t - 64)); addShip(100, 0x7d3c98, 10, 40, t => 150 + 10 * (t - 64));
  const W1 = addShip(110, 0x34495e, 11, -100, t => -420 + 6 * (t - T0(5))), W2 = addShip(100, 0xd35400, 12, 110, t => -520 + 7 * (t - T0(5)));
  const tugs = [tug(kit, scene, 0xe86a5c), tug(kit, scene, 0x3a3f47)];
  on(t => {
    const stormy = t >= T0(13) && t < T0(18);
    ships.forEach((s, n) => {
      let x = s.fn(t), vis = Math.abs(x) < 1000;
      if (s.g === F1) vis = vis && t >= T0(19);
      else if (s.g === B1) vis = vis && t >= T0(5) && t < T0(9);
      else if (s.g === W1 || s.g === W2) vis = vis && t >= T0(4) && t < T0(13);
      else if (n >= 5) vis = vis && (t < T0(1) || (t >= T0(8) + 2 && t < T0(13)) || t >= T0(18));
      else vis = vis && t < (s.g === H3 ? T0(5) : T0(9));
      if (stormy) vis = false;
      s.g.visible = vis;
      const v = s.fn(t + 0.05) - x;
      s.g.position.set(x, Math.sin(t * 1.3 + n) * 0.3, s.z); s.g.rotation.y = v < -1e-4 ? Math.PI : 0;
      s.g.rotation.x = Math.sin(t * 1.1 + n * 2) * 0.012;
    });
    const hx = H1.position.x;
    tugs[0].position.set(hx + 82, Math.sin(t * 2) * 0.3, 82); tugs[1].position.set(hx - 90, Math.sin(t * 2 + 1) * 0.3, 40);
    tugs.forEach(g => (g.visible = H1.visible));
  });
  const honk = kit.bubble(scene, 'HONK!', [0, 0, 0], 6); honk.visible = false;

  // ---------------- storm clouds ----------------
  const clouds = new THREE.Group(); scene.add(clouds);
  const rcl = rng(12), cloudMat = kit.mat(0x8c949c, { unique: true });
  for (let k = 0; k < 26; k++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + rcl() * 35, 0), cloudMat);
    m.position.set(-650 + rcl() * 250, 70 + rcl() * 50, -500 + rcl() * 1000); m.scale.y = 0.35; clouds.add(m);
  }
  const rainFx = rain(scene, 500, rng);

  // ---------------- labels / overlays ----------------
  const L360 = kit.label(scene, '360 m', [-150, 30, 0], 20);
  const dimRod = kit.rod(scene, [-150, 9, -BANK], [-150, 9, BANK], 1.2, 0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const ticks = [-1, 1].map(sg => kit.rod(scene, [-150, 2, sg * BANK], [-150, 16, sg * BANK], 1.2, 0xe8402f));
  const sN = sides[0], sS = sides[1];
  const midN = gatePoint(sN, GW / 2, 0, PSI_C);
  const L210 = kit.label(scene, '210 m', [midN.x, 48, midN.z], 26);
  const endS = gatePoint(sS, 0.02, 0, PSI_C);
  const dim22 = kit.rod(scene, [92, 0, 6], [92, 22, 6], 1.1, 0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const L22 = kit.label(scene, '22 m', [104, 11, 14], 9);
  // arm length + football pitches beside the parked north arm
  const armMidTh = PSI_O + GW / 2;
  const dirA = new THREE.Vector3(-Math.cos(armMidTh), 0, Math.sin(armMidTh));   // joint -> parked north gate
  const perp = new THREE.Vector3(dirA.z, 0, -dirA.x); if (perp.z > 0) perp.negate();          // inland side
  const J_N = new THREE.Vector3(JX, 0, -JZ);
  const pitches = [];
  for (let k = 0; k < 2; k++) {
    const g = new THREE.Group(); scene.add(g);
    const c = J_N.clone().add(dirA.clone().multiplyScalar(-20 + 52.5 + k * 106)).add(perp.clone().multiplyScalar(125));
    g.position.set(c.x, LAND + 0.15, c.z); g.rotation.y = Math.atan2(-dirA.z, dirA.x);
    kit.box(g, [105, 0.25, 68], 0x5fae4a, [0, 0, 0]);
    for (const [w, d, x, z] of [[105, 0.25, 0, 33.8], [105, 0.25, 0, -33.8], [0.6, 68, 52.3, 0], [0.6, 68, -52.3, 0], [0.6, 68, 0, 0]]) kit.box(g, [Math.max(w, 0.6), 0.3, Math.max(d, 0.6)], 0xffffff, [x, 0.1, z]);
    for (const x of [-52, 52]) kit.box(g, [1, 2.4, 7.3], 0xffffff, [x, 0.2, 0]);
    pitches.push(g); g.visible = false;
  }
  const armMidW = J_N.clone().add(dirA.clone().multiplyScalar(110));
  const L237 = kit.label(scene, '237 m', [armMidW.x, 52, armMidW.z], 16);
  const warn = kit.label(scene, '!', [JX, JY + 22, -JZ], 14, { color: '#ff4a2e', stroke: '#ffffff' });
  const L10 = kit.label(scene, '10 m wide', [JX, JY + 9, -JZ], 4.5);
  const L680 = kit.label(scene, '680 t', [JX, JY - 7, -JZ], 4.5);
  const flowArrows = [];
  for (let k = 0; k < 10; k++) { const a = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 6), kit.mat(0xffffff, { emissive: 0x7fd4ff, emissiveIntensity: 0.8 })); a.rotation.z = Math.PI / 2; scene.add(a); flowArrows.push(a); }
  const foam = [];
  const rf = rng(41);
  for (let k = 0; k < 30; k++) { const m = kit.box(scene, [2 + rf() * 4, 0.25, 1.5 + rf() * 2.5], 0xf4fbff, [0, 0, 0]); m.castShadow = false; foam.push({ m, a: rf(), b: rf() }); }
  const title = kit.label(scene, 'MAESLANTKERING', [0, 0, 0], 6.4);
  const sub = kit.label(scene, 'Rotterdam · 1997', [0, 0, 0], 2.8);

  // ---------------- control room (S18), on the north bank inland ----------------
  const CR = new THREE.Vector3(320, LAND, -207);
  const room = new THREE.Group(); room.position.copy(CR); room.rotation.y = Math.PI; scene.add(room);
  const crW = (x, y, z) => [CR.x - x, CR.y + y, CR.z - z];          // room-local -> world (room is turned to face the river)
  kit.box(room, [44, 0.4, 30], 0x7a8088, [0, 0, 0]);
  kit.box(room, [44, 1.2, 0.6], 0x3a3f47, [0, 0, -12]);
  for (const x of [-21, -7, 7, 21]) kit.box(room, [0.8, 16, 0.8], 0x3a3f47, [x, 0, -12]);
  kit.box(room, [44, 1, 30], 0x50565e, [0, 16, 0]);
  const screens = [];
  for (let k = 0; k < 3; k++) { const s = kit.box(room, [12, 7.5, 0.4], 0, [-14 + k * 14, 5.5, -11.4], { material: kit.mat(0x10263a, { unique: true, emissive: 0x0c3d66, emissiveIntensity: 0.6 }) }); s.castShadow = false; screens.push(s); }
  kit.box(room, [36, 3, 5], 0xd9d4cb, [0, 0, -4]);                       // desk
  const leds = [], bars = [];
  for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) leds.push(kit.box(room, [0.7, 0.5, 0.3], 0, [-17 + i * 2.6, 0.9 + j * 0.8, -1.45], { material: kit.mat([0x44ff88, 0xffcc33, 0x44aaff][(i + j) % 3], { unique: true, emissive: [0x44ff88, 0xffcc33, 0x44aaff][(i + j) % 3], emissiveIntensity: 1 }) }));
  for (let i = 0; i < 8; i++) bars.push(kit.box(room, [1.0, 5, 0.3], 0, [-19 + i * 1.35, 6, -11.1], { material: kit.mat(0x7fe3ff, { unique: true, emissive: 0x7fe3ff, emissiveIntensity: 0.9 }) }));
  for (let i = 0; i < 8; i++) bars.push(kit.box(room, [1.0, 5, 0.3], 0, [9.5 + i * 1.35, 6, -11.1], { material: kit.mat(0xffb347, { unique: true, emissive: 0xffb347, emissiveIntensity: 0.9 }) }));
  on(t => { leds.forEach((m, k) => (m.visible = Math.sin(t * (5 + (k % 7)) + k * 1.3) > -0.2)); bars.forEach((m, k) => { m.scale.y = 0.2 + 0.75 * Math.abs(Math.sin(t * (2.5 + (k % 5) * 0.7) + k)); }); });
  const btnBase = kit.box(room, [3, 0.8, 3], 0x3a3f47, [2, 3, -3.6]);
  const btn = kit.box(room, [1.8, 0.9, 1.8], 0, [2, 3.8, -3.6], { material: kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 }) });
  const chair = new THREE.Group(); room.add(chair); chair.position.set(2, 0, 1.5);
  kit.box(chair, [3, 0.5, 3], 0x2d3a46, [0, 2.2, 0]); kit.box(chair, [3, 3.2, 0.5], 0x2d3a46, [0, 2.7, 1.3]); kit.box(chair, [0.4, 2.2, 0.4], 0x8e959c, [0, 0, 0]);
  // graph on the middle screen: water level line + red threshold
  const gx0 = -5.4, gx1 = 5.4, gyb = 6.3, gscale = 1.4;
  const thr = kit.rod(room, [gx0, gyb + 3 * gscale, -11.1], [gx1, gyb + 3 * gscale, -11.1], 0.12, 0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 1 });
  const levelPts = Array.from({ length: 13 }, (_, k) => [lerp(gx0, gx1, k / 12), gyb + gscale * (0.8 + 3.0 * Math.pow(k / 12, 1.6) + 0.35 * Math.sin(k * 1.7))]);
  const lvlMat = kit.mat(0x7fe3ff, { unique: true, emissive: 0x7fe3ff, emissiveIntensity: 1 });
  const lvl = levelPts.slice(1).map(() => movRod(room, lvlMat, 0.13));
  const L3 = kit.label(scene, '3 m', crW(8.6, gyb + 3 * gscale + 0.1, -11), 1.6, { color: '#ffb0a0' });
  const Lauto = kit.label(scene, 'CLOSING…', crW(0, 4.6, -10.5), 2.2, { color: '#ffe066' });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.6); gus.visible = false;
  const zzz = kit.bubble(scene, 'Zzz…', [0, 0, 0], 3.2), what = kit.bubble(scene, '?!', [0, 0, 0], 3.2), plan = kit.bubble(scene, 'All planned.', [0, 0, 0], 3.2);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2);
  [zzz, what, plan, next].forEach(b => (b.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const bgDay = scene.background, fogDay = scene.fog.color.clone();
  const mkSky = (top, hor) => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  const bgStorm = mkSky('#5d6670', '#9aa3ab'), fogStorm = new THREE.Color('#9aa3ab');

  // gate state as a function of time: {psi, gb, arm, fill}
  const gateState = (t, sd) => {
    const st = { psi: PSI_O, gb: GB.dock, arm: 1, fill: 0, hidden: false, dock: 'dry' };
    if (t < T0(6)) { st.hidden = true; st.arm = 0; st.dock = 'cover'; return st; }
    if (t < T0(8)) {                                                       // S6 rise in closed position, S7 lift off
      st.psi = PSI_C; st.arm = 0; st.dock = 'cover';
      st.gb = lerp(-34, 0, prog(t, T0(6) + 0.2, 1.4, ease.out)) + 5 * prog(t, T0(7), 0.6, ease.out) + (t >= T0(7) ? Math.sin((t - T0(7)) * 6) * 0.6 : 0);
      return st;
    }
    if (t < T0(9)) {                                                       // S8 swing into the docks, settle
      const k = prog(t, T0(8), 1.9, ease.inOut);
      st.psi = lerp(PSI_C, PSI_O, k); st.gb = lerp(5, GB.dock, prog(t, T0(8) + 1.6, 1.4)); st.arm = 0; st.dock = 'drain';
      st.dockLvl = lerp(0, DOCK_FLOOR, prog(t, T0(8) + 2.2, 1.8)); return st;
    }
    if (t < T0(10)) { st.arm = prog(t, T0(9) + 0.1, 2.2, ease.out); return st; }
    if (t < T0(12)) {                                                      // S10-S11 swing a bit, rise and sink
      st.dock = 'wet'; const w = clamp((T0(11) + 0.6 - t) / 0.6, 0, 1) * prog(t, T0(10), 0.5);
      st.psi = PSI_O + 0.13 * Math.sin((t - T0(10)) * 2.4) * w; st.gb = GB.float + 4 * Math.sin((t - T0(10)) * 3.1) * w; return st;
    }
    if (t < T0(14)) { st.dock = t >= T0(13) ? 'wet' : 'dry'; if (t >= T0(13)) st.dockLvl = lerp(DOCK_FLOOR, 0, prog(t, T0(13), 1.0)); return st; }
    if (t < T0(15)) {                                                      // S14 float out and meet in the middle
      st.dock = 'wet'; st.gb = lerp(GB.dock, GB.float, prog(t, T0(14), 0.8));
      st.psi = lerp(PSI_O, PSI_C, prog(t, T0(14) + 0.3, D(14) - 0.6, ease.inOut)); return st;
    }
    if (t < T0(16)) {                                                      // S15 fill and sink
      st.dock = 'wet'; st.psi = PSI_C; st.fill = prog(t, T0(15) + 0.2, D(15) * 0.75, ease.inOut);
      st.gb = lerp(GB.float, GB.sunk, prog(t, T0(15) + 0.6, D(15) * 0.7, ease.inOut)); return st;
    }
    if (t < T0(17)) {                                                      // S16 float up to drain
      st.dock = 'wet'; st.psi = PSI_C; st.fill = 1 - 0.4 * prog(t, T0(16) + 0.3, 1.2);
      st.gb = lerp(GB.sunk, GB.drain, prog(t, T0(16) + 0.4, 1.6, ease.inOut)); return st;
    }
    if (t < T0(18)) {                                                      // S17 Gus ride: parked -> flood -> swing out
      st.dock = 'wet'; st.dockLvl = lerp(DOCK_FLOOR, 0, prog(t, T0(17) + 0.6, 0.9));
      st.gb = lerp(GB.dock, GB.float, prog(t, T0(17) + 1.0, 0.6));
      st.psi = lerp(PSI_O, PSI_C, prog(t, T0(17) + 1.3, 2.2, ease.inOut)); return st;
    }
    return st;                                                             // S18+ parked in dry docks
  };

  // ---------------- timeline ----------------
  on(t => {
    // camera first so camera-relative effects (rain) use this frame's camera
    dir.apply(t);
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    storm.k = t >= T0(13) && t < T0(18) ? prog(t, T0(13), 0.8) : 0;
    storm.surge = t >= T0(15) && t < T0(18) ? 2.6 * prog(t, T0(15) + 1.0, 1.6) : 0;
    storm.drain = t >= T0(16) && t < T0(17) ? 1.2 * prog(t, T0(16), 0.8) * (1 - prog(t, T0(16) + 2.2, 1.6)) : 0;
    if (storm.k > 0) {
      scene.background = bgStorm; scene.fog.color.copy(fogDay).lerp(fogStorm, storm.k); hemi.intensity = 1.5 - 0.6 * storm.k; sun.intensity = 2.6 - 1.4 * storm.k;
    } else if (t < T0(19) - 0.3) {
      scene.background = bgDay; scene.fog.color.copy(fogDay); hemi.intensity = 1.5; sun.intensity = 2.6;
    } else { sun.intensity = 2.6; }
    // clouds: far on the horizon in S4, overhead in the storm
    clouds.visible = (t >= T0(4) && t < T0(5)) || storm.k > 0;
    clouds.position.set(storm.k > 0 ? 250 + (t - T0(13)) * 8 : 30 * (t - T0(4)), storm.k > 0 ? 140 : 0, 0);
    sea.material.opacity = t >= T0(15) && t < T0(16) + 0.2 ? 1 - 0.45 * prog(t, T0(15), 0.4) : 1;
    sea.userData.update(t);
    rainFx.userData.update(t, camera.position, storm.k);
    const sunX = t >= T0(18) && t < T0(19) ? CR.x : 0, sunZ = t >= T0(18) && t < T0(19) ? CR.z : 0;
    sun.target.position.set(sunX, 0, sunZ); sun.position.set(sunX + 120 + 120 * prog(t, T0(19) - 0.3, 1.6), sun.position.y, sunZ + 140);

    // S1-S4 dam
    const damOn = t >= T0(1) && t < T0(5);
    dam.visible = damTop.visible = damOn;
    const dk = prog(t, T0(1) + 0.2, 1.5, ease.out) * (1 - prog(t, T0(4) + 0.2, 1.4, ease.inOut));
    dam.position.y = lerp(-40, -6, dk); damTop.position.y = dam.position.y + 14.6;
    showPop(honk, t, T0(3) + 0.5, T0(4));
    if (honk.visible) { const b = H1.position; honk.position.set(b.x + 20, 15, 62); }

    // S5 dimension
    [dimRod, ...ticks].forEach(o => (o.visible = t >= T0(5) && t < T0(6)));
    if (dimRod.visible) dimRod.scale.y = Math.max(0.01, dimRod.userData.len * prog(t, T0(5) + 0.2, 1.0, ease.out));
    showPop(L360, t, T0(5) + 1.2, T0(6));

    // gates
    for (const sd of sides) {
      const st = gateState(t, sd);
      setGate(sd, st.psi, st.gb, st.arm, st);
      sd.fills.forEach(f => { f.visible = st.fill > 0.01; f.scale.y = Math.max(0.01, st.fill); f.position.y = 1 + 10 * st.fill; });
      const dkk = docks.find(d => d.sg === sd.sg);
      dkk.cover.visible = st.dock === 'cover';
      const lvl = st.dockLvl ?? (st.dock === 'wet' ? 0 : st.dock === 'drain' ? 0 : DOCK_FLOOR - 1);
      dkk.dWater.visible = lvl > DOCK_FLOOR + 0.2 && st.dock !== 'cover'; dkk.dWater.position.y = lvl + (storm.k > 0 ? Math.sin(t * 2) * 0.4 : 0);
      dkk.door.visible = st.dock !== 'cover'; dkk.door.position.y = st.dock === 'wet' || st.dock === 'drain' ? DOCK_FLOOR - 16 : DOCK_FLOOR;
      if ((t >= T0(13) && t < T0(14)) || (t >= T0(17) && t < T0(17) + 0.6)) dkk.door.position.y = DOCK_FLOOR;
    }
    // x-ray of the gates in S15
    const xr = t >= T0(15) && t < T0(16) + 0.2 ? prog(t, T0(15), 0.4) : 0;
    gateMat.opacity = 1 - 0.6 * xr; gateMat.depthWrite = xr < 0.4; gateTopMat.opacity = 1 - 0.5 * xr;

    // S6 / S5 labels
    showPop(L210, t, T0(6) + 1.5, T0(7));
    dim22.visible = t >= T0(6) + 2.6 && t < T0(7); if (dim22.visible) dim22.scale.y = Math.max(0.01, dim22.userData.len * prog(t, T0(6) + 2.6, 0.6));
    showPop(L22, t, T0(6) + 3.0, T0(7));
    // S9 pitches + 237
    pitches.forEach((g, k) => { vis(g, t, T0(9) + 2.4 + k * 0.5, T0(10)); if (g.visible) kit.popScale(g, prog(t, T0(9) + 2.4 + k * 0.5, 0.5, ease.back)); });
    showPop(L237, t, T0(9) + 1.2, T0(10));
    showPop(warn, t, T0(10) + 0.5, T0(11) + 0.4);
    // S12 ball joint x-ray
    const bx = t >= T0(12) && t < T0(13) ? prog(t, T0(12), 0.5) : 0;
    sides.forEach(sd => { sockMat.opacity = 1 - 0.75 * bx; sockMat.depthWrite = bx < 0.5; sd.cap.visible = bx < 0.5; sd.ball.rotation.set(Math.sin(t * 1.4) * 0.5 * bx, sd.pivot.rotation.y + t * 0.8 * bx, Math.cos(t * 1.1) * 0.4 * bx); });
    ballMat.emissiveIntensity = bx * (0.18 + 0.12 * Math.sin(t * 6));
    showPop(L10, t, T0(12) + 0.6, T0(13)); showPop(L680, t, T0(12) + 2.6, T0(13));

    // S16 flow arrows + foam on the sea side of the gates
    flowArrows.forEach((a, k) => {
      a.visible = t >= T0(16) + 0.8 && t < T0(17);
      const z = -150 + (k % 5) * 70 + 10, u = ((t - T0(16)) * 0.45 + k * 0.17) % 1, x0 = xb(z);
      a.position.set(x0 + 60 - u * 120, 3.5, z); a.scale.setScalar(u < 0.1 ? u * 10 : u > 0.9 ? (1 - u) * 10 : 1);
    });
    foam.forEach((f, k) => {
      f.m.visible = (t >= T0(15) + 1.2 && t < T0(17));
      const z = -175 + f.a * 350, x = xb(z) - 12 - f.b * 40 - ((t * 9 + k * 7) % 30);
      f.m.position.set(x, storm.surge + 0.6 + Math.sin(t * 4 + k) * 0.5, z);
    });

    // S18 control room
    const lk = prog(t, T0(18) + 0.3, D(18) * 0.55, ease.linear);
    lvl.forEach((m, k) => { const a = levelPts[k], b = levelPts[k + 1]; const kk = clamp(lk * 12 - k); setRod(m, [a[0], a[1], -11.1], [b[0], b[1], -11.1], kk); m.visible = kk > 0.01; });
    const press = prog(t, T0(18) + 0.3 + D(18) * 0.58, 0.25) * (1 - prog(t, T0(18) + 0.3 + D(18) * 0.58 + 0.5, 0.4));
    btn.position.y = 3.8 - 0.6 * press; btn.material.emissiveIntensity = 0.3 + 1.2 * press + (t > T0(18) + D(18) * 0.6 ? 0.6 * Math.abs(Math.sin(t * 6)) : 0);
    chair.rotation.y = Math.sin(t * 0.9) * 0.5;
    screens.forEach((s, k) => { s.material.emissive.setHex(t > T0(18) + 0.3 + D(18) * 0.6 ? 0x8a1d12 : 0x0c3d66); s.material.emissiveIntensity = 0.5 + 0.2 * Math.sin(t * 5 + k); });
    showPop(L3, t, T0(18) + 0.6, T0(19));
    showPop(Lauto, t, T0(18) + 0.3 + D(18) * 0.62, T0(19));

    // titles
    showPop(title, t, T0(19) + 0.6, T0(20));
    showPop(sub, t, T0(19) + 1.2, T0(20));
    if (title.visible || sub.visible) {
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      title.position.copy(camera.position).addScaledVector(fwd, 60).addScaledVector(up, 14);
      sub.position.copy(camera.position).addScaledVector(fwd, 60).addScaledVector(up, 6.5);
    }

    // Gus: rides a gate out of the dock (S17), sits on the ball joint (S20)
    let gOn = false;
    const g0 = sides[0];
    if (t >= T0(17) && t < T0(18)) {
      gOn = true;
      const p = gusAt(t); p.y += 0.2;
      gus.position.copy(p);
      const awake = t >= T0(17) + 2.4;
      gus.rotation.set(awake ? 0 : 0.0, -g0.pivot.rotation.y + 2.2 + (awake ? Math.sin(t * 7) * 0.25 : 0), awake ? 0 : -0.25);
      gus.scale.set(2.6, awake ? 2.6 : 2.3, 2.6);
      gus.userData.flap(t, awake && t < T0(17) + 2.8);
      [zzz, what, plan].forEach(b => b.position.set(p.x - 0.5, p.y + 4.4, p.z));
    } else if (t >= T0(20) - 0.1) {
      gOn = true; const k = prog(t, T0(20) - 0.1, 1.2, ease.out);
      gus.position.set(JX + lerp(-40, 0, k), JY + 5 + lerp(25, 0, k), -JZ + lerp(30, 0, k)); gus.rotation.set(0, 0.6 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.scale.setScalar(2.6);
      gus.userData.flap(t, k < 0.98);
      next.position.set(JX - 1, JY + 10.5, -JZ);
    }
    gus.visible = gOn;
    showPop(zzz, t, T0(17) + 0.2, T0(17) + 2.3);
    showPop(what, t, T0(17) + 2.4, T0(17) + 3.2);
    showPop(plan, t, T0(17) + 3.3, T0(18));
    showPop(next, t, T0(20) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.35 }));
  const J = [JX, JY, -JZ];
  dir.add({ t0: 0, from: { pos: [-330, 9, 79], look: [-260, 6, 60] }, to: { pos: [-60, 12, 80], look: [10, 4, 52] }, ease: ease.linear, push: 0, drift: 0.35 })
    .add({ t0: T0(1), from: { pos: [-100, 36, 140], look: [DAMX, 0, 10] }, to: { pos: [-40, 20, 85], look: [DAMX, 6, -30] }, drift: 0.8 })
    .add({ t0: T0(2), from: { pos: [-62, 24, 112], look: [-35, 10, 62] }, to: { pos: [0, 20, 102], look: [0, 10, 30] }, drift: 0.8 })
    .add({ t0: T0(4), from: { pos: [-110, 11, 98], look: [-40, 8, 60] }, to: { pos: [70, 15, 100], look: [130, 8, 48] }, drift: 0.5, push: 0.1 })
    .add({ t0: T0(5), from: { pos: [-280, 50, -170], look: [-150, 0, 0] }, to: { pos: [-260, 45, 170], look: [-150, 5, 0] }, drift: 0.3, push: 0.1 })
    .add({ t0: T0(6), from: { pos: [240, 40, 130], look: [20, 8, -30] }, to: { pos: [215, 36, -90], look: [20, 10, 20] }, drift: 0.4 })
    .add({ t0: T0(7), from: { pos: [180, 110, 200], look: [-20, 0, -20] }, to: { pos: [150, 130, 110], look: [-20, 0, -120] }, drift: 0.5 });
  // S8: chase the north gate as it swings into its dock
  const gMid = t => { const st = gateState(t, sides[0]); return gatePoint(sides[0], GW / 2, st.gb + 12, st.psi); };
  dir.follow(T0(8), (t, u) => { const g = gMid(t), a = lerp(0.5, 1.6, u), r = lerp(110, 80, u); return { pos: [g.x + Math.cos(a) * r, g.y + lerp(55, 40, u), g.z + Math.sin(a) * r], look: [g.x, g.y, g.z] }; });
  dir.add({ t0: T0(9), from: { pos: [210, 30, -50], look: [70, 14, -260] }, to: { pos: [-30, 34, -70], look: [-10, 12, -290] }, push: 0.05, drift: 0.35 })
    .add({ t0: T0(10), from: { pos: [-140, 30, -100], look: [-30, 10, -290] }, to: { pos: [70, 24, -95], look: [JX, JY, -JZ] }, drift: 0.5 })
    .add({ t0: T0(12), orbit: { center: [JX, 0, -JZ], radius: 62, radius2: 48, height: 30, height2: 26, a0: -0.6, a1: 1.9, lookY: JY + 1 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [120, 90, 10], look: [-30, 0, -230] }, to: { pos: [170, 140, 90], look: [20, 0, -60] }, drift: 0.5, push: 0.1 })
    .add({ t0: T0(15), from: { pos: [-150, 36, -140], look: [-10, 0, -90] }, to: { pos: [-110, 24, -10], look: [20, 0, -60] }, drift: 0.5 })
    .add({ t0: T0(16), from: { pos: [180, 38, 80], look: [40, 0, 0] }, to: { pos: [130, 26, -50], look: [20, 0, -40] }, drift: 0.5 });
  // S17: follow Gus on the gate
  const gusAt = t => { const st = gateState(t, sides[0]); return gatePoint(sides[0], GW * 0.62, st.gb + 22, st.psi); };
  dir.follow(T0(17), (t, u) => {
    const g = gusAt(t), a = lerp(0.9, 2.0, u), r = lerp(26, 15, u), h = lerp(9, 5, u);
    return { pos: [g.x + Math.cos(a) * r, g.y + h, g.z + Math.sin(a) * r], look: [g.x, g.y + 2, g.z] };
  });
  dir.add({ t0: T0(18), from: { pos: crW(-14, 9, 16), look: crW(-2, 6, -30) }, to: { pos: crW(10, 8, 12), look: crW(2, 7, -30) }, push: 0, drift: 0.4 })
    .add({ t0: T0(19), from: { pos: [150, 12, 100], look: [0, 14, -130] }, to: { pos: [90, 16, 50], look: [-30, 14, -180] }, drift: 0.4, push: 0.05 })
    .add({ t0: T0(20), from: { pos: [JX - 26, JY + 9, -JZ + 22], look: [JX, JY + 5, -JZ] }, to: { pos: [JX + 8, JY + 28, -JZ + 26], look: [JX, JY + 6, -JZ] }, push: 0, drift: 0.9 });

  if (globalThis.MK_DEBUG) { scene.fog.near = 1e5; scene.fog.far = 2e5; clouds.scale.setScalar(0.001); dir.shots.length = 0; dir.punches.length = 0; dir.add({ t0: 0, from: { pos: [0, 900, 1], look: [0, 0, 0] }, to: { pos: [0, 900, 1], look: [0, 0, 0] }, push: 0, drift: 0 }); }
  // framing checks: raycast key close shots against the barrier/joints
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== river && o !== seaOut) occ.push(o); });
  for (const sd of sides) setGate(sd, PSI_O, GB.dock, 1);
  scene.updateMatrixWorld(true);
  const checks = [['joint S12', [JX + Math.sin(1.9) * 48, 26, -JZ + Math.cos(1.9) * 48], J], ['joint S20', [JX - 26, JY + 9, -JZ + 22], [JX, JY + 5, -JZ]]];
  for (const [n, a, b] of checks) if (!kit.isClear(occ.filter(o => !sides.some(s => s.jg === o.parent)), a, b, 3)) console.error('framing: blocked', n);

  // punches on punchlines and numbers
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(7), T0(11), T0(13), at(/^360/), at(/^210/), at(/^22\b/), at(/^237/), at(/^10\b/), at(/^680/), at(/^3\b/), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(5) + 1.2, T0(6) + 1.5, T0(6) + 3.0, T0(9) + 1.2, T0(12) + 0.6, T0(12) + 2.6, T0(19) + 0.6, T0(17) + 3.3, T0(3) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.4, type: 'thud' }, { t: T0(8) + 3.0, type: 'thud' }, { t: T0(14) + D(14) - 0.2, type: 'thud' }, { t: T0(11), type: 'ding' }, { t: T0(18) + 0.3 + D(18) * 0.58, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
