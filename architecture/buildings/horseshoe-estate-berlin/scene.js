// Horseshoe Estate (Hufeisensiedlung), Berlin-Britz — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: the Ice Age pond sits in a hollow at the origin. The horseshoe (radius R) wraps around it, open toward +z.
// The long straight block ("the long rows") runs along x behind the horseshoe at z = LZ, with an avenue behind it.
// Terraced rows with gardens fill both sides. The crowded old-city street of the hook is far away at OC.
import { instBoxes, instGeo, forest, withFollow, placeHud, local, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xc8553d, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const R = 56, D = 10, HH = 10.2;              // horseshoe radius (centre line), depth, wall height
  const PR = 14, SH = 20, HR = 48, PY = -1.6;   // pond radius, shore radius, hollow rim radius, pond floor height
  const PH0 = 0.62, PH1 = 2 * Math.PI - 0.62;   // horseshoe angular span (gap toward +z)
  const LZ = -112;                              // long block centre line
  const OC = V3(2200, 0, 0);                    // old city street origin
  const groundY = r => r <= SH ? PY : r >= HR ? 0 : PY * (1 - (r - SH) / (HR - SH));
  const CH = V3(3, PY, 16.5), GUSF = V3(-5, PY, 17.2);
  const hp = (phi, r = R) => [r * Math.sin(phi), r * Math.cos(phi)];

  // ---------------- materials ----------------
  const grassM = kit.mat(0x9ccf7a, { unique: true }), lawnM = kit.mat(0x92c86e, { unique: true });
  const crownM = kit.mat(0x6faa55, { unique: true }), crown2M = kit.mat(0x5f9a4a, { unique: true }), trunkM = kit.mat(0x8a6a4a);
  const roadM = kit.mat(0x8f8a80, { unique: true }), pathM = kit.mat(0xe8dcc0, { unique: true }), walkM = kit.mat(0xcfc8b8, { unique: true });
  const wallM = kit.mat(0xf3efe6, { unique: true }), roofM = kit.mat(0x9a8f84, { unique: true }), plinthM = kit.mat(0xd8cfc0, { unique: true });
  const winM = kit.mat(0x3c4a57, { unique: true, emissive: 0xffc870, emissiveIntensity: 0 }), frameM = kit.mat(0xffffff, { unique: true });
  const waterM = kit.mat(0x6fb3d2, { unique: true, roughness: 0.3, metalness: 0.1 });
  const greyLog = new THREE.Color(0xc9c6bf), blueLog = new THREE.Color(0x2f62c9), greyWall = new THREE.Color(0xd2cfc8), redWall = new THREE.Color(0xa8432f);
  const NB = 12;
  const logM = Array.from({ length: NB }, () => kit.mat(0xc9c6bf, { unique: true }));
  const longM = Array.from({ length: 10 }, () => kit.mat(0xd2cfc8, { unique: true }));
  const fenceM = kit.mat(0xf6f2e8), bedM = kit.mat(0x7a5a3c), vegM = kit.mat(0x4f9a3e);

  // ---------------- ground with the hollow ----------------
  { const g = new THREE.RingGeometry(HR, 1400, 72, 1); const m = new THREE.Mesh(g, grassM); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); }
  { const g = new THREE.RingGeometry(SH, HR + 0.2, 96, 6); const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) { const r = Math.hypot(pa.getX(i), pa.getY(i)); pa.setZ(i, groundY(Math.min(r, HR))); }
    g.rotateX(-Math.PI / 2); g.computeVertexNormals(); const m = new THREE.Mesh(g, lawnM); m.receiveShadow = true; scene.add(m); }
  { const m = new THREE.Mesh(new THREE.CircleGeometry(SH + 0.1, 48), kit.mat(0xb7b08a)); m.rotation.x = -Math.PI / 2; m.position.y = PY; m.receiveShadow = true; scene.add(m); }
  const pond = new THREE.Mesh(new THREE.CircleGeometry(PR, 48), waterM); pond.rotation.x = -Math.PI / 2; pond.position.y = PY + 0.06; scene.add(pond);
  // reeds and stones on the pond edge
  { const r = rng(3), L = [], S2 = []; for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, d = PR - 0.3 + r() * 1.6; L.push({ p: [Math.cos(a) * d, PY, Math.sin(a) * d], s: [0.12, 0.8 + r() * 1.0, 0.12], r: r() }); }
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = PR + 1.5 + r() * 3; S2.push({ p: [Math.cos(a) * d, PY + 0.1, Math.sin(a) * d], s: [0.5 + r() * 0.5, 0.3, 0.5 + r() * 0.4], r: r() }); }
    const reed = new THREE.BoxGeometry(1, 1, 1); reed.translate(0, 0.5, 0); instGeo(scene, reed, kit.mat(0x5e8f3c), L, false); instBoxes(scene, kit.mat(0xa8a294), S2, false); }
  // lily pads + ducks
  { const r = rng(9), L = []; for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 3 + r() * (PR - 4); L.push({ p: [Math.cos(a) * d, PY + 0.09, Math.sin(a) * d], s: [0.9, 0.04, 0.9] }); } instGeo(scene, new THREE.CylinderGeometry(0.6, 0.6, 1, 10), kit.mat(0x4f8f3e), L, false); }
  const ducks = [0, 1, 2, 3].map(k => { const g = new THREE.Group(); scene.add(g); const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), kit.mat(k % 2 ? 0x8a6a4a : 0xf6f2e8)); b.scale.set(1.4, 0.8, 0.9); g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), kit.mat(0x2f7a4a)); h.position.set(0.4, 0.32, 0); g.add(h); return { g, r: 6 + k * 1.8, ph: k * 1.6 }; });
  // ring path at the top of the hollow and paths down the slope
  { const m = new THREE.Mesh(new THREE.RingGeometry(HR - 0.1, R - D / 2 - 0.2, 72), pathM); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; scene.add(m); }
  // flat cover disc used while the naive courtyard blocks stand on the site
  const cover = new THREE.Mesh(new THREE.CircleGeometry(HR + 0.5, 48), grassM); cover.rotation.x = -Math.PI / 2; cover.position.y = 0.03; scene.add(cover);

  // ---------------- streets around the estate ----------------
  const roads = [[0, R + D / 2 + 9, 600, 10], [0, LZ - 17, 700, 14], [-170, 0, 10, 600], [170, 0, 10, 600], [0, 150, 600, 10]];
  roads.forEach(([x, z, w, d]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadM); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); m.receiveShadow = true; scene.add(m); });
  // curved ring street hugging the horseshoe's outer face
  { const m = new THREE.Mesh(new THREE.RingGeometry(R + D / 2 + 2, R + D / 2 + 9, 72, 1, PH0, PH1 - PH0), roadM); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.PI / 2; m.position.y = 0.035; scene.add(m); }

  // ---------------- the horseshoe ----------------
  const NSEG = 48, segs = [];
  const dPhi = (PH1 - PH0) / NSEG, chord = 2 * R * Math.sin(dPhi / 2) + 0.35;
  for (let i = 0; i < NSEG; i++) {
    const phi = PH0 + (i + 0.5) * dPhi, [x, z] = hp(phi);
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = phi; scene.add(g);
    kit.box(g, [chord, HH, D], 0, [0, 0, 0], { material: wallM });
    kit.box(g, [chord + 0.1, 0.8, D + 0.4], 0, [0, 0, 0], { material: plinthM });
    kit.box(g, [chord + 0.05, 0.7, D + 0.6], 0, [0, HH, 0], { material: roofM });
    const w = [], f = [], bl = [], sl = [], pa = [];
    for (let s = 0; s < 3; s++) {
      const y = 1.2 + s * 3.0;
      for (const cx of [-chord / 4, chord / 4]) { w.push({ p: [cx, y + 0.5, D / 2 + 0.04], s: [1.3, 1.6, 0.1] }); f.push({ p: [cx, y + 0.35, D / 2 + 0.06], s: [1.6, 0.18, 0.14] }); }
      // garden side: a loggia per storey with a window beside it
      bl.push({ p: [-chord / 4, y, -D / 2 - 0.12], s: [2.3, 2.7, 0.25] });
      sl.push({ p: [-chord / 4, y - 0.1, -D / 2 - 0.7], s: [2.5, 0.22, 1.3] });
      pa.push({ p: [-chord / 4, y + 0.1, -D / 2 - 1.3], s: [2.5, 0.95, 0.12] });
      w.push({ p: [chord / 4, y + 0.5, -D / 2 - 0.04], s: [1.3, 1.6, 0.1] });
    }
    instBoxes(g, winM, w, false); instBoxes(g, frameM, f, false); instBoxes(g, logM[Math.floor(i / NSEG * NB)], bl, false); instBoxes(g, frameM, sl); instBoxes(g, frameM, pa, false);
    segs.push({ g, i, phi, x, z });
  }
  // the measuring line along the inner foot of the facade (S5)
  const ticks = [];
  for (let k = 0; k < 120; k++) { const phi = PH0 + (k + 0.5) * (PH1 - PH0) / 120, [x, z] = hp(phi, R - D / 2 - 1.6); const m = kit.box(scene, [2.0, 0.25, 0.45], 0xff7a5c, [x, 0.1, z]); m.rotation.y = phi; m.material = kit.mat(0xff7a5c, { emissive: 0xff5a3a, emissiveIntensity: 0.4 }); m.visible = false; ticks.push(m); }
  // sight lines from windows to the pond (S6)
  const sight = [];
  for (let k = 0; k < 12; k++) { const phi = PH0 + 0.2 + k * (PH1 - PH0 - 0.4) / 11, [x, z] = hp(phi, R - D / 2 - 1.3); const m = kit.rod(scene, [x, 2.4 + (k % 3) * 3, z], [0, PY + 0.5, 0], 0.18, 0xffd34a); m.material = kit.mat(0xffd34a, { emissive: 0xffb020, emissiveIntensity: 0.5 }); kit.growRod(m, 0); sight.push(m); }

  // ---------------- garden trees inside the horseshoe ----------------
  const gardenTrees = new THREE.Group(); scene.add(gardenTrees);
  { const r = rng(12), L = []; for (let i = 0; i < 60; i++) { const a = r() * Math.PI * 2, d = 24 + r() * 14; const x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 14 && x > -18 && x < 22) continue; L.push({ p: [x, groundY(d), z], s: 1.3 + r() * 0.8 }); } forest(gardenTrees, kit, L, crownM, trunkM); }
  // wildflower clumps and low bushes on the garden slope
  { const r = rng(77), F = [[], [], []], B = []; for (let i = 0; i < 520; i++) { const a = r() * Math.PI * 2, d = SH + 1 + r() * (HR - SH - 2), x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.hypot(x - GUSF.x, z - GUSF.z) < 3 || Math.hypot(x - CH.x, z - CH.z) < 3.5) continue; if (i % 5 === 0) B.push({ p: [x, groundY(d) + 0.3, z], s: [1.1, 0.7, 1.1], r: r() }); else F[i % 3].push({ p: [x, groundY(d) + 0.12, z], s: [0.35, 0.3, 0.35], r: r() }); }
    const ico = new THREE.IcosahedronGeometry(1, 0); [0xffd34a, 0xf6f2e8, 0xd9668a].forEach((c, k) => instGeo(gardenTrees, ico, kit.mat(c), F[k], false)); instGeo(gardenTrees, ico, kit.mat(0x5f9a4a), B); }
  // allotment-style beds inside the ring path
  const beds = new THREE.Group(); scene.add(beds);
  { const r = rng(14), L = [], V = []; for (let k = 0; k < 30; k++) { const a = PH0 + 0.1 + k * (PH1 - PH0 - 0.2) / 29, d = 37; const x = Math.sin(a) * d, z = Math.cos(a) * d, gy = groundY(d); L.push({ p: [x, gy + 0.02, z], s: [2.6, 0.25, 1.4], r: a }); V.push({ p: [x, gy + 0.27, z], s: [2.0, 0.35, 0.9], r: a }); } instBoxes(beds, bedM, L, false); instBoxes(beds, vegM, V, false); }

  // ---------------- naive courtyard blocks (S1-S3) ----------------
  const naive = [];
  for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) {
    const g = new THREE.Group(); g.position.set(gx * 48, 0, gz * 48); scene.add(g);
    const H = 15, cw = 36, t = 11, gm = kit.mat([0xb9b3a8, 0xc4b79c, 0xa9a59e][(gx + gz + 3) % 3]);
    kit.box(g, [cw, H, t], 0, [0, 0, -cw / 2 + t / 2], { material: gm }); kit.box(g, [cw, H, t], 0, [0, 0, cw / 2 - t / 2], { material: gm });
    kit.box(g, [t, H, cw - 2 * t], 0, [-cw / 2 + t / 2, 0, 0], { material: gm }); kit.box(g, [t, H, cw - 2 * t], 0, [cw / 2 - t / 2, 0, 0], { material: gm });
    kit.box(g, [cw + 0.4, 0.8, cw + 0.4], 0, [0, H, 0], { material: kit.mat(0x6e6560) });
    const w = []; for (let s = 0; s < 4; s++) for (let k = -3; k <= 3; k++) { const y = 1.6 + s * 3.3, o = k * 4.6;
      w.push({ p: [o, y, cw / 2 + 0.05], s: [1.4, 1.8, 0.1] }, { p: [o, y, -cw / 2 - 0.05], s: [1.4, 1.8, 0.1] }, { p: [cw / 2 + 0.05, y, o], s: [0.1, 1.8, 1.4] }, { p: [-cw / 2 - 0.05, y, o], s: [0.1, 1.8, 1.4] });
      if (Math.abs(k) <= 1) w.push({ p: [o * 0.9, y, cw / 2 - t - 0.05], s: [1.2, 1.6, 0.1] }, { p: [o * 0.9, y, -cw / 2 + t + 0.05], s: [1.2, 1.6, 0.1] }, { p: [cw / 2 - t - 0.05, y, o * 0.9], s: [0.1, 1.6, 1.2] }, { p: [-cw / 2 + t + 0.05, y, o * 0.9], s: [0.1, 1.6, 1.2] }); }
    instBoxes(g, kit.mat(0x3a3f47), w, false);
    kit.box(g, [cw - 2 * t, 0.06, cw - 2 * t], 0x6f6a62, [0, 0.02, 0]);   // dark paved yard
    naive.push({ g, d: Math.hypot(gx, gz) });
  }
  const naiveRoads = new THREE.Group(); scene.add(naiveRoads);
  for (const c of [-24, 24]) { const a = new THREE.Mesh(new THREE.PlaneGeometry(12, 170), roadM); a.rotation.x = -Math.PI / 2; a.position.set(c, 0.05, 0); naiveRoads.add(a); const b = new THREE.Mesh(new THREE.PlaneGeometry(170, 12), roadM); b.rotation.x = -Math.PI / 2; b.position.set(0, 0.05, c); naiveRoads.add(b); }
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe07a, fog: false })); scene.add(sunDisc);
  const kids = [0, 1, 2].map(k => local(kit, scene, [24, 0, -6 + k * 5], CLOTH[k + 1], 0.9));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), kit.mat(0xffffff)); scene.add(ball);

  // ---------------- the long straight block ("the long rows") ----------------
  const LX0 = -150, LX1 = 150, LH = 10.2, LD = 10;
  const longBlock = new THREE.Group(); scene.add(longBlock);
  const longParts = [];
  for (let k = 0; k < 10; k++) {
    const x0 = LX0 + k * 30, g = new THREE.Group(); g.position.set(x0 + 15, 0, LZ); longBlock.add(g);
    kit.box(g, [30.2, LH, LD], 0, [0, 0, 0], { material: longM[k] });
    kit.box(g, [30.3, 0.7, LD + 0.6], 0, [0, LH, 0], { material: roofM });
    kit.box(g, [30.3, 0.8, LD + 0.3], 0, [0, 0, 0], { material: plinthM });
    const st = []; for (let j = 0; j < 2; j++) st.push({ p: [-7.5 + j * 15, 0, -LD / 2 - 0.3], s: [2.4, LH - 0.6, 0.7] });   // stair towers on the street side
    instBoxes(g, frameM, st);
    longParts.push(g);
  }
  // stamped windows on the street face (S8)
  const stamps = [];
  { const geo = new THREE.BoxGeometry(1, 1, 1);
    for (let x = LX0 + 2.5; x < LX1 - 2; x += 3.0) for (let s = 0; s < 3; s++) {
      const isDoor = s === 0 && (Math.round((x - LX0) / 3) % 5 === 2);
      const g = new THREE.Group(); g.position.set(x, 0, LZ - LD / 2 - 0.08); scene.add(g);
      const fr = new THREE.Mesh(geo, frameM); fr.scale.set(isDoor ? 1.5 : 1.7, isDoor ? 2.5 : 1.9, 0.12); fr.position.y = isDoor ? 1.25 : 1.6 + s * 3 + 0.95; g.add(fr);
      const gl = new THREE.Mesh(geo, isDoor ? kit.mat(0x2f62c9) : winM); gl.scale.set(isDoor ? 1.2 : 1.4, isDoor ? 2.2 : 1.6, 0.14); gl.position.set(0, fr.position.y - (isDoor ? 0.1 : 0), -0.03); g.add(gl);
      if (!isDoor) { const bar = new THREE.Mesh(geo, frameM); bar.scale.set(0.12, 1.6, 0.16); bar.position.set(0, fr.position.y, -0.05); g.add(bar); }
      stamps.push({ g, x, s });
    } }
  // garden-side windows of the long block (always present once built)
  { const w = []; for (let x = LX0 + 2.5; x < LX1 - 2; x += 3.0) for (let s = 0; s < 3; s++) w.push({ p: [x, 1.6 + s * 3 + 0.95, LZ + LD / 2 + 0.05], s: [1.4, 1.6, 0.1] }); instBoxes(longBlock, winM, w, false); }
  // scaffolding + crane for the building site (S7)
  const site = new THREE.Group(); scene.add(site);
  { const L = []; for (let x = -60; x <= 60; x += 3) for (const y of [3.2, 6.4, 9.6]) L.push({ p: [x, y, LZ - LD / 2 - 1.6], s: [3.05, 0.15, 1.6] });
    for (let x = -60; x <= 60; x += 3) L.push({ p: [x, 0, LZ - LD / 2 - 2.3], s: [0.15, 10.5, 0.15] });
    instBoxes(site, kit.mat(0xb8916a), L, false); }
  const crane = kit.crane(site, [-20, LZ - 30], 40, 32);
  const pallet = []; for (let k = 0; k < 6; k++) pallet.push(kit.box(site, [3, 1.2, 2], 0xd8cfc0, [-35 + k * 5, 0, LZ - 26]));
  const load = kit.box(site, [4, 1.2, 2], 0xf3efe6, [0, 0, 0]);
  const workers = []; { const r = rng(31); for (let i = 0; i < 18; i++) { const p = local(kit, site, [0, 0, 0], [0xf2c14e, 0xe8762e, 0x2f6fb3][i % 3]); const hat = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6, 0, 6.28, 0, 1.6), kit.mat(0xffd34a)); hat.position.y = 1.62; p.add(hat); workers.push({ p, x0: -60 + r() * 100, z: LZ - 13 - r() * 14, v: (r() > 0.5 ? 1 : -1) * (3.5 + r() * 2.5), ph: r() * 10 }); } }

  // ---------------- terraced rows with gardens (S11, S14) ----------------
  const rows = [];
  const rowCols = [0xa8432f, 0xf2d27a, 0xf3efe6, 0x5b86c9, 0xa8432f, 0xe9b07a];
  const mkRow = (x, z0, n, dirn, phase, ci) => {
    // a row of n houses along z at x; gardens toward dirn (+1 = +x)
    const g = new THREE.Group(); g.position.set(x, 0, z0); scene.add(g);
    const col = kit.mat(rowCols[ci % rowCols.length]), w = [], dr = [], fe = [], bd = [], vg = [];
    kit.box(g, [7, 7.0, n * 6], 0, [0, 0, n * 3], { material: col });
    kit.box(g, [7.4, 0.5, n * 6 + 0.2], 0, [0, 7.0, n * 3], { material: roofM });
    for (let k = 0; k < n; k++) {
      const zc = k * 6 + 3;
      for (const s of [0, 1]) { w.push({ p: [-dirn * 3.55, 1.6 + s * 3, zc + 1.2], s: [0.1, 1.4, 1.4] }); w.push({ p: [dirn * 3.55, 1.6 + s * 3, zc], s: [0.1, 1.4, 2.0] }); }
      dr.push({ p: [-dirn * 3.56, 0, zc - 1.4], s: [0.12, 2.3, 1.1] });
      // garden strip: fence lines and a veg bed
      fe.push({ p: [dirn * 9, 0, zc + 3], s: [11, 0.9, 0.12] });
      bd.push({ p: [dirn * 9, 0.02, zc], s: [5, 0.3, 2.6] }); vg.push({ p: [dirn * 9, 0.3, zc], s: [4.2, 0.4, 1.8] });
    }
    fe.push({ p: [dirn * 14.5, 0, n * 3], s: [0.12, 0.9, n * 6] });
    instBoxes(g, winM, w, false); instBoxes(g, kit.mat([0x2f62c9, 0xf2c14e, 0x3a9a6a][ci % 3]), dr, false); instBoxes(g, fenceM, fe, false); instBoxes(g, bedM, bd, false); instBoxes(g, vegM, vg, false);
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(11, n * 6), lawnM); m.rotation.x = -Math.PI / 2; m.position.set(dirn * 9, 0.02, n * 3); g.add(m); }
    rows.push({ g, phase, d: Math.hypot(x, z0 + n * 3) });
  };
  { let ci = 0;
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 4; k++) mkRow(sx * (84 + k * 22), -86, 15, sx, 0, ci++);                  // first rows (S11)
      for (let k = 4; k < 7; k++) mkRow(sx * (84 + k * 22), -86, 15, sx, 1, ci++);                  // later phases (S14)
      for (let k = 0; k < 7; k++) mkRow(sx * (84 + k * 22), 30, 14, sx, k < 3 ? 1 : 2, ci++);
    }
    for (let k = 0; k < 5; k++) mkRow(-60 + k * 30, 165, 12, 1, 2, ci++);
  }
  // trees along the streets and in the fields beyond
  { const r = rng(21), L = [], L2 = [];
    for (let x = -300; x <= 300; x += 9) { L.push({ p: [x, 0, LZ - 26], s: 1.4 }); L.push({ p: [x + 4, 0, LZ - 8], s: 1.2 }); }
    for (let z = -100; z <= 150; z += 9) for (const x of [-164, 164, -176, 176]) L2.push({ p: [x, 0, z], s: 1.3 });
    for (let i = 0; i < 900; i++) { const x = (r() - 0.5) * 1100, z = (r() - 0.5) * 1100; if (Math.abs(x) < 260 && z > -190 && z < 200) continue; (r() > 0.5 ? L : L2).push({ p: [x, 0, z], s: 1.4 + r() * 1.4, sy: 1 + r() * 0.5 }); }
    forest(scene, kit, L, crownM, trunkM); forest(scene, kit, L2, crown2M, trunkM); }
  // the city skyline on the horizon (fogged)
  kit.city(scene, [-900, -700, 900, -420], { seed: 5, minH: 8, maxH: 30, cell: 24, fill: 0.6 });

  // ---------------- people, cars ----------------
  const walkers = [];
  { const r = rng(17);
    for (let i = 0; i < 28; i++) { const p = local(kit, scene, [0, 0, 0], CLOTH[i % CLOTH.length]); walkers.push({ p, ring: true, a0: r() * 6.28, rr: 22 + r() * 22, v: (r() > 0.5 ? 1 : -1) * (0.05 + r() * 0.05), ph: r() * 10 }); }
    for (let i = 0; i < 26; i++) { const p = local(kit, scene, [0, 0, 0], CLOTH[(i + 3) % CLOTH.length]); walkers.push({ p, street: true, x0: (r() - 0.5) * 300, z: LZ - 11 + (r() > 0.5 ? 0 : -12), v: (r() > 0.5 ? 1 : -1) * (1 + r()), ph: r() * 10 }); }
  }
  const cars = [];
  for (let k = 0; k < 12; k++) { const dirn = k % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, LZ - 17 + dirn * 2.4], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1][k % 6], dirn > 0 ? 0 : Math.PI); cars.push({ c, x0: -350 + k * 60, dirn }); }

  // ---------------- old city street (hook) ----------------
  const oldCity = new THREE.Group(); oldCity.position.copy(OC); scene.add(oldCity);
  const tramM = kit.mat(0xf2c14e);
  const trams = [];
  { const r = rng(41), W = [], A = [], cols = [0xb9b3a8, 0xc4b79c, 0xd8c7a0, 0xa9a59e, 0xc9b8a6];
    const facM = cols.map(c => kit.mat(c));
    for (const sz of [-1, 1]) for (let x = -320; x < 320; x += 14) {
      const h = 16 + Math.floor(r() * 3) * 3.2, ci = Math.floor(r() * cols.length);
      kit.box(oldCity, [14.1, h, 16], 0, [x + 7, 0, sz * 19], { material: facM[ci] });
      kit.box(oldCity, [14.3, 0.9, 16.4], 0, [x + 7, h, sz * 19], { material: kit.mat(0x6e6560) });
      for (let s = 1; s < Math.floor(h / 3.2); s++) for (let c = 0; c < 4; c++) W.push({ p: [x + 2 + c * 3.3, s * 3.2 + 0.6, sz * (11 - 0.05)], s: [1.4, 1.9, 0.12] });
      A.push({ p: [x + 7, 3.0, sz * 10.2], s: [11, 0.3, 1.8] });
    }
    instBoxes(oldCity, kit.mat(0x3a3f47), W, false); instBoxes(oldCity, kit.mat(0x8a4f3f), A, false);
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 22), roadM); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; oldCity.add(m); }
    for (const sz of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 4), walkM); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.05, sz * 9); oldCity.add(m); }
    const rl = []; for (const zz of [-2.2, -0.8, 0.8, 2.2]) rl.push({ p: [0, 0.04, zz], s: [700, 0.08, 0.15] }); instBoxes(oldCity, kit.mat(0x6a6a6a), rl, false);
    for (const [x0, zz, v] of [[-40, -1.5, 9], [120, 1.5, -9]]) { const g = new THREE.Group(); oldCity.add(g); kit.box(g, [22, 3.2, 2.6], 0, [0, 0.3, 0], { material: tramM }); kit.box(g, [21, 1.0, 2.7], 0x3a3f47, [0, 1.9, 0]); kit.box(g, [22.2, 0.3, 2.7], 0xf3efe6, [0, 3.5, 0]); trams.push({ g, x0, zz, v }); }
  }
  const crowd0 = [];
  { const r = rng(43); for (let i = 0; i < 110; i++) { const sz = r() > 0.5 ? 1 : -1; const p = local(kit, oldCity, [0, 0, 0], CLOTH[i % CLOTH.length]); crowd0.push({ p, x0: (r() - 0.5) * 600, z: sz * (8 + r() * 2.5), v: (r() > 0.5 ? 1 : -1) * (1 + r()), ph: r() * 10 }); } }
  const cars0 = []; for (let k = 0; k < 10; k++) { const dirn = k % 2 ? 1 : -1; const c = kit.car(oldCity, [0, 0, dirn * 5.5], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff][k % 5], dirn > 0 ? 0 : Math.PI); cars0.push({ c, x0: -300 + k * 60, dirn }); }

  // ---------------- residents on the loggias (S13) ----------------
  const LOGI = 30, logP = [];
  for (let k = 0; k < 10; k++) { const sg = segs[LOGI - 4 + k]; for (const s of [0, 1, 2]) { if ((k + s) % 2) continue; const p = local(kit, sg.g, [-chord / 4 + 0.3, 1.1 + s * 3.0, -D / 2 - 0.5], CLOTH[(k + s) % CLOTH.length], 0.9); p.rotation.y = Math.PI / 2; p.visible = false; const pot = kit.box(sg.g, [0.5, 0.5, 0.4], 0xc8553d, [-chord / 4 - 0.8, 1.1 + s * 3.0 + 1.05, -D / 2 - 1.3]); const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), kit.mat(0x5fae4a)); fl.position.set(-chord / 4 - 0.8, 1.1 + s * 3.0 + 1.75, -D / 2 - 1.3); sg.g.add(fl); logP.push({ p, k, s }); } }
  const beams = [];
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.6, 22, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide })); scene.add(m); beams.push(m); }

  // ---------------- deckchair (S12) ----------------
  const chair = new THREE.Group(); chair.position.copy(CH); chair.rotation.y = -0.35; scene.add(chair);
  const woodM = kit.mat(0xc79a62);
  const mkPanel = (len) => {
    const g = new THREE.Group(); chair.add(g);
    for (const sx of [-0.8, 0.8]) { const r = kit.box(g, [0.12, len, 0.12], 0, [sx, 0, 0], { material: woodM }); }
    for (let k = 0; k < 5; k++) kit.box(g, [1.5, len - 0.2, 0.05], 0, [-0.6 + k * 0.3, 0.1, 0.02], { material: kit.mat([0x2f62c9, 0xf6f2e8, 0xf2c14e, 0xf6f2e8, 0x2f62c9][k]) });
    kit.box(g, [1.75, 0.12, 0.12], 0, [0, len - 0.06, 0], { material: woodM });
    return g;
  };
  const backP = mkPanel(2.4), seatP = mkPanel(1.6);
  const setChair = open => { backP.rotation.x = -Math.PI / 2 + open * (Math.PI / 2 - 0.55); seatP.rotation.x = Math.PI / 2 - open * 0.55; };
  setChair(0);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const GS12 = 1.25;
  const GSF = 1.35;

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.02, Y2 = 0.72;
  const YEL = '#ffd34a', ORG = '#ff7a5c', BLU = '#8fb8ff';
  const wn = {
    homes: wAt(/^homes/i, 0), light: wAt(/^light/i, 0), tight: wAt(/^tight/i, 1), dark: wAt(/^dark/i, 1),
    sun: wAt(/^sun/i, 2), street: wAt(/^street/i, 2), ice: wAt(/^ice/i, 3), pond3: wAt(/^pond/i, 3),
    bend: wAt(/^bend/i, 4), horse: wAt(/^horse/i, 4), three: wAt(/^(three|3)/i, 5), m350: wAt(/^(fifty|350|metres|meters)/i, 5),
    same: wAt(/^same/i, 6), pond6: wAt(/^pond/i, 6), fast: wAt(/^fast/i, 7), budget: wAt(/^budget/i, 7),
    four: wAt(/^(four|4)/i, 8), sameP: wAt(/^same/i, 8), dull: wAt(/^dull/i, 9), blue: wAt(/^blue/i, 10), red: wAt(/^red/i, 10),
    houses: wAt(/^houses/i, 11), garden11: wAt(/^garden/i, 11), wrest: wAt(/^wrestl/i, 12), wins: wAt(/^wins/i, 12),
    balcony: wAt(/^balcon/i, 13), inside: wAt(/^inside/i, 13), y1925: wAt(/^(1925|nineteen)/i, 14), y1930: wAt(/^(1930|thirty)/i, 14), two14: wAt(/^(2|two|thousand)/i, 14),
    y2008: wAt(/^(2008|two)/i, 15), heritage: wAt(/^heritage/i, 15),
  };
  H(lbl('HOMES WANTED'), 0.15, T0(1), 0, Y1, 0.085);
  H(lbl('LIGHT + AIR', { color: YEL }), wn.light ?? 2.4, T0(1), 0, Y2, 0.085);
  H(lbl('TIGHT BLOCKS'), wn.tight ?? T0(1) + 1.2, T0(2), 0, Y1, 0.085);
  H(lbl('DARK YARDS', { color: ORG }), wn.dark ?? T0(1) + 2.6, T0(2), 0, Y2, 0.09);
  H(lbl('NO SUN', { color: ORG }), wn.sun ?? T0(2) + 1.8, T0(3), 0, Y1, 0.12);
  H(lbl('KIDS ON STREET'), wn.street ?? T0(2) + 3, T0(3), 0, Y2, 0.07);
  H(lbl('ICE AGE POND', { color: YEL }), wn.ice ?? T0(3) + 2.2, T0(4), 0, Y1, 0.085);
  H(lbl('HORSESHOE', { color: YEL }), wn.horse ?? T0(4) + 2.2, T0(5), 0, Y1, 0.1);
  H(lbl('3 STOREYS'), wn.three ?? T0(5) + 0.4, T0(6), 0, Y1, 0.09);
  H(lbl('≈ 350 m', { color: YEL }), wn.m350 ?? T0(5) + 2.2, T0(6), 0, Y2, 0.12);
  H(lbl('SAME GARDEN', { color: YEL }), wn.same ?? T0(6) + 1.5, T0(7), 0, Y1, 0.085);
  H(lbl('FAST', { color: ORG }), wn.fast ?? T0(7) + 1.2, T0(8), 0, Y1, 0.12);
  H(lbl('+ CHEAP', { color: ORG }), wn.budget ?? T0(7) + 2.6, T0(8), 0, Y2, 0.1);
  H(lbl('4 FLOOR PLANS', { color: YEL }), wn.four ?? T0(8) + 0.8, T0(9), 0, Y1, 0.08);
  H(lbl('SAME PARTS'), wn.sameP ?? T0(8) + 2, T0(9), 0, Y2, 0.085);
  H(lbl('DULL?', { color: ORG }), wn.dull ?? T0(9) + 2.5, T0(10), 0, Y1, 0.13);
  H(lbl('BLUE LOGGIAS', { color: BLU }), wn.blue ?? T0(10) + 1.6, T0(11), 0, Y1, 0.085);
  H(lbl('BRICK RED', { color: ORG }), wn.red ?? T0(10) + 3, T0(11), 0, Y2, 0.09);
  H(lbl('OWN GARDEN', { color: YEL }), wn.garden11 ?? T0(11) + 3, T0(12), 0, Y1, 0.09);
  H(lbl('CHAIR WINS', { color: ORG }), wn.wins ?? T0(12) + 3.4, T0(13), 0, Y1, 0.1);
  H(lbl('A BALCONY EACH', { color: YEL }), wn.balcony ?? T0(13) + 1.2, T0(14), 0, Y1, 0.075);
  H(lbl('1925–1930'), wn.y1925 ?? T0(14) + 0.6, T0(15), 0, Y1, 0.09);
  H(lbl('≈ 2,000 HOMES', { color: YEL }), wn.two14 ?? T0(14) + 3.6, T0(15), 0, Y2, 0.08);
  H(lbl('WORLD HERITAGE', { color: YEL }), wn.heritage ?? T0(15) + 3.5, T0(16), 0, Y1, 0.075);
  H(lbl('2008'), wn.y2008 ?? T0(15) + 1.4, T0(16), 0, Y2, 0.11);
  H(lbl('HORSESHOE ESTATE'), T0(16) + 0.3, END + 1, 0, 1.24, 0.08);
  H(lbl('Berlin · 1925–1930', { color: '#ffe9c2' }), T0(16) + 0.8, T0(17), 0, 0.98, 0.06);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(17) + 0.5, END + 1, 0.3, -0.5, 0.12);

  // ---------------- timeline ----------------
  const winsT = (wn.wins ?? T0(12) + 3.4);
  const _c = new THREE.Color();
  const s2pos = u => [21.6, lerp(2.4, 1.8, u), lerp(50, 12, u)];
  on(t => {
    setGolden(prog(t, T0(16) - 0.2, 1.4));
    camera.near = 0.3;
    // naive blocks: grow in S1, sink at the start of S3
    const nUp = i => t < T0(1) ? 0 : prog(t, T0(1) + 0.2 + naive[i].d * 0.35, 0.7, ease.back);
    const nDown = t < T0(3) ? 1 : 1 - prog(t, T0(3) + 0.1, 0.9, ease.inOut);
    naive.forEach((n, i) => { const k = Math.min(nUp(i), nDown); n.g.visible = k > 0.01; n.g.scale.set(1, Math.max(0.01, k), 1); });
    cover.visible = t < T0(3) + 0.6; naiveRoads.visible = t >= T0(1) && t < T0(3) + 0.6;
    gardenTrees.visible = t >= T0(3) + 0.5; beds.visible = t >= T0(4);
    { const k = t >= T0(4) ? 1 : prog(t, T0(3) + 0.5, 1.2, ease.back); gardenTrees.scale.set(1, Math.max(0.01, k), 1); }
    // sun disc behind the courtyard wall (S2)
    sunDisc.visible = t >= T0(2) && t < T0(3);
    { const k = prog(t, T0(2) + 0.3, 2.6, ease.inOut), p = s2pos(clamp((t - T0(2)) / (T0(3) - T0(2)))); sunDisc.position.set(p[0] + lerp(0, 55, k), lerp(110, 40, k), p[2] - 90); }
    // kids with the ball on the street (S2)
    kids.forEach((p, i) => { p.visible = t >= T0(1) && t < T0(3); p.position.set(26 + 1.4 * Math.sin(t * 2 + i * 2), Math.abs(Math.sin(t * 7 + i)) * 0.25, -16 + i * 4); });
    ball.visible = kids[0].visible; { const u = (t * 0.8) % 1, a = Math.floor(t * 0.8) % 3, b = (a + 1) % 3; ball.position.set(lerp(kids[a].position.x, kids[b].position.x, u) + 0.5, 0.28 + 1.5 * Math.sin(Math.PI * u), lerp(-16 + a * 4, -16 + b * 4, u)); }
    // horseshoe grows (S4), segment by segment from one end round to the other
    segs.forEach(s => { const k = t < T0(4) ? 0 : prog(t, T0(4) + 0.2 + s.i * ((T1(4) - T0(4) - 1.2) / NSEG), 0.55, ease.back); s.g.visible = k > 0.01; s.g.scale.set(1, Math.max(0.01, k), 1); });
    // measuring line (S5)
    { const k = t < T0(5) ? 0 : t >= T0(6) ? 1 : prog(t, T0(5) + 0.5, (wn.m350 ?? T0(5) + 2.5) - T0(5), ease.linear); const n = Math.floor(k * ticks.length); ticks.forEach((m, i) => { m.visible = i < n && t < T0(7); }); }
    // window glow + sight lines (S6)
    const glow = t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 0.2, 0.8) : 0;
    winM.emissiveIntensity = 0.85 * glow;
    sight.forEach((m, i) => { const k = t >= T0(6) && t < T0(7) ? prog(t, (wn.same ?? T0(6) + 1.4) - 0.4 + i * 0.08, 0.7, ease.out) : 0; kit.growRod(m, k); });
    // long block: built in S7 (rises segment by segment, from the crane side)
    longParts.forEach((g, k) => { const v = t < T0(7) ? 0 : t >= T0(8) ? 1 : prog(t, T0(7) + 0.1 + Math.abs(k - 4.5) * 0.28, 0.6, ease.back); g.visible = v > 0.01; g.scale.set(1, Math.max(0.01, v), 1); });
    site.visible = t >= T0(7) && t < T0(8);
    stamps.forEach(o => { let k; if (t < T0(8)) k = 0; else if (t >= T0(9)) k = 1; else { const front = lerp(LX0 - 10, LX1 + 10, prog(t, T0(8) + 0.2, T1(8) - T0(8) - 0.6, ease.linear)); k = clamp((front - o.x) / 6 - o.s * 0.15); }
      o.g.visible = k > 0.01; o.g.position.y = 4 * (1 - ease.out(k)) ; o.g.scale.setScalar(Math.max(0.01, Math.min(1, k * 1.5))); });
    if (site.visible) { const u = ((t - T0(7)) * 0.45) % 1; const hx = lerp(-35, 10, u), hy = 2 + 14 * Math.sin(Math.PI * u); crane.aim(hx + 20, hy, LZ - 26 + 16 * u + 30); load.position.set(hx, hy - 1.4, LZ - 26 + 16 * u); }
    workers.forEach(o => { o.p.position.set(((o.x0 + t * o.v + 70) % 140 + 140) % 140 - 70, Math.abs(Math.sin(t * 10 + o.ph)) * 0.12, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
    // colours: grey until S10, then sweep blue along the horseshoe and brick red along the long block
    logM.forEach((m, b) => { const k = t < T0(10) ? 0 : prog(t, (wn.blue ?? T0(10) + 1.4) - 0.6 + b * 0.12, 0.5); m.color.copy(greyLog).lerp(blueLog, k); });
    longM.forEach((m, b) => { const k = t < T0(10) ? 0 : prog(t, T0(10) + 0.2 + b * 0.12, 0.5); m.color.copy(greyWall).lerp(redWall, k); });
    // terraced rows pop up: phase 0 in S11, phases 1-2 in S14
    rows.forEach(r => { let k; if (r.phase === 0) k = t < T0(11) ? 0 : prog(t, T0(11) + 0.3 + (r.d - 80) * 0.012, 0.6, ease.back);
      else k = t < T0(14) ? 0 : prog(t, (r.phase === 1 ? (wn.y1925 ?? T0(14) + 0.5) : (wn.y1930 ?? T0(14) + 2.2)) + (r.d - 100) * 0.006, 0.6, ease.back);
      r.g.visible = k > 0.01; r.g.scale.set(1, Math.max(0.01, k), 1); });
    // residents step onto the loggias, sunbeams (S13)
    logP.forEach(o => { const k = t < T0(13) ? 0 : prog(t, T0(13) + 0.4 + (o.k + o.s) * 0.18, 0.5, ease.back); o.p.visible = k > 0.01; o.p.position.z = -D / 2 + 0.2 - 0.8 * k; o.p.rotation.y = Math.PI / 2 + 0.3 * Math.sin(t * 2 + o.k); });
    beams.forEach((m, i) => { const sg = segs[LOGI - 3 + i * 2], k = t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.2, 0.8) : 0; m.material.opacity = 0; m.visible = false;
      const [x, z] = hp(sg.phi, R - D / 2 - 4); m.position.set(x, 9, z); m.rotation.set(0, 0, 0); m.rotation.z = 0.5 * Math.cos(sg.phi); m.rotation.x = -0.5 * Math.sin(sg.phi) ; });
    // ambient life
    walkers.forEach(o => { if (o.ring) { const a = o.a0 + t * o.v; const x = Math.sin(a) * o.rr, z = Math.cos(a) * o.rr; o.p.position.set(x, groundY(o.rr) + Math.abs(Math.sin(t * 6 + o.ph)) * 0.06, z); o.p.rotation.y = a + (o.v > 0 ? 0 : Math.PI); o.p.visible = t >= T0(4) && !(t >= T0(12) && t < T0(13) && Math.hypot(x - CH.x, z - CH.z) < 8) && !(t >= T0(17) - 0.1 && Math.hypot(x - GUSF.x, z - GUSF.z - 6) < 9); }
      else { o.p.position.set(((o.x0 + t * o.v + 300) % 600 + 600) % 600 - 300, Math.abs(Math.sin(t * 6 + o.ph)) * 0.06, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; } });
    ducks.forEach(o => { const a = t * 0.25 + o.ph; o.g.position.set(Math.cos(a) * o.r, PY + 0.12 + 0.03 * Math.sin(t * 3 + o.ph), Math.sin(a) * o.r); o.g.rotation.y = -a - Math.PI / 2 + Math.PI; });
    cars.forEach(o => { o.c.position.x = ((o.x0 + t * 13 * o.dirn + 350) % 700 + 700) % 700 - 350; });
    oldCity.visible = t < T0(1);
    if (oldCity.visible) {
      crowd0.forEach(o => { o.p.position.set(((o.x0 + t * o.v + 300) % 600 + 600) % 600 - 300, Math.abs(Math.sin(t * 6 + o.ph)) * 0.06, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
      cars0.forEach(o => { o.c.position.x = ((o.x0 + t * 12 * o.dirn + 300) % 600 + 600) % 600 - 300; });
      trams.forEach(o => { o.g.position.set(o.x0 + t * o.v, 0, o.zz); });
    }

    // Gus: deckchair gag (S12) and the ending (S17)
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.z = 1; });
    const fold = () => wings.forEach(w => { w.rotation.x = w.userData.side * 0.55; w.scale.z = 0.38; });
    let open = 0;
    if (t >= T0(12) && t < T0(13)) {
      gOn = true; gus.scale.setScalar(GS12);
      const lt = t - T0(12), tSpring = (wn.wins ?? T0(12) + 3.4) - T0(12) - 1.5, tSnap = tSpring + 0.65;
      // chair-local top edge of the back panel
      const edge = o => { const th = -Math.PI / 2 + o * (Math.PI / 2 - 0.55); return V3(0, 2.4 * Math.cos(th), 2.4 * Math.sin(th)); };
      const toW = v => v.clone().applyAxisAngle(V3(0, 1, 0), chair.rotation.y).add(CH);
      if (lt < tSpring) {
        // tugging: the back lifts a little and drops, again and again
        open = 0.32 * Math.max(0, Math.sin(lt * 4.6));
        const e = toW(edge(open)), out = V3(0, 0, -1).applyAxisAngle(V3(0, 1, 0), chair.rotation.y);
        gus.position.copy(e).addScaledVector(out, 1.05 * GS12); gus.position.y = PY;
        gus.rotation.y = chair.rotation.y + Math.PI / 2;     // beak toward the chair (chair-local +z)
        head.rotation.z = -0.35 + 0.5 * Math.max(0, Math.sin(lt * 4.6));
        gus.rotation.z = 0.15 * Math.max(0, Math.sin(lt * 4.6));
        wings.forEach(w => { w.rotation.x = w.userData.side * (0.3 + 0.9 * Math.max(0, Math.sin(lt * 9.2))); });
      } else if (lt < tSnap) {
        // the chair springs open and lifts him off his feet
        const k = clamp((lt - tSpring) / 0.35); open = ease.back(k);
        const e = toW(edge(Math.min(1, open))), out = V3(0, 0, -1).applyAxisAngle(V3(0, 1, 0), chair.rotation.y);
        gus.position.copy(e).addScaledVector(out, 0.5 * GS12); gus.position.y -= 1.0 * GS12;
        gus.rotation.y = chair.rotation.y + Math.PI / 2; gus.userData.flap(t, true);
      } else {
        // snap: chair slams flat, Gus is flung over and lands on his back on the seat
        const k = clamp((lt - tSnap) / 0.18); open = 1 - k;
        const f = clamp((lt - tSnap) / 0.7), a = toW(edge(0.9)), b = toW(V3(0, 0.15, 1.1));
        gus.position.lerpVectors(a, b, ease.inOut(f)); gus.position.y += 2.6 * Math.sin(Math.PI * f) * (1 - f * 0.2);
        if (f >= 1) gus.position.y = CH.y + 0.25;
        gus.rotation.y = chair.rotation.y + Math.PI / 2; gus.rotation.z = -Math.PI * ease.inOut(f); gus.position.y += 1.25 * GS12 * ease.inOut(f);
        if (f >= 1) { wings.forEach(w => { w.rotation.x = w.userData.side * (1.2 + 0.1 * Math.sin(t * 6)); }); head.rotation.z = 0.2 * Math.sin(t * 3); gus.position.y += 0.04 * Math.abs(Math.sin(t * 5)); }
        else gus.userData.flap(t, true);
      }
    } else if (t >= T0(17) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(17), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      const a = lerp(0.42, 0.12, clamp((t - T0(17)) / (END - T0(17)))), faceAng = Math.atan2(-Math.cos(a), Math.sin(a));
      gus.rotation.y = faceAng + 0.5;
      head.rotation.y = -0.3 + 0.2 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    setChair(open);
    chair.visible = t >= T0(11) && t < T0(14);
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const ox = OC.x, oz = OC.z;
  const arcPos = (phi, r, y) => { const [x, z] = hp(phi, r); return [x, y, z]; };
  dir
    // S0 hook: fast low flight down the crowded old-city street, trams and people flashing past
    .follow(0, (t, u) => { const x = lerp(150, -70, u); return { pos: [ox + x, 3.2 + 1.5 * u, oz + 5.5 + 1.2 * Math.sin(u * 5)], look: [ox + x - 22, 5.5, oz - 3] }; })
    // S1 naive blocks grow: descend toward the centre courtyard
    .follow(T0(1), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(70, 10, k), lerp(46, 22, k), lerp(90, 30, k)], look: [lerp(10, 0, k), lerp(4, 6, k), lerp(0, -4, k)] }; })
    // S2 down in the street between the blocks: fast track close past the facade, kids with a ball, the sun sinking behind the roofs
    .follow(T0(2), (t, u) => { const p = s2pos(u); return { pos: p, look: [lerp(15, 13, u), lerp(15, 11, u), p[2] - 40] }; }, { fov: 56 })
    // S3 fields on the city edge: sweep low toward the pond in its hollow
    .follow(T0(3), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-84, -26, k), lerp(11, 6, k), lerp(96, 26, k)], look: [lerp(-10, 0, k), PY, lerp(10, 0, k)] }; })
    // S4 the horseshoe grows: high orbit over the pond
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 105, radius2: 85, height: 70, height2: 55, a0: 2.2, a1: 0.6, lookY: 0 }, push: 0, drift: 0, fov: 52 })
    // S5 + S6 track along the garden face, the measuring line racing ahead, then rise to see every window face the pond
    .follow(T0(5), (t, u) => { const cut = (T0(6) - T0(5)) / (T1(6) - T0(5)); if (u < cut) { const v = u / cut, phi = lerp(PH0 + 0.5, PH0 + 2.6, v); const p = arcPos(phi, R - D / 2 - 8, 4.5), l = arcPos(phi + 0.35, R - D / 2, 4.5); return { pos: p, look: l }; }
      const v = ease.inOut((u - cut) / (1 - cut)), phi = lerp(PH0 + 2.7, PH0 + 3.4, v); return { pos: arcPos(phi, lerp(R - D / 2 - 8, 20, v), lerp(4.5, 26, v)), look: arcPos(phi + Math.PI, lerp(30, 40, v), lerp(4.5, 2, v)) }; }, { fov: 54 })
    // S7 building site: low past rushing workers and the crane, the long block rising
    .follow(T0(7), (t, u) => ({ pos: [lerp(-62, -8, u), lerp(3, 7, u), LZ - 34], look: [lerp(-30, 20, u), 5, LZ] }))
    // S8 track along the street face as windows and doors stamp into place
    .follow(T0(8), (t, u) => { const front = lerp(LX0 - 10, LX1 + 10, clamp((t - T0(8) - 0.2) / (T1(8) - T0(8) - 0.6))); const x = clamp(front - 10, -130, 130); return { pos: [x - 6, 5.5, LZ - 22], look: [x + 4, 5, LZ - 5] }; }, { fov: 52 })
    // S9 the long grey block from the avenue: low drift along it
    .follow(T0(9), (t, u) => ({ pos: [lerp(110, 40, u), lerp(2.4, 3.4, u), LZ - 16], look: [lerp(70, 0, u), 5.5, LZ - 4] }))
    // S10 colour: high over the garden, the loggias turn blue and the long block behind turns brick red
    .follow(T0(10), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-24, 12, k), lerp(13, 24, k), lerp(8, -12, k)], look: [lerp(-6, 4, k), lerp(7, 5, k), -62] }; }, { fov: 56 })
    // S11 terraced rows pop up with gardens: low orbit over the gardens on the east side
    .follow(T0(11), (t, u) => ({ pos: [lerp(160, 100, u), lerp(14, 10, u), lerp(-30, 10, u)], look: [lerp(100, 75, u), 2, lerp(-40, -20, u)] }), { fov: 54 })
    // S12 Gus and the deckchair by the pond
    .follow(T0(12), (t, u) => { const a = lerp(0.9, 0.35, u), d = lerp(7, 5.8, u); return { pos: [CH.x + Math.sin(a) * d, CH.y + lerp(2.6, 2.2, u), CH.z + Math.cos(a) * d], look: [CH.x - 0.5, CH.y + 1.0, CH.z - 0.6] }; }, { fov: 50 })
    // S13 close along the loggias, residents stepping out
    .follow(T0(13), (t, u) => { const phi = lerp(segs[LOGI - 4].phi, segs[LOGI + 4].phi, u); return { pos: arcPos(phi - 0.05, R - D / 2 - 8, lerp(5, 6.5, u)), look: arcPos(phi + 0.1, R - D / 2, 4.5) }; }, { fov: 50 })
    // S14 the estate grows phase by phase: high diagonal flight
    .follow(T0(14), (t, u) => ({ pos: [lerp(250, 120, u), lerp(80, 60, u), lerp(120, 150, u)], look: [lerp(90, 20, u), 0, lerp(-30, -20, u)] }), { fov: 54 })
    // S15 wide flight over the whole estate
    .follow(T0(15), (t, u) => ({ pos: [lerp(-150, 40, u), lerp(60, 70, u), lerp(160, 140, u)], look: [lerp(-30, 10, u), 0, lerp(-10, -20, u)] }), { fov: 54 })
    // S16 golden hour hero: rise over the pond toward the horseshoe
    .follow(T0(16), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(16, -12, u), lerp(2.2, 24, k), lerp(27, 60, k)], look: [lerp(2, 0, u), lerp(-1, 6, k), lerp(-10, -45, k)] }; }, { fov: 54 })
    // S17 Gus on the pond shore, camera gliding alongside
    .follow(T0(17), (t, u) => {
      const d = 12.5, a = lerp(0.42, 0.12, clamp((t - T0(17)) / (END - T0(17)))), cy = GUSF.y + 0.75 * GSF;
      return { pos: [GUSF.x + Math.sin(a) * d, cy + 0.163 * d, GUSF.z + Math.cos(a) * d], look: [GUSF.x, cy + 0.163 * d, GUSF.z] };
    }, { fov: 34 });
  dir.shots.forEach(s => { if (s.fn && s.fov == null) s.fov = 50; });

  dir.punch([wn.homes, wn.light, wn.dark, wn.sun, wn.ice, wn.horse, wn.three, wn.m350, wn.same, wn.fast, wn.budget, wn.four, wn.dull, wn.blue, wn.red, wn.garden11, wn.wins, wn.balcony, wn.y1925, wn.two14, wn.y2008, wn.heritage, T0(16) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.4, type: 'thud' }, { t: T0(4) + 0.4, type: 'thud' }, { t: T0(7) + 0.4, type: 'thud' }, { t: T0(10) + 0.6, type: 'ding' }, { t: T0(11) + 0.4, type: 'thud' }, { t: winsT - 0.9, type: 'thud' }, { t: winsT, type: 'ding' });

  scene.updateMatrixWorld(true);
  const occ = []; segs.forEach(s => s.g.children.forEach(c => { if (c.isMesh && !c.isInstancedMesh) occ.push(c); }));
  if (!kit.isClear(occ, [GUSF.x + 3, 1.5, GUSF.z + 12], [GUSF.x, PY + 1, GUSF.z], 1.0)) console.error('horseshoe: blocked final view');

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
